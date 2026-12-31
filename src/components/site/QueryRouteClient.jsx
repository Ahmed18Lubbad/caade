'use client';

import { useSearchParams } from 'next/navigation';
import PublicSite from './PublicSite';

export function QueryDetailClient({ language, initialPayload, cmsConfig }) {
  const searchParams = useSearchParams();
  const collection = searchParams.get('collection') || '';
  const id = searchParams.get('id') || '';
  return (
    <PublicSite
      language={language}
      pageKind="query-detail"
      collection={collection}
      queryCollection={collection}
      queryId={id}
      initialPayload={initialPayload}
      cmsConfig={cmsConfig}
    />
  );
}

export function QuerySubpageClient({ language, initialPayload, cmsConfig }) {
  const searchParams = useSearchParams();
  const section = searchParams.get('page') || 'about';
  const supported = [
    'about',
    'programs',
    'weather',
    'projects',
    'news',
    'gallery',
    'partners',
    'support',
    'contact',
  ];
  const activeSection =
    section === 'stories' ? 'news' : supported.includes(section) ? section : 'about';
  return (
    <PublicSite
      language={language}
      pageKind="section"
      section={activeSection}
      initialPayload={initialPayload}
      cmsConfig={cmsConfig}
    />
  );
}
