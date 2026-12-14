'use client';

import { useEffect, useState } from 'react';
import { homeDefaults } from '@vsmedu/contracts/home';

/**
 * Brochure download gate. A visitor can download a brochure only after they have submitted the
 * Enquire Now form; the flag lasts for the browser tab's session (reloads and other pages included).
 */
const SUBMITTED_KEY = 'vsm-enquiry-submitted';
const SUBMITTED_EVENT = 'vsm-enquiry-submitted';

export const BROCHURE_LOCKED_NOTE = 'Please submit the enquiry form first to download the brochure.';

/** Common brochure (Settings → Enquire Now), kept up to date by the Enquire Now section once it loads its settings. */
let commonBrochure = (homeDefaults.enquiry as { brochureHref?: string }).brochureHref?.trim() ?? '';

export function setCommonBrochure(href: string | undefined) {
  commonBrochure = href?.trim() ?? '';
}

/** The page's own brochure (an Academics page with its own PDF), otherwise the common one. */
export function currentBrochure(): string {
  const pageBrochure = document.querySelector<HTMLElement>('[data-page-brochure]')?.dataset.pageBrochure?.trim();
  return pageBrochure || commonBrochure;
}

export function hasSubmittedEnquiry(): boolean {
  try {
    return window.sessionStorage.getItem(SUBMITTED_KEY) === '1';
  } catch {
    return false;
  }
}

export function markEnquirySubmitted() {
  try {
    window.sessionStorage.setItem(SUBMITTED_KEY, '1');
  } catch {
    // Storage unavailable (private mode): the event below still unlocks this page.
  }
  window.dispatchEvent(new Event(SUBMITTED_EVENT));
}

/** True once the Enquire Now form has been submitted in this tab. */
export function useEnquirySubmitted(): boolean {
  const [submitted, setSubmitted] = useState(false);
  useEffect(() => {
    const update = () => setSubmitted(hasSubmittedEnquiry());
    update();
    window.addEventListener(SUBMITTED_EVENT, update);
    return () => window.removeEventListener(SUBMITTED_EVENT, update);
  }, []);
  return submitted;
}

/** Opens the brochure PDF (new tab) if the form was submitted; returns false when the download is still locked. */
export function openBrochure(): boolean {
  if (!hasSubmittedEnquiry()) return false;
  const href = currentBrochure();
  if (!href) return false;
  window.open(href, '_blank', 'noopener,noreferrer');
  return true;
}

/** Takes the visitor to the Enquire Now form and puts the cursor in its first field. */
export function goToEnquiryForm() {
  const section = document.getElementById('enquire-now');
  if (!section) return;
  section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  window.setTimeout(() => section.querySelector<HTMLElement>('form input:not([type=hidden])')?.focus({ preventScroll: true }), 500);
}
