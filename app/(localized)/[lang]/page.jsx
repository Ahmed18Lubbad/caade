import PublicSite from '../../../src/components/site/PublicSite';
import { getPublicPageData } from '../../../src/lib/page-data';
import { SITE_SOCIAL_IMAGE } from '../../../src/lib/page-seo';
import { webPageSchema } from '../../../src/lib/json-ld';
import JsonLd from '../../../src/components/layout/JsonLd';

const homeMetadata = {
  ar: {
    title: 'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة (CAADE)',
    description:
      'الجمعية التعاونية للتنمية الزراعية والبيئة في غزة: دعم المزارعين والأمن الغذائي وسبل العيش والزراعة المستدامة.',
  },
  en: {
    title: 'Agricultural and Environmental Development Cooperative Association – Gaza (CAADE)',
    description:
      'CAADE supports farmers, food security, livelihoods, and sustainable agriculture in Gaza.',
  },
};

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const metadata = homeMetadata[lang] || homeMetadata.ar;
  return {
    ...metadata,
    alternates: { canonical: `/${lang}/`, languages: { ar: '/ar/', en: '/en/' } },
    openGraph: {
      type: 'website',
      siteName: metadata.title,
      title: metadata.title,
      description: metadata.description,
      url: `/${lang}/`,
      locale: lang === 'ar' ? 'ar_PS' : 'en_US',
      alternateLocale: lang === 'ar' ? ['en_US'] : ['ar_PS'],
      images: [
        {
          url: SITE_SOCIAL_IMAGE,
          width: 1200,
          height: 630,
          alt:
            lang === 'ar'
              ? 'حقول زراعية مستدامة في غزة – CAADE'
              : 'Sustainable agriculture in Gaza – CAADE',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: metadata.title,
      description: metadata.description,
      images: [SITE_SOCIAL_IMAGE],
    },
  };
}

export default async function HomePage({ params }) {
  const { lang } = await params;
  const { initialPayload, cmsConfig } = await getPublicPageData();
  const metadata = homeMetadata[lang] || homeMetadata.ar;
  const url = `https://caade.vercel.app/${lang}/`;
  const schemas = [
    webPageSchema({
      url,
      name: metadata.title,
      description: metadata.description,
      language: lang,
    }),
  ];
  return (
    <>
      <JsonLd schemas={schemas} />
      <PublicSite
        language={lang}
        pageKind="home"
        initialPayload={initialPayload}
        cmsConfig={cmsConfig}
      />
    </>
  );
}
