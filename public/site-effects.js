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

  function landLeaf(fallingLeaf, pile) {
    const landedLeaf = createElement('span', 'site-piled-leaf');
    const left = parseFloat(fallingLeaf.dataset.landLeft) || 50;
    const isMobile = window.matchMedia('(max-width: 640px)').matches;
    landedLeaf.style.setProperty('--pile-left', `${left.toFixed(1)}%`);
    landedLeaf.style.setProperty('--pile-bottom', `${isMobile ? 12 + Math.random() * 7 : Math.random() * 14}px`);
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

  function updateScrollEffects() {
    scrollFrame = 0;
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
