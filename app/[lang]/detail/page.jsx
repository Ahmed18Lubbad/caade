import { Suspense } from 'react';
import { QueryDetailClient } from '../../../src/features/site/components/QueryRouteClient';
import { getPublicPageData } from '../../../src/features/site/data/page-data';

export const metadata = { robots: { index: false, follow: true } };

export default async function QueryDetailPage({ params }) {
  const { lang } = await params;
  const { initialPayload, cmsConfig } = await getPublicPageData();
  return (
    <Suspense
      fallback={
        <main className="detail-page container" id="detailContent">
          <p className="empty-content">
            {lang === 'en' ? 'Loading content…' : 'جارٍ تحميل المحتوى…'}
          </p>
        </main>
      }
    >
      <QueryDetailClient language={lang} initialPayload={initialPayload} cmsConfig={cmsConfig} />
    </Suspense>
  );
}
