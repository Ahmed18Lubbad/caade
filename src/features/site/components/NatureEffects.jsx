import { useEffect } from 'react';

export function NatureEffects({ pageKind }) {
  useEffect(() => {
    const effectsId = 'site-nature-effects';
    const green = ['#688d4f', '#8eaa6a', '#b79b55', '#547c48'];
    const timers = new Set();
    let scrollFrame = 0;
    let layer;

    const blockedFooterRects = (footer, origin) => {
      const originLeft = origin ? origin.left : 0;
      const originTop = origin ? origin.top : 0;
      const rects = [];
      footer
        .querySelectorAll('a, button, .contact-entry, .footer-copyright, .location-card')
        .forEach((element) => {
          if (element.hidden) return;
          const rect = element.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          rects.push({
            left: rect.left - originLeft,
            top: rect.top - originTop,
            right: rect.right - originLeft,
            bottom: rect.bottom - originTop,
          });
        });
      return rects;
    };
    const findLandingSpot = (footer, width) => {
      const footerRect = footer.getBoundingClientRect();
      if (!footerRect.width || !footerRect.height) return null;
      const blocked = blockedFooterRects(footer, footerRect).map((rect) => ({
        left: rect.left - 6,
        top: rect.top - 6,
        right: rect.right + 6,
        bottom: rect.bottom + 6,
      }));
      const size = Math.max(width, 14) + 8;
      if (footerRect.width <= size || footerRect.height <= size) return null;
      for (let attempt = 0; attempt < 60; attempt += 1) {
        const left = Math.random() * (footerRect.width - size);
        const top = Math.random() * (footerRect.height - size);
        const overlaps = blocked.some(
          (rect) =>
            left < rect.right &&
            rect.left < left + size &&
            top < rect.bottom &&
            rect.top < top + size,
        );
        if (!overlaps)
          return { left: (left / footerRect.width) * 100, top: (top / footerRect.height) * 100 };
      }
      return null;
    };
    const landLeaf = (leaf, pile) => {
      const footer = pile.closest('.site-footer');
      const width = parseFloat(leaf.dataset.leafWidth) || 14;
      const spot = footer ? findLandingSpot(footer, width) : null;
      if (!spot) return;
      const landed = document.createElement('span');
      landed.className = 'site-piled-leaf';
      landed.style.setProperty('--pile-left', spot.left.toFixed(1) + '%');
      landed.style.setProperty('--pile-top', spot.top.toFixed(1) + '%');
      landed.style.setProperty('--pile-width', leaf.dataset.leafWidth || '14px');
      landed.style.setProperty('--pile-rotation', Math.round(Math.random() * 150 - 65) + 'deg');
      landed.style.setProperty('--pile-color', leaf.dataset.leafColor || green[0]);
      pile.append(landed);
      window.requestAnimationFrame(() => landed.classList.add('is-landed'));
    };
    const createLeaf = (isInitial = false) => {
      if (!layer) return;
      const widths = [10, 13, 16, 12, 18, 11, 15, 13, 17];
      const leaf = document.createElement('span');
      leaf.className = 'site-falling-leaf';
      const left = 2 + Math.random() * 96;
      const endX = Math.round((Math.random() - 0.5) * 150);
      const width = widths[Math.floor(Math.random() * widths.length)];
      const color = green[Math.floor(Math.random() * green.length)];
      leaf.style.setProperty('--leaf-left', left.toFixed(1) + 'vw');
      leaf.style.setProperty('--leaf-width', width + 'px');
      leaf.style.setProperty('--leaf-color', color);
      leaf.style.setProperty('--leaf-duration', 18 + Math.random() * 10 + 's');
      leaf.style.setProperty('--leaf-delay', isInitial ? -Math.random() * 14 + 's' : '0s');
      leaf.style.setProperty('--leaf-mid-x', Math.round((Math.random() - 0.5) * 70) + 'px');
      leaf.style.setProperty('--leaf-drift', Math.round((Math.random() - 0.5) * 110) + 'px');
      leaf.style.setProperty('--leaf-end-x', endX + 'px');
      leaf.dataset.leafWidth = width + 'px';
      leaf.dataset.leafColor = color;
      leaf.addEventListener(
        'animationend',
        () => {
          if (document.body.classList.contains('site-nature-active')) {
            const footer = document.querySelector('.site-footer');
            if (footer) {
              let pile = footer.querySelector('.site-leaf-pile');
              if (!pile) {
                pile = document.createElement('div');
                pile.className = 'site-leaf-pile';
                pile.setAttribute('aria-hidden', 'true');
                footer.prepend(pile);
              }
              landLeaf(leaf, pile);
            }
          }
          leaf.remove();
          if (!layer?.isConnected) return;
          const timer = window.setTimeout(
            () => {
              timers.delete(timer);
              if (layer?.isConnected) createLeaf();
            },
            900 + Math.random() * 1800,
          );
          timers.add(timer);
        },
        { once: true },
      );
      layer.append(leaf);
    };
    const updateMask = () => {
      const footer = document.querySelector('.site-footer');
      if (!layer || !footer) return;
      const clearMask = () =>
        [
          'mask-image',
          '-webkit-mask-image',
          'mask-size',
          '-webkit-mask-size',
          'mask-repeat',
          '-webkit-mask-repeat',
        ].forEach((property) => layer.style.removeProperty(property));
      const footerRect = footer.getBoundingClientRect();
      if (footerRect.bottom <= 0 || footerRect.top >= window.innerHeight) {
        clearMask();
        return;
      }
      const width = window.innerWidth;
      const height = window.innerHeight;
      const holes = blockedFooterRects(footer, null)
        .map((rect) => ({
          left: Math.max(0, rect.left - 6),
          top: Math.max(0, rect.top - 6),
          right: Math.min(width, rect.right + 6),
          bottom: Math.min(height, rect.bottom + 6),
        }))
        .filter((rect) => rect.right > rect.left && rect.bottom > rect.top)
        .map(
          (rect) =>
            'M' +
            rect.left.toFixed(1) +
            ' ' +
            rect.top.toFixed(1) +
            'H' +
            rect.right.toFixed(1) +
            'V' +
            rect.bottom.toFixed(1) +
            'H' +
            rect.left.toFixed(1) +
            'Z',
        )
        .join('');
      if (!holes) {
        clearMask();
        return;
      }
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="' +
        width +
        '" height="' +
        height +
        '"><path fill="white" fill-rule="evenodd" d="M0 0H' +
        width +
        'V' +
        height +
        'H0Z ' +
        holes +
        '"/></svg>';
      const mask = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
      layer.style.setProperty('mask-image', mask);
      layer.style.setProperty('-webkit-mask-image', mask);
      layer.style.setProperty('mask-size', '100% 100%');
      layer.style.setProperty('-webkit-mask-size', '100% 100%');
      layer.style.setProperty('mask-repeat', 'no-repeat');
      layer.style.setProperty('-webkit-mask-repeat', 'no-repeat');
    };
    const updateScroll = () => {
      scrollFrame = 0;
      const body = document.body;
      const hero = document.querySelector('#main > .hero');
      body.classList.toggle('site-nature-home', Boolean(hero));
      body.classList.toggle(
        'site-nature-active',
        !hero || hero.getBoundingClientRect().bottom <= 0,
      );
      updateMask();
      if (body.classList.contains('site-nature-active')) {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const mobile = window.matchMedia('(max-width: 640px)').matches;
        const offset = reduced
          ? 0
          : -Math.min(window.scrollY * (mobile ? 0.025 : 0.035), mobile ? 16 : 28);
        body.style.setProperty('--site-tree-offset', offset.toFixed(1) + 'px');
      }
    };
    const scheduleScroll = () => {
      if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateScroll);
    };
    const header = document.querySelector('#siteHeader');
    const footer = document.querySelector('.site-footer');
    if (header && footer) {
      document.body.classList.add('site-nature-page');
      let pile = footer.querySelector('.site-leaf-pile');
      if (!pile) {
        pile = document.createElement('div');
        pile.className = 'site-leaf-pile';
        pile.setAttribute('aria-hidden', 'true');
        footer.prepend(pile);
      }
      layer = document.createElement('div');
      layer.id = effectsId;
      layer.className = 'site-nature-effects';
      layer.setAttribute('aria-hidden', 'true');
      document.body.append(layer);
      const count = window.matchMedia('(max-width: 640px)').matches ? 8 : 16;
      for (let index = 0; index < count; index += 1) createLeaf(true);
      window.addEventListener('scroll', scheduleScroll, { passive: true });
      window.addEventListener('resize', scheduleScroll, { passive: true });
      scheduleScroll();
    }
    return () => {
      window.removeEventListener('scroll', scheduleScroll);
      window.removeEventListener('resize', scheduleScroll);
      if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
      timers.forEach((timer) => window.clearTimeout(timer));
      layer?.remove();
      document.getElementById(effectsId)?.remove();
      document.body.classList.remove('site-nature-page', 'site-nature-home', 'site-nature-active');
      document.body.style.removeProperty('--site-tree-offset');
      document.querySelector('.site-leaf-pile')?.remove();
    };
  }, [pageKind]);
  return null;
}
