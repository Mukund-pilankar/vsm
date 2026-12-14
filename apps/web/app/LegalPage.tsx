import type { Metadata } from 'next';
import { aboutPages } from '@vsmedu/contracts/about-pages';
import { CmsHtml } from './about-us/AboutComponents';
import { DisclosurePageShell } from './DisclosurePageShell';
import { cmsString, getAboutPageContent } from '@/lib/cms-content';
import { withSeo } from '@/lib/seo';
import styles from './disclosure.module.css';

export type LegalSlug = 'privacy-policy' | 'terms-and-conditions';
type LegalContent = { title?: string; lastUpdated?: string; body?: string };

/** SEO for a footer legal page, editable under Website Pages → Legal Pages. */
export async function legalPageMetadata(slug: LegalSlug): Promise<Metadata> {
  const { path } = aboutPages[slug];
  const seo = (await getAboutPageContent(slug))?.sections.seo;
  return withSeo(path, {
    ...(cmsString(seo?.metaTitle) ? { title: { absolute: cmsString(seo?.metaTitle) } } : {}),
    ...(cmsString(seo?.metaDescription) ? { description: cmsString(seo?.metaDescription) } : {}),
    alternates: { canonical: path },
  });
}

/** Privacy Policy / Terms & Conditions: CMS banner plus one rich-text section, falling back to the defaults. */
export async function LegalPage({ slug }: { slug: LegalSlug }) {
  const cms = await getAboutPageContent(slug);
  const defaults = aboutPages[slug].sections.content as LegalContent;
  const saved = (cms?.sections.content ?? {}) as LegalContent;
  const title = cmsString(saved.title, defaults.title ?? '');
  const lastUpdated = cmsString(saved.lastUpdated, defaults.lastUpdated ?? '');
  const body = cmsString(saved.body, defaults.body ?? '');
  return <DisclosurePageShell slug={slug}>
    <section className={`${styles.section} ${styles.legal}`}>
      {title && <h2 className={styles.heading}>{title}</h2>}
      {lastUpdated && <p className={styles.updated}>{lastUpdated}</p>}
      {body && <CmsHtml html={body} className={styles.copy} />}
    </section>
  </DisclosurePageShell>;
}
