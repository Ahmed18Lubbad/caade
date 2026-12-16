import PublicSite from '../src/components/site/PublicSite';
import { readContentPayload } from '../src/lib/content';

export const metadata = {
  title: 'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة (CAADE)',
  description: 'الجمعية التعاونية للتنمية الزراعية والبيئة في غزة: دعم المزارعين والأمن الغذائي وسبل العيش والزراعة المستدامة.',
  alternates: { canonical: '/ar/', languages: { ar: '/ar/', en: '/en/' } },
};

export default async function RootPage() {
  const initialPayload = await readContentPayload();
  const cmsConfig = {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
  };
  return <PublicSite language='ar' pageKind='home' initialPayload={initialPayload} cmsConfig={cmsConfig} />;
}
