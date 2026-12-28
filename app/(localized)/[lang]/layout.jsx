import { SITE_SOCIAL_IMAGE } from '../../../src/lib/page-seo';
import { baseMetadata } from '../../../src/lib/layout-shared';
import RootHead from '../../../src/components/layout/RootHead';

export const dynamicParams = false;

const seo = {
  ar: {
    title: 'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة',
    description:
      'الجمعية التعاونية للتنمية الزراعية والبيئة في غزة (CAADE): جمعية فلسطينية تدعم المزارعين والأمن الغذائي وسبل العيش والزراعة المستدامة في شمال غزة.',
    keywords: [
      'الجمعية التعاونية للتنمية الزراعية والبيئة',
      'جمعية تعاونية في غزة',
      'جمعية زراعية في غزة',
      'التنمية الزراعية في غزة',
      'دعم المزارعين في غزة',
      'الأمن الغذائي في غزة',
      'الزراعة المستدامة في فلسطين',
      'التعاونيات الزراعية الفلسطينية',
      'CAADE Gaza',
    ],
  },
  en: {
    title: 'Agricultural and Environmental Development Cooperative Association – Gaza',
    description:
      'The official website of the Agricultural and Environmental Development Cooperative Association in Gaza.',
    keywords: [
      'Agricultural Cooperative in Gaza',
      'Agricultural and Environmental Development Cooperative Association',
      'sustainable agriculture in Gaza',
      'farmers support in Gaza',
      'food security in Gaza',
      'CAADE Gaza',
    ],
  },
};

// Export both supported languages during the static build.
export function generateStaticParams() {
  return [{ lang: 'ar' }, { lang: 'en' }];
}

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const content = seo[lang] || seo.ar;
  return {
    ...baseMetadata,
    title: content.title,
    description: content.description,
    keywords: content.keywords,
    openGraph: {
      type: 'website',
      siteName: content.title,
      title: content.title,
      description: content.description,
      locale: lang === 'ar' ? 'ar_PS' : 'en_US',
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
      title: content.title,
      description: content.description,
      images: [SITE_SOCIAL_IMAGE],
    },
  };
}

export default async function LocalizedRootLayout({ children, params }) {
  const { lang } = await params;
  const dir = lang === 'en' ? 'ltr' : 'rtl';
  const resolvedLang = ['ar', 'en'].includes(lang) ? lang : 'ar';
  return (
    <html lang={resolvedLang} dir={dir} data-scroll-behavior="smooth">
      <head>
        <RootHead />
      </head>
      <body>{children}</body>
    </html>
  );
}
