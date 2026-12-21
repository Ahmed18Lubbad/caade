import PublicSite from '../src/components/site/PublicSite';
import { getPublicPageData } from '../src/lib/page-data';

export const metadata = {
  title: 'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة (CAADE)',
  description:
    'الجمعية التعاونية للتنمية الزراعية والبيئة في غزة: دعم المزارعين والأمن الغذائي وسبل العيش والزراعة المستدامة.',
  alternates: { canonical: '/ar/', languages: { ar: '/ar/', en: '/en/' } },
};

export default async function RootPage() {
  const { initialPayload, cmsConfig } = await getPublicPageData();
  return (
    <PublicSite
      language="ar"
      pageKind="home"
      initialPayload={initialPayload}
      cmsConfig={cmsConfig}
    />
  );
}
