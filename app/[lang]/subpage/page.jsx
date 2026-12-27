import { Suspense } from 'react';
import { QuerySubpageClient } from '../../../src/features/site/components/QueryRouteClient';
import { getPublicPageData } from '../../../src/features/site/data/page-data';

export const metadata = { robots: { index: false, follow: true } };

export default async function LegacySubpageRoute({ params }) {
  const { lang } = await params;
  const { initialPayload, cmsConfig } = await getPublicPageData();
  return (
    <Suspense
      fallback={
        <main className="subpage-main" id="subpageMain">
          <div className="container subpage-content">
            <p className="empty-content">
              {lang === 'en' ? 'Loading page content…' : 'جارٍ تحميل محتوى الصفحة…'}
            </p>
          </div>
        </main>
      }
    >
      <QuerySubpageClient language={lang} initialPayload={initialPayload} cmsConfig={cmsConfig} />
    </Suspense>
  );
}
