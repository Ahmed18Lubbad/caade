import { useCallback, useEffect, useRef, useState } from 'react';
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
  const trackRef = useRef(null);
  const pointerStart = useRef(null);
  const ignoreClick = useRef(false);
  const outgoingTimer = useRef(null);
  const active = images.length ? activeIndex % images.length : 0;
  const [reducedMotion, setReducedMotion] = useState(false);
  const [outgoingIndex, setOutgoingIndex] = useState(null);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();
    if (media.addEventListener) media.addEventListener('change', update);
    else media.addListener?.(update);
    return () => {
      if (media.removeEventListener) media.removeEventListener('change', update);
      else media.removeListener?.(update);
    };
  }, []);

  const select = useCallback(
    (index) => {
      if (!images.length || !onActiveChange) return;
      const next = ((index % images.length) + images.length) % images.length;
      if (next === active) return;

      if (outgoingTimer.current) window.clearTimeout(outgoingTimer.current);
      if (reducedMotion) {
        setOutgoingIndex(null);
      } else {
        setOutgoingIndex(active);
        outgoingTimer.current = window.setTimeout(() => setOutgoingIndex(null), 1600);
      }
      onActiveChange(next);
    },
    [active, images.length, onActiveChange, reducedMotion],
  );

  const move = useCallback(
    (delta) => {
      if (!images.length || !onActiveChange) return;
      select(active + delta);
    },
    [active, images.length, onActiveChange, select],
  );

  useEffect(() => {
    const hero = trackRef.current?.closest('.hero');
    if (!hero || images.length < 2) return undefined;

    const onPointerDown = (event) => {
      if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
      pointerStart.current = { x: event.clientX, id: event.pointerId, isMouse: event.pointerType === 'mouse' };
      if (pointerStart.current.isMouse) trackRef.current?.classList.add('is-dragging');
      if (event.target instanceof Element) event.target.setPointerCapture?.(event.pointerId);
    };

    const onPointerUp = (event) => {
      const start = pointerStart.current;
      if (!start || start.id !== event.pointerId) return;
      const distance = event.clientX - start.x;
      pointerStart.current = null;
      trackRef.current?.classList.remove('is-dragging');
      if (Math.abs(distance) <= 40) return;

      ignoreClick.current = true;
      window.setTimeout(() => {
        ignoreClick.current = false;
      }, 300);
      move(distance < 0 ? 1 : -1);
    };

    const onPointerCancel = (event) => {
      if (pointerStart.current?.id !== event.pointerId) return;
      pointerStart.current = null;
      ignoreClick.current = false;
      trackRef.current?.classList.remove('is-dragging');
    };

    const onClickCapture = (event) => {
      if (!ignoreClick.current) return;
      event.preventDefault();
      event.stopPropagation();
      ignoreClick.current = false;
    };

    hero.addEventListener('pointerdown', onPointerDown);
    hero.addEventListener('pointerup', onPointerUp);
    hero.addEventListener('pointercancel', onPointerCancel);
    hero.addEventListener('click', onClickCapture, true);
    return () => {
      hero.removeEventListener('pointerdown', onPointerDown);
      hero.removeEventListener('pointerup', onPointerUp);
      hero.removeEventListener('pointercancel', onPointerCancel);
      hero.removeEventListener('click', onClickCapture, true);
    };
  }, [images.length, move]);

  useEffect(() => {
    if (images.length < 2 || !onActiveChange || reducedMotion) return undefined;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      select(active + 1);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [images.length, onActiveChange, active, select, reducedMotion]);

  useEffect(
    () => () => {
      if (outgoingTimer.current) window.clearTimeout(outgoingTimer.current);
    },
    [],
  );
  return (
    <div className="hero-pattern" id="heroPattern">
      <div
        className="hero-image-track"
        id="heroImageTrack"
        ref={trackRef}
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
            move(language === 'en' ? 1 : -1);
            event.preventDefault();
          }
          if (event.key === 'ArrowLeft') {
            move(language === 'en' ? -1 : 1);
            event.preventDefault();
          }
        }}
        onClick={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          const clickedLeft = event.clientX < bounds.left + bounds.width / 2;
          move(
            clickedLeft
              ? language === 'en'
                ? -1
                : 1
              : language === 'en'
                ? 1
                : -1,
          );
        }}
      >
        {images.map((item, index) => (
          <div
            className={
              'hero-photo' +
              (index === active ? ' is-active' : '') +
              (index === outgoingIndex ? ' is-outgoing' : '')
            }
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
              draggable={false}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
