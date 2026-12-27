const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://caade.vercel.app';
export const dynamic = 'force-static';

import { readContentPayload } from '../src/features/site/data/content';
import { PUBLIC_SECTIONS } from '../src/features/site/data/page-seo';

export default async function sitemap() {
  const content = await readContentPayload();
  const languages = ['ar', 'en'];
  const pages = languages.flatMap((lang) => [
    { url: `${siteUrl}/${lang}/`, changeFrequency: 'weekly', priority: 1 },
    ...PUBLIC_SECTIONS.map((section) => ({
      url: `${siteUrl}/${lang}/${section}/`,
      changeFrequency: 'monthly',
      priority: 0.7,
    })),
    ...['news', 'projects'].flatMap((collection) =>
      (content[lang][collection] || []).map((item) => ({
        url: `${siteUrl}/${lang}/detail/${collection}/${item.id}/`,
        ...(item.date ? { lastModified: new Date(`${item.date}T00:00:00Z`) } : {}),
        changeFrequency: 'yearly',
        priority: 0.6,
      })),
    ),
  ]);
  return pages;
}
