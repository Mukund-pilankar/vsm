import { useState } from 'react';
import type { CrmDelivery } from '@vsmedu/contracts/crm';
import { api } from '../lib/api';

const LABELS: Record<CrmDelivery['status'], string> = { SENT: 'Sent', PENDING: 'Sending', FAILED: 'Failed', NOT_SENT: 'Not sent' };
export const crmLabel = (crm: CrmDelivery | null | undefined) => (crm ? LABELS[crm.status] : '—');

export function CrmPill({ crm }: { crm: CrmDelivery | null | undefined }) {
  if (!crm) return <span title="This submission is kept in the admin only">—</span>;
  return <span className={`cms-crm-pill cms-crm-pill--${crm.status.toLowerCase()}`} title={crm.error ?? undefined}>{crmLabel(crm)}</span>;
}

/** CRM details of one lead, with a button to send it (again). */
export function CrmDeliveryPanel({ path, crm, disabled, onChange }: { path: string; crm: CrmDelivery; disabled: boolean; onChange: (crm: CrmDelivery) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function send() {
    setBusy(true);
    setError('');
    try {
      onChange((await api<{ data: CrmDelivery }>(`${path}/crm`, { method: 'POST' })).data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not send the lead');
    } finally {
      setBusy(false);
    }
  }

  const extra = [['Course', crm.course && `${crm.programme ?? ''} ${crm.course}`.trim()], ['State', crm.state]].filter((item) => item[1]);
  return (
    <div className="cms-crm-panel">
      <div className="cms-crm-panel-row">
        <strong>CRM (ExtraaEdge)</strong>
        <CrmPill crm={crm} />
        {crm.sentAt && <span>{new Date(crm.sentAt).toLocaleString()}</span>}
        {crm.status !== 'SENT' && (
          <button type="button" className="cms-crm-send" disabled={disabled || busy} onClick={() => void send()}>
            {busy ? 'Sending…' : crm.attempts > 0 ? 'Send again' : 'Send to CRM'}
          </button>
        )}
      </div>
      {extra.map(([label, value]) => <p key={label}>{label}: {value}</p>)}
      {crm.error && <p className="cms-crm-error">{crm.error}</p>}
      {crm.status === 'PENDING' && crm.error && <p>It will be tried again automatically.</p>}
      {error && <p className="cms-crm-error" role="alert">{error}</p>}
    </div>
  );
}
