export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://caade.vercel.app';
export const SITE_SOCIAL_IMAGE = '/media/site/og__caade-social.jpg';

export const PUBLIC_SECTIONS = [
  'about',
  'programs',
  'weather',
  'projects',
  'news',
  'gallery',
  'partners',
  'support',
  'contact',
] as const;

export type SectionKey = (typeof PUBLIC_SECTIONS)[number];

export interface SectionMeta {
  ar: [string, string];
  en: [string, string];
}

export interface SectionMetadataMap {
  [key: string]: SectionMeta;
  about: SectionMeta;
  programs: SectionMeta;
  weather: SectionMeta;
  projects: SectionMeta;
  news: SectionMeta;
  gallery: SectionMeta;
  partners: SectionMeta;
  support: SectionMeta;
  contact: SectionMeta;
}

export const SECTION_METADATA = {
  about: {
    ar: [
      'من نحن – الجمعية التعاونية للتنمية الزراعية والبيئة في غزة',
      'تعرف على الجمعية التعاونية للتنمية الزراعية والبيئة في غزة ورسالتها في خدمة المزارعين والمجتمع.',
    ],
    en: [
      'About CAADE – Agricultural and Environmental Development Cooperative Association',
      'Learn about CAADE and its work supporting farmers and communities in Gaza.',
    ],
  },
  programs: {
    ar: [
      'البرامج الزراعية والتنموية – CAADE غزة',
      'برامج الجمعية في التنمية الزراعية المستدامة، دعم المزارعين، والحوكمة وبناء القدرات.',
    ],
    en: [
      'Agriculture and Development Programmes – CAADE Gaza',
      'Explore CAADE programmes in sustainable agriculture, farmer support, governance, and capacity building.',
    ],
  },
  weather: {
    ar: [
      'الطقس في غزة – الحالة الحالية والتوقعات | CAADE',
      'تابع حالة الطقس الحالية في غزة ودرجات الحرارة والرطوبة والرياح وتوقعات الأيام الثلاثة القادمة.',
    ],
    en: [
      'Weather in Gaza – Current Conditions and Forecast | CAADE',
      'Follow current weather conditions in Gaza, including temperature, humidity, wind, and the three-day forecast.',
    ],
  },
  projects: {
    ar: [
      'المشاريع الزراعية والتنموية – CAADE غزة',
      'مشاريع الجمعية لدعم المزارعين والأمن الغذائي والتعافي والتنمية المستدامة في قطاع غزة.',
    ],
    en: [
      'Agriculture and Development Projects – CAADE Gaza',
      'Projects supporting farmers, food security, recovery, and sustainable development in Gaza.',
    ],
  },
  news: {
    ar: [
      'أخبار وأنشطة الجمعية – CAADE غزة',
      'آخر أخبار وأنشطة الجمعية التعاونية للتنمية الزراعية والبيئة في قطاع غزة.',
    ],
    en: [
      'News and Activities – CAADE Gaza',
      'The latest news and activities from the Agricultural and Environmental Development Cooperative Association in Gaza.',
    ],
  },
  gallery: {
    ar: [
      'معرض الصور – أنشطة ومشاريع CAADE غزة',
      'صور توثق أنشطة الجمعية ومشاريعها الزراعية والتنموية في قطاع غزة.',
    ],
    en: [
      'Photo Gallery – CAADE Gaza Activities and Projects',
      'Photographs documenting CAADE agricultural and development activities and projects in Gaza.',
    ],
  },
  partners: {
    ar: [
      'شركاؤنا – الجمعية التعاونية للتنمية الزراعية والبيئة',
      'الجهات الشريكة التي تساهم في دعم برامج ومشاريع التنمية الزراعية والبيئية في غزة.',
    ],
    en: [
      'Our Partners – CAADE Gaza',
      'Organizations partnering with CAADE to support agricultural and environmental development in Gaza.',
    ],
  },
  support: {
    ar: [
      'ادعمنا – ساهم في التنمية الزراعية في غزة',
      'ساهم في دعم المزارعين والأمن الغذائي والتعافي والتنمية المستدامة في قطاع غزة.',
    ],
    en: [
      'Support CAADE – Sustainable Agriculture in Gaza',
      'Help support farmers, food security, recovery, and sustainable development in Gaza.',
    ],
  },
  contact: {
    ar: [
      'تواصل معنا – CAADE غزة',
      'تواصل مع الجمعية التعاونية للتنمية الزراعية والبيئة في غزة للاستفسارات والشراكات.',
    ],
    en: [
      'Contact CAADE – Gaza',
      'Contact the Agricultural and Environmental Development Cooperative Association in Gaza about enquiries and partnerships.',
    ],
  },
} satisfies SectionMetadataMap;

export interface DetailItem {
  title?: string;
  description?: string;
  excerpt?: string;
}

export interface DetailMetadata {
  title: string;
  description: string;
}

export function localizedDetailMetadata(
  item: DetailItem,
  lang: string,
  collection: string,
): DetailMetadata {
  const title = item.title || (lang === 'en' ? 'CAADE update' : 'خبر من الجمعية');
  const description =
    collection === 'news' ? item.excerpt || item.description || title : item.description || title;
  return {
    title: `${title} – ${lang === 'en' ? 'CAADE Gaza' : 'الجمعية التعاونية – غزة'}`,
    description: description.replace(/\s+/g, ' ').trim().slice(0, 200),
  };
}
