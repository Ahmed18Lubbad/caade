import { Suspense } from 'react';
import { QuerySubpageClient } from '../../../src/components/site/QueryRouteClient';
import { readContentPayload } from '../../../src/lib/content';

export const metadata = { robots: { index: false, follow: true } };

export default async function LegacySubpageRoute({ params }) {
  const { lang } = await params;
  const initialPayload = await readContentPayload();
  const cmsConfig = {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
  };
  return <Suspense fallback={<main className='subpage-main' id='subpageMain'>
    <div className='container subpage-content'><p className='empty-content'>{lang === 'en' ? 'Loading page content…' : 'جارٍ تحميل محتوى الصفحة…'}</p></div>
  </main>}>
    <QuerySubpageClient language={lang} initialPayload={initialPayload} cmsConfig={cmsConfig} />
  </Suspense>;
}
