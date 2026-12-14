import type { Metadata } from 'next';
import Image from 'next/image';
import { eventsPages } from '@vsmedu/contracts/events';
import { EventsShell } from '../EventsShell';
import { EventsPagination, paginate } from '../EventsPagination';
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
type Warrior = ImageValue & { name?: string; team?: string; enabled?: boolean };
type Sections = {
  intro: { eyebrow: string; title: string; edition: string; logo: ImageValue; description: string };
  details: { title: string; rows: { label: string; detail: string }[] };
  about: { title: string; description: string };
  teams: { title: string; items: { name: string; winner: boolean }[] };
  objectives: { title: string; items: { text: string }[] };
  winners: { eyebrow: string; title: string; description: string };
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

export default async function VsmWarriorsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const cms = await getEventsPageContent('vsm-warriors');
  const sections = cms?.sections as Record<string, unknown> | undefined;
  const intro = section(sections, 'intro');
  const details = section(sections, 'details');
  const about = section(sections, 'about');
  const teams = section(sections, 'teams');
  const objectives = section(sections, 'objectives');
  const winners = section(sections, 'winners');

  const detailRows = list<{ label: string; detail: string }>(details.rows, (row) => filled(row.label) || filled(row.detail));
  const teamItems = list<{ name: string; winner: boolean }>(teams.items, (team) => filled(team.name));
  const objectiveItems = list<{ text: string }>(objectives.items, (item) => filled(item.text));
  const cards = (cms?.masters.photos as { items?: Warrior[] } | undefined)?.items?.filter((item) => item.enabled !== false && (item.src || item.name)) ?? [];
  const { page, pageCount, items: shown } = await paginate(cards, searchParams, 15);
  const title = cmsString(intro.title, 'VSM Corporate Warriors');
  const logo = intro.logo?.src ? intro.logo : undefined;

  return <EventsShell title={title} active="VSM Warriors" cms={cms}>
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

    {shown.length > 0 && <section id="events-list" className={`container ${styles.section}`}>
      <header className={`${styles.heading} ${warriors.winnersHeading}`}>
        {filled(winners.eyebrow) && <p className={warriors.eyebrowDark}>{winners.eyebrow}</p>}
        <h2>{winners.title || 'Winners'}</h2>
        {filled(winners.description) && <Html html={winners.description} />}
      </header>
      <ul className={warriors.cards}>{shown.map((card, index) => {
        const name = cmsString(card.name).trim();
        const team = cmsString(card.team).trim();
        return <li className={`${styles.card} ${warriors.card}`} key={`${card.src}-${name}-${index}`}>
          <div className={warriors.photo}>
            {card.src
              ? <Image src={card.src} alt={imageAlt(card.alt, name || 'VSM Warrior')} fill sizes="(max-width: 599px) 100vw, (max-width: 1023px) 50vw, (max-width: 1199px) 33vw, 25vw" referrerPolicy="no-referrer" />
              : <span className={warriors.initial} aria-hidden="true">{name.charAt(0) || 'V'}</span>}
          </div>
          <div className={warriors.body}>
            {name && <h3>{name}</h3>}
            {team && <p>{team}</p>}
          </div>
        </li>;
      })}</ul>
      <EventsPagination page={page} pageCount={pageCount} basePath={path} label="Winners pages" />
    </section>}
  </EventsShell>;
}
