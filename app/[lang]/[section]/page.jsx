import PublicSite from '../../../src/features/site/components/PublicSite';
import { getPublicPageData } from '../../../src/features/site/data/page-data';
import { PUBLIC_SECTIONS, SECTION_METADATA, SITE_SOCIAL_IMAGE } from '../../../src/features/site/data/page-seo';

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
  return (
    <PublicSite
      language={lang}
      pageKind="section"
      section={section}
      initialPayload={initialPayload}
      cmsConfig={cmsConfig}
    />
  );
}
