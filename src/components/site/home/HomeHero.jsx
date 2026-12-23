import { useEffect, useRef } from 'react';
import { getText, responsiveImageProps } from '../site-shared';
import { safeImage } from '../../../lib/site-content';

export function getHomepageHeroHeadline(item, language) {
  const headline = String(getText(item, 'headline', language) || '').trim();
  const existingGeneric =
    language === 'en' ? 'Participatory governance creates impact' : 'حوكمة تشاركية تصنع أثرًا';
  if (headline && headline !== existingGeneric) return headline;
  return language === 'en'
    ? 'We support Gaza’s farmers to restore food security and livelihoods'
    : 'ندعم مزارعي غزة لاستعادة الأمن الغذائي وسبل العيش';
}

export function HeroImages({ images, language, activeIndex = 0, onActiveChange }) {
  const start = useRef(null);
  const active = images.length ? activeIndex % images.length : 0;
  useEffect(() => {
    if (
      images.length < 2 ||
      !onActiveChange ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return undefined;
    const timer = window.setInterval(
      () => onActiveChange((index) => (index + 1) % images.length),
      5000,
    );
    return () => window.clearInterval(timer);
  }, [images.length, onActiveChange]);
  const move = (delta) => {
    if (!images.length || !onActiveChange) return;
    onActiveChange((index) => (index + delta + images.length) % images.length);
  };
  return (
    <div
      className="hero-pattern"
      id="heroPattern"
      aria-label={language === 'en' ? 'Homepage images' : 'صور الواجهة الرئيسية'}
    >
      <div
        className="hero-image-track"
        id="heroImageTrack"
        role={images.length > 1 ? 'region' : undefined}
        aria-roledescription={
          images.length > 1 ? (language === 'en' ? 'carousel' : 'عرض صور') : undefined
        }
        aria-label={
          images.length > 1
            ? language === 'en'
              ? 'Agricultural photo carousel'
              : 'عرض صور زراعية'
            : undefined
        }
        tabIndex={images.length > 1 ? 0 : -1}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') {
            move(1);
            event.preventDefault();
          }
          if (event.key === 'ArrowLeft') {
            move(-1);
            event.preventDefault();
          }
        }}
        onPointerDown={(event) => {
          if (event.isPrimary) start.current = event.clientX;
        }}
        onPointerUp={(event) => {
          if (start.current === null) return;
          const distance = event.clientX - start.current;
          start.current = null;
          if (Math.abs(distance) > 40) move(distance < 0 ? 1 : -1);
        }}
      >
        {images.map((item, index) => (
          <div
            className={'hero-photo' + (index === active ? ' is-active' : '')}
            aria-hidden={index !== active}
            key={item.id || item.image}
          >
            <img
              src={safeImage(item.image)}
              {...responsiveImageProps(safeImage(item.image), '100vw')}
              alt={getText(item, 'title', language)}
              loading={index === 0 ? 'eager' : 'lazy'}
              decoding="async"
              fetchPriority={index === 0 ? 'high' : 'auto'}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
