import { Suspense } from 'react';
import { QueryDetailClient } from '../../../src/components/site/QueryRouteClient';
import { readContentPayload } from '../../../src/lib/content';

export const metadata = { robots: { index: false, follow: true } };

export default async function QueryDetailPage({ params }) {
  const { lang } = await params;
  const initialPayload = await readContentPayload();
  const cmsConfig = {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
  };
  return <Suspense fallback={<main className='detail-page container' id='detailContent'>
    <p className='empty-content'>{lang === 'en' ? 'Loading content…' : 'جارٍ تحميل المحتوى…'}</p>
  </main>}>
    <QueryDetailClient language={lang} initialPayload={initialPayload} cmsConfig={cmsConfig} />
  </Suspense>;
}
