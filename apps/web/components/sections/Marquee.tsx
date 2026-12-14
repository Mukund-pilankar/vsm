import styles from './Marquee.module.css';

type MarqueeWord = { text: string; highlight?: boolean; imageSrc?: string };

const WORDS: MarqueeWord[] = [
  { text: 'Discover' },
  { text: 'Learn', highlight: true },
  { text: 'Lead' },
  { text: 'Innovate', highlight: true },
  { text: 'Grow' },
];

/** Each row holds the list this many times, so one row is always wider than the screen and the loop has no gap. */
const MIN_ITEMS_PER_ROW = 10;
const repeatsFor = (count: number) => (count ? Math.max(1, Math.ceil(MIN_ITEMS_PER_ROW / count)) : 0);

function WordRow({ hidden = false, items = WORDS }: { hidden?: boolean; items?: MarqueeWord[] }) {
  // Every item appears once per pass, in order: no item is added twice where two rows meet.
  const words = Array.from({ length: repeatsFor(items.length) }, () => items).flat();

  return (
    <ul className={styles.row} role="list" aria-hidden={hidden || undefined}>
      {words.map((word, index) => word.imageSrc?.trim() ? (
        <li key={`${word.imageSrc}-${index}`} className={styles.imageItem}>
          <span className={styles.badge}>
            {/* eslint-disable-next-line @next/next/no-img-element -- logos (often SVG) keep their own aspect ratio */}
            <img src={word.imageSrc} alt="" />
          </span>
        </li>
      ) : (
        <li key={`${word.text}-${index}`} className={word.highlight ? styles.highlight : undefined}>
          {word.text}
        </li>
      ))}
    </ul>
  );
}

export function Marquee({ items = WORDS }: { items?: MarqueeWord[] }) {
  return (
    <div className={styles.marquee}>
      <p className="visually-hidden">{items.map(item => item.text).join(', ')}</p>
      {/* Same speed as before whatever the number of items: 5s per item. */}
      <div className={styles.track} aria-hidden style={{ ['--marquee-duration' as string]: `${Math.max(1, items.length * repeatsFor(items.length)) * 5}s` }}>
        <WordRow hidden items={items} />
        <WordRow hidden items={items} />
      </div>
    </div>
  );
}
