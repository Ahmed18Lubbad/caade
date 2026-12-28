import { notFound } from 'next/navigation';
import PublicSite from '../../../../../../src/components/site/PublicSite';
import { readContentPayload } from '../../../../../../src/lib/content';
import { getPublicCmsConfig } from '../../../../../../src/lib/page-data';
import {
  localizedDetailMetadata,
  SITE_SOCIAL_IMAGE,
} from '../../../../../../src/lib/page-seo';
import {
  webPageSchema,
  breadcrumbListSchema,
  breadcrumbItemsForDetail,
  newsArticleSchema,
  toIsoDate,
  absoluteUrl,
} from '../../../../../../src/lib/json-ld';
import JsonLd from '../../../../../../src/components/layout/JsonLd';

const LANGUAGES = ['ar', 'en'];
const COLLECTIONS = ['news', 'projects'];

export const dynamicParams = false;

export async function generateStaticParams() {
  const content = await readContentPayload();
  return LANGUAGES.flatMap((lang) =>
    COLLECTIONS.flatMap((collection) =>
      (content[lang][collection] || []).map((item) => ({ lang, collection, id: item.id })),
    ),
  );
}

export async function generateMetadata({ params }) {
  const { lang, collection, id } = await params;
  if (!COLLECTIONS.includes(collection)) return { robots: { index: false, follow: true } };
  const content = await readContentPayload();
  const item = (content[lang]?.[collection] || []).find((entry) => entry.id === id);
  if (!item) return { robots: { index: false, follow: true } };
  const text = localizedDetailMetadata(item, lang, collection);
  const url = '/' + lang + '/detail/' + collection + '/' + id + '/';
  return {
    ...text,
    alternates: {
      canonical: url,
      languages: {
        ar: '/ar/detail/' + collection + '/' + id + '/',
        en: '/en/detail/' + collection + '/' + id + '/',
      },
    },
    openGraph: {
      ...text,
      type: 'article',
      siteName: lang === 'ar' ? 'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة' : 'CAADE Gaza',
      url,
      images: [{ url: item.image || SITE_SOCIAL_IMAGE, alt: text.title }],
      locale: lang === 'ar' ? 'ar_PS' : 'en_US',
      alternateLocale: lang === 'ar' ? ['en_US'] : ['ar_PS'],
    },
    twitter: {
      card: 'summary_large_image',
      title: text.title,
      description: text.description,
      images: [item.image || SITE_SOCIAL_IMAGE],
    },
  };
}

export default async function DetailItemPage({ params }) {
  const { lang, collection, id } = await params;
  if (!COLLECTIONS.includes(collection)) notFound();
  const initialPayload = await readContentPayload();
  const item = (initialPayload[lang]?.[collection] || []).find((entry) => entry.id === id);
  if (!item) notFound();
  const cmsConfig = getPublicCmsConfig();
  const text = localizedDetailMetadata(item, lang, collection);
  const url = `https://caade.vercel.app/${lang}/detail/${collection}/${id}/`;
  const schemas = [
    webPageSchema({
      url,
      name: text.title,
      description: text.description,
      language: lang,
    }),
    breadcrumbListSchema({
      items: breadcrumbItemsForDetail({ language: lang, section: collection, item }),
    }),
  ];
  if (collection === 'news') {
    const datePublished = toIsoDate(item.date);
    if (datePublished) {
      schemas.push(
        newsArticleSchema({
          url,
          headline: text.title,
          description: text.description,
          datePublished,
          dateModified: toIsoDate(item.dateModified),
          image: absoluteUrl(item.image),
          language: lang,
        }),
      );
    }
  }
  return (
    <>
      <JsonLd schemas={schemas} />
      <PublicSite
        language={lang}
        pageKind="detail"
        collection={collection}
        detailId={id}
        initialPayload={initialPayload}
        cmsConfig={cmsConfig}
      />
    </>
  );
}
