'use client';

import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { combineSitePayload } from '../../lib/site-content';
import { SiteHeader, SiteFooter } from './SiteChrome';
import { DetailPage } from './DetailPage';
import { HomePage } from './home';
import { NatureEffects } from './NatureEffects';
import { FloatingActions, GalleryLightbox } from './SiteOverlays';
import { Subpage } from './SectionPages';

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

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

  useBrowserLayoutEffect(() => {
    const programSection = document.getElementById('programs');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      programSection?.classList.add('is-visible');
      return () => programSection?.classList.remove('is-visible');
    }

    const selector = [
      'main > .hero',
      'main > .subpage-hero',
      'main .section-heading',
      'main .impact-heading',
      'main .impact-note',
      'main article',
      'main figure',
      'main .detail-back',
      'main .detail-image',
      'main .detail-gallery-item',
      'main .partners-lead',
      'main .support-cta-wrap',
      'main .gallery-filters',
      'main .partner-subpage-logo',
      'main .subpage-hero-copy',
      'main .subpage-fact',
      'main .subpage-project',
      'main .subpage-gallery-item',
      'main .contact-information-panel',
      'main .contact-message-form',
      'footer .footer-org',
      'footer .footer-link-column',
      'footer .footer-bottom-wrap',
    ].join(',');
    const targets = Array.from(document.querySelectorAll(selector));
    if (!targets.length) return undefined;

    const body = document.body;
    let previousScrollY = window.scrollY;
    let frame = 0;
    let active = true;

    const setMotionState = (element, visible, exiting = false) => {
      element.classList.toggle('is-motion-visible', visible);
      element.classList.toggle('is-motion-exiting', exiting);
    };

    targets.forEach((element) => {
      element.classList.add('scroll-motion-target');
      const bounds = element.getBoundingClientRect();
      setMotionState(element, bounds.bottom > 0 && bounds.top < window.innerHeight);
    });
    if (programSection) {
      const bounds = programSection.getBoundingClientRect();
      programSection.classList.toggle('is-visible', bounds.bottom > 0 && bounds.top < window.innerHeight);
    }
    body.classList.add('scroll-motion-ready');

    const updateMotion = () => {
      frame = 0;
      if (!active) return;

      const scrollY = window.scrollY;
      const direction = scrollY > previousScrollY ? 1 : scrollY < previousScrollY ? -1 : 0;
      previousScrollY = scrollY;

      const viewportHeight = window.innerHeight || 1;
      const enterLine = viewportHeight * 0.58;
      const returnLine = viewportHeight * 0.4;
      const exitLine = viewportHeight * 0.25;

      targets.forEach((element) => {
        const bounds = element.getBoundingClientRect();
        const isVisible = element.classList.contains('is-motion-visible');

        if (direction > 0) {
          if (bounds.bottom <= exitLine) setMotionState(element, false, true);
          else if (!isVisible && bounds.top <= enterLine && bounds.bottom > exitLine)
            setMotionState(element, true);
          else if (bounds.top >= viewportHeight) setMotionState(element, false);
        } else if (direction < 0) {
          if (bounds.top >= viewportHeight) setMotionState(element, false);
          else if (!isVisible && bounds.bottom >= returnLine && bounds.top < viewportHeight)
            setMotionState(element, true);
        } else {
          setMotionState(element, bounds.bottom > 0 && bounds.top < viewportHeight);
        }
      });

      if (programSection) {
        const bounds = programSection.getBoundingClientRect();
        if (direction > 0) {
          if (bounds.bottom <= exitLine) programSection.classList.remove('is-visible');
          else if (bounds.top <= enterLine && bounds.bottom > exitLine)
            programSection.classList.add('is-visible');
        } else if (direction < 0) {
          if (bounds.top >= viewportHeight) programSection.classList.remove('is-visible');
          else if (bounds.bottom >= returnLine && bounds.top < viewportHeight)
            programSection.classList.add('is-visible');
        } else {
          programSection.classList.toggle(
            'is-visible',
            bounds.bottom > 0 && bounds.top < viewportHeight,
          );
        }
      }
    };

    const scheduleUpdate = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(updateMotion);
    };

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    window.addEventListener('orientationchange', scheduleUpdate, { passive: true });

    return () => {
      active = false;
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('orientationchange', scheduleUpdate);
      body.classList.remove('scroll-motion-ready');
      targets.forEach((element) => {
        element.classList.remove('scroll-motion-target', 'is-motion-visible', 'is-motion-exiting');
      });
      programSection?.classList.remove('is-visible');
    };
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
