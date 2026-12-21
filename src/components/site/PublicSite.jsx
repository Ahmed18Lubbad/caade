'use client';

import { useEffect, useMemo, useState } from 'react';
import { combineSitePayload } from '../../lib/site-content';
import { SiteHeader, SiteFooter } from './SiteChrome';
import { DetailPage } from './DetailPage';
import { HomePage } from './HomePage';
import { NatureEffects } from './NatureEffects';
import { FloatingActions, GalleryLightbox } from './SiteOverlays';
import { Subpage } from './SectionPages';

export default function PublicSite({
  language,
  pageKind,
  section,
  collection,
  detailId,
  mode,
  queryCollection,
  queryId,
  initialPayload,
  cmsConfig,
}) {
  const [data, setData] = useState(() => combineSitePayload(initialPayload));
  const [menuOpen, setMenuOpen] = useState(false);
  const [lightboxItems, setLightboxItems] = useState([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const staticIds = useMemo(
    () =>
      new Set(
        ['news', 'projects'].flatMap((kind) =>
          ['ar', 'en'].flatMap((lang) =>
            (initialPayload?.[lang]?.[kind] || []).map((item) => kind + ':' + item.id),
          ),
        ),
      ),
    [initialPayload],
  );

  useEffect(() => {
    setData(combineSitePayload(initialPayload));
    setLoadError(false);
  }, [initialPayload]);

  useEffect(() => {
    const baseUrl = String(cmsConfig?.supabaseUrl || '')
      .trim()
      .replace(/\/+$/, '');
    if (!baseUrl || !cmsConfig?.supabaseAnonKey) return undefined;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4000);
    fetch(baseUrl + '/rest/v1/site_content?id=eq.1&select=payload', {
      headers: {
        apikey: cmsConfig.supabaseAnonKey,
        Authorization: 'Bearer ' + cmsConfig.supabaseAnonKey,
      },
      cache: 'no-store',
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error('Could not load the latest published content.');
        return response.json();
      })
      .then((rows) => {
        const published = rows[0]?.payload;
        if (published?.ar && published?.en && Array.isArray(published.fieldGallery)) {
          setData(combineSitePayload(published));
          setLoadError(false);
        }
      })
      .catch(() => setLoadError(true))
      .finally(() => window.clearTimeout(timeout));
    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [cmsConfig?.supabaseUrl, cmsConfig?.supabaseAnonKey, initialPayload]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'en' ? 'ltr' : 'rtl';
    document.body.classList.toggle('english-layout', language === 'en');
    document.body.classList.toggle('subpage-body', pageKind === 'section');
    document.body.classList.toggle('detail-body', pageKind.indexOf('detail') === 0);
    document.body.classList.toggle('subpage-projects-page', section === 'projects');
    document.body.classList.toggle('subpage-programs-page', section === 'programs');
    document.body.classList.toggle('subpage-news-page', section === 'news');
    return () => {
      document.body.classList.remove(
        'subpage-body',
        'detail-body',
        'english-layout',
        'subpage-projects-page',
        'subpage-programs-page',
        'subpage-news-page',
      );
    };
  }, [language, pageKind, section]);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, []);

  useEffect(() => {
    const updateHeader = () => {
      const header = document.querySelector('.site-header');
      const surface = header?.querySelector('.header-inner');
      if (!header || !surface) return;
      const compact = window.scrollY > 24;
      header.classList.toggle('is-compact', compact);
      surface.style.setProperty('background-color', compact ? '#174b31' : '#fff', 'important');
      surface.style.setProperty('background-image', 'none', 'important');
      header.querySelectorAll('.brand-mark img').forEach((image) => {
        image.src = compact
          ? '/media/site/caade-logo-light.webp'
          : '/media/site/caade-logo-dark.webp';
      });
      header.style.setProperty('--header-opacity', '0.25');
      header.style.setProperty('--header-light-opacity', '0.25');
    };
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        updateHeader();
      });
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    updateHeader();
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [language, pageKind, section]);

  useEffect(() => {
    const selectors =
      '.feature-story, .impact-band, .program-section, .news-section, .projects-section, .stories-section, .gallery-section, .partners-section, .support-section, .footer-contact-compact';
    const elements = document.querySelectorAll(selectors);
    if (
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      elements.forEach((element) => {
        element.classList.add('is-revealed');
        if (element.matches('.program-section')) element.classList.add('is-visible');
      });
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal-on-scroll', 'is-revealed');
            if (entry.target.matches('.program-section')) entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.1 },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [data, pageKind, section]);

  const openImage = (items, id) => {
    const normalized = items.map((item) =>
      typeof item === 'string' ? { id: item, image: item, title: '' } : item,
    );
    const index = Math.max(
      0,
      normalized.findIndex((item) => item.id === id),
    );
    setLightboxItems(normalized);
    setLightboxIndex(index);
  };
  const closeImage = () => setLightboxItems([]);
  const pageDetail =
    pageKind === 'detail'
      ? (data[collection] || []).find((item) => item.id === detailId)
      : pageKind === 'query-detail'
        ? (data[queryCollection] || []).find((item) => item.id === queryId)
        : null;
  const validQueryCollection =
    queryCollection === 'news' || queryCollection === 'projects' ? queryCollection : 'news';
  const pageMode = pageKind === 'query-detail' ? 'query-detail' : mode;

  return (
    <div className="site-page-shell" data-language={language} data-page-kind={pageKind}>
      <a
        className="skip-link"
        href={
          pageKind === 'home' ? '#main' : pageKind === 'section' ? '#subpageMain' : '#detailContent'
        }
      >
        {language === 'en' ? 'Skip to content' : 'انتقل إلى المحتوى'}
      </a>
      <SiteHeader
        language={language}
        data={data}
        pageKind={pageKind}
        section={section}
        collection={validQueryCollection}
        detailId={detailId || queryId}
        mode={pageMode}
        menuOpen={menuOpen}
        setMenuOpen={setMenuOpen}
      />
      {pageKind === 'home' ? (
        <HomePage language={language} data={data} staticIds={staticIds} onOpenImage={openImage} />
      ) : pageKind === 'section' ? (
        <Subpage
          language={language}
          section={section}
          data={data}
          staticIds={staticIds}
          onOpenImage={openImage}
        />
      ) : (
        <DetailPage
          language={language}
          collection={collection || validQueryCollection}
          item={pageDetail}
          staticIds={staticIds}
          onOpenImage={openImage}
        />
      )}
      <SiteFooter language={language} data={data} />
      <FloatingActions language={language} data={data} />
      <NatureEffects pageKind={pageKind} />
      {lightboxItems.length > 0 && (
        <GalleryLightbox
          items={lightboxItems}
          index={lightboxIndex}
          setIndex={setLightboxIndex}
          onClose={closeImage}
          language={language}
        />
      )}
      {loadError && (
        <span className="sr-only" role="status">
          {language === 'en'
            ? 'Showing the latest available local content.'
            : 'يتم عرض آخر محتوى محفوظ محليًا.'}
        </span>
      )}
    </div>
  );
}
