export const SITE_URL = 'https://caade.vercel.app';
export const ORGANIZATION_ID = `${SITE_URL}#organization`;
export const WEBSITE_ID = `${SITE_URL}#website`;

export const LANGUAGE_CODES = { ar: 'ar-PS', en: 'en-US' };

export const BREADCRUMB_LABELS = {
  ar: {
    home: 'الرئيسية',
    about: 'من نحن',
    programs: 'البرامج',
    weather: 'الطقس',
    projects: 'المشاريع',
    news: 'الأخبار',
    gallery: 'معرض الصور',
    partners: 'الشركاء',
    support: 'ادعمنا',
    contact: 'تواصل معنا',
  },
  en: {
    home: 'Home',
    about: 'About us',
    programs: 'Programmes',
    weather: 'Weather',
    projects: 'Projects',
    news: 'News',
    gallery: 'Photo gallery',
    partners: 'Partners',
    support: 'Support us',
    contact: 'Contact us',
  },
};

const SECTIONS_WITH_BREADCRUMB = [
  'about',
  'programs',
  'weather',
  'projects',
  'news',
  'gallery',
  'partners',
  'support',
  'contact',
];

export function organizationReference() {
  return { '@type': 'Organization', '@id': ORGANIZATION_ID };
}

export function websiteReference() {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: SITE_URL + '/',
    name: 'CAADE Gaza',
    inLanguage: ['ar-PS', 'en-US'],
  };
}

export function absoluteUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  if (path.startsWith('/')) return `${SITE_URL}${path}`;
  return `${SITE_URL}/${path}`;
}

export function toIsoDate(dateValue) {
  if (!dateValue) return null;
  const str = String(dateValue).trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(str)) return str;
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return `${str}T00:00:00Z`;
  return null;
}

export function webPageSchema({ url, name, description, language }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: LANGUAGE_CODES[language] || LANGUAGE_CODES.ar,
    isPartOf: websiteReference(),
    publisher: organizationReference(),
  };
}

export function breadcrumbListSchema({ items }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${items[items.length - 1].url}#breadcrumb`,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function breadcrumbItemsForSection({ language, section }) {
  const labels = BREADCRUMB_LABELS[language] || BREADCRUMB_LABELS.ar;
  const items = [
    { name: labels.home, url: `${SITE_URL}/${language}/` },
  ];
  if (SECTIONS_WITH_BREADCRUMB.includes(section)) {
    items.push({ name: labels[section] || section, url: `${SITE_URL}/${language}/${section}/` });
  }
  return items;
}

export function breadcrumbItemsForDetail({ language, section, item }) {
  const labels = BREADCRUMB_LABELS[language] || BREADCRUMB_LABELS.ar;
  const items = [
    { name: labels.home, url: `${SITE_URL}/${language}/` },
  ];
  if (SECTIONS_WITH_BREADCRUMB.includes(section)) {
    items.push({ name: labels[section] || section, url: `${SITE_URL}/${language}/${section}/` });
  }
  const title = item && (item.title || item.titleEn || '');
  if (title) {
    items.push({ name: title, url: `${SITE_URL}/${language}/detail/${section}/${item.id}/` });
  }
  return items;
}

export function newsArticleSchema({ url, headline, description, datePublished, dateModified, image, language }) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    '@id': `${url}#article`,
    url,
    headline,
    description,
    datePublished,
    inLanguage: LANGUAGE_CODES[language] || LANGUAGE_CODES.ar,
    author: organizationReference(),
    publisher: organizationReference(),
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${url}#webpage` },
  };
  if (dateModified) schema.dateModified = dateModified;
  if (image) {
    schema.image = { '@type': 'ImageObject', url: image };
  }
  return schema;
}
