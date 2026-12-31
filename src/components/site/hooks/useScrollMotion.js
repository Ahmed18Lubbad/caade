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
      'main .weather-dashboard',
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

    const textSelector = ':is(h1,h2,h3,h4,h5,h6,p,li,time,figcaption,dt,dd,a,button,summary)';
    const textTargets = Array.from(
      document.querySelectorAll(`.site-page-shell ${textSelector}`),
    ).filter((element) => {
      const text = element.textContent?.replace(/\s+/gu, ' ').trim() || '';
      return text && !/^[\p{P}\p{S}\s]+$/u.test(text) && !element.querySelector(textSelector) && !element.closest('.site-footer');
    });
    textTargets.forEach((element) => {
      const characterCount = [...element.textContent.replace(/\s+/gu, ' ').trim()].length;
      const steps = Math.min(Math.max(characterCount, 8), 80);
      const duration = Math.min(Math.max(characterCount * 16, 400), 1800);
      element.classList.add('text-write-target');
      element.style.setProperty('--text-write-steps', String(steps));
      element.style.setProperty('--text-write-duration', `${duration}ms`);
    });

    const body = document.body;
    let previousScrollY = window.scrollY;
    let frame = 0;
    let active = true;

    const setMotionState = (element, visible, exiting = false) => {
      element.classList.toggle('is-motion-visible', visible);
      element.classList.toggle('is-motion-exiting', exiting);
    };

    const siblingMotionOrder = new Map();
const motionOrder = new Map();
const motionBounds = new Map();
targets.forEach((element) => {
  const parent = element.parentElement;
  const order = siblingMotionOrder.get(parent) || 0;
  siblingMotionOrder.set(parent, order + 1);
  motionOrder.set(element, order);
  motionBounds.set(element, element.getBoundingClientRect());
});
const programBounds = programSection ? programSection.getBoundingClientRect() : null;
targets.forEach((element) => {
  element.classList.add('scroll-motion-target');
  const order = motionOrder.get(element) || 0;
  element.style.setProperty('--motion-delay', `${Math.min(order, 3) * 40}ms`);
  const bounds = motionBounds.get(element);
  setMotionState(element, bounds.bottom > 0 && bounds.top < window.innerHeight);
});
if (programSection && programBounds) {
  programSection.classList.toggle('is-visible', programBounds.bottom > 0 && programBounds.top < window.innerHeight);
}
    body.classList.add('scroll-motion-ready');

    let textObserver;
    if ('IntersectionObserver' in window) {
      textObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-text-writing');
            textObserver.unobserve(entry.target);
          });
        },
        { rootMargin: '0px 0px -25% 0px', threshold: 0 },
      );
      textTargets.forEach((element) => textObserver.observe(element));
      body.classList.add('text-write-motion-ready');
    } else {
      textTargets.forEach((element) => element.classList.add('is-text-writing'));
    }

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

const targetBounds = new Map();
targets.forEach((element) => {
  targetBounds.set(element, element.getBoundingClientRect());
});
targets.forEach((element) => {
  const bounds = targetBounds.get(element);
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

const programBoundsScroll = programSection ? programSection.getBoundingClientRect() : null;
if (programSection && programBoundsScroll) {
  if (direction > 0) {
    if (programBoundsScroll.bottom <= exitLine) programSection.classList.remove('is-visible');
    else if (programBoundsScroll.top <= enterLine && programBoundsScroll.bottom > exitLine)
      programSection.classList.add('is-visible');
  } else if (direction < 0) {
    if (programBoundsScroll.top >= viewportHeight) programSection.classList.remove('is-visible');
    else if (programBoundsScroll.bottom >= returnLine && programBoundsScroll.top < viewportHeight)
      programSection.classList.add('is-visible');
  } else {
    programSection.classList.toggle(
      'is-visible',
      programBoundsScroll.bottom > 0 && programBoundsScroll.top < viewportHeight,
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
      body.classList.remove('text-write-motion-ready');
      textObserver?.disconnect();
      targets.forEach((element) => {
        element.classList.remove('scroll-motion-target', 'is-motion-visible', 'is-motion-exiting');
        element.style.removeProperty('--motion-delay');
      });
      textTargets.forEach((element) => {
        element.classList.remove('text-write-target', 'is-text-writing');
        element.style.removeProperty('--text-write-steps');
        element.style.removeProperty('--text-write-duration');
      });
      programSection?.classList.remove('is-visible');
    };
  }, [data, pageKind, section]);
}
