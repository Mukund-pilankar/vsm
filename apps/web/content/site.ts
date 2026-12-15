export type NavLink = { label: string; href: string; newTab?: boolean };
/** `menuOnly`: a main menu item with no page of its own; clicking it only opens its dropdown. */
export type NavItem = NavLink & { children?: NavItem[]; menuOnly?: boolean };

export const ACADEMICS_PGDM_PATH = '/our-academics/aicte-pgdm-courses-in-mumbai/';
/** Redirects to the Mandatory Disclosure PDF uploaded in the admin (AICTE page editor). */
export const MANDATORY_DISCLOSURE_PATH = '/our-academics/mandatory-disclosure/';
/** Redirects to the Board of Governance PDF uploaded in the admin (About VSM page editor). */
export const BOARD_OF_GOVERNANCE_PATH = '/about-us/board-of-governance/';
export const APPLY_PATH = '/admissions/application-form/';
export const ENQUIRY_ANCHOR = '#enquire-now';

export const contact = {
  phones: [
    { label: '+91 730 434 3478', href: 'tel:+917304343478' },
    { label: '+91 730 434 3460', href: 'tel:+917304343460' },
  ],
  phonesShort: '73043 43478 | 73043 43460',
  email: 'info@vsmedu.in',
  addressTitle: 'Valia School of Management',
  address:
    '5th Floor, Valia College Building, Cosmopolitan Education Society Road, Andheri & D. N. Nagar Metro Station, Andheri (West), Mumbai – 400 053.',
  openTime: ['Monday – Saturday:', '10:00 AM – 06:00 PM'],
};

export type SocialKey = 'facebook' | 'x' | 'instagram' | 'linkedin' | 'pinterest' | 'youtube';

export const specialisationLinks: NavLink[] = [
  { label: 'Finance', href: '/our-academics/in-demand-specialisations/financial-management-specialisation/' },
  { label: 'Human Resources', href: '/our-academics/in-demand-specialisations/mba-pgdm-in-human-resources-mumbai/' },
  { label: 'Marketing', href: '/our-academics/in-demand-specialisations/mba-in-marketing-mumbai/' },
  { label: 'Business Analytics', href: '/our-academics/in-demand-specialisations/pgdm-in-business-analytics-mumbai/' },
  {
    label: 'Operations & Supply Chain Management',
    href: '/our-academics/in-demand-specialisations/operations-and-supply-chain-management-specialisation/',
  },
];

export const aboutLinks: NavLink[] = [
  { label: 'About VSM', href: '/about-us/about-vsm-mba-pgdm-colleges-in-mumbai/' },
  { label: 'Our Philosophy', href: '/about-us/our-philosophy/' },
  { label: 'Academic Advisory Board', href: '/about-us/academic-advisory-board/' },
  { label: 'Trustees’ Message', href: '/about-us/trustee-message/' },
  { label: 'Vice Chairman Message', href: '/about-us/vice-chairman-message/' },
  { label: 'Director Message', href: '/about-us/director-message/' },
  { label: 'Affiliation & Industry Leadership', href: '/about-us/affiliation-industry-leadership/' },
  { label: 'Infrastructure', href: '/about-us/infrastructure/' },
  { label: 'Student Residence', href: '/about-us/student-residence/' },
  { label: 'Board of Governance', href: BOARD_OF_GOVERNANCE_PATH, newTab: true },
];

export const careerAndBlogLinks: NavLink[] = [
  { label: 'Career', href: '/career/' },
  { label: 'Blogs', href: '/blogs/' },
];

export const mainNav: NavItem[] = [
  { label: 'About Us', href: '/about-us/about-vsm-mba-pgdm-colleges-in-mumbai/', children: [...aboutLinks] },
  {
    label: 'Academics',
    href: ACADEMICS_PGDM_PATH,
    children: [
      {
        label: 'AICTE-PGDM Programme',
        href: ACADEMICS_PGDM_PATH,
        children: [
          { label: 'AICTE-PGDM', href: ACADEMICS_PGDM_PATH },
          { label: 'Mandatory Disclosure', href: MANDATORY_DISCLOSURE_PATH, newTab: true },
        ],
      },
      { label: 'AIMA-PGDM', href: '/our-academics/aima-pgdm/' },
      {
        label: 'Specialisations',
        href: specialisationLinks[0]!.href,
        children: specialisationLinks.map((link) => ({ label: link.label, href: link.href })),
      },
      { label: 'Faculty', href: '/faculty/' },
      {
        label: 'Committee & Awareness',
        href: '/eoa-report/',
        children: [
          { label: 'EOA Report', href: '/eoa-report/' },
          { label: 'Committee', href: '/committee/' },
          { label: 'Anti-Ragging Policy', href: '/anti-ragging-policy/' },
        ],
      },
    ],
  },
  {
    label: 'Admissions',
    href: '/admissions/mba-pgdm-admissions-process/',
    children: [
      { label: 'Admissions Process', href: '/admissions/mba-pgdm-admissions-process/' },
      { label: 'Fees Structure', href: '/admissions/pgdm-fee-structure/' },
      { label: 'Application Form', href: APPLY_PATH },
      { label: 'Refund Policy', href: '/admissions/refund-policy/' },
    ],
  },
  {
    label: 'Placements',
    href: '/placements/',
    children: [
      { label: 'Our Recruiters', href: '/placements/our-recruiters/' },
      { label: 'Placement Records', href: '/placements/placement-records/' },
      { label: 'For Recruiters', href: '/connect-with-us/' },
    ],
  },
  {
    label: 'Events',
    href: '/events/',
    menuOnly: true,
    children: [
      { label: 'Guest Speakers', href: '/list-of-speakers/' },
      { label: 'Photo Gallery', href: '/events/gallery/' },
      { label: 'Achievements', href: '/events/achievements/' },
      { label: 'Speaker Bytes', href: '/videos-of-speakers/' },
      { label: '1st Year Student Bytes', href: '/events/student-bytes/' },
      { label: 'VSM Corporate Warriors', href: '/events/vsm-warriors/' },
    ],
  },
  { label: 'Contact', href: '/contact-us/' },
];

/** Secondary links shown only in the mobile / hamburger drawer. */
export const drawerNav: NavLink[] = [];

export const footer = {
  about:
    'VSM stands not just as an educational institute but as a catalyst for future-ready leaders poised to make a meaningful impact in the business world.',
  bottomLinks: [
    { label: 'Academics', href: ACADEMICS_PGDM_PATH },
    { label: 'Admissions Process', href: '/admissions/mba-pgdm-admissions-process/' },
    { label: 'Application Form', href: APPLY_PATH },
    { label: 'Pay Online', href: 'https://fees.easebuzz.in/cf/vsmedu-online' },
    { label: 'Students Residence', href: '/about-us/student-residence/' },
    { label: 'Testimonials', href: '/#testimonials' },
  ] satisfies NavLink[],
  copyright:
    'Copyright © 2026 | Cosmopolitan Education Society’s Valia School of Management',
};
