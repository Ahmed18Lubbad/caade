import { useEffect } from 'react';

export function useBoardCarousel(boardGridRef, boardControlsRef, board, language) {
  useEffect(() => {
    if ((board || []).length < 2) return undefined;
    const sectionElement = document.getElementById('board');
    const grid = boardGridRef.current;
    const controls = boardControlsRef.current;
    if (!sectionElement || !grid || !controls) return undefined;

    const cards = Array.from(grid.querySelectorAll(':scope > .board-profile-card'));
    if (cards.length < 2) return undefined;

    const closestIndex = () => {
      const rtl = window.getComputedStyle(grid).direction === 'rtl';
      const bounds = grid.getBoundingClientRect();
      const start = rtl ? bounds.right : bounds.left;
      return cards.reduce(
        (closest, card, index) => {
          const cardBounds = card.getBoundingClientRect();
          const edge = rtl ? cardBounds.right : cardBounds.left;
          const distance = Math.abs(edge - start);
          return distance < closest.distance ? { index, distance } : closest;
        },
        { index: 0, distance: Number.POSITIVE_INFINITY },
      ).index;
    };
    const goTo = (index) => {
      const target = cards[(index + cards.length) % cards.length];
      target?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'nearest',
        inline: 'start',
      });
    };
    const onKeyDown = (event) => {
      const rtl = window.getComputedStyle(grid).direction === 'rtl';
      const forwardKey = rtl ? 'ArrowLeft' : 'ArrowRight';
      const backwardKey = rtl ? 'ArrowRight' : 'ArrowLeft';
      if (event.key === forwardKey) {
        goTo(closestIndex() + 1);
        event.preventDefault();
      } else if (event.key === backwardKey) {
        goTo(closestIndex() - 1);
        event.preventDefault();
      }
    };
    const onPrevious = () => goTo(closestIndex() - 1);
    const onNext = () => goTo(closestIndex() + 1);
    const previous = controls.querySelector('[data-board-step="-1"]');
    const next = controls.querySelector('[data-board-step="1"]');
    grid.addEventListener('keydown', onKeyDown);
    previous?.addEventListener('click', onPrevious);
    next?.addEventListener('click', onNext);

    const timer = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? null
      : window.setInterval(() => {
          const bounds = sectionElement.getBoundingClientRect();
          const sectionIsVisible = bounds.bottom > 0 && bounds.top < window.innerHeight;
          const userIsInteracting =
            grid.matches(':hover') ||
            controls.matches(':hover') ||
            grid.contains(document.activeElement) ||
            controls.contains(document.activeElement);
          if (document.hidden || !sectionIsVisible || userIsInteracting) return;
          goTo(closestIndex() + 1);
        }, 3000);

    return () => {
      if (timer !== null) window.clearInterval(timer);
      grid.removeEventListener('keydown', onKeyDown);
      previous?.removeEventListener('click', onPrevious);
      next?.removeEventListener('click', onNext);
    };
  }, [board, language]);
}
