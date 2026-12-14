import LegacyPage from '../../../src/components/LegacyPage';
import { readContentPayload } from '../../../src/lib/content';
import { readTemplate } from '../../../src/lib/templates';
import { PUBLIC_SECTIONS, SECTION_METADATA, SITE_SOCIAL_IMAGE } from '../../../src/lib/page-seo';

export const dynamicParams = false;

export function generateStaticParams() {
  return ['ar', 'en'].flatMap((lang) => PUBLIC_SECTIONS.map((section) => ({ lang, section })));
}

export async function generateMetadata({ params }) {
  const { lang, section } = await params;
  const content = SECTION_METADATA[section]?.[lang] || SECTION_METADATA.about[lang];
  const url = `/${lang}/${section}/`;
  return {
    title: content[0],
    description: content[1],
    alternates: { canonical: url, languages: { ar: `/ar/${section}/`, en: `/en/${section}/` } },
    openGraph: {
      type: 'website',
      siteName: lang === 'ar' ? 'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة' : 'CAADE Gaza',
      title: content[0],
      description: content[1],
      url,
      locale: lang === 'ar' ? 'ar_PS' : 'en_US',
      images: [{ url: SITE_SOCIAL_IMAGE, width: 1200, height: 630, alt: lang === 'ar' ? 'حقول زراعية مستدامة في غزة – CAADE' : 'Sustainable agriculture in Gaza – CAADE' }],
    },
    twitter: { card: 'summary_large_image', title: content[0], description: content[1], images: [SITE_SOCIAL_IMAGE] },
  };
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function sectionHeading(section, lang) {
  const headings = {
    about: { ar: 'من نحن', en: 'About us' },
    programs: { ar: 'البرامج الاستراتيجية', en: 'Our programmes' },
    projects: { ar: 'المشاريع', en: 'Projects' },
    news: { ar: 'الأخبار والأنشطة', en: 'News and activities' },
    gallery: { ar: 'معرض الصور', en: 'Photo gallery' },
    partners: { ar: 'الشركاء', en: 'Our partners' },
    support: { ar: 'ادعمنا', en: 'Support us' },
    contact: { ar: 'تواصل معنا', en: 'Contact us' },
  };
  return headings[section]?.[lang] || headings.about[lang];
}

function makeSectionFallback(section, lang, content) {
  const records = content[lang]?.[section] || [];
  const entries = records.slice(0, 12).map((item) => {
    if (typeof item === 'string') return `<li>${escapeHtml(item)}</li>`;
    if (!item || typeof item !== 'object') return '';
    const itemTitle = item.title || item.name || item.label || '';
    const summary = item.excerpt || item.description || '';
    const href = ['news', 'projects'].includes(section) && item.id
      ? `/${lang}/detail/${section}/${encodeURIComponent(item.id)}/`
      : '';
    const heading = itemTitle
      ? `<h2>${href ? `<a href="${href}">${escapeHtml(itemTitle)}</a>` : escapeHtml(itemTitle)}</h2>`
      : '';
    return `<article>${heading}${summary ? `<p>${escapeHtml(summary)}</p>` : ''}</article>`;
  }).filter(Boolean).join('');
  return entries ? `<section class="seo-index-content"><div>${entries}</div></section>` : '';
}

export default async function SectionPage({ params }) {
  const { lang, section } = await params;
  const content = await readContentPayload();
  const html = await readTemplate(lang, 'subpage');
  const fallback = makeSectionFallback(section, lang, content);
  const [, description] = SECTION_METADATA[section][lang];
  const body = html.body
    .replace(/(<h1 id="pageTitle">)[\s\S]*?(<\/h1>)/, `$1${escapeHtml(sectionHeading(section, lang))}$2`)
    .replace(/(<p id="pageIntro">)[\s\S]*?(<\/p>)/, `$1${escapeHtml(description)}$2`)
    .replace(/(<div id="pageContent"[^>]*>)/, `$1${fallback}`);
  return <LegacyPage html={{ ...html, body }} language={lang} kind="subpage" />;
}
