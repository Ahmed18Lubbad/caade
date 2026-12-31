'use client';

import { lazy, Suspense } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { combineSitePayload } from '../../lib/site-content';
import { SiteHeader, SiteFooter } from './SiteChrome';
import { DetailPage } from './DetailPage';
import { HomePage } from './home';
const NatureEffects = lazy(() => import('./NatureEffects').then((m) => ({ default: m.NatureEffects })));
const GalleryLightbox = lazy(() => import('./SiteOverlays').then((m) => ({ default: m.GalleryLightbox })));
import { FloatingActions } from './SiteOverlays';
import { Subpage } from './SectionPages';
import { useSiteData } from './hooks/useSiteData';
import { usePageLocale } from './hooks/usePageLocale';
import { useHeaderScroll } from './hooks/useHeaderScroll';
import { useScrollMotion } from './hooks/useScrollMotion';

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
  const { data, loadError, staticIds } = useSiteData(initialPayload, cmsConfig);
  const [menuOpen, setMenuOpen] = useState(false);
  const [lightboxItems, setLightboxItems] = useState([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  usePageLocale(language, pageKind, section);
  useHeaderScroll(language, pageKind, section);
  useScrollMotion(data, pageKind, section);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, []);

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
  const detailCollection = pageKind === 'query-detail' ? queryCollection : collection;
  const relatedProgram =
    detailCollection === 'projects' && pageDetail?.programId
      ? (data.programs || []).find((program) => String(program.id) === String(pageDetail.programId))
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
          onOpenImage={openImage}
          relatedProgram={relatedProgram}
        />
      )}
      <SiteFooter language={language} data={data} />
      <FloatingActions language={language} data={data} />
      <Suspense fallback={null}>
        <NatureEffects pageKind={pageKind} />
      </Suspense>
      {lightboxItems.length > 0 && (
        <Suspense fallback={null}>
          <GalleryLightbox
            items={lightboxItems}
            index={lightboxIndex}
            setIndex={setLightboxIndex}
            onClose={closeImage}
            language={language}
          />
        </Suspense>
      )}
      {loadError && (
        <span className="sr-only" role="status">
          {language === 'en'
            ? 'Showing the latest available local content.'
            : 'يتم عرض آخر محتوى محفوظ محلياً.'}
        </span>
      )}
    </div>
  );
}
