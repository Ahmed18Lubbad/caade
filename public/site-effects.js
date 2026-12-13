(() => {
  if (window.__caadeNatureEffectsStarted) return;
  window.__caadeNatureEffectsStarted = true;

  const EFFECTS_ID = 'site-nature-effects';
  const GREEN = ['#688d4f', '#8eaa6a', '#b79b55', '#547c48'];
  let currentHero = null;
  let heroObserver = null;
  let scrollFrame = 0;

  const createElement = (tag, className) => {
    const node = document.createElement(tag);
    node.className = className;
    return node;
  };

  function addMovingLeaves(layer) {
    const count = window.matchMedia('(max-width: 640px)').matches ? 4 : 9;
    const widths = [10, 13, 16, 12, 18, 11, 15, 13, 17];
    for (let index = 0; index < count; index += 1) {
      const leaf = createElement('span', 'site-falling-leaf');
      const left = 3 + Math.random() * 26;
      leaf.style.setProperty('--leaf-left', `${left.toFixed(1)}vw`);
      leaf.style.setProperty('--leaf-width', `${widths[index]}px`);
      leaf.style.setProperty('--leaf-color', GREEN[index % GREEN.length]);
      leaf.style.setProperty('--leaf-duration', `${13 + Math.random() * 9}s`);
      leaf.style.setProperty('--leaf-delay', `${-Math.random() * 20}s`);
      leaf.style.setProperty('--leaf-mid-x', `${Math.round((Math.random() - .5) * 70)}px`);
      leaf.style.setProperty('--leaf-drift', `${Math.round((Math.random() - .5) * 110)}px`);
      leaf.style.setProperty('--leaf-end-x', `${Math.round((Math.random() - .5) * 150)}px`);
      layer.append(leaf);
    }
  }

  function ensurePile(footer) {
    let pile = footer.querySelector('.site-leaf-pile');
    if (pile) return pile;
    pile = createElement('div', 'site-leaf-pile');
    pile.setAttribute('aria-hidden', 'true');
    const count = window.matchMedia('(max-width: 640px)').matches ? 12 : 18;
    for (let index = 0; index < count; index += 1) {
      const leaf = createElement('span', 'site-piled-leaf');
      leaf.dataset.landing = String(.32 + (index / Math.max(1, count - 1)) * .56);
      leaf.style.setProperty('--pile-left', `${(index / count * 92 + Math.random() * 4).toFixed(1)}%`);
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
    const body = document.body;
    if (body.classList.contains('site-nature-active')) {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const mobile = window.matchMedia('(max-width: 640px)').matches;
      const offset = reduceMotion ? 0 : -Math.min(window.scrollY * (mobile ? .07 : .13), mobile ? 70 : 220);
      body.style.setProperty('--site-tree-offset', `${offset.toFixed(1)}px`);
    }
    const pile = document.querySelector('.site-footer .site-leaf-pile');
    if (!pile) return;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    pile.querySelectorAll('.site-piled-leaf').forEach((leaf) => {
      leaf.classList.toggle('is-landed', progress >= Number(leaf.dataset.landing));
    });
  }

  function scheduleScrollUpdate() {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(updateScrollEffects);
  }

  function watchHomepageHero(hero) {
    if (hero === currentHero) {
      if (!hero) {
        document.body.classList.remove('site-nature-home');
        document.body.classList.add('site-nature-active');
      }
      return;
    }
    heroObserver?.disconnect();
    currentHero = hero;
    if (!hero) {
      document.body.classList.remove('site-nature-home');
      document.body.classList.add('site-nature-active');
      return;
    }
    document.body.classList.add('site-nature-home');
    document.body.classList.remove('site-nature-active');
    if (!('IntersectionObserver' in window)) return;
    heroObserver = new IntersectionObserver(([entry]) => {
      if (currentHero !== hero || !hero.isConnected) return;
      document.body.classList.toggle('site-nature-active', !entry.isIntersecting);
      scheduleScrollUpdate();
    }, { threshold: 0 });
    heroObserver.observe(hero);
  }

  function mountEffects() {
    const header = document.querySelector('#siteHeader');
    const footer = document.querySelector('.site-footer');
    if (!header || !footer) {
      document.body.classList.remove('site-nature-page', 'site-nature-home', 'site-nature-active');
      heroObserver?.disconnect();
      currentHero = null;
      document.getElementById(EFFECTS_ID)?.remove();
      return;
    }
    document.body.classList.add('site-nature-page');
    let layer = document.getElementById(EFFECTS_ID);
    if (!layer) {
      layer = createElement('div', 'site-nature-effects');
      layer.id = EFFECTS_ID;
      layer.setAttribute('aria-hidden', 'true');
      addMovingLeaves(layer);
      document.body.append(layer);
    }
    ensurePile(footer);
    watchHomepageHero(document.querySelector('#main > .hero'));
    scheduleScrollUpdate();
  }

  function start() {
    if (location.pathname.startsWith('/admin')) return;
    const observePublicPage = () => {
      const host = document.querySelector('.legacy-page-shell') || document.body;
      mountEffects();
      const contentObserver = new MutationObserver(mountEffects);
      contentObserver.observe(host, { childList: true, subtree: true });
      const bodyClassObserver = new MutationObserver(mountEffects);
      bodyClassObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
      window.addEventListener('resize', mountEffects, { passive: true });
    };
    if (document.querySelector('#siteHeader')) {
      observePublicPage();
      return;
    }
    const pageObserver = new MutationObserver(() => {
      if (!document.querySelector('#siteHeader')) return;
      pageObserver.disconnect();
      observePublicPage();
    });
    pageObserver.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
