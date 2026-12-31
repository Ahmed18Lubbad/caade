import NextLink from 'next/link';
import { KashidaJustify, KashidaParagraph } from './KashidaParagraph';
import { getLocalizedValue } from '../../lib/site-content';
import responsiveImages from '../../lib/responsive-images.json';

export { KashidaJustify, KashidaParagraph };

export const SECTIONS = [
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

export function responsiveImageHash(value) {
  let hash = 14695981039346656037n;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= BigInt(value.charCodeAt(index));
    hash = BigInt.asUintN(64, hash * 1099511628211n);
  }
  return hash.toString(36);
}

export function responsiveImageProps(image, sizes) {
  const variants = responsiveImages[image];
  if (!variants?.length) return {};
  const hash = responsiveImageHash(image);
  return {
    srcSet: variants
      .map((width) => `/media/site/responsive__${hash}-${width}.webp ${width}w`)
      .join(', '),
    sizes,
  };
}

export const TEXT = {
  ar: {
    home: 'الرئيسية',
    about: 'من نحن',
    programs: 'البرامج',
    weather: 'الطقس',
    weatherDashboardTitle: 'حال الأرض اليوم',
    projects: 'المشاريع',
    news: 'الأخبار',
    gallery: 'معرض الصور',
    partners: 'الشركاء',
    support: 'ادعمنا',
    contact: 'تواصل معنا',
    more: 'عرض المزيد',
    allNews: 'جميع الأخبار والأنشطة',
    readMore: 'اقرأ المزيد',
    projectDetails: 'تفاصيل المشروع',
    external: 'رابط خارجي',
    noNews: 'لا توجد أخبار منشورة حالياً.',
    noProjects: 'لا توجد مشاريع منشورة حالياً.',
    noStories: 'لا توجد قصص منشورة حالياً.',
    noGallery: 'لا توجد صور منشورة في المعرض حالياً.',
    allTypes: 'كل الأنواع',
    allYears: 'كل السنوات',
    search: 'بحث',
    searchNews: 'ابحث داخل الأخبار',
    searchProjects: 'ابحث عن مشروع أو كلمة مفتاحية',
    back: 'العودة إلى الموقع',
    close: 'إغلاق الصورة',
    previous: 'السابق',
    next: 'التالي',
    supportTitle: 'لنُعزّز الزراعة',
    supportSubtitle: 'والتنمية المستدامة',
    supportIntro:
      'ساهم معنا في تعزيز الأمن الغذائي، واستعادة سبل العيش، ودعم التعافي والتنمية المستدامة في قطاع غزة.',
    financial: 'الدعم المالي',
    partnership: 'الشراكة الاستراتيجية',
    technical: 'الدعم العيني والفني',
    donation: 'اطلب تفاصيل التبرع',
    administration: 'تواصل مع الإدارة',
    request: 'أرسل طلبك اليوم',
    fromField: 'من الميدان',
    latest: 'الأخبار والفعاليات والمبادرات',
    featuredProjects: 'أبرز المشاريع المنفذة',
    photoMoments: 'صور توثق أنشطة الجمعية ومشاريعها',
    board: 'مجلس الإدارة',
    partnersTitle: 'الشركاء والداعمون',
    impactTitle: 'مسيرة تنموية',
    impactAccent: 'تُثمر أثراً',
    years: 'عاماً من العمل',
    implemented: 'مشروعاً تم تنفيذه',
    beneficiaries: 'مستفيد مباشر',
    phone: 'الاتصال الهاتفي',
    email: 'البريد الإلكتروني',
    address: 'العنوان',
    officeHours: 'موقع الجمعية وساعات العمل',
    openMap: 'افتح الموقع على الخريطة',
    strategic: 'البرامج الاستراتيجية',
    interventions: 'المشاريع والتدخلات',
    latestNews: 'آخر الأخبار والأنشطة',
    stories: 'قصص الأثر',
    galleryIntro: 'صور من المشاريع والأنشطة الميدانية للجمعية.',
    aboutIntro: 'تعرف على الجمعية ورسالتها وقيمها وهيئاتها المنتخبة.',
    aboutUs: 'معلومات الجمعية',
    origin: 'النشأة والتأسيس',
    mission: 'رسالتنا',
    readLess: 'اقرأ أقل',
    values: 'قيمنا',
    vision: 'رؤيتنا',
    noContent: 'لا يوجد محتوى منشور في هذا القسم حالياً.',
    noMatch: 'لا توجد نتائج مطابقة للفلاتر.',
    organizationsNote: 'الجهات الممولة والمنفذة والشريكة الواردة في سجل مشاريع الجمعية.',
    associationNews: 'أخبار الجمعية',
    project: 'مشروع',
    map: 'افتح الموقع على الخريطة',
    contactIntro: 'نرحب باستفساراتكم ومقترحاتكم وطلبات التعاون.',
    supportIntroPage: 'ساهم في دعم التنمية الزراعية والبيئية وخدمة المجتمع.',
    photoGallery: 'معرض الصور',
    allPhotos: 'كل الصور',
    enlarge: 'تكبير الصورة',
    shareStory: 'شاركنا قصة',
    strategicProgrammes: 'البرامج الاستراتيجية',
    latestActivities: 'آخر أخبار الجمعية وأنشطتها ومبادراتها.',
    backToTop: 'العودة إلى الأعلى',
  },
  en: {
    home: 'Home',
    about: 'About us',
    programs: 'Programmes',
    weather: 'Weather',
    weatherDashboardTitle: "Today's weather",
    projects: 'Projects',
    news: 'News',
    gallery: 'Photo gallery',
    partners: 'Partners',
    support: 'Support us',
    contact: 'Contact us',
    more: 'View more',
    allNews: 'All news and activities',
    readMore: 'Read more',
    projectDetails: 'Project details',
    external: 'External link',
    noNews: 'No news has been published yet.',
    noProjects: 'No projects have been published yet.',
    noStories: 'No stories have been published yet.',
    noGallery: 'No gallery photos are available yet.',
    allTypes: 'All types',
    allYears: 'All years',
    search: 'Search',
    searchNews: 'Search news',
    searchProjects: 'Search for a project or keyword',
    back: 'Back to website',
    close: 'Close image',
    previous: 'Previous',
    next: 'Next',
    supportTitle: 'To strengthen agriculture',
    supportSubtitle: 'and sustainable development',
    supportIntro:
      'Your support helps advance food security, restore livelihoods, and support recovery and sustainable development in Gaza.',
    financial: 'Financial support',
    partnership: 'Strategic partnership',
    technical: 'Material and technical support',
    donation: 'Request donation details',
    administration: 'Contact the administration',
    request: 'Send your request today',
    fromField: 'From the field',
    latest: 'News, events, and initiatives',
    featuredProjects: 'Featured implemented projects',
    photoMoments: 'Photos documenting the Association’s work',
    board: 'Board of Directors',
    partnersTitle: 'Partners and supporters',
    impactTitle: 'A journey of development',
    impactAccent: 'creating lasting impact',
    years: 'Years of work',
    implemented: 'Implemented projects',
    beneficiaries: 'Direct beneficiaries',
    phone: 'Phone',
    email: 'Email',
    address: 'Address',
    officeHours: 'Location and office hours',
    openMap: 'Open location in maps',
    strategic: 'Strategic programmes',
    interventions: 'Projects and interventions',
    latestNews: 'Latest news and activities',
    stories: 'Impact stories',
    galleryIntro: 'Photos from the Association’s projects and field activities.',
    aboutIntro: 'Learn about the Association, its mission, values, and elected bodies.',
    aboutUs: 'Association profile',
    origin: 'Establishment and origins',
    mission: 'Our mission',
    readLess: 'Read less',
    values: 'Our values',
    vision: 'Our vision',
    noContent: 'There is no published content in this section yet.',
    noMatch: 'No projects match the selected filters.',
    organizationsNote:
      'Funders, implementers, and partners named in the Association’s project portfolio.',
    associationNews: 'Association news',
    project: 'Project',
    map: 'Open location in maps',
    contactIntro: 'We welcome your questions, suggestions, and partnership inquiries.',
    supportIntroPage:
      'Help support agricultural and environmental development and community services.',
    photoGallery: 'Photo gallery',
    allPhotos: 'All photos',
    enlarge: 'Enlarge image',
    shareStory: 'Share a story',
    strategicProgrammes: 'Strategic programmes',
    latestActivities: 'Updates on the Association’s activities and initiatives.',
    backToTop: 'Back to top',
  },
};

export const PROJECT_GALLERY_IMAGES = {
  'caade-project-02': [
    '/media/site/gallery__2026__060.webp',
    '/media/site/projects__qurbani-2022__qurbani-2022-03.webp',
    '/media/site/gallery__2026__061.webp',
  ],
  'caade-project-03': [
    '/media/site/projects__agricultural-freezing-unit__food-processing-equipment.jpg',
    '/media/site/gallery__2022__004.webp',
    '/media/site/projects__agricultural-freezing-unit__packaged-produce.jpg',
    '/media/site/projects__agricultural-freezing-unit__fresh-produce-display.webp',
  ],
  'caade-project-04': [
    '/media/site/projects__association-activities__activity-07.jpg',
    '/media/site/projects__association-activities__activity-08.webp',
    '/media/site/gallery__2023__018.webp',
  ],
  'caade-project-06': [
    '/media/site/projects__qurbani-2023__qurbani-2023-02.webp',
    '/media/site/gallery__2026__062.webp',
    '/media/site/projects__qurbani-2023__qurbani-2023-04.webp',
  ],
  'caade-project-07': [
    '/media/site/projects__table-thyme-production__drying-racks.webp',
    '/media/site/gallery__2023__022.webp',
    '/media/site/projects__table-thyme-production__thyme-processing.jpg',
    '/media/site/gallery__2026__063.webp',
  ],
  'caade-project-09': [
    '/media/site/projects__food-assistance__food-02.webp',
    '/media/site/gallery__2026__055.webp',
    '/media/site/gallery__2025__052.jpg',
  ],
  'caade-project-10': [
    '/media/site/projects__al-ahba-cooperative-school__al-ahba-school-02.webp',
    '/media/site/gallery__2025__040.webp',
    '/media/site/projects__al-ahba-cooperative-school__al-ahba-school-04.webp',
  ],
  'caade-project-11': [
    '/media/site/gallery__2026__056.webp',
    '/media/site/gallery__2026__054.webp',
    '/media/site/projects__arab-fund-relief__relief-family-meal.webp',
  ],
};

export function Link(props) {
  return <NextLink {...props} prefetch={false} />;
}

export const SUPPORT_CARDS = [
  {
    image: '/media/site/support-green-investment.webp',
    arTitle: 'الدعم المالي',
    enTitle: 'Financial support',
    arAction: 'اطلب تفاصيل التبرع',
    enAction: 'Request donation details',
    arDescription: 'تعزيز المزارعين والأمن الغذائي في غزة.',
    enDescription: 'Supporting farmers and food security in Gaza.',
  },
  {
    image: '/media/site/support-sustainability-partnership.webp',
    arTitle: 'الشراكة الاستراتيجية',
    enTitle: 'Strategic partnership',
    arAction: 'تواصل مع الإدارة',
    enAction: 'Contact the administration',
    arDescription: 'شراكات تدعم الزراعة والتنمية المستدامة.',
    enDescription: 'Partnerships supporting agriculture and sustainable development.',
  },
  {
    image: '/media/site/support-technical-assistance.webp',
    arTitle: 'الدعم العيني والفني',
    enTitle: 'Material and technical support',
    arAction: 'أرسل طلبك اليوم',
    enAction: 'Send your request today',
    arDescription: 'معدات وخبرات لزيادة الإنتاج الزراعي.',
    enDescription: 'Equipment and expertise to increase agricultural production.',
  },
];

export const DEFAULT_SDGS = {
  'strategic-1': ['SDG 8', 'SDG 16', 'SDG 17'],
  'strategic-2': ['SDG 2', 'SDG 12', 'SDG 13'],
  'strategic-3': ['SDG 2', 'SDG 8', 'SDG 9'],
  'strategic-4': ['SDG 1', 'SDG 2', 'SDG 8', 'SDG 10'],
  'strategic-5': ['SDG 6', 'SDG 12', 'SDG 13', 'SDG 15'],
};

function normalizeArabicTanween(value) {
  if (typeof value !== 'string') return value;
  return value.replace(/\u064B\u0627/g, '\u0627\u064B');
}

export function textFor(language, key) {
  return normalizeArabicTanween(TEXT[language]?.[key] || TEXT.ar[key] || key);
}

export function getText(item, key, language) {
  return normalizeArabicTanween(getLocalizedValue(item, key, language));
}

export function uniquePrograms(items) {
  const seenIds = new Set();
  const seenTitles = new Set();
  return (Array.isArray(items) ? items : []).filter((item) => {
    if (!item || typeof item !== 'object') return false;
    const id = String(item.id || '')
      .trim()
      .toLowerCase();
    const titles = [item.title, item.titleEn]
      .map((value) =>
        String(value || '')
          .trim()
          .toLocaleLowerCase(),
      )
      .filter(Boolean);
    if ((id && seenIds.has(id)) || titles.some((title) => seenTitles.has(title))) return false;
    if (id) seenIds.add(id);
    titles.forEach((title) => seenTitles.add(title));
    return true;
  });
}

export function paragraphs(value, className, language = 'ar', justify = true) {
  return String(value || '')
    .split(/\r?\n+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part, index) => (
      <KashidaParagraph className={className || undefined} language={language} justify={justify} key={index}>
        {part}
      </KashidaParagraph>
    ));
}

export function previewText(value, maxLength) {
  const text = String(value || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= maxLength) return text;
  const boundary = text.lastIndexOf(' ', maxLength);
  return text.slice(0, boundary > 0 ? boundary : maxLength).trimEnd() + '…';
}

export function showSdgHoverPreview(icon) {
  let preview = document.getElementById('sdg-hover-preview');
  if (!preview) {
    preview = document.createElement('div');
    preview.id = 'sdg-hover-preview';
    preview.className = 'sdg-hover-preview';
    preview.setAttribute('aria-hidden', 'true');
    preview.innerHTML = '<img alt="">';
    document.body.append(preview);
  }
  const image = preview.querySelector('img');
  const bounds = icon.getBoundingClientRect();
  preview.style.left = bounds.left + bounds.width / 2 + 'px';
  preview.style.top = bounds.top + bounds.height / 2 + 'px';
  image.src = icon.currentSrc || icon.src;
  image.alt = icon.alt || '';
  preview.classList.add('is-visible');
}

export function hideSdgHoverPreview() {
  document.getElementById('sdg-hover-preview')?.classList.remove('is-visible');
}

export function languagePath(language, pageKind, section, collection, detailId, mode) {
  if (pageKind === 'section') return '/' + language + '/' + section + '/';
  if (pageKind === 'detail' && collection && detailId) {
    return '/' + language + '/detail/' + collection + '/' + detailId + '/';
  }
  if (mode === 'query-detail' && collection && detailId) {
    return (
      '/' +
      language +
      '/detail/?collection=' +
      encodeURIComponent(collection) +
      '&id=' +
      encodeURIComponent(detailId)
    );
  }
  return '/' + language + '/';
}
