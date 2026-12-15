'use client';

import { useEffect, useRef } from 'react';
import { Link } from '@/components/navigation/Link';
import { aboutPageList } from '@/content/about';
import { BOARD_OF_GOVERNANCE_PATH } from '@/content/site';
import styles from './about.module.css';

export function AboutPageNavigation({ active, links = aboutPageList, title = 'About' }: { active: string; title?: string; links?: readonly { label: string; href: string }[] }) {
  const listRef = useRef<HTMLUListElement>(null);
  // Sidebar lists saved earlier link straight to the old PDF; the document is now managed in one place.
  const pages = links.map((page) => page.label === 'Board of Governance' && page.href.endsWith('.pdf') ? { ...page, href: BOARD_OF_GOVERNANCE_PATH } : page);

  useEffect(() => {
    const list = listRef.current;
    const link = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !link) return;

    const linkRect = link.getBoundingClientRect();
    const listRect = list.getBoundingClientRect();
    const left = list.scrollLeft + linkRect.left - listRect.left - (list.clientWidth - linkRect.width) / 2;
    list.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }, [active]);

  return (
    <aside className={styles.sidebar} aria-label="About pages">
      <h2>{title}</h2>
      <nav aria-label="About pages">
        <ul ref={listRef} className="container" role="list">
          {pages.map((page) => {
            const isDocument = page.href.endsWith('.pdf') || page.href.replace(/\/$/, '') === BOARD_OF_GOVERNANCE_PATH.replace(/\/$/, '');
            return <li key={page.href}>
              <Link
                href={page.href}
                {...(isDocument ? { target: '_blank', rel: 'noopener noreferrer', prefetch: false } : {})}
                aria-current={active === page.label ? 'page' : undefined}
              >
                {page.label}
              </Link>
            </li>;
          })}
        </ul>
      </nav>
    </aside>
  );
}
