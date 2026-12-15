import Image from 'next/image';
import { Link } from '@/components/navigation/Link';
import { Fragment } from 'react';
import { Icon } from '@/components/ui/Icon';
import { icons } from '@/components/ui/icons';
import type { CSSProperties, ReactNode } from 'react';
import { Carousel } from '@/components/ui/Carousel';
import type { HeroSlide } from '@/content/types';
import styles from './PageHero.module.css';
import { Button } from '@/components/ui/Button';
import { imageAlt } from '@/lib/alt';

type Crumb = { label: string; href?: string };

type PageHeroProps = {
  slides: HeroSlide[];
  actions: ReactNode;
  breadcrumb?: Crumb[];
  className?: string;
  /** `home` = 820px slider, `inner` = 559px page banner. */
  size?: 'home' | 'inner';
  slideActions?: boolean;
};

export function PageHero({ slides, actions, breadcrumb, size = 'home', className, slideActions = false }: PageHeroProps) {
  // Guard against missing slides prop
  const safeSlides = Array.isArray(slides) ? slides : [];

  const validSlides = safeSlides.filter((slide): slide is HeroSlide => Boolean(slide && slide.image));
  const slidesForCarousel = validSlides.length === 1
    ? [validSlides[0], validSlides[0], validSlides[0]]
    : validSlides;

  const rendered = slidesForCarousel
    .map((slide, index) => {
      const Heading = index === 0 ? 'h1' : 'p';
      return (
        <div
          key={`slide-${index}`}
          className={styles.slide}
          style={{
            '--hero-image-position': slide.imagePosition ?? '70% 100%',
            '--hero-image-position-mobile': slide.mobileImagePosition ?? '78% 50%',
          } as CSSProperties}
        >
          <Image
            className={styles.image}
            src={slide.image.src}
            alt={imageAlt(slide.image.alt, slide.title)}
            width={slide.image.width}
            height={slide.image.height}
            sizes="100vw"
            priority={index === 0}
            loading={index === 0 ? undefined : 'lazy'}
          />
          <div className={`container ${styles.content}`}>
            {breadcrumb && (
              <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
                <ol role="list">
                  {breadcrumb.map((crumb, index) => (
                    <Fragment key={`${crumb.label}-${index}`}>
                      {index > 0 && (
                        <li className={styles.separator} aria-hidden="true">
                          <Icon src={icons.chevronDown} className={styles.chevron} />
                        </li>
                      )}
                      <li>
                        {crumb.href ? <Link href={crumb.href}>{crumb.label}</Link> : <span aria-current={index === breadcrumb.length - 1 ? 'page' : undefined}>{crumb.label}</span>}
                      </li>
                    </Fragment>
                  ))}
                </ol>
              </nav>
            )}
            <div className={styles.copy}>
              {size === 'home' ? <Heading className={styles.title} dangerouslySetInnerHTML={{ __html: slide.title }} /> : <Heading className={styles.title}>{slide.title}</Heading>}
              {(size === 'home' || slideActions) && 'primaryText' in slide ? <>
                <div className={styles.subtitle} dangerouslySetInnerHTML={{ __html: slide.subtitle }} />
                <div className={styles.actions}>
                  {slide.primaryText && slide.primaryHref && <Button href={slide.primaryHref}>{slide.primaryText}</Button>}
                  {slide.secondaryText && slide.secondaryHref && <Button href={slide.secondaryHref}>{slide.secondaryText}</Button>}
                </div>
              </> : <>
                {/<[a-z][^>]*>/i.test(slide.subtitle ?? '') ? <div className={styles.subtitle} dangerouslySetInnerHTML={{ __html: slide.subtitle ?? '' }} /> : <p className={styles.subtitle}>{slide.subtitle}</p>}
                <div className={styles.actions}>{actions}</div>
              </>}
            </div>
          </div>
        </div>
      );
    });

  return (
    <section className={`${styles.hero} ${styles[size]}${className ? ` ${className}` : ''}`} aria-label="Introduction">
      {rendered.length === 0 ? null : (
        <Carousel label="Highlights" slides={rendered} dotsPlacement="overlay" dotsTone="dark" autoplayMs={6000} className={styles.carousel} />
      )}
    </section>
  );
}
