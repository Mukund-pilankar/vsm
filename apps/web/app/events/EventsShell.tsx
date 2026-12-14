import type { ReactNode } from 'react';
import { Link } from '@/components/navigation/Link';
import { Button } from '@/components/ui/Button';
import { PageHero } from '@/components/sections/PageHero';
import { academicsHero } from '@/content/academics';
import { APPLY_PATH } from '@/content/site';
import styles from './events.module.css';
import type { CmsPageData } from '@/lib/cms-content';

export const eventPages = [
  { label: 'Events', href: '/events/' },
  { label: 'Guest Speakers', href: '/list-of-speakers/' },
  { label: 'Photo Gallery', href: '/events/gallery/' },
  { label: 'Achievements', href: '/events/achievements/' },
  { label: 'Speaker Bytes', href: '/videos-of-speakers/' },
  { label: '1st Year Student Bytes', href: '/events/student-bytes/' },
  { label: 'VSM Corporate Warriors', href: '/events/vsm-warriors/' },
];

/** Pages added after the link lists already saved in the CMS: added to a saved list that lacks them. */
const NEWER_PAGES = ['1st Year Student Bytes', 'VSM Corporate Warriors'];

const sameHref = (a: string, b: string) => a.replace(/\/$/, '') === b.replace(/\/$/, '');

export function EventsShell({ title, active, children, cms }: { title: string; active: string; children: ReactNode; cms?: CmsPageData | null }) {
  const heroMaster = cms?.masters.hero as { items?: (Record<string, unknown>)[] } | undefined;
  const slide = { ...academicsHero, ...(heroMaster?.items?.[0] ?? {}), title, subtitle: "Navigating Today's Business World with Tomorrow's Leaders" };
  const navSection = cms?.sections['page-nav'] as { links?: unknown } | undefined;
  const cmsLinks = navSection?.links;
  const savedLinks = Array.isArray(cmsLinks) ? cmsLinks.filter((item): item is { label: string; href: string } => !!item && typeof item === 'object' && typeof (item as {label?: unknown}).label === 'string' && typeof (item as {href?: unknown}).href === 'string') : eventPages;
  const missing = eventPages.filter((page) => NEWER_PAGES.includes(page.label) && !savedLinks.some((link) => sameHref(link.href, page.href)));
  const pages = [...savedLinks, ...missing]
    .map((page) => {
      const knownPage = eventPages.find((item) => item.href.replace(/\/$/, '') === page.href.replace(/\/$/, ''));
      return knownPage ? { ...page, label: knownPage.label } : page;
    })
    .sort((a, b) => {
      const rank = (href: string) => {
        const index = eventPages.findIndex((item) => item.href.replace(/\/$/, '') === href.replace(/\/$/, ''));
        return index < 0 ? eventPages.length : index;
      };
      return rank(a.href) - rank(b.href);
    });
  return <>
    <PageHero size="inner" slides={heroMaster?.items ? heroMaster.items.filter(item => item.enabled !== false).map(item => ({ ...slide, ...item, title: item.title === 'List of Speakers' ? 'Guest Speakers' : item.title === 'Videos of Speakers' || item.title === 'Campus-Corporate Connect' && active === 'Speaker Bytes' ? 'Speaker Bytes' : item.title === 'Gallery' && active === 'Photo Gallery' ? 'Photo Gallery' : item.title ?? title }) as typeof slide) : [slide]} actions={<>
      <Button href={APPLY_PATH}>Apply Now</Button>
      <Button href="mailto:admissions@vsmedu.in">Enquire now</Button>
    </>} breadcrumb={[{ label: 'Home', href: '/' }, { label: 'Events', href: '/events/' }, ...(title === 'Events' ? [] : [{ label: title }])]} />
    <nav className={styles.nav} aria-label="Event pages"><ul role="list" className={`container ${styles.navList}`}>
      {pages.filter((page) => !(page.label === 'Events' && ['Photo Gallery', 'Achievements', 'Guest Speakers', 'Speaker Bytes', '1st Year Student Bytes', 'VSM Corporate Warriors'].includes(active))).map((page) => <li key={page.href}><Link href={page.href} aria-current={active === page.label ? 'page' : undefined}>{page.label}</Link></li>)}
    </ul></nav>
    <main id="main" className={styles.main}>{children}</main>
  </>;
}
