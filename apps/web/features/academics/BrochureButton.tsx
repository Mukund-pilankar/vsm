'use client';

import type { ReactNode } from 'react';
import { BROCHURE_LOCKED_NOTE, goToEnquiryForm, openBrochure, useEnquirySubmitted } from '@/lib/brochure';
import { ENQUIRY_ANCHOR } from '@/content/site';
import styles from './AtAGlance.module.css';

/**
 * Academics "Download Brochure": opens the brochure once the Enquire Now form has been submitted,
 * otherwise takes the visitor to the form. `pageBrochure` is the page's own PDF (empty = common brochure).
 */
export function BrochureButton({ pageBrochure, className, children }: { pageBrochure: string; className?: string; children: ReactNode }) {
  const submitted = useEnquirySubmitted();
  return (
    <a
      href={ENQUIRY_ANCHOR}
      className={`${className ?? ''} ${submitted ? '' : styles.locked}`}
      data-note={submitted ? undefined : BROCHURE_LOCKED_NOTE}
      {...(pageBrochure ? { 'data-page-brochure': pageBrochure } : {})}
      onClick={(event) => {
        event.preventDefault();
        if (!openBrochure()) goToEnquiryForm();
      }}
    >
      {children}
      {!submitted && <span className="visually-hidden"> ({BROCHURE_LOCKED_NOTE})</span>}
    </a>
  );
}
