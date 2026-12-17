'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { EnquiryForm } from '@/components/sections/EnquiryForm';
import { markEnquirySubmitted } from '@/lib/brochure';
import { rememberUtm } from '@/lib/utm';
import styles from './EnquiryPopup.module.css';

/** Floating Enquire Now tab on every page, opening a short enquiry form. */
export function EnquiryPopup() {
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname() ?? '';
  // The form is created on first open, and again after closing a sent one.
  const [formKey, setFormKey] = useState(0);
  const sent = useRef(false);

  useEffect(rememberUtm, []);
  useEffect(() => dialog.current?.close(), [pathname]);

  // Recruiters have their own form on their page.
  if (/^\/connect-with-us\/?$/.test(pathname)) return null;

  const open = () => {
    if (formKey === 0 || sent.current) setFormKey((key) => key + 1);
    sent.current = false;
    dialog.current?.showModal();
  };

  return (
    <>
      <button type="button" className={styles.tab} aria-haspopup="dialog" onClick={open}>
        Enquire Now
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="enquiry-popup-title"
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      >
        <div className={styles.panel}>
          <header className={styles.header}>
            <h2 id="enquiry-popup-title" className={styles.title}>Enquire Now</h2>
            <button type="button" className={styles.close} aria-label="Close" onClick={() => dialog.current?.close()}>
              <span aria-hidden="true">×</span>
            </button>
          </header>
          {formKey > 0 && <EnquiryForm key={formKey} variant="popup" onSubmitted={() => { sent.current = true; markEnquirySubmitted(); }} />}
        </div>
      </dialog>
    </>
  );
}
