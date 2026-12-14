import { Button } from '@/components/ui/Button';
import { Link } from '@/components/navigation/Link';
import { Icon } from '@/components/ui/Icon';
import { icons } from '@/components/ui/icons';
import { MailIcon } from '@/components/ui/MailIcon';
import { atAGlance } from '@/content/academics';
import { APPLY_PATH, ENQUIRY_ANCHOR } from '@/content/site';
import styles from './AtAGlance.module.css';
import { BrochureButton } from './BrochureButton';

type AtAGlanceProps = {
  title?: string;
  facts?: { label: string; value: string }[];
  applyText?: string;
  applyHref?: string;
  brochureText?: string;
  brochureHref?: string;
  contactText?: string;
  contactHref?: string;
  showActions?: boolean;
};

const filled = (text?: string) => Boolean(text?.trim());

export function AtAGlance({ title = 'At a Glance', facts = atAGlance, applyText = 'Apply Now', applyHref = APPLY_PATH, brochureText = 'Download Brochure', brochureHref = ENQUIRY_ANCHOR, contactText = 'Contact Us', contactHref = '/contact-us/', showActions = true }: AtAGlanceProps) {
  // Facts left empty in the CMS are not shown and take no space.
  const shownFacts = facts.filter((fact) => filled(fact.value) || filled(fact.label));
  const showApply = filled(applyText) && filled(applyHref);
  // A button shows whenever its text is filled in; an empty link uses the default destination.
  const showBrochure = filled(brochureText);
  const showContact = filled(contactText);
  // The page's own brochure (uploaded PDF or link); empty means the common brochure from Settings → Enquire Now.
  // It downloads only after the Enquire Now form has been submitted (see BrochureButton).
  const brochureFile = filled(brochureHref) && !brochureHref.trim().startsWith('#') ? brochureHref.trim() : '';
  const contactLink = filled(contactHref) ? contactHref.trim() : '/contact-us/';
  if (!filled(title) && !shownFacts.length && !showApply && !(showActions && (showBrochure || showContact))) return null;
  return (
    <div className={styles.sticky}>
      <section className={styles.glance} aria-labelledby={filled(title) ? 'glance-title' : undefined} aria-label={filled(title) ? undefined : 'At a Glance'}>
        {filled(title) && (
          <h2 id="glance-title" className={styles.title}>
            {title}
          </h2>
        )}
        {shownFacts.length > 0 && (
          <dl className={styles.facts}>
            {shownFacts.map((fact, index) => (
              <div key={`${fact.label}-${index}`}>
                {filled(fact.label) && <dt>{fact.label}</dt>}
                {filled(fact.value) && <dd>{fact.value}</dd>}
              </div>
            ))}
          </dl>
        )}
        {showApply && (
          <Button href={applyHref} className={styles.apply}>
            {applyText}
          </Button>
        )}
      </section>
      {showActions && (showBrochure || showContact) && (
        <ul className={styles.actions} role="list">
          {showBrochure && (
            <li>
              <BrochureButton pageBrochure={brochureFile} className={`${styles.action} ${styles.brochure}`}>
                {brochureText}
                <Icon src={icons.download} />
              </BrochureButton>
            </li>
          )}
          {showContact && (
            <li>
              <Link href={contactLink} className={styles.action}>
                {contactText}
                <MailIcon variant="dark" className={styles.mail} />
              </Link>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
