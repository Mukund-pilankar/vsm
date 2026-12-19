'use client';

import { useEffect, useRef, useState } from 'react';
import { currentUtm, rememberUtm } from '@/lib/utm';
import styles from './ApplyNowWidget.module.css';

/**
 * Apply Now form of the admissions CRM (ExtraaEdge). Applications go straight to the CRM, where the
 * student continues with the remaining forms; they are not saved in our admin.
 */
export function ApplyNowWidget() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState<string>();
  const [height, setHeight] = useState<number>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // The widget reads the campaign from its own address.
    rememberUtm();
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(currentUtm() ?? {})) if (value) query.set(`utm_${key}`, value);
    setSrc(`/apply-now-form.html${query.size ? `?${query}` : ''}`);
  }, []);

  // Grow the frame with the form, so it never has its own scrollbar.
  useEffect(() => {
    if (!src) return;
    const started = Date.now();
    const timer = window.setInterval(() => {
      const form = frame.current?.contentDocument?.getElementById('ee-form-3');
      const size = form ? Math.ceil(form.getBoundingClientRect().height) : 0;
      if (size > 100) {
        setHeight(size + 16);
        setFailed(false);
      } else if (Date.now() - started > 20_000) setFailed(true);
    }, 400);
    return () => window.clearInterval(timer);
  }, [src]);

  return (
    <div className={styles.wrap}>
      {failed && <p role="alert">The application form could not be loaded. Please refresh the page, or call us using the number at the top of the page.</p>}
      {!failed && !height && <p role="status">Loading the application form…</p>}
      <iframe ref={frame} src={src} title="Apply Now form" className={styles.frame} style={{ height: height ?? 0 }} />
    </div>
  );
}
