import { NextResponse } from 'next/server';
import { aboutPages } from '@vsmedu/contracts/about-pages';
import { aboutPageList } from '@/content/about';
import { getAboutPageContent } from '@/lib/cms-content';

export const dynamic = 'force-dynamic';

const PAGE = 'about-vsm-mba-pgdm-colleges-in-mumbai';

/** Menu link About Us → Board of Governance: sends visitors to the PDF uploaded in the admin (About VSM page). */
export async function GET() {
  const cms = await getAboutPageContent(PAGE);
  const section = (cms?.sections ?? aboutPages[PAGE].sections)['board-of-governance'] as { governanceHref?: string } | undefined;
  const href = section?.governanceHref?.trim();
  const safe = href && /^(\/(?!\/)|https?:\/\/)/.test(href) ? href : aboutPageList[0].href;
  // Relative Location: the browser resolves it against the address the visitor used.
  return new NextResponse(null, { status: 307, headers: { Location: safe } });
}
