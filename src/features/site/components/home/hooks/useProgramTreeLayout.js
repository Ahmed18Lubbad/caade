import { useEffect, useLayoutEffect } from 'react';

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function useProgramTreeLayout(programs, language) {
  useBrowserLayoutEffect(() => {
    const grid = document.getElementById('programGrid');
    const track = grid?.querySelector('.program-track');
    const cards = track ? Array.from(track.querySelectorAll(':scope > .program-card')) : [];
    if (!track || !cards.length) return undefined;

    const treeLayout = window.matchMedia('(min-width: 761px)');
    let frame = 0;
    let active = true;

    const updateLayout = () => {
      if (!active) return;
      if (!treeLayout.matches) {
        track.style.removeProperty('height');
        cards.forEach((card) => card.style.removeProperty('--tree-top-runtime'));
        return;
      }

      const trackStyles = window.getComputedStyle(track);
      const rowGap = Number.parseFloat(trackStyles.rowGap) || 6;
      const bottomClearance =
        Number.parseFloat(trackStyles.getPropertyValue('--tree-bottom-clearance')) || 108;
      let nextTop = 4;

      cards.forEach((card) => {
        card.style.setProperty('--tree-top-runtime', `${nextTop}px`);
        nextTop += card.offsetHeight + rowGap;
      });

      track.style.height = `${Math.ceil(nextTop - rowGap + bottomClearance)}px`;
    };
    const scheduleLayout = () => {
      if (!active) return;
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(updateLayout);
    };

    updateLayout();
    const observer = window.ResizeObserver ? new window.ResizeObserver(updateLayout) : null;
    cards.forEach((card) => observer?.observe(card));
    window.addEventListener('resize', scheduleLayout, { passive: true });
    window.addEventListener('orientationchange', scheduleLayout, { passive: true });
    document.fonts?.ready?.then(updateLayout);
    document.fonts?.addEventListener?.('loadingdone', updateLayout);

    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', scheduleLayout);
      window.removeEventListener('orientationchange', scheduleLayout);
      document.fonts?.removeEventListener?.('loadingdone', updateLayout);
      track.style.removeProperty('height');
      cards.forEach((card) => card.style.removeProperty('--tree-top-runtime'));
    };
  }, [programs, language]);
}
