import { useEffect, useLayoutEffect } from 'react';

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function useScrollMotion(data, pageKind, section) {
  useBrowserLayoutEffect(() => {
    const programSection = document.getElementById('programs');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      programSection?.classList.add('is-visible');
      return () => programSection?.classList.remove('is-visible');
    }

    const selector = [
      'main > .hero',
      'main > .subpage-hero',
      'main .section-heading',
      'main .impact-heading',
      'main .impact-note',
      'main article',
      'main figure',
      'main .detail-back',
      'main .detail-image',
      'main .detail-gallery-item',
      'main .partners-lead',
      'main .support-cta-wrap',
      'main .gallery-filters',
      'main .partner-subpage-logo',
      'main .subpage-hero-copy',
      'main .subpage-fact',
      'main .subpage-project',
      'main .subpage-gallery-item',
      'main .contact-information-panel',
      'main .contact-message-form',
    ].join(',');
    const targets = Array.from(document.querySelectorAll(selector));
    if (!targets.length) return undefined;

    const body = document.body;
    let previousScrollY = window.scrollY;
    let frame = 0;
    let active = true;

    const setMotionState = (element, visible, exiting = false) => {
      element.classList.toggle('is-motion-visible', visible);
      element.classList.toggle('is-motion-exiting', exiting);
    };

    const siblingMotionOrder = new Map();
    targets.forEach((element) => {
      element.classList.add('scroll-motion-target');
      const parent = element.parentElement;
      const order = siblingMotionOrder.get(parent) || 0;
      siblingMotionOrder.set(parent, order + 1);
      element.style.setProperty('--motion-delay', `${Math.min(order, 3) * 40}ms`);
      const bounds = element.getBoundingClientRect();
      setMotionState(element, bounds.bottom > 0 && bounds.top < window.innerHeight);
    });
    if (programSection) {
      const bounds = programSection.getBoundingClientRect();
      programSection.classList.toggle('is-visible', bounds.bottom > 0 && bounds.top < window.innerHeight);
    }
    body.classList.add('scroll-motion-ready');

    const updateMotion = () => {
      frame = 0;
      if (!active) return;

      const scrollY = window.scrollY;
      const direction = scrollY > previousScrollY ? 1 : scrollY < previousScrollY ? -1 : 0;
      previousScrollY = scrollY;

      const viewportHeight = window.innerHeight || 1;
      const enterLine = viewportHeight * 0.75;
      const returnLine = viewportHeight * 0.4;
      const exitLine = viewportHeight * 0.25;

      targets.forEach((element) => {
        const bounds = element.getBoundingClientRect();
        const isVisible = element.classList.contains('is-motion-visible');

        if (direction > 0) {
          if (bounds.bottom <= exitLine) setMotionState(element, false, true);
          else if (!isVisible && bounds.top <= enterLine && bounds.bottom > exitLine)
            setMotionState(element, true);
          else if (bounds.top >= viewportHeight) setMotionState(element, false);
        } else if (direction < 0) {
          if (bounds.top >= viewportHeight) setMotionState(element, false);
          else if (!isVisible && bounds.bottom >= returnLine && bounds.top < viewportHeight)
            setMotionState(element, true);
        } else {
          setMotionState(element, bounds.bottom > 0 && bounds.top < viewportHeight);
        }
      });

      if (programSection) {
        const bounds = programSection.getBoundingClientRect();
        if (direction > 0) {
          if (bounds.bottom <= exitLine) programSection.classList.remove('is-visible');
          else if (bounds.top <= enterLine && bounds.bottom > exitLine)
            programSection.classList.add('is-visible');
        } else if (direction < 0) {
          if (bounds.top >= viewportHeight) programSection.classList.remove('is-visible');
          else if (bounds.bottom >= returnLine && bounds.top < viewportHeight)
            programSection.classList.add('is-visible');
        } else {
          programSection.classList.toggle(
            'is-visible',
            bounds.bottom > 0 && bounds.top < viewportHeight,
          );
        }
      }
    };

    const scheduleUpdate = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(updateMotion);
    };

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    window.addEventListener('orientationchange', scheduleUpdate, { passive: true });

    return () => {
      active = false;
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('orientationchange', scheduleUpdate);
      body.classList.remove('scroll-motion-ready');
      targets.forEach((element) => {
        element.classList.remove('scroll-motion-target', 'is-motion-visible', 'is-motion-exiting');
        element.style.removeProperty('--motion-delay');
      });
      programSection?.classList.remove('is-visible');
    };
  }, [data, pageKind, section]);
}
