"use client";
import { useEffect, useRef, useState } from 'react';

const scripts = {
  home: ['/header-scroll.js?v=header-parity-20261209-2', '/content.js?v=seo-routes-20261210', '/site.js?v=stats-program-dedup-loading-20261214', '/site-effects.js?v=site-tree-footer-height-20261214'],
  subpage: ['/header-scroll.js?v=header-parity-20261209-2', '/content.js?v=seo-routes-20261210', '/subpage.js?v=stats-program-dedup-loading-20261214', '/footer.js?v=shared-footer-20261206', '/site-effects.js?v=site-tree-footer-height-20261214'],
  detail: ['/header-scroll.js?v=header-parity-20261209-2', '/content.js?v=seo-routes-20261210', '/detail.js?v=seo-routes-20261210', '/footer.js?v=shared-footer-20261206', '/site-effects.js?v=site-tree-footer-height-20261214'],
};

// Body classes are set by the legacy templates themselves, not by the exported HTML.
const bodyClasses = { home: '', subpage: 'subpage-body', detail: 'detail-body' };

// Only these routes are real pages in the static export; anything else keeps normal navigation.
const isPagePath = (pathname) => pathname === '/' || /^\/(?:ar|en)(?:\/(?:subpage|detail(?:\/(?:news|projects)\/[A-Za-z0-9_-]+)?|about|programs|projects|news|gallery|partners|support|contact))?\/?$/.test(pathname);

const kindForPath = (pathname) => {
  if (/^\/(?:ar|en)\/(?:subpage|about|programs|projects|news|gallery|partners|support|contact)\/?$/.test(pathname)) return 'subpage';
  if (/^\/(?:ar|en)\/detail(?:\/|$)/.test(pathname)) return 'detail';
  return 'home';
};

const languageForPath = (pathname) => (/^\/en(\/|$)/.test(pathname) ? 'en' : 'ar');

// Load the legacy page scripts in dependency order after the template mounts.
function loadScript(src) {
  window.__caadeScriptPromises ||= {};
  if (window.__caadeScriptPromises[src]) return window.__caadeScriptPromises[src];
  window.__caadeScriptPromises[src] = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-caade-src="${src}"]`);
    if (existing) { resolve(); return; }
    const script = document.createElement('script');
    script.src = src;
    script.dataset.caadeSrc = src;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Unable to load ${src}`));
    document.body.append(script);
  });
  return window.__caadeScriptPromises[src];
}

export default function LegacyPage({ html, language, kind }) {
  const hostRef = useRef(null);
  const scriptsRef = useRef(new Map());
  // The view currently rendered in the shell; the URL alone cannot tell us this during popstate.
  const viewRef = useRef('');
  const [status, setStatus] = useState('loading');
  const [showActions, setShowActions] = useState(false);

  useEffect(() => {
    const authParams = new URLSearchParams(window.location.hash.slice(1));
    if (authParams.has('error_code') || authParams.get('type') === 'recovery') {
      window.location.replace(`/admin/${window.location.hash}`);
    }
  }, []);

  useEffect(() => {
    setShowActions(true);
  }, []);

  // First paint: boot the legacy script chain once for the server-rendered markup.
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.body.className = html.bodyClass || '';
    let cancelled = false;
    (async () => {
      for (const src of scripts[kind]) {
        if (cancelled) return;
        await loadScript(src);
      }
    })().then(() => { if (!cancelled) setStatus('ready'); }).catch((error) => {
      console.error('Unable to initialize the page:', error);
      if (!cancelled) setStatus('error');
    });
    return () => { cancelled = true; };
  }, [html.bodyClass, kind, language]);

  // Client-side navigation: swap the rendered markup in place and re-run only the page script,
  // so moving between the homepage and the subpages never reloads the document.
  useEffect(() => {
    let disposed = false;
    viewRef.current = location.pathname + location.search;

    const runPageScript = async (src) => {
      let text = scriptsRef.current.get(src);
      if (!text) {
        const response = await fetch(src, { credentials: 'same-origin' });
        if (!response.ok) throw new Error(`Unable to load ${src}`);
        text = await response.text();
        scriptsRef.current.set(src, text);
      }
      // A fresh scope avoids "already declared" errors when the same script runs twice.
      // eslint-disable-next-line no-new-func
      new Function(text)();
    };

    const navigate = async (url) => {
      const target = url.pathname + url.search;
      if (target === viewRef.current) {
        if (url.hash) document.querySelector(url.hash)?.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      const response = await fetch(url.href, { credentials: 'same-origin' });
      if (!response.ok) { location.href = url.href; return; }
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      const shell = doc.querySelector('.legacy-page-shell > div');
      const host = hostRef.current;
      if (!shell || !host) { location.href = url.href; return; }

      const targetKind = kindForPath(url.pathname);
      const targetLanguage = languageForPath(url.pathname);

      host.innerHTML = shell.innerHTML.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');
      document.body.className = bodyClasses[targetKind] || '';
      document.documentElement.lang = targetLanguage;
      document.documentElement.dir = targetLanguage === 'ar' ? 'rtl' : 'ltr';
      if (doc.title) document.title = doc.title;

      history.pushState({ caade: true }, '', url.href);
      viewRef.current = target;
      window.scrollTo({ top: 0, behavior: 'auto' });
      for (const src of scripts[targetKind].slice(2)) await runPageScript(src);
      if (disposed) return;
      window.dispatchEvent(new Event('caade:page-rendered'));
      if (url.hash) document.querySelector(url.hash)?.scrollIntoView({ behavior: 'auto' });
    };

    const onClick = (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const toggle = event.target.closest?.('#languageToggle');
      if (toggle) {
        event.preventDefault();
        event.stopPropagation();
        const target = languageForPath(location.pathname) === 'ar' ? 'en' : 'ar';
        const path = location.pathname.replace(/^\/(ar|en)(?=\/|$)/, `/${target}`);
        navigate(new URL(`${path}${location.search}`, location.href)).catch(() => { location.href = `${path}${location.search}`; });
        return;
      }

      const anchor = event.target.closest?.('a[href]');
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;
      const raw = anchor.getAttribute('href');
      if (!raw || raw.startsWith('#') || /^(mailto:|tel:|javascript:)/i.test(raw)) return;

      const url = new URL(raw, location.href);
      if (url.origin !== location.origin) return;
      if (!isPagePath(url.pathname)) return;

      event.preventDefault();
      navigate(url).catch(() => { location.href = url.href; });
    };

    const onPopState = () => {
      navigate(new URL(location.href)).catch(() => window.location.reload());
    };

    document.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onPopState);
    return () => {
      disposed = true;
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  const isEnglish = language === 'en';
  return <>
    {status !== 'ready' && <p className={`legacy-status legacy-status--${status}`} role={status === 'error' ? 'alert' : 'status'} aria-live="polite">
      {status === 'error' ? (isEnglish ? 'The page could not load. Please refresh and try again.' : 'تعذر تحميل الصفحة. يرجى تحديثها والمحاولة مرة أخرى.') : (isEnglish ? 'Loading…' : 'جارٍ تحميل الصفحة…')}
    </p>}
    <div className="legacy-page-shell">
      <div ref={hostRef} dangerouslySetInnerHTML={{ __html: html.body }} />
      {showActions && (
        <aside className="site-floating-actions" aria-label={isEnglish ? 'Quick actions' : 'إجراءات سريعة'}>
          <a className="floating-action floating-action--primary" href={`/${language}/support/`}>{isEnglish ? 'Support us' : 'ادعمنا'}</a>
          <div className="floating-social-actions" role="group" aria-label={isEnglish ? 'Social media' : 'التواصل الاجتماعي'}>
            <a className="floating-social-link floating-social-link--whatsapp" href="https://wa.me/970599807090" target="_blank" rel="noopener noreferrer" aria-label={isEnglish ? 'Contact us via WhatsApp' : 'تواصل معنا عبر واتساب'} title="WhatsApp">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12.04 2a9.96 9.96 0 0 0-8.55 15.07L2.15 22l5.08-1.31A9.96 9.96 0 1 0 12.04 2Zm0 18.2a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3 .78.8-2.92-.2-.3A8.2 8.2 0 1 1 12.04 20.2Z"/><path d="M17.5 14.5l-1.6-.8a.9.9 0 0 0-1 .2l-.7.8a7.7 7.7 0 0 1-3.3-3.3l.8-.7a.9.9 0 0 0 .2-1l-.8-1.6a.9.9 0 0 0-1.1-.4l-.9.3a1 1 0 0 0-.7.9A9.5 9.5 0 0 0 17 18a1 1 0 0 0 .9-.7l.3-.9a.9.9 0 0 0-.7-1.1Z"/></svg>
            </a>
            <a className="floating-social-link floating-social-link--facebook" href="https://www.facebook.com/p/%D8%A7%D9%84%D8%AC%D9%85%D8%B9%D9%8A%D8%A9-%D8%A7%D9%84%D8%AA%D8%B9%D8%A7%D9%88%D9%86%D9%8A%D8%A9-%D9%84%D9%84%D8%AA%D9%86%D9%85%D9%8A%D8%A9-%D8%A7%D9%84%D8%B2%D8%B1%D8%A7%D8%B9%D9%8A%D8%A9-%D9%88%D8%A7%D9%84%D8%A8%D9%8A%D8%A6%D8%A9-%D8%BA%D8%B2%D8%A9-100076959926696" target="_blank" rel="noopener noreferrer" aria-label={isEnglish ? 'Follow us on Facebook' : 'تابعونا على فيسبوك'} title="Facebook">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15.3 24V13.1h3.66l.55-4.25H15.3V6.14c0-1.23.34-2.07 2.1-2.07h2.24V.27C19.25.1 17.9 0 16.34 0c-3.3 0-5.57 2.01-5.57 5.7v3.15H7.03v4.25h3.74V24h4.53Z"/></svg>
            </a>
          </div>
          <button className="floating-action floating-action--top" type="button" aria-label={isEnglish ? 'Back to top' : 'العودة إلى الأعلى'} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>↑</button>
        </aside>
      )}
    </div>
  </>;
}
