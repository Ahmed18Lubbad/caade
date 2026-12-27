import PublicSite from '../../src/components/site/PublicSite';
import { getPublicPageData } from '../../src/lib/page-data';
import { SITE_SOCIAL_IMAGE } from '../../src/lib/page-seo';
import { webPageSchema } from '../../src/lib/json-ld';
import JsonLd from '../../src/components/layout/JsonLd';

export const metadata = {
  title: 'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة (CAADE)',
  description:
    'الجمعية التعاونية للتنمية الزراعية والبيئة في غزة: دعم المزارعين والأمن الغذائي وسبل العيش والزراعة المستدامة.',
  alternates: { canonical: '/ar/', languages: { ar: '/ar/', en: '/en/' } },
  openGraph: {
    type: 'website',
    locale: 'ar_PS',
    alternateLocale: ['en_US'],
    siteName: 'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة (CAADE)',
    title: 'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة (CAADE)',
    description:
      'الجمعية التعاونية للتنمية الزراعية والبيئة في غزة: دعم المزارعين والأمن الغذائي وسبل العيش والزراعة المستدامة.',
    url: '/ar/',
    images: [
      {
        url: SITE_SOCIAL_IMAGE,
        width: 1200,
        height: 630,
        alt: 'حقول زراعية مستدامة في غزة – CAADE',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة (CAADE)',
    description:
      'الجمعية التعاونية للتنمية الزراعية والبيئة في غزة: دعم المزارعين والأمن الغذائي وسبل العيش والزراعة المستدامة.',
    images: [SITE_SOCIAL_IMAGE],
  },
};

const ROOT_PAGE_URL = 'https://caade.vercel.app/ar/';
const ROOT_PAGE_TITLE =
  'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة (CAADE)';
const ROOT_PAGE_DESCRIPTION =
  'الجمعية التعاونية للتنمية الزراعية والبيئة في غزة: دعم المزارعين والأمن الغذائي وسبل العيش والزراعة المستدامة.';

export default async function RootPage() {
  const { initialPayload, cmsConfig } = await getPublicPageData();
  const schemas = [
    webPageSchema({
      url: ROOT_PAGE_URL,
      name: ROOT_PAGE_TITLE,
      description: ROOT_PAGE_DESCRIPTION,
      language: 'ar',
    }),
  ];
  return (
    <>
      <JsonLd schemas={schemas} />
      <PublicSite
        language="ar"
        pageKind="home"
        initialPayload={initialPayload}
        cmsConfig={cmsConfig}
      />
    </>
  );
}
