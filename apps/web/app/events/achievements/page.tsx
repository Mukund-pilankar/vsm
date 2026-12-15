import type { Metadata } from 'next';
import Image from 'next/image';
import { EventsShell } from '../EventsShell';
import { EventsPagination, paginate } from '../EventsPagination';
import styles from '../events.module.css';
import { withSeo } from '@/lib/seo';
import { cmsString, getEventsPageContent } from '@/lib/cms-content';
import { imageAlt } from '@/lib/alt';

const metadata: Metadata = { title: { absolute: 'Achievements | Valia School of Management' }, description: 'Achievements and recognition at Valia School of Management.', alternates: { canonical: '/events/achievements/' } };
export async function generateMetadata(): Promise<Metadata> { return withSeo('/events/achievements/', metadata); }

export default async function AchievementsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const cms = await getEventsPageContent('achievements');
  const intro = cms?.sections.intro;
  const photos = (cms?.masters.photos as { items?: { src?: string; alt?: string; width?: number; height?: number; enabled?: boolean }[] } | undefined)?.items?.filter((item) => item.enabled !== false && item.src) ?? [];
  const defaults = [
    { src: '/wp-content/uploads/2026/06/r3-768x960.jpeg', alt: 'Bright Education Visionaries Awards 2025 event photograph 1' },
    { src: '/wp-content/uploads/2026/06/r2-768x960.jpeg', alt: 'Bright Education Visionaries Awards 2025 event photograph 2' },
    { src: '/wp-content/uploads/2026/06/r1.jpeg', alt: 'Bright Education Visionaries Awards 2025 event photograph 3' },
  ];
  const { page, pageCount, items: shown } = await paginate(photos.length ? photos : defaults, searchParams, 12);
  return <EventsShell title="Achievements" active="Achievements" cms={cms}><section id="events-list" className={`container ${styles.section} ${styles.achievementsSection}`}>
    <header className={styles.heading}><h2>{cmsString(intro?.title, 'Bright Education Visionaries Awards 2025')}</h2><p>{cmsString(intro?.description, 'Valia School of Management celebrates recognition for its contribution to education and management learning.')}</p></header>
    <div className={styles.cards}>{shown.map((photo, index) => <figure className={styles.card} key={`${photo.src}-${index}`}><Image className={styles.achievementImage} src={photo.src!} alt={imageAlt(photo.alt, "Achievements")} width={photo.width ?? 768} height={photo.height ?? 960} referrerPolicy="no-referrer" /></figure>)}</div>
    <EventsPagination page={page} pageCount={pageCount} basePath="/events/achievements/" label="Achievement pages" />
  </section></EventsShell>;
}
