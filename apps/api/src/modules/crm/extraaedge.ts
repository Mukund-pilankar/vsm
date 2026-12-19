/**
 * Everything that depends on ExtraaEdge's own format is in this file.
 * Each website form has its own webhook address in ExtraaEdge (see CRM_WEBHOOK_* in config/env.ts).
 * 'apply' is only on applications made before Apply Now became ExtraaEdge's own form; it has no webhook.
 */
export type CrmForm = 'enquire' | 'popup' | 'placement' | 'apply';
export type CrmDetails = {
  state?: string;
  programme?: string;
  course?: string;
  utm?: { source?: string; medium?: string; campaign?: string };
};
export type CrmContact = {
  name: string;
  email: string | null;
  phone: string;
  city: string | null;
  message?: string | null;
  organization?: string | null;
  designation?: string | null;
};
export type CrmResult = { ok: true; crmLeadId: string | null } | { ok: false; error: string; retry: boolean };

/** Digits only, without the Indian country code or a leading 0: "+91 98765 43210" → "9876543210". */
export function crmPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

/** The JSON sent to the webhook. Empty values are left out. Field names must match ExtraaEdge's webhook set-up. */
export function buildLead(contact: CrmContact, details: CrmDetails): Record<string, string> {
  const fields: Record<string, string | null | undefined> = {
    FirstName: contact.name,
    MobileNumber: crmPhone(contact.phone),
    Email: contact.email,
    State: details.state,
    City: contact.city,
    Organization: contact.organization,
    Designation: contact.designation,
    Message: contact.message,
    LeadSource: details.utm?.source,
    LeadMedium: details.utm?.medium,
    LeadCampaign: details.utm?.campaign,
  };
  return Object.fromEntries(Object.entries(fields).filter((entry): entry is [string, string] => Boolean(entry[1])));
}

type Reply = { result?: unknown; status?: unknown; success?: unknown; message?: unknown; leadId?: unknown; leadAlreadyExists?: unknown; isLeadExists?: unknown };

/** Reads the webhook's answer. A lead the CRM already has counts as delivered; so does any 2xx without a failure in it. */
export function readReply(status: number, body: string): CrmResult {
  let reply: Reply = {};
  try {
    const parsed: unknown = JSON.parse(body);
    if (parsed && typeof parsed === 'object') reply = parsed as Reply;
  } catch {
    // Not JSON: handled by the checks below.
  }
  const message = typeof reply.message === 'string' ? reply.message.slice(0, 300) : '';
  const detail = message ? `: ${message}` : '';
  if (status >= 500 || status === 408 || status === 429) return { ok: false, error: `CRM is unavailable (${status})`, retry: true };
  if (status < 200 || status >= 300) return { ok: false, error: `CRM refused the lead (${status})${detail}`, retry: false };
  if (/^\s*</.test(body)) return { ok: false, error: 'CRM answered with a web page instead of a confirmation', retry: false };
  const crmLeadId = (typeof reply.leadId === 'number' || typeof reply.leadId === 'string') && String(reply.leadId) !== '0' ? String(reply.leadId).slice(0, 80) : null;
  if (reply.leadAlreadyExists === true || reply.isLeadExists === true) return { ok: true, crmLeadId };
  const failed = reply.success === false || [reply.result, reply.status].some((value) => typeof value === 'string' && /^(fail|failed|failure|error)$/i.test(value));
  if (failed) return { ok: false, error: `CRM refused the lead${detail}`, retry: false };
  return { ok: true, crmLeadId };
}

export async function sendLead(url: string, lead: Record<string, string>): Promise<CrmResult> {
  try {
    const response = await fetch(url, {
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
