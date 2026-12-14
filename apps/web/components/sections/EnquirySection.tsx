'use client';

import { useEffect, useState } from 'react';
import { homeDefaults, type HomeContent } from '@vsmedu/contracts/home';
import type { FooterSocialLink } from '@vsmedu/contracts/footer';
import { Icon } from '@/components/ui/Icon';
import { icons } from '@/components/ui/icons';
import { PhoneList } from '@/components/ui/PhoneList';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { EnquiryForm } from './EnquiryForm';
import styles from './EnquirySection.module.css';
import { useContactLocation } from '@/components/layout/ContactLocationProvider';
import { usePathname } from 'next/navigation';
import { BROCHURE_LOCKED_NOTE, goToEnquiryForm, markEnquirySubmitted, openBrochure, setCommonBrochure, useEnquirySubmitted } from '@/lib/brochure';

const RECRUITER_PATH = /^\/connect-with-us\/?$/;

/** True when a CMS page path (with or without the site address or slashes) names the current page. */
function samePath(path: string, current: string) {
  const clean = (value: string) => value.trim().replace(/^https?:\/\/[^/]+/i, '').replace(/[?#].*$/, '').replace(/^\/+|\/+$/g, '').toLowerCase();
  return clean(path) === clean(current);
}

/** tel: value for a phone label; 10-digit Indian numbers get +91. */
function dial(phone: string) {
  const digits = phone.replace(/[^+\d]/g, '');
  return digits.length === 10 ? `+91${digits}` : digits;
}

export function EnquirySection({ socials = [] }: { socials?: FooterSocialLink[] }) {
  const contactLocation = useContactLocation();
  const branch = contactLocation.isContactPage ? contactLocation.selectedLocation : null;
  const branchPhones = branch?.phones.length ? branch.phones : null;
  const branchHours = branch?.hours.trim() ? branch.hours.trim() : '';
  const [content, setContent] = useState<HomeContent['enquiry']>(homeDefaults.enquiry);
  // For Recruiters page only: the "Kindly call, urgent" checkbox, with its text from the CMS.
  const pathname = usePathname() ?? '';
  const isRecruiterPage = RECRUITER_PATH.test(pathname);
  const [urgentLabel, setUrgentLabel] = useState('Kindly call, urgent');
  // Download Brochure unlocks once the visitor has submitted the Enquire Now form (this tab's session).
  const submitted = useEnquirySubmitted();
  useEffect(() => setCommonBrochure(content.brochureHref), [content.brochureHref]);
  useEffect(() => {
    if (!isRecruiterPage) return;
    const controller = new AbortController();
    fetch('/api/v1/public/placements/connect-with-us', { cache: 'no-store', signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((result) => {
        const label = result?.data?.sections?.['recruiter-contact']?.urgentLabel;
        if (typeof label === 'string') setUrgentLabel(label.trim());
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [isRecruiterPage]);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/v1/public/settings/global', { cache: 'no-store', signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Global settings unavailable');
        return response.json();
      })
      .then((result) => {
        if (result?.data?.enquiry) {
          setContent(result.data.enquiry);
        }
      })
      .catch(() => {
        // Fallback to home API or defaults
        fetch('/api/v1/public/home', { cache: 'no-store', signal: controller.signal })
          .then((r) => (r.ok ? r.json() : null))
          .then((homeResult) => {
            if (homeResult?.data?.sections?.enquiry) {
              setContent(homeResult.data.sections.enquiry);
            }
          })
          .catch(() => undefined);
      });

    return () => controller.abort();
  }, []);

  // Department contacts (For Recruiters, For Admissions, …) from the global Enquire Now settings.
  const departments = (content.departmentContacts ?? [])
    .filter((item) => !item.pagePath?.trim() || samePath(item.pagePath, pathname))
    .map((item) => ({ label: item.label?.trim() ?? '', person: item.person?.trim() ?? '', phone: item.phone?.trim() ?? '', email: item.email?.trim() ?? '' }))
    .filter((item) => item.label && (item.person || item.phone || item.email));

  return (
    <section id="enquire-now" className={styles.section} aria-labelledby="enquire-title">
      <div className={`container ${styles.grid}`}>
        <div>
          {!isRecruiterPage && content.eyebrow?.trim() && (
            <button
              type="button"
              className={`${styles.brochureButton} ${submitted ? '' : styles.brochureLocked}`}
              aria-disabled={!submitted}
              data-note={submitted ? undefined : BROCHURE_LOCKED_NOTE}
              onClick={() => { if (!openBrochure()) goToEnquiryForm(); }}
            >
              {content.eyebrow}
              <Icon src={icons.download} size="1.1em" />
              {!submitted && <span className="visually-hidden"> ({BROCHURE_LOCKED_NOTE})</span>}
            </button>
          )}
          <SectionHeading id="enquire-title" eyebrow={isRecruiterPage ? content.eyebrow : undefined} title={content.title} />
          <div className={styles.form}>
            <EnquiryForm
              recruiter={isRecruiterPage}
              urgentLabel={isRecruiterPage && urgentLabel ? urgentLabel : undefined}
              consentText={content.consentText}
              onSubmitted={() => { if (!isRecruiterPage) markEnquirySubmitted(); }}
            />
          </div>
        </div>

        <aside className={styles.card} aria-label="Contact details">
          <div>
            <h3 className={styles.label}>{content.addressLabel}</h3>
            <address className={styles.value}>
              {contactLocation.isContactPage ? contactLocation.selectedLocation.label : content.addressTitle}
              {(contactLocation.isContactPage ? contactLocation.selectedLocation.address : content.address) && <>
                <br />
                {contactLocation.isContactPage ? contactLocation.selectedLocation.address : content.address}
              </>}
            </address>
          </div>
          <div>
            <h3 className={styles.label}>{content.contactLabel}</h3>
            <p className={styles.value}>
              {branchPhones ? (
                branchPhones.map((phone, index) => (
                  <span key={`${phone.href}-${index}`}>
                    {index > 0 && ' | '}
                    <a href={phone.href}>{phone.label}</a>
                  </span>
                ))
              ) : content.phones && content.phones.length > 0 ? (
                content.phones.map((phone, index) => (
                  <span key={`${phone.href}-${index}`}>
                    {index > 0 && ' | '}
                    <a href={phone.href}>{phone.label}</a>
                  </span>
                ))
              ) : (
                <PhoneList />
              )}
            </p>
          </div>
          {departments.map((item, index) => (
            <div key={`${item.label}-${index}`}>
              <h3 className={styles.label}>{item.label}</h3>
              <p className={styles.value}>
                {item.person && <span className={styles.line}>{item.person}</span>}
                {item.phone && <span className={styles.line}><a href={`tel:${dial(item.phone)}`}>{item.phone}</a></span>}
                {item.email && <span className={styles.line}><a href={`mailto:${item.email}`}>{item.email}</a></span>}
              </p>
            </div>
          ))}
          <div>
            <h3 className={styles.label}>{content.openTimeLabel}</h3>
            <p className={styles.value}>
              {branchHours ? branchHours : content.openTime.map((line, index) => (
                <span key={index}>
                  {index > 0 && <br />}
                  {line}
                </span>
              ))}
            </p>
          </div>
          <div>
            <h3 className={styles.label}>{content.socialLabel}</h3>
            <ul className={styles.socials} role="list">
              {socials.filter((social) => social.href?.trim() && social.key in icons.social).map((social) => (
                <li key={social.key}>
                  <a href={social.href!.trim()} target="_blank" rel="noopener noreferrer" aria-label={social.label} className={styles.social}>
                    <Icon src={icons.social[social.key as keyof typeof icons.social]} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
}
