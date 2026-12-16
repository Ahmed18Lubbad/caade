(() => {
  if (window.__caadeNatureEffectsStarted) return;
  window.__caadeNatureEffectsStarted = true;

  const EFFECTS_ID = 'site-nature-effects';
  const GREEN = ['#688d4f', '#8eaa6a', '#b79b55', '#547c48'];
  let scrollFrame = 0;

  const createElement = (tag, className) => {
    const node = document.createElement(tag);
    node.className = className;
    return node;
  };

  function ensurePile(footer) {
    let pile = footer.querySelector('.site-leaf-pile');
    if (pile) return pile;
    pile = createElement('div', 'site-leaf-pile');
    pile.setAttribute('aria-hidden', 'true');
    footer.prepend(pile);
    return pile;
  }

  const FOOTER_AVOID_SELECTOR = 'a, button, .contact-entry, .footer-copyright, .location-card';

  // Rects of the footer controls that leaves must never overlap.
  function blockedFooterRects(footer, origin) {
    const originLeft = origin ? origin.left : 0;
    const originTop = origin ? origin.top : 0;
    const rects = [];
    footer.querySelectorAll(FOOTER_AVOID_SELECTOR).forEach(element => {
      if (element.hidden) return;
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      rects.push({
        left: rect.left - originLeft,
        top: rect.top - originTop,
        right: rect.right - originLeft,
        bottom: rect.bottom - originTop,
      });
    });
    return rects;
  }

  function findLandingSpot(footer, width) {
    const footerRect = footer.getBoundingClientRect();
    if (!footerRect.width || !footerRect.height) return null;
    const pad = 6;
    const blocked = blockedFooterRects(footer, footerRect).map(rect => ({
      left: rect.left - pad,
      top: rect.top - pad,
      right: rect.right + pad,
      bottom: rect.bottom + pad,
    }));
    // Account for the leaf rotation when checking collisions.
    const size = Math.max(width, 14) + 8;
    if (footerRect.width <= size || footerRect.height <= size) return null;
    for (let attempt = 0; attempt < 60; attempt += 1) {
      const left = Math.random() * (footerRect.width - size);
      const top = Math.random() * (footerRect.height - size);
      const candidate = { left, top, right: left + size, bottom: top + size };
      const overlaps = blocked.some(rect =>
        candidate.left < rect.right && rect.left < candidate.right
        && candidate.top < rect.bottom && rect.top < candidate.bottom
      );
      if (!overlaps) {
        return { left: (left / footerRect.width) * 100, top: (top / footerRect.height) * 100 };
      }
    }
    return null;
  }

  function landLeaf(fallingLeaf, pile) {
    const footer = pile.closest('.site-footer');
    const width = parseFloat(fallingLeaf.dataset.leafWidth) || 14;
    const spot = footer ? findLandingSpot(footer, width) : null;
    if (!spot) return;
    const landedLeaf = createElement('span', 'site-piled-leaf');
    landedLeaf.style.setProperty('--pile-left', `${spot.left.toFixed(1)}%`);
    landedLeaf.style.setProperty('--pile-top', `${spot.top.toFixed(1)}%`);
    landedLeaf.style.setProperty('--pile-width', fallingLeaf.dataset.leafWidth || '14px');
    landedLeaf.style.setProperty('--pile-rotation', `${Math.round(Math.random() * 150 - 65)}deg`);
    landedLeaf.style.setProperty('--pile-color', fallingLeaf.dataset.leafColor || GREEN[0]);
    pile.append(landedLeaf);
    window.requestAnimationFrame(() => landedLeaf.classList.add('is-landed'));
  }

  function createMovingLeaf(layer, isInitial = false) {
    const widths = [10, 13, 16, 12, 18, 11, 15, 13, 17];
    const leaf = createElement('span', 'site-falling-leaf');
    const left = 2 + Math.random() * 96;
    const endX = Math.round((Math.random() - .5) * 150);
    const width = widths[Math.floor(Math.random() * widths.length)];
    const color = GREEN[Math.floor(Math.random() * GREEN.length)];
    leaf.style.setProperty('--leaf-left', `${left.toFixed(1)}vw`);
    leaf.style.setProperty('--leaf-width', `${width}px`);
    leaf.style.setProperty('--leaf-color', color);
    leaf.style.setProperty('--leaf-duration', `${18 + Math.random() * 10}s`);
    leaf.style.setProperty('--leaf-delay', isInitial ? `${-Math.random() * 14}s` : '0s');
    leaf.style.setProperty('--leaf-mid-x', `${Math.round((Math.random() - .5) * 70)}px`);
    leaf.style.setProperty('--leaf-drift', `${Math.round((Math.random() - .5) * 110)}px`);
    leaf.style.setProperty('--leaf-end-x', `${endX}px`);
    leaf.dataset.landLeft = String(Math.min(98, Math.max(2, left + endX / Math.max(1, window.innerWidth) * 100)));
    leaf.dataset.leafWidth = `${width}px`;
    leaf.dataset.leafColor = color;
    leaf.addEventListener('animationend', () => {
      if (document.body.classList.contains('site-nature-active')) {
        const footer = document.querySelector('.site-footer');
        if (footer) landLeaf(leaf, ensurePile(footer));
      }
      leaf.remove();
      if (!layer.isConnected || !document.body.classList.contains('site-nature-page')) return;
      window.setTimeout(() => {
        if (!layer.isConnected || !document.body.classList.contains('site-nature-page')) return;
        createMovingLeaf(layer);
      }, 900 + Math.random() * 1800);
    }, { once: true });
    layer.append(leaf);
  }

  // Hide the falling leaves behind footer controls so they appear only around them.
  function updateFooterLeafMask() {
    const layer = document.getElementById(EFFECTS_ID);
    const footer = document.querySelector('.site-footer');
    if (!layer || !footer) return;
    const clearMask = () => {
      ['mask-image', '-webkit-mask-image', 'mask-size', '-webkit-mask-size', 'mask-repeat', '-webkit-mask-repeat']
        .forEach(property => layer.style.removeProperty(property));
    };
    const footerRect = footer.getBoundingClientRect();
    if (footerRect.bottom <= 0 || footerRect.top >= window.innerHeight) {
      clearMask();
      return;
    }
    const pad = 6;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const holes = blockedFooterRects(footer, null)
      .map(rect => ({
        left: Math.max(0, rect.left - pad),
        top: Math.max(0, rect.top - pad),
        right: Math.min(width, rect.right + pad),
        bottom: Math.min(height, rect.bottom + pad),
      }))
      .filter(rect => rect.right > rect.left && rect.bottom > rect.top)
      .map(rect => `M${rect.left.toFixed(1)} ${rect.top.toFixed(1)}H${rect.right.toFixed(1)}V${rect.bottom.toFixed(1)}H${rect.left.toFixed(1)}Z`)
      .join('');
    if (!holes) {
      clearMask();
      return;
    }
    // One even-odd path cuts the controls out of the leaf layer's alpha mask.
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><path fill="white" fill-rule="evenodd" d="M0 0H${width}V${height}H0Z ${holes}"/></svg>`;
    const mask = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    layer.style.setProperty('mask-image', mask);
    layer.style.setProperty('-webkit-mask-image', mask);
    layer.style.setProperty('mask-size', '100% 100%');
    layer.style.setProperty('-webkit-mask-size', '100% 100%');
    layer.style.setProperty('mask-repeat', 'no-repeat');
    layer.style.setProperty('-webkit-mask-repeat', 'no-repeat');
  }

  function updateScrollEffects() {
    scrollFrame = 0;
    const body = document.body;
    const hero = document.querySelector('#main > .hero');
    body.classList.toggle('site-nature-home', Boolean(hero));
    body.classList.toggle('site-nature-active', !hero || hero.getBoundingClientRect().bottom <= 0);
    updateFooterLeafMask();
    if (body.classList.contains('site-nature-active')) {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const mobile = window.matchMedia('(max-width: 640px)').matches;
      const offset = reduceMotion ? 0 : -Math.min(window.scrollY * (mobile ? .025 : .035), mobile ? 16 : 28);
      body.style.setProperty('--site-tree-offset', `${offset.toFixed(1)}px`);
    }
  }

  function scheduleScrollUpdate() {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(updateScrollEffects);
  }

  function mountEffects() {
    const header = document.querySelector('#siteHeader');
    const footer = document.querySelector('.site-footer');
    if (!header || !footer) {
      document.body.classList.remove('site-nature-page', 'site-nature-home', 'site-nature-active');
      document.getElementById(EFFECTS_ID)?.remove();
      return;
    }
    document.body.classList.add('site-nature-page');
    ensurePile(footer);
    let layer = document.getElementById(EFFECTS_ID);
    if (!layer) {
      layer = createElement('div', 'site-nature-effects');
      layer.id = EFFECTS_ID;
      layer.setAttribute('aria-hidden', 'true');
      document.body.append(layer);
      const count = window.matchMedia('(max-width: 640px)').matches ? 8 : 16;
      for (let index = 0; index < count; index += 1) createMovingLeaf(layer, true);
    }
    scheduleScrollUpdate();
  }

  function start() {
    if (location.pathname.startsWith('/admin')) return;
    window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
    window.addEventListener('resize', scheduleScrollUpdate, { passive: true });
    window.addEventListener('caade:page-rendered', mountEffects);
    mountEffects();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
