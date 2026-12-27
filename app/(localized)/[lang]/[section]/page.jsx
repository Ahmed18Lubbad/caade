import PublicSite from '../../../../src/components/site/PublicSite';
import { getPublicPageData } from '../../../../src/lib/page-data';
import { PUBLIC_SECTIONS, SECTION_METADATA, SITE_SOCIAL_IMAGE } from '../../../../src/lib/page-seo';
import { webPageSchema, breadcrumbListSchema, breadcrumbItemsForSection } from '../../../../src/lib/json-ld';
import JsonLd from '../../../../src/components/layout/JsonLd';

export const dynamicParams = false;

export function generateStaticParams() {
  return ['ar', 'en'].flatMap((lang) => PUBLIC_SECTIONS.map((section) => ({ lang, section })));
}

export async function generateMetadata({ params }) {
  const { lang, section } = await params;
  const content = SECTION_METADATA[section]?.[lang] || SECTION_METADATA.about[lang];
  const url = '/' + lang + '/' + section + '/';
  return {
    title: content[0],
    description: content[1],
    alternates: {
      canonical: url,
      languages: { ar: '/ar/' + section + '/', en: '/en/' + section + '/' },
    },
    openGraph: {
      type: 'website',
      siteName: lang === 'ar' ? 'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة' : 'CAADE Gaza',
      title: content[0],
      description: content[1],
      url,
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
      title: content[0],
      description: content[1],
      images: [SITE_SOCIAL_IMAGE],
    },
  };
}

export default async function SectionPage({ params }) {
  const { lang, section } = await params;
  const { initialPayload, cmsConfig } = await getPublicPageData();
  const content = SECTION_METADATA[section]?.[lang] || SECTION_METADATA.about[lang];
  const url = `https://caade.vercel.app/${lang}/${section}/`;
  const schemas = [
    webPageSchema({
      url,
      name: content[0],
      description: content[1],
      language: lang,
    }),
    breadcrumbListSchema({
      items: breadcrumbItemsForSection({ language: lang, section }),
    }),
  ];
  return (
    <>
      <JsonLd schemas={schemas} />
      <PublicSite
        language={lang}
        pageKind="section"
        section={section}
        initialPayload={initialPayload}
        cmsConfig={cmsConfig}
      />
    </>
  );
}
