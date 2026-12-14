(() => {
  if (window.__caadeNatureEffectsStarted) return;
  window.__caadeNatureEffectsStarted = true;

  const EFFECTS_ID = 'site-nature-effects';
  const GREEN = ['#688d4f', '#8eaa6a', '#b79b55', '#547c48'];
  let scrollFrame = 0;
  let maxScrollProgress = 0;
  let currentPageKey = `${location.pathname}${location.search}`;
  let landingPositions = [];

  const createElement = (tag, className) => {
    const node = document.createElement(tag);
    node.className = className;
    return node;
  };

  function addMovingLeaves(layer) {
    const count = window.matchMedia('(max-width: 640px)').matches ? 12 : 24;
    const widths = [10, 13, 16, 12, 18, 11, 15, 13, 17];
    const positions = [];
    for (let index = 0; index < count; index += 1) {
      const leaf = createElement('span', 'site-falling-leaf');
      const left = 2 + Math.random() * 96;
      const endX = Math.round((Math.random() - .5) * 150);
      leaf.style.setProperty('--leaf-left', `${left.toFixed(1)}vw`);
      leaf.style.setProperty('--leaf-width', `${widths[index % widths.length]}px`);
      leaf.style.setProperty('--leaf-color', GREEN[index % GREEN.length]);
      leaf.style.setProperty('--leaf-duration', `${13 + Math.random() * 9}s`);
      leaf.style.setProperty('--leaf-delay', `${-Math.random() * 20}s`);
      leaf.style.setProperty('--leaf-mid-x', `${Math.round((Math.random() - .5) * 70)}px`);
      leaf.style.setProperty('--leaf-drift', `${Math.round((Math.random() - .5) * 110)}px`);
      leaf.style.setProperty('--leaf-end-x', `${endX}px`);
      positions.push(Math.min(98, Math.max(2, left + endX / Math.max(1, window.innerWidth) * 100)));
      layer.append(leaf);
    }
    return positions;
  }

  function ensurePile(footer, fallPositions) {
    let pile = footer.querySelector('.site-leaf-pile');
    if (pile) return pile;
    pile = createElement('div', 'site-leaf-pile');
    pile.setAttribute('aria-hidden', 'true');
    const count = fallPositions.length || (window.matchMedia('(max-width: 640px)').matches ? 12 : 24);
    for (let index = 0; index < count; index += 1) {
      const leaf = createElement('span', 'site-piled-leaf');
      leaf.dataset.landing = String(.32 + (index / Math.max(1, count - 1)) * .56);
      const fallPosition = fallPositions[index] ?? (index / Math.max(1, count - 1) * 96 + 2);
      leaf.style.setProperty('--pile-left', `${fallPosition.toFixed(1)}%`);
      leaf.style.setProperty('--pile-bottom', `${Math.round(Math.random() * 14)}px`);
      leaf.style.setProperty('--pile-width', `${10 + Math.round(Math.random() * 8)}px`);
      leaf.style.setProperty('--pile-rotation', `${Math.round(Math.random() * 150 - 65)}deg`);
      leaf.style.setProperty('--pile-color', GREEN[index % GREEN.length]);
      pile.append(leaf);
    }
    footer.prepend(pile);
    return pile;
  }

  function updateScrollEffects() {
    scrollFrame = 0;
    const pageKey = `${location.pathname}${location.search}`;
    if (pageKey !== currentPageKey) {
      currentPageKey = pageKey;
      maxScrollProgress = 0;
    }
    const body = document.body;
    const hero = document.querySelector('#main > .hero');
    body.classList.toggle('site-nature-home', Boolean(hero));
    body.classList.toggle('site-nature-active', !hero || hero.getBoundingClientRect().bottom <= 0);
    if (body.classList.contains('site-nature-active')) {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const mobile = window.matchMedia('(max-width: 640px)').matches;
      const offset = reduceMotion ? 0 : -Math.min(window.scrollY * (mobile ? .025 : .035), mobile ? 16 : 28);
      body.style.setProperty('--site-tree-offset', `${offset.toFixed(1)}px`);
    }
    const pile = document.querySelector('.site-footer .site-leaf-pile');
    if (!pile) return;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    maxScrollProgress = Math.max(maxScrollProgress, progress);
    pile.querySelectorAll('.site-piled-leaf').forEach((leaf) => {
      leaf.classList.toggle('is-landed', maxScrollProgress >= Number(leaf.dataset.landing));
    });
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
    let layer = document.getElementById(EFFECTS_ID);
    if (!layer) {
      layer = createElement('div', 'site-nature-effects');
      layer.id = EFFECTS_ID;
      layer.setAttribute('aria-hidden', 'true');
      landingPositions = addMovingLeaves(layer);
      document.body.append(layer);
    }
    ensurePile(footer, landingPositions);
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
