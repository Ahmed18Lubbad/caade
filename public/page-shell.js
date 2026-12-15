// Lightweight page bootstrap and same-origin navigation for the static export.
(() => {
  const shell = document.querySelector('.legacy-page-shell');
  const host = document.getElementById('legacyPageHost');
  const status = document.getElementById('legacyStatus');
  if (!shell || !host) return;

  const scripts = {
    home: ['/header-scroll.js?v=logo-webp-20261215', '/content.js?v=seo-routes-20261210', '/site.js?v=media-webp-20261215', '/site-effects.js?v=site-tree-footer-height-20261214'],
    subpage: ['/header-scroll.js?v=logo-webp-20261215', '/content.js?v=seo-routes-20261210', '/subpage.js?v=media-webp-20261215', '/footer.js?v=shared-footer-20261206', '/site-effects.js?v=site-tree-footer-height-20261214'],
    detail: ['/header-scroll.js?v=logo-webp-20261215', '/content.js?v=seo-routes-20261210', '/detail.js?v=media-webp-20261215', '/footer.js?v=shared-footer-20261206', '/site-effects.js?v=site-tree-footer-height-20261214'],
  };
  const bodyClasses = { home: '', subpage: 'subpage-body', detail: 'detail-body' };
  const scriptTextCache = new Map();
  let view = location.pathname + location.search;

  const isPagePath = pathname => pathname === '/' || /^\/(?:ar|en)(?:\/(?:subpage|detail(?:\/(?:news|projects)\/[A-Za-z0-9_-]+)?|about|programs|projects|news|gallery|partners|support|contact))?\/?$/.test(pathname);
  const kindForPath = pathname => /^\/(?:ar|en)\/(?:subpage|about|programs|projects|news|gallery|partners|support|contact)\/?$/.test(pathname)
    ? 'subpage'
    : /^\/(?:ar|en)\/detail(?:\/|$)/.test(pathname) ? 'detail' : 'home';
  const languageForPath = pathname => /^\/en(?:\/|$)/.test(pathname) ? 'en' : 'ar';

  function setError(message) {
    if (!status) return;
    status.hidden = false;
    status.className = 'legacy-status legacy-status--error';
    status.setAttribute('role', 'alert');
    status.textContent = message;
  }

  function loadScript(src) {
    window.__caadeScriptPromises ||= {};
    if (window.__caadeScriptPromises[src]) return window.__caadeScriptPromises[src];
    window.__caadeScriptPromises[src] = new Promise((resolve, reject) => {
      const existing = [...document.scripts].find(script => script.dataset.caadeSrc === src);
      if (existing) { resolve(); return; }
      const script = document.createElement('script');
      script.src = src;
      script.dataset.caadeSrc = src;
      script.async = false;
      script.onload = resolve;
      script.onerror = () => reject(new Error(`Unable to load ${src}`));
      document.body.append(script);
    });
    return window.__caadeScriptPromises[src];
  }

  async function runPageScript(src) {
    let text = scriptTextCache.get(src);
    if (!text) {
      const response = await fetch(src, { credentials: 'same-origin' });
      if (!response.ok) throw new Error(`Unable to load ${src}`);
      text = await response.text();
      scriptTextCache.set(src, text);
    }
    // Run page scripts in a fresh scope to allow repeated SPA navigation.
    // eslint-disable-next-line no-new-func
    new Function(text)();
  }

  function ensurePageStyles(kind) {
    const existing = [...document.querySelectorAll('link[rel="stylesheet"]')]
      .find(link => new URL(link.href, location.href).pathname === '/subpage.css');
    if (kind === 'home') {
      existing?.remove();
      return Promise.resolve();
    }
    if (existing) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/subpage.css?v=subpage-loading-skeleton-20261214';
      link.onload = resolve;
      link.onerror = () => reject(new Error('Unable to load subpage styles'));
      document.head.append(link);
    });
  }

  async function navigate(url, pushHistory = true) {
    const target = url.pathname + url.search;
    if (target === view) {
      if (url.hash) document.querySelector(url.hash)?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    const response = await fetch(url.href, { credentials: 'same-origin' });
    if (!response.ok) { location.href = url.href; return; }
    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    const nextHost = doc.querySelector('#legacyPageHost');
    if (!nextHost) { location.href = url.href; return; }

    const targetKind = kindForPath(url.pathname);
    const targetLanguage = languageForPath(url.pathname);
    shell.dataset.pageKind = targetKind;
    shell.dataset.language = targetLanguage;
    await ensurePageStyles(targetKind);
    host.innerHTML = nextHost.innerHTML.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');
    document.body.className = bodyClasses[targetKind] || '';
    document.documentElement.lang = targetLanguage;
    document.documentElement.dir = targetLanguage === 'ar' ? 'rtl' : 'ltr';
    if (doc.title) document.title = doc.title;
    if (pushHistory) history.pushState({ caade: true }, '', url.href);
    view = target;
    window.scrollTo({ top: 0, behavior: 'auto' });

    try {
      for (const src of (scripts[targetKind] || []).slice(2)) await runPageScript(src);
      window.dispatchEvent(new Event('caade:page-rendered'));
      const supportAction = document.getElementById('floatingSupportAction');
      if (supportAction) {
        supportAction.href = `/${targetLanguage}/support/`;
        supportAction.textContent = targetLanguage === 'en' ? 'Support us' : 'ادعمنا';
      }
      if (url.hash) document.querySelector(url.hash)?.scrollIntoView({ behavior: 'auto' });
    } catch (error) {
      console.error('Unable to initialize the page:', error);
      setError(targetLanguage === 'en' ? 'The page could not load. Please refresh and try again.' : 'تعذر تحميل الصفحة. يرجى تحديثها والمحاولة مرة أخرى.');
    }
  }

  async function start() {
    const language = shell.dataset.language || languageForPath(location.pathname);
    const kind = shell.dataset.pageKind || 'home';
    document.body.className = bodyClasses[kind] || '';
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';

    const authParams = new URLSearchParams(location.hash.slice(1));
    if (authParams.has('error_code') || authParams.get('type') === 'recovery') {
      location.replace(`/admin/${location.hash}`);
      return;
    }

    try {
      for (const src of scripts[kind] || []) await loadScript(src);
      if (status) status.hidden = true;
    } catch (error) {
      console.error('Unable to initialize the page:', error);
      setError(language === 'en' ? 'The page could not load. Please refresh and try again.' : 'تعذر تحميل الصفحة. يرجى تحديثها والمحاولة مرة أخرى.');
    }

    document.addEventListener('click', event => {
      const backToTop = event.target.closest?.('.floating-action--top');
      if (backToTop) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const toggle = event.target.closest?.('#languageToggle');
      if (toggle) {
        event.preventDefault();
        event.stopPropagation();
        const targetLanguage = languageForPath(location.pathname) === 'ar' ? 'en' : 'ar';
        const path = /^\/(?:ar|en)(?=\/|$)/.test(location.pathname)
          ? location.pathname.replace(/^\/(?:ar|en)(?=\/|$)/, `/${targetLanguage}`)
          : `/${targetLanguage}${location.pathname === '/' ? '/' : location.pathname}`;
        navigate(new URL(`${path}${location.search}`, location.href)).catch(() => { location.href = `${path}${location.search}`; });
        return;
      }

      const anchor = event.target.closest?.('a[href]');
      if (!anchor || anchor.target && anchor.target !== '_self' || anchor.hasAttribute('download')) return;
      const raw = anchor.getAttribute('href');
      if (!raw || raw.startsWith('#') || /^(mailto:|tel:|javascript:)/i.test(raw)) return;
      const url = new URL(raw, location.href);
      if (url.origin !== location.origin || !isPagePath(url.pathname)) return;
      event.preventDefault();
      navigate(url).catch(() => { location.href = url.href; });
    }, true);

    window.addEventListener('popstate', () => navigate(new URL(location.href), false).catch(() => location.reload()));
  }

  start();
})();
