'use client';

import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { icons } from '@/components/ui/icons';
import { enquiryCities } from '@/content/shared';
import { submitEnquiry } from '@/lib/api';
import { currentUtm } from '@/lib/utm';
import { CRM_STATES, POPUP_ENQUIRY_SOURCE } from '@vsmedu/contracts/crm';
import styles from './EnquiryForm.module.css';

type Status = { type: 'idle' } | { type: 'sending' } | { type: 'success' } | { type: 'error'; message: string };
type Errors = Partial<Record<'name' | 'phone' | 'email' | 'organization' | 'designation' | 'message' | 'state' | 'city' | 'captcha' | 'consent', string>>;

const CAPTCHA_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
const makeCaptcha = () => Array.from({ length: 4 }, () => CAPTCHA_CHARS[Math.floor(Math.random() * CAPTCHA_CHARS.length)]).join('');

function validate(data: FormData, captcha: string): Errors {
  const errors: Errors = {};
  const value = (key: string) => String(data.get(key) ?? '').trim();
  if (value('name').length < 2) errors.name = 'Enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value('email'))) errors.email = 'Enter a valid email address.';
  if (!/^\+?[\d\s-]{7,20}$/.test(value('phone'))) errors.phone = 'Enter a valid phone number.';
  if (data.has('organization') && value('organization').length < 2) errors.organization = 'Enter your organization.';
  if (data.has('designation') && value('designation').length < 2) errors.designation = 'Enter your designation.';
  if (data.has('state') && !value('state')) errors.state = 'Select your state.';
  if (data.has('message') && value('message').length < 5) errors.message = 'Please add a short message.';
  if (value('city').length < 2) errors.city = 'Enter your city.';
  if (value('captcha') !== captcha) errors.captcha = 'The text does not match the image.';
  if (!data.get('consent')) errors.consent = 'Please accept to continue.';
  return errors;
}

const DEFAULT_CONSENT = 'I agree to receive information regarding my submitted application by signing up with Valia School of Management via Email, SMS and WhatsApp.*';

/**
 * `recruiter` adds Organization and Designation (For Recruiters page only).
 * The `popup` variant asks for the state and city instead of a message.
 */
export function EnquiryForm({ consentText, recruiter = false, variant = 'section', onSubmitted }: { consentText?: string; recruiter?: boolean; variant?: 'section' | 'popup'; onSubmitted?: () => void } = {}) {
  const popup = variant === 'popup';
  const formId = useId();
  const [status, setStatus] = useState<Status>({ type: 'idle' });
  const [errors, setErrors] = useState<Errors>({});
  const [captcha, setCaptcha] = useState('');

  const refreshCaptcha = useCallback(() => setCaptcha(makeCaptcha()), []);
  // Generated after mount so server and client markup match.
  useEffect(refreshCaptcha, [refreshCaptcha]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    // A select on its "Select…" option is left out of FormData; validate() needs to see it.
    if (popup && !data.has('state')) data.set('state', '');
    const nextErrors = validate(data, captcha);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }

    setStatus({ type: 'sending' });
    const result = await submitEnquiry({
      name: String(data.get('name')).trim(),
      email: String(data.get('email')).trim(),
      phone: String(data.get('phone')).trim(),
      ...(recruiter ? { organization: String(data.get('organization')).trim(), designation: String(data.get('designation')).trim() } : {}),
      ...(popup ? { state: String(data.get('state')) } : { message: String(data.get('message')).trim() }),
      city: String(data.get('city')).trim(),
      consent: true,
      source: recruiter ? 'recruitment-enquiry' : popup ? POPUP_ENQUIRY_SOURCE : 'website-enquire-now',
      utm: currentUtm(),
    });
    if ('message' in result) {
      setStatus({ type: 'error', message: result.message });
    } else {
      form.reset();
      refreshCaptcha();
      setStatus({ type: 'success' });
      onSubmitted?.();
    }
  }

  const field = (name: keyof Errors) => ({
    id: `${formId}-${name}`,
    name,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `${formId}-${name}-error` : undefined,
  });
  const error = (name: keyof Errors) =>
    errors[name] ? (
      <span id={`${formId}-${name}-error`} className={styles.error}>
        {errors[name]}
      </span>
    ) : null;

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <div className={styles.grid}>
        <div className={styles.field}>
          <label htmlFor={`${formId}-name`} className="visually-hidden">Name</label>
          <input {...field('name')} className={styles.input} placeholder="Name*" autoComplete="name" required />
          {error('name')}
        </div>
        <div className={styles.field}>
          <label htmlFor={`${formId}-phone`} className="visually-hidden">Phone Number</label>
          <input {...field('phone')} type="tel" className={styles.input} placeholder="Phone Number*" autoComplete="tel" required />
          {error('phone')}
        </div>
        <div className={styles.field}>
          <label htmlFor={`${formId}-email`} className="visually-hidden">
            Email
          </label>
          <input {...field('email')} type="email" className={styles.input} placeholder="Email*" autoComplete="email" required />
          {error('email')}
        </div>
        {recruiter && <>
        <div className={styles.field}>
          <label htmlFor={`${formId}-organization`} className="visually-hidden">Organization</label>
          <input {...field('organization')} className={styles.input} placeholder="Organization*" autoComplete="organization" required />
          {error('organization')}
        </div>
        <div className={styles.field}>
          <label htmlFor={`${formId}-designation`} className="visually-hidden">Designation</label>
          <input {...field('designation')} className={styles.input} placeholder="Designation*" autoComplete="organization-title" required />
          {error('designation')}
        </div>
        </>}
        {popup && <div className={styles.field}>
          <label htmlFor={`${formId}-state`} className="visually-hidden">State</label>
          <select {...field('state')} className={`${styles.input} ${styles.select}`} defaultValue="" required>
            <option value="" disabled>Select State*</option>
            {CRM_STATES.map((state) => <option key={state} value={state}>{state}</option>)}
          </select>
          {error('state')}
        </div>}
        <div className={styles.field}>
          <label htmlFor={`${formId}-city`} className="visually-hidden">City</label>
          {popup ? <input {...field('city')} className={styles.input} placeholder="City*" autoComplete="address-level2" maxLength={120} required /> : <select {...field('city')} className={`${styles.input} ${styles.select}`} defaultValue="" required>
            <option value="" disabled>Select City*</option>
            {enquiryCities.map((city) => <option key={city} value={city}>{city}</option>)}
          </select>}
          {error('city')}
        </div>
          {!popup && <div className={`${styles.field} ${styles.full}`}>
            <label htmlFor={`${formId}-message`} className="visually-hidden">Message</label>
            <textarea {...field('message')} className={`${styles.input} ${styles.message}`} placeholder="Message*" rows={4} required />
            {error('message')}
          </div>}
        <div className={styles.field}>
          <div className={`${styles.input} ${styles.captchaBox}`}>
            <span className={styles.captchaText} aria-label={`Verification text: ${captcha.split('').join(' ')}`} role="img">
              {captcha}
            </span>
            <button type="button" className={styles.refresh} onClick={refreshCaptcha} aria-label="Show a new verification text">
              <Icon src={icons.refresh} size="100%" />
            </button>
          </div>
        </div>
        <div className={styles.field}>
          <label htmlFor={`${formId}-captcha`} className="visually-hidden">
            Enter the verification text
          </label>
          <input {...field('captcha')} className={styles.input} placeholder="Enter Text" autoComplete="off" required />
          {error('captcha')}
        </div>
      </div>

      <div className={styles.consent}>
        <input {...field('consent')} type="checkbox" className={styles.checkbox} value="yes" required />
        <label htmlFor={`${formId}-consent`}>
          {consentText?.trim() || DEFAULT_CONSENT}
        </label>
      </div>
      {error('consent')}

      <Button type="submit" disabled={status.type === 'sending'} className={styles.submit}>
        {status.type === 'sending' ? 'Sending…' : 'Submit'}
      </Button>

      <p className={styles.status} role="status" aria-live="polite">
        {status.type === 'success' && `Thank you! Our admissions team will contact you shortly.${recruiter ? '' : popup ? ' You can now download the brochure using the Download Brochure button.' : ' You can now download the brochure using the Download Brochure button above.'}`}
        {status.type === 'error' && <span className={styles.statusError}>{status.message}</span>}
      </p>

    </form>
  );
}
