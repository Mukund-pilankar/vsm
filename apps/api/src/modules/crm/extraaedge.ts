import { CRM_COURSES, CRM_PROGRAMME } from '@vsmedu/contracts/crm';

/** Everything that depends on ExtraaEdge's own format is in this file. */
export type CrmForm = 'enquire' | 'popup' | 'apply';
export type CrmDetails = {
  state?: string;
  programme?: string;
  course?: string;
  utm?: { source?: string; medium?: string; campaign?: string };
};
export type CrmContact = { name: string; email: string | null; phone: string; city: string | null };
export type CrmConfig = { url: string; token: string; source: string };
export type CrmResult = { ok: true; crmLeadId: string | null } | { ok: false; error: string; retry: boolean };

// Same source values as ExtraaEdge's own form widgets for this college (form-9, form-8 and form-3).
const FORM_DEFAULTS: Record<CrmForm, Record<string, unknown>> = {
  enquire: { SendWelcomeEmail: true, SendWelcomeSms: false, eesourceid: 7, LeadSource: 'Website Enquiry', LeadCampaign: 'Enquire Now' },
  popup: { SendWelcomeEmail: true, SendWelcomeSms: true, eesourceid: 7, LeadSource: 'Website Enquiry', LeadCampaign: 'Website Enquiry' },
  apply: { SendWelcomeEmail: true, SendWelcomeSms: false, eesourceid: 16, LeadSource: 'Application Form', LeadName: 'Website Application Form', LeadSourceType: 'Online' },
};

/** Digits only, without the Indian country code or a leading 0: "+91 98765 43210" → "9876543210". */
export function crmPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

export function buildLead(form: CrmForm, contact: CrmContact, details: CrmDetails, config: Pick<CrmConfig, 'token' | 'source'>): Record<string, unknown> {
  const course = CRM_COURSES.find((item) => item.name === details.course);
  const { source, medium, campaign } = details.utm ?? {};
  return {
    AuthToken: config.token,
    Source: config.source,
    IsLinearStatusEnable: true,
    ...FORM_DEFAULTS[form],
    ...(source ? { LeadSource: source } : {}),
    ...(medium ? { LeadMedium: medium } : {}),
    ...(campaign ? { LeadCampaign: campaign } : {}),
    FirstName: contact.name,
    MobileNumber: crmPhone(contact.phone),
    ...(contact.email ? { Email: contact.email } : {}),
    ...(details.state ? { State: details.state } : {}),
    ...(contact.city ? { City: contact.city } : {}),
    ...(form === 'popup' ? {} : { ArrE1Ids: [CRM_PROGRAMME.id] }),
    ...(course ? { ArrE2Ids: [course.id] } : {}),
  };
}

type Reply = { result?: unknown; message?: unknown; leadId?: unknown; leadAlreadyExists?: unknown; isLeadExists?: unknown };

/** Reads ExtraaEdge's answer. A lead the CRM already has counts as delivered. */
export function readReply(status: number, body: string): CrmResult {
  let reply: Reply = {};
  try {
    const parsed: unknown = JSON.parse(body);
    if (parsed && typeof parsed === 'object') reply = parsed as Reply;
  } catch {
    // Not JSON: handled by the checks below.
  }
  const message = typeof reply.message === 'string' ? reply.message.slice(0, 300) : '';
  const crmLeadId = typeof reply.leadId === 'number' || typeof reply.leadId === 'string' ? String(reply.leadId).slice(0, 80) : null;
  if (status >= 500 || status === 408 || status === 429) return { ok: false, error: `CRM is unavailable (${status})`, retry: true };
  if (status < 200 || status >= 300) return { ok: false, error: `CRM refused the lead (${status})${message ? `: ${message}` : ''}`, retry: false };
  if (reply.leadAlreadyExists === true || reply.isLeadExists === true) return { ok: true, crmLeadId };
  if (typeof reply.result === 'string' && reply.result.toLowerCase() === 'failed') return { ok: false, error: `CRM refused the lead${message ? `: ${message}` : ''}`, retry: false };
  if (crmLeadId && crmLeadId !== '0') return { ok: true, crmLeadId };
  if (typeof reply.result === 'string' && reply.result.toLowerCase() === 'success') return { ok: true, crmLeadId: null };
  return { ok: false, error: `CRM did not confirm the lead${message ? `: ${message}` : ''}`, retry: false };
}

export async function sendLead(config: CrmConfig, lead: Record<string, unknown>): Promise<CrmResult> {
  try {
    const response = await fetch(config.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(lead),
      redirect: 'error',
      signal: AbortSignal.timeout(20_000),
    });
    return readReply(response.status, await response.text());
  } catch (cause) {
    return { ok: false, error: cause instanceof Error && cause.name === 'TimeoutError' ? 'CRM did not answer in time' : 'Could not reach the CRM', retry: true };
  }
}
