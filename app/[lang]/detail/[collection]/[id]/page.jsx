import { notFound } from 'next/navigation';
import PublicSite from '../../../../../src/features/site/components/PublicSite';
import { readContentPayload } from '../../../../../src/features/site/data/content';
import { getPublicCmsConfig } from '../../../../../src/features/site/data/page-data';
import { localizedDetailMetadata, SITE_SOCIAL_IMAGE } from '../../../../../src/features/site/data/page-seo';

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
  return (
    <PublicSite
      language={lang}
      pageKind="detail"
      collection={collection}
      detailId={id}
      initialPayload={initialPayload}
      cmsConfig={cmsConfig}
    />
  );
}
