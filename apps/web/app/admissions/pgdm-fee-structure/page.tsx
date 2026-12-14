import type { Metadata } from 'next';
import { AdmissionsPageShell, AdmissionSection } from '../AdmissionsPageShell';
import styles from '../Admissions.module.css';
import { withSeo } from '@/lib/seo';
import { getAdmissionsPageContent, cmsString, cmsParagraphs } from '@/lib/cms-content';
import { admissionsPages } from '@vsmedu/contracts/admissions';

type FeeRow = { feeName: string; oneTime: boolean; firstYear: string; secondYear: string; totalAmount: string };
type FeeTable = { title: string; descriptionHeading: string; firstYearHeading: string; secondYearHeading: string; totalHeading: string; oneTimeText: string; feeRows: FeeRow[]; note: string };
const feeDefaults = admissionsPages['pgdm-fee-structure'].sections['fee-table'] as FeeTable;

const metadata: Metadata = {
  title: 'PGDM Fees Structure 2026–28',
  description: 'PGDM program fee structure for 2026–28 at Valia School of Management.',
  alternates: { canonical: '/admissions/pgdm-fee-structure/' },
};

export async function generateMetadata(): Promise<Metadata> {
  return withSeo('/admissions/pgdm-fee-structure/', metadata);
}

export default async function FeesStructurePage() {
  const content = await getAdmissionsPageContent('pgdm-fee-structure');
  const intro = content?.sections.intro;
  const introParagraphs = cmsParagraphs(intro?.body, []);
  // Fee Structure Table: everything is edited in the admin; the defaults fill any field not saved yet.
  const saved = (content?.sections['fee-table'] ?? {}) as Partial<FeeTable>;
  const fees = { ...feeDefaults, ...Object.fromEntries(Object.entries(saved).filter(([, value]) => typeof value === 'string')) } as FeeTable;
  const feeRows = (Array.isArray(saved.feeRows) ? saved.feeRows : feeDefaults.feeRows).filter((row) => row && cmsString(row.feeName).trim());
  return <AdmissionsPageShell title="PGDM Fees Structure: Batch 2026–28" subtitle="Your Investment in World-Class Education" active="Fees Structure" content={content}>
    <AdmissionSection title={cmsString(intro?.title, 'PGDM Course Fees in Mumbai')}>
      {(introParagraphs.length ? introParagraphs : ['Discover the value of a transformative education at Valia School of Management. Our PGDM fee structure is designed to be clear and inclusive, ensuring that students from diverse backgrounds can plan their educational journey with confidence. At VSM, we believe in transparency and affordability, providing you with a detailed breakdown of costs for our PGDM and PGDM Dual Specialization programs.', 'Explore our detailed PGDM fee structure below, tailored for both Indian Nationals and International Students:']).map((paragraph, index) => <p key={index} className={index === 0 ? styles.lead : undefined}>{paragraph}</p>)}
    </AdmissionSection>
    {feeRows.length > 0 && <AdmissionSection id="fee-structure" className={styles.feeTableSection} title={fees.title || 'Fee Structure'}>
      <div className={styles.tableScroll} tabIndex={0} role="region" aria-label={fees.title || 'Fee Structure'}><table className={`${styles.table} ${styles.feeTable}`}>
        <caption className="visually-hidden">{fees.title || 'Fee Structure'}</caption>
        <thead><tr>
          <th scope="col">{fees.descriptionHeading}</th>
          <th scope="col">{fees.firstYearHeading}</th>
          <th scope="col">{fees.secondYearHeading}</th>
          <th scope="col">{fees.totalHeading}</th>
        </tr></thead>
        <tbody>{feeRows.map((row, index) => <tr key={`${row.feeName}-${index}`}>
          <th scope="row">{row.feeName}</th>
          {row.oneTime
            ? <td colSpan={2} className={styles.feeOneTime}>{fees.oneTimeText || 'One Time'}</td>
            : <><td>{cmsString(row.firstYear) || '–'}</td><td>{cmsString(row.secondYear) || '–'}</td></>}
          <td className={styles.feeTotal}>{cmsString(row.totalAmount) || '–'}</td>
        </tr>)}</tbody>
      </table></div>
      {fees.note.trim() && <p className={styles.feeNote}>{fees.note}</p>}
    </AdmissionSection>}
  </AdmissionsPageShell>;
}
