// Turns links to the old WordPress site (https://vsmedu.com/...) into paths on this website.
// - uploads keep their path: the files are in apps/web/public/wp-content/
// - blog posts moved from /<slug>/ to /blogs/<slug>/
// - pages keep their path, except the ones listed in oldSitePages
// Stored content is not changed; this runs when public content is read.

/** Old addresses whose page has a different address on this website. */
export const oldSitePages: Record<string, string> = {
  '/in-demand-specialisations/pgdm-in-business-analytics-mumbai': '/our-academics/in-demand-specialisations/pgdm-in-business-analytics-mumbai/',
  '/in-demand-specialisations/mba-in-marketing-mumbai': '/our-academics/in-demand-specialisations/mba-in-marketing-mumbai/',
  '/in-demand-specialisations/oper': '/our-academics/in-demand-specialisations/operations-and-supply-chain-management-specialisation/',
  '/our-academics/post-graduate-diploma-in-management-institute-in-mumbai': '/our-academics/aicte-pgdm-courses-in-mumbai/',
  '/top-10-pgdm-colleges-in-mumbai': '/blogs/top-pgdm-colleges-in-mumbai/',
  '/explore-top-pgdm-courses-in-mumbai': '/blogs/pgdm-course-in-mumbai/',
};

/**
 * Old addresses that have no page of their own on this website, and the closest page. Used for
 * redirects only. `:slug` matches one path segment.
 */
export const oldSiteRedirects: Record<string, string> = {
  '/admission-2024-25': '/admissions/mba-pgdm-admissions-process/',
  '/admissions': '/admissions/mba-pgdm-admissions-process/',
  '/events': '/events/gallery/',
  '/life-at-vsm': '/events/gallery/',
  '/our-academics': '/our-academics/aicte-pgdm-courses-in-mumbai/',
  '/our-academics/in-demand-specialisations': '/our-academics/aicte-pgdm-courses-in-mumbai/',
  '/our-academics/pgdm-dual-specialisation': '/our-academics/aicte-pgdm-courses-in-mumbai/',
  '/pgdm-2019-21-batch': '/placements/placement-records/',
  '/pgdm-2020-22-batch': '/placements/placement-records/',
  '/post-graduate-diploma-in-management': '/our-academics/aicte-pgdm-courses-in-mumbai/',
  '/testimonials': '/#testimonials',
  '/testimonials/:slug': '/#testimonials',
  '/thank-you': '/',
  '/faculty/:slug': '/faculty/',
  '/blogs/page/:slug': '/blogs/',
  '/category/:slug': '/blogs/',
  '/feed': '/blogs/',
};

/** Posts of the old blog, which were at /<slug>/ and are now at /blogs/<slug>/. Used for permanent redirects. */
export const oldBlogSlugs = [
  '10-real-life-skills-students-needs',
  'ai-tools-for-students',
  'best-institute-for-mba-in-mumbai',
  'best-pgdm-college-in-mumbai-low-fees-placements',
  'best-pgdm-courses-valia-school-of-management',
  'beyond-social-media-what-the-future-of-digital-marketing-really-looks-like',
  'business-analytics-vs-data-science-what-should-mba-students-choose-in-2025',
  'cat-exam-syllabus-2025-exam-pattern-eligibility-criteria-registration-exam-dates-preparation-tips-for-future-mbas',
  'difference-between-mba-pgdm-mms',
  'entrance-exam-for-mba-in-maharashtra',
  'from-data-to-decisions-understanding-the-career-path-in-business-analytics',
  'high-paid-jobs-after-doing-mba-in-finance',
  'high-paying-jobs-after-mba-in-india',
  'how-do-i-get-admission-to-the-right-college-for-an-mba-pgdm-program-admission-in-mumbai-pgdm-admission-2025',
  'how-to-choose-the-right-pgdm-mba-institute-in-india',
  'how-valia-school-of-management-helps-you-become-a-job-ready-professional',
  'hr-in-the-age-of-ai-how-technology-changes-people-management',
  'industry-academia-interface',
  'jobs-after-pgdm-in-marketing',
  'mba-colleges-in-mumbai-providing-high-placements-apply-now',
  'mba-eligibility-in-india',
  'mba-finance-vs-marketing',
  'mba-full-form',
  'mba-in-finance-colleges-in-mumbai',
  'mba-in-marketing-and-finance',
  'mba-in-marketing-colleges-in-mumbai',
  'mba-in-mumbai',
  'mba-salary-in-india',
  'mba-specializations-in-india',
  'mba-vs-pgdm-in-india',
  'mht-cet-2025-valia-school-of-management',
  'mht-cet-exam-guide',
  'missed-mba-cet-cat-mba-pgdm-admission',
  'pgdm-course-in-mumbai',
  'pgdm-different-from-other-b-schools-in-mumbai',
  'pgdm-from-valia-school-of-management',
  'pgdm-in-data-analytics-course-fees-placement',
  'pgdm-in-mumbai',
  'pgdm-in-operations-management-course-details',
  'pgdm-jobs-salary-scope-and-opportunities',
  'pgdm-mba-fees-india',
  'pgdm-operations-supply-chain-management-jobs-scope',
  'pgpm-vs-pgdm',
  'post-graduate-diploma-in-human-resource-management',
  'role-of-ai-in-a-pgdm-course-future-of-management-education',
  'scope-of-pgdm-future-benefits-career-opportunities',
  'skills-for-mba-pgdm-students',
  'time-management-for-students',
  'top-10-mba-colleges-in-mumbai-with-low-fees',
  'top-b-schools-in-mumbai',
  'top-courses-after-bba',
  'top-finance-skills',
  'top-management-colleges-in-mumbai',
  'top-mba-colleges-hr-mumbai-valia-school-management',
  'top-mba-colleges-in-maharashtra',
  'top-pgdm-colleges-in-mumbai',
  'valia-school-of-management-vsm-pgdm-2025-fees-placements-admission-process-roi-mumbai',
  'what-is-the-difference-between-mba-and-pgdm',
  'why-choose-vsm-pgdm-over-mba',
  'why-pgdm-is-better-than-mba',
  'why-valia-school-of-management-mumbai-is-the-perfect-destination-for-pgdm-students',
];

/** First-level pages of this website. Any other first-level address on the old site was a blog post. */
const sitePages = new Set(['about-us', 'admissions', 'anti-ragging-policy', 'blogs', 'career', 'committee', 'connect-with-us', 'contact-us', 'eoa-report', 'events', 'faculty', 'gallery', 'list-of-speakers', 'our-academics', 'placements', 'privacy-policy', 'terms-and-conditions', 'videos-of-speakers']);

const OLD_SITE = /^https?:\/\/(?:www\.)?vsmedu\.com(?=[/?#]|$)/i;
/** Addresses that must stay absolute (canonical links and social sharing images). */
const ABSOLUTE_KEYS = /canonical|^og|websiteUrl|siteUrl/i;

/** The path on this website for an old-site address; any other address is returned unchanged. */
export function localizeOldSiteUrl(url: string): string {
  if (!OLD_SITE.test(url)) return url;
  const rest = url.replace(OLD_SITE, '');
  const suffixAt = rest.search(/[?#]/);
  const path = suffixAt < 0 ? rest : rest.slice(0, suffixAt);
  const suffix = suffixAt < 0 ? '' : rest.slice(suffixAt);
  if (path.startsWith('/wp-content/')) return path + suffix;
  const key = path.replace(/\/+$/, '').toLowerCase();
  if (!key) return `/${suffix}`;
  const moved = oldSitePages[key];
  if (moved) return moved + suffix;
  const slug = key.slice(1);
  if (/^[^/.]+$/.test(slug) && !sitePages.has(slug)) return `/blogs/${slug}/${suffix}`;
  return path + suffix;
}

/** Localizes a plain address, or every href/src inside an HTML string. Visible text is left alone. */
export function localizeOldSiteText(value: string): string {
  if (!value.includes('vsmedu.com')) return value;
  const trimmed = value.trim();
  if (OLD_SITE.test(trimmed) && !/[\s<>]/.test(trimmed)) return localizeOldSiteUrl(trimmed);
  return value.replace(/(\b(?:href|src|poster)\s*=\s*)(["'])(.*?)\2/gi, (match, name: string, quote: string, url: string) => {
    const next = localizeOldSiteUrl(url.trim());
    return next === url.trim() ? match : `${name}${quote}${next}${quote}`;
  });
}

/** Localizes every string inside a JSON-like value. */
export function localizeOldSiteContent<T>(value: T): T {
  if (typeof value === 'string') return localizeOldSiteText(value) as T;
  if (Array.isArray(value)) return value.map(localizeOldSiteContent) as T;
  if (value && typeof value === 'object' && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, ABSOLUTE_KEYS.test(key) ? item : localizeOldSiteContent(item)])) as T;
  }
  return value;
}
