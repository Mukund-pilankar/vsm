import { Prisma } from '@prisma/client';
import type { CrmDelivery, CrmStatus } from '@vsmedu/contracts/crm';
import { env } from '../../config/env.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../middleware/errors.js';
import { buildLead, sendLead, type CrmContact, type CrmDetails, type CrmForm, type CrmResult } from './extraaedge.js';

export type LeadType = 'enquiry' | 'application';

const MAX_ATTEMPTS = 6;
/** Waits after each failed try: 1 min, 5 min, 30 min, 2 h, 12 h. */
const RETRY_MINUTES = [1, 5, 30, 120, 720];
/** While a try is running the lead is kept away from the retry timer for this long. */
const LEASE_MINUTES = 5;
const minutesFromNow = (minutes: number) => new Date(Date.now() + minutes * 60_000);

/** Webhook of each form. The addresses work like passwords: never log them or send them to a browser. */
const webhooks: Partial<Record<string, string>> = {
  enquire: env.CRM_WEBHOOK_ENQUIRE,
  popup: env.CRM_WEBHOOK_POPUP,
  placement: env.CRM_WEBHOOK_PLACEMENT,
};

async function readContact(leadType: string, leadId: number): Promise<CrmContact | null> {
  if (leadType === 'application') {
    const row = await prisma.application.findUnique({ where: { id: leadId } });
    return row && { name: [row.firstName, row.middleName, row.lastName].filter(Boolean).join(' '), email: row.email, phone: row.phone, city: row.city };
  }
  const row = await prisma.enquiry.findUnique({ where: { id: leadId } });
  return row && { name: row.name, email: row.email, phone: row.phone, city: row.city, message: row.message, organization: row.organization, designation: row.designation };
}

/** Makes one try. The attempt number is claimed first, so two tries never run for the same lead at once. */
async function deliver(id: number): Promise<void> {
  const row = await prisma.crmLead.findUnique({ where: { id } });
  const url = row && webhooks[row.form];
  if (!row || !url || row.status !== 'PENDING') return;
  const claimed = await prisma.crmLead.updateMany({
    where: { id, status: 'PENDING', attempts: row.attempts, OR: [{ nextAttemptAt: null }, { nextAttemptAt: { lte: new Date() } }] },
    data: { attempts: { increment: 1 }, nextAttemptAt: minutesFromNow(LEASE_MINUTES), lastError: null },
  });
  if (claimed.count !== 1) return;

  const contact = await readContact(row.leadType, row.leadId);
  const result: CrmResult = contact
    ? await sendLead(url, buildLead(contact, (row.details ?? {}) as CrmDetails))
    : { ok: false, error: 'The lead was deleted', retry: false };
  if (result.ok) {
    await prisma.crmLead.updateMany({ where: { id }, data: { status: 'SENT', sentAt: new Date(), crmLeadId: result.crmLeadId, lastError: null, nextAttemptAt: null } });
    return;
  }
  const attempts = row.attempts + 1;
  const again = result.retry && attempts < MAX_ATTEMPTS;
  await prisma.crmLead.updateMany({
    where: { id },
    data: { status: again ? 'PENDING' : 'FAILED', lastError: result.error.slice(0, 500), nextAttemptAt: again ? minutesFromNow(RETRY_MINUTES[attempts - 1] ?? 720) : null },
  });
  console.warn(`CRM delivery ${id} (${row.leadType} ${row.leadId}) failed, try ${attempts}: ${result.error}`);
}

const logFailure = (cause: unknown) => console.error('CRM delivery error:', cause instanceof Error ? cause.message : cause);

/**
 * Called after a lead has been saved. Never throws and never waits for the CRM, so the visitor's
 * form always succeeds once the lead is in our database.
 */
export async function queueLead(leadType: LeadType, leadId: number, form: CrmForm, details: CrmDetails): Promise<void> {
  try {
    const ready = Boolean(webhooks[form]);
    const row = await prisma.crmLead.create({
      data: { leadType, leadId, form, details: details as Prisma.InputJsonObject, status: ready ? 'PENDING' : 'NOT_SENT' },
    });
    if (ready) void deliver(row.id).catch(logFailure);
  } catch (cause) {
    logFailure(cause);
  }
}

/** Admin "Send to CRM" button. Waits for the answer so the result can be shown. */
export async function resendLead(leadType: LeadType, leadId: number): Promise<CrmDelivery> {
  const row = await prisma.crmLead.findUnique({ where: { leadType_leadId: { leadType, leadId } } });
  if (!row) throw new HttpError(404, 'NOT_FOUND', 'This submission is not sent to the CRM.');
  if (row.form === 'apply') throw new HttpError(409, 'CRM_NO_WEBHOOK', 'Applications now go through the CRM form. Please add this older one in the CRM by hand.');
  if (!webhooks[row.form]) throw new HttpError(409, 'CRM_NOT_CONFIGURED', 'The CRM connection for this form is not set up yet.');
  if (row.status === 'SENT') throw new HttpError(409, 'CRM_ALREADY_SENT', 'This lead is already in the CRM.');
  // A try that is still running holds the lead; anything else can be tried now with a fresh set of retries.
  const released = await prisma.crmLead.updateMany({
    where: { id: row.id, OR: [{ status: { in: ['NOT_SENT', 'FAILED'] } }, { status: 'PENDING', lastError: { not: null } }, { status: 'PENDING', nextAttemptAt: { lte: new Date() } }] },
    data: { status: 'PENDING', attempts: 0, nextAttemptAt: null, lastError: null },
  });
  if (released.count !== 1) throw new HttpError(409, 'CRM_BUSY', 'This lead is being sent now. Please check again in a minute.');
  await deliver(row.id);
  const [delivery] = (await readDeliveries(leadType, [leadId])).values();
  if (!delivery) throw new HttpError(404, 'NOT_FOUND', 'Submission not found');
  return delivery;
}

/** Delivery state for the admin lists. A CRM problem never hides the leads themselves. */
export async function readDeliveries(leadType: LeadType, leadIds: number[]): Promise<Map<number, CrmDelivery>> {
  if (!leadIds.length) return new Map();
  try {
    const rows = await prisma.crmLead.findMany({ where: { leadType, leadId: { in: leadIds } } });
    return new Map(rows.map((row) => {
      const details = (row.details ?? {}) as CrmDetails;
      return [row.leadId, {
        status: row.status as CrmStatus,
        attempts: row.attempts,
        error: row.lastError,
        sentAt: row.sentAt?.toISOString() ?? null,
        state: details.state ?? null,
        programme: details.programme ?? null,
        course: details.course ?? null,
      }];
    }));
  } catch (cause) {
    logFailure(cause);
    return new Map();
  }
}

export async function removeDelivery(leadType: LeadType, leadId: number): Promise<void> {
  await prisma.crmLead.deleteMany({ where: { leadType, leadId } }).catch(logFailure);
}

async function retryDue(): Promise<void> {
  const forms = Object.keys(webhooks).filter((form) => webhooks[form]);
  if (!forms.length) return;
  const due = await prisma.crmLead.findMany({
    where: { status: 'PENDING', form: { in: forms }, OR: [{ nextAttemptAt: { lte: new Date() } }, { nextAttemptAt: null, createdAt: { lte: minutesFromNow(-LEASE_MINUTES) } }] },
    orderBy: { id: 'asc' },
    take: 20,
    select: { id: true },
  });
  for (const { id } of due) await deliver(id);
}

/** Sends waiting leads every minute. Returns a function that stops it. */
export function startCrmRetries(): () => void {
  let running = false;
  const timer = setInterval(() => {
    if (running) return;
    running = true;
    void retryDue().catch(logFailure).finally(() => { running = false; });
  }, 60_000);
  timer.unref();
  return () => clearInterval(timer);
}
