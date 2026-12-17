'use client';

const KEY = 'vsm-utm';
export type Utm = { source?: string; medium?: string; campaign?: string };

/** Remembers the campaign (utm_source, utm_medium, utm_campaign) the visitor arrived with, for this tab's session. */
export function rememberUtm() {
  const params = new URLSearchParams(window.location.search);
  const read = (name: string) => params.get(name)?.trim().slice(0, 120) || undefined;
  const utm: Utm = { source: read('utm_source'), medium: read('utm_medium'), campaign: read('utm_campaign') };
  if (!utm.source && !utm.medium && !utm.campaign) return;
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(utm));
  } catch {
    // Storage unavailable (private mode): the lead is sent without campaign details.
  }
}

export function currentUtm(): Utm | undefined {
  try {
    const saved = window.sessionStorage.getItem(KEY);
    return saved ? (JSON.parse(saved) as Utm) : undefined;
  } catch {
    return undefined;
  }
}
