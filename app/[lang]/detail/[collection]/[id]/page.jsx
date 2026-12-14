import { notFound } from 'next/navigation';
import LegacyPage from '../../../../../src/components/LegacyPage';
import { readContentPayload } from '../../../../../src/lib/content';
import { localizedDetailMetadata, SITE_SOCIAL_IMAGE } from '../../../../../src/lib/page-seo';
import { readTemplate } from '../../../../../src/lib/templates';

const LANGUAGES = ['ar', 'en'];
const COLLECTIONS = ['news', 'projects'];

export const dynamicParams = false;

export async function generateStaticParams() {
  const content = await readContentPayload();
  return LANGUAGES.flatMap((lang) => COLLECTIONS.flatMap((collection) =>
    (content[lang][collection] || []).map((item) => ({ lang, collection, id: item.id }))
  ));
}

export async function generateMetadata({ params }) {
  const { lang, collection, id } = await params;
  if (!COLLECTIONS.includes(collection)) return { robots: { index: false, follow: true } };
  const content = await readContentPayload();
  const item = (content[lang]?.[collection] || []).find((entry) => entry.id === id);
  if (!item) return { robots: { index: false, follow: true } };
  const text = localizedDetailMetadata(item, lang, collection);
  const url = `/${lang}/detail/${collection}/${id}/`;
  return {
    ...text,
    alternates: {
      canonical: url,
      languages: {
        ar: `/ar/detail/${collection}/${id}/`,
        en: `/en/detail/${collection}/${id}/`,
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
    twitter: { card: 'summary_large_image', title: text.title, description: text.description, images: [item.image || SITE_SOCIAL_IMAGE] },
  };
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function makeDetailFallback(item, lang, collection) {
  const title = item.title || '';
  const summary = collection === 'news' ? item.excerpt || item.description || '' : item.description || '';
  const image = /^\/media\/|^https:\/\//i.test(item.image || '') ? item.image : '';
  const imageMarkup = image
    ? `<img class="detail-image" src="${escapeHtml(image)}" alt="${escapeHtml(title)}" fetchpriority="high">`
    : '';
  const date = item.date ? `<time class="content-date" datetime="${escapeHtml(item.date)}">${escapeHtml(item.date)}</time>` : '';
  const paragraphs = collection === 'news' && item.body
    ? String(item.body).split(/\r?\n/).filter(Boolean).map((line) => `<p>${escapeHtml(line)}</p>`).join('')
    : '';
  const section = collection === 'news' ? 'news' : 'projects';
  const back = lang === 'en' ? 'Back to website' : 'العودة إلى الموقع';
  return `<a class="detail-back" href="/${lang}/#${section}">${back}</a><article class="detail-article">${imageMarkup}${item.category ? `<span class="content-tag">${escapeHtml(item.category)}</span>` : ''}<h1>${escapeHtml(title)}</h1>${date}${summary ? `<p class="detail-summary">${escapeHtml(summary)}</p>` : ''}${paragraphs}</article>`;
}

export default async function DetailItemPage({ params }) {
  const { lang, collection, id } = await params;
  if (!COLLECTIONS.includes(collection)) notFound();
  const content = await readContentPayload();
  const item = (content[lang]?.[collection] || []).find((entry) => entry.id === id);
  if (!item) notFound();
  const html = await readTemplate(lang, 'detail');
  const fallback = makeDetailFallback(item, lang, collection);
  const body = html.body.replace(/(<main[^>]*id="detailContent"[^>]*>)/, `$1${fallback}`);
  return <LegacyPage html={{ ...html, body }} language={lang} kind="detail" />;
}
