import type { Metadata } from 'next';
import Image from 'next/image';
import { eventsPages } from '@vsmedu/contracts/events';
import { EventsShell } from '../EventsShell';
import { MediaCarousel } from '@/components/sections/MediaCarousel';
import styles from '../events.module.css';
import warriors from './warriors.module.css';
import { withSeo } from '@/lib/seo';
import { cmsString, getEventsPageContent } from '@/lib/cms-content';
import { imageAlt } from '@/lib/alt';

const path = '/events/vsm-warriors/';
const metadata: Metadata = {
  title: { absolute: 'VSM Corporate Warriors | Valia School of Management' },
  description: 'VSM Corporate Warriors: the annual inter-team management championship at Valia School of Management, and the winning team.',
  alternates: { canonical: path },
};
export async function generateMetadata(): Promise<Metadata> { return withSeo(path, metadata); }

type ImageValue = { src?: string; alt?: string; width?: number; height?: number };
type Photo = ImageValue & { enabled?: boolean };
type Sections = {
  intro: { eyebrow: string; title: string; edition: string; logo: ImageValue; description: string };
  details: { title: string; rows: { label: string; detail: string }[] };
  about: { title: string; description: string };
  teams: { title: string; items: { name: string; winner: boolean }[] };
  objectives: { title: string; items: { text: string }[] };
  winners: { eyebrow: string; title: string; description: string; students: { name: string }[] };
  photos: { title: string };
};

const defaults = eventsPages['vsm-warriors'].sections as unknown as Sections;
const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
/** Saved CMS section over its default, field by field, so a section saved before a field existed still shows it. */
function section<K extends keyof Sections>(cms: Record<string, unknown> | undefined, key: K): Sections[K] {
  const saved = cms?.[key];
  return (isObject(saved) ? { ...defaults[key], ...saved } : defaults[key]) as Sections[K];
}
const list = <T,>(value: unknown, keep: (item: T) => boolean) => (Array.isArray(value) ? (value as T[]) : []).filter((item) => isObject(item) && keep(item));
const filled = (value: unknown) => typeof value === 'string' && value.replace(/<[^>]*>/g, '').trim().length > 0;
const Html = ({ html, className }: { html: string; className?: string }) => <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;

/** Random order on every visit (Fisher–Yates). */
function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

export const dynamic = 'force-dynamic';

export default async function VsmWarriorsPage() {
  const cms = await getEventsPageContent('vsm-warriors');
  const sections = cms?.sections as Record<string, unknown> | undefined;
  const intro = section(sections, 'intro');
  const details = section(sections, 'details');
  const about = section(sections, 'about');
  const teams = section(sections, 'teams');
  const objectives = section(sections, 'objectives');
  const winners = section(sections, 'winners');
  const photos = section(sections, 'photos');

  const detailRows = list<{ label: string; detail: string }>(details.rows, (row) => filled(row.label) || filled(row.detail));
  const teamItems = list<{ name: string; winner: boolean }>(teams.items, (team) => filled(team.name));
  const objectiveItems = list<{ text: string }>(objectives.items, (item) => filled(item.text));
  const students = list<{ name: string }>(winners.students, (student) => filled(student.name));
  const savedPhotos = (cms?.masters.moments as { items?: Photo[] } | undefined)?.items;
  const momentPhotos = shuffle((savedPhotos ?? (eventsPages['vsm-warriors'].masters.moments.items as Photo[])).filter((item) => item.enabled !== false && item.src));
  const title = cmsString(intro.title, 'VSM Corporate Warriors');
  // Clicking a photo opens all of them in the popup, starting at the one clicked.
  const momentImages = momentPhotos.map((photo) => ({ src: photo.src!, alt: imageAlt(photo.alt, `${title} photo`), width: photo.width || 768, height: photo.height || 432 }));
  const logo = intro.logo?.src ? intro.logo : undefined;

  return <EventsShell title={title} active="VSM Corporate Warriors" cms={cms}>
    <section className={`container ${styles.section} ${warriors.page}`}>
      <header className={warriors.banner}>
        {logo
          ? <div className={warriors.logo}><Image src={logo.src!} alt={imageAlt(logo.alt, `${title} logo`)} width={logo.width || 726} height={logo.height || 673} sizes="(max-width: 639px) 11rem, 15rem" priority /></div>
          : <div className={`${warriors.logo} ${warriors.logoText}`} aria-hidden="true"><span>VSM</span>Corporate Warriors</div>}
        <div className={warriors.bannerCopy}>
          {filled(intro.eyebrow) && <p className={warriors.eyebrow}>{intro.eyebrow}</p>}
          <h2>{title}</h2>
          {filled(intro.edition) && <p className={warriors.edition}>{intro.edition}</p>}
          {filled(intro.description) && <Html html={intro.description} className={warriors.lead} />}
        </div>
      </header>

      {detailRows.length > 0 && <div className={warriors.block}>
        {filled(details.title) && <h2 className={warriors.title}>{details.title}</h2>}
        <dl className={warriors.details}>
          {detailRows.map((row, index) => <div key={`${row.label}-${index}`}><dt>{row.label}</dt><dd>{row.detail}</dd></div>)}
        </dl>
      </div>}

      {(filled(about.description) || teamItems.length > 0) && <div className={`${warriors.block} ${warriors.aboutGrid}`}>
        <div>
          {filled(about.title) && <h2 className={warriors.title}>{about.title}</h2>}
          {filled(about.description) && <Html html={about.description} className={warriors.copy} />}
        </div>
        {teamItems.length > 0 && <aside className={warriors.teams} aria-labelledby="warriors-teams">
          <h3 id="warriors-teams">{teams.title || 'Teams'}</h3>
          <ul role="list" className={teamItems.length > 5 ? warriors.teamsScroll : undefined} {...(teamItems.length > 5 ? { tabIndex: 0, 'aria-label': `${teams.title || 'Teams'} (scrollable)` } : {})}>{teamItems.map((team, index) => <li key={`${team.name}-${index}`} className={team.winner ? warriors.winnerTeam : undefined}>
            <span className={warriors.teamMark} aria-hidden="true">{team.name.charAt(0)}</span>
            <span>Team {team.name}</span>
            {team.winner && <span className={warriors.badge}>Winner</span>}
          </li>)}</ul>
        </aside>}
      </div>}

      {objectiveItems.length > 0 && <div className={warriors.block}>
        {filled(objectives.title) && <h2 className={warriors.title}>{objectives.title}</h2>}
        <ol className={warriors.objectives}>
          {objectiveItems.map((item, index) => <li key={index}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><p>{item.text}</p></li>)}
        </ol>
      </div>}

    </section>

    {students.length > 0 && <section id="events-list" className={`container ${styles.section}`}>
      <header className={`${styles.heading} ${warriors.winnersHeading}`}>
        {filled(winners.eyebrow) && <p className={warriors.eyebrowDark}>{winners.eyebrow}</p>}
        <h2>{winners.title || 'Winners'}</h2>
        {filled(winners.description) && <Html html={winners.description} />}
      </header>
      <ol className={warriors.students}>
        {students.map((student, index) => <li key={`${student.name}-${index}`}>
          <span className={warriors.studentNo} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <span className={warriors.studentName}>{student.name}</span>
        </li>)}
      </ol>
    </section>}

    {momentPhotos.length > 0 && <div className={warriors.moments}>
      <MediaCarousel
        id="warriors-photos"
        title={photos.title || 'Moments from the Championship'}
        items={momentImages.map((image, index) => ({ image, title: photos.title || 'Moments from the Championship', galleryImages: momentImages, galleryIndex: index }))}
        layout="life"
        background="cream"
        galleryPopup
      />
    </div>}
  </EventsShell>;
}
