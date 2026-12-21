'use client';

import NextLink from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  combineSitePayload,
  detailHref,
  formatDate,
  getLocalizedValue,
  safeHref,
  safeImage,
} from '../../lib/site-content';
import responsiveImages from '../../lib/responsive-images.json';

const SECTIONS = ['about', 'programs', 'projects', 'news', 'gallery', 'partners', 'support', 'contact'];

function responsiveImageHash(value) {
  let hash = 14695981039346656037n;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= BigInt(value.charCodeAt(index));
    hash = BigInt.asUintN(64, hash * 1099511628211n);
  }
  return hash.toString(36);
}

function responsiveImageProps(image, sizes) {
  const variants = responsiveImages[image];
  if (!variants?.length) return {};
  const hash = responsiveImageHash(image);
  return {
    srcSet: variants.map(width => `/media/site/responsive__${hash}-${width}.webp ${width}w`).join(', '),
    sizes,
  };
}

const TEXT = {
  ar: {
    home: 'الرئيسية', about: 'من نحن', programs: 'البرامج', projects: 'المشاريع',
    news: 'الأخبار', gallery: 'معرض الصور', partners: 'الشركاء', support: 'ادعمنا',
    contact: 'تواصل معنا', more: 'عرض المزيد', allNews: 'جميع الأخبار والأنشطة',
    readMore: 'اقرأ المزيد', projectDetails: 'تفاصيل المشروع', external: 'رابط خارجي',
    noNews: 'لا توجد أخبار منشورة حاليًا.', noProjects: 'لا توجد مشاريع منشورة حاليًا.',
    noStories: 'لا توجد قصص منشورة حاليًا.', noGallery: 'لا توجد صور منشورة في المعرض حاليًا.',
    allTypes: 'كل الأنواع', allYears: 'كل السنوات', search: 'بحث',
    searchNews: 'ابحث داخل الأخبار', searchProjects: 'ابحث عن مشروع أو كلمة مفتاحية',
    back: 'العودة إلى الموقع', close: 'إغلاق الصورة', previous: 'السابق', next: 'التالي',
    supportTitle: 'لنُعزّز الزراعة', supportSubtitle: 'والتنمية المستدامة',
    supportIntro: 'ساهم معنا في تعزيز الأمن الغذائي، واستعادة سبل العيش، ودعم التعافي والتنمية المستدامة في قطاع غزة.',
    financial: 'الدعم المالي', partnership: 'الشراكة الاستراتيجية', technical: 'الدعم العيني والفني',
    donation: 'اطلب تفاصيل التبرع', administration: 'تواصل مع الإدارة', request: 'أرسل طلبك اليوم',
    fromField: 'من الميدان', latest: 'الأخبار والفعاليات والمبادرات',
    featuredProjects: 'أبرز المشاريع المنفذة', photoMoments: 'صور توثق أنشطة الجمعية ومشاريعها',
    board: 'مجلس الإدارة', partnersTitle: 'الشركاء والداعمون',
    impactTitle: 'مسيرة تنموية', impactAccent: 'تُثمر أثرًا',
    years: 'عامًا من العمل', implemented: 'مشروعًا تم تنفيذه', beneficiaries: 'مستفيد مباشر',
    phone: 'الاتصال الهاتفي', email: 'البريد الإلكتروني', address: 'العنوان',
    officeHours: 'موقع الجمعية وساعات العمل', openMap: 'افتح الموقع على الخريطة',
    strategic: 'البرامج الاستراتيجية', interventions: 'المشاريع والتدخلات',
    latestNews: 'آخر الأخبار والأنشطة', stories: 'قصص الأثر',
    galleryIntro: 'صور من المشاريع والأنشطة الميدانية للجمعية.',
    aboutIntro: 'تعرف على الجمعية ورسالتها وقيمها وهيئاتها المنتخبة.',
    aboutUs: 'معلومات الجمعية', origin: 'النشأة والتأسيس', mission: 'رسالتنا', readLess: 'اقرأ أقل',
    values: 'قيمنا', vision: 'رؤيتنا', noContent: 'لا يوجد محتوى منشور في هذا القسم حالياً.',
    noMatch: 'لا توجد نتائج مطابقة للفلاتر.', organizationsNote: 'الجهات الممولة والمنفذة والشريكة الواردة في سجل مشاريع الجمعية.',
    associationNews: 'أخبار الجمعية', project: 'مشروع', map: 'افتح الموقع على الخريطة',
    contactIntro: 'نرحب باستفساراتكم ومقترحاتكم وطلبات التعاون.',
    supportIntroPage: 'ساهم في دعم التنمية الزراعية والبيئية وخدمة المجتمع.',
    photoGallery: 'معرض الصور', allPhotos: 'كل الصور', enlarge: 'تكبير الصورة',
    shareStory: 'شاركنا قصة', strategicProgrammes: 'البرامج الاستراتيجية',
    latestActivities: 'آخر أخبار الجمعية وأنشطتها ومبادراتها.',
    backToTop: 'العودة إلى الأعلى',
  },
  en: {
    home: 'Home', about: 'About us', programs: 'Programmes', projects: 'Projects',
    news: 'News', gallery: 'Photo gallery', partners: 'Partners', support: 'Support us',
    contact: 'Contact us', more: 'View more', allNews: 'All news and activities',
    readMore: 'Read more', projectDetails: 'Project details', external: 'External link',
    noNews: 'No news has been published yet.', noProjects: 'No projects have been published yet.',
    noStories: 'No stories have been published yet.', noGallery: 'No gallery photos are available yet.',
    allTypes: 'All types', allYears: 'All years', search: 'Search',
    searchNews: 'Search news', searchProjects: 'Search for a project or keyword',
    back: 'Back to website', close: 'Close image', previous: 'Previous', next: 'Next',
    supportTitle: 'To strengthen agriculture', supportSubtitle: 'and sustainable development',
    supportIntro: 'Your support helps advance food security, restore livelihoods, and support recovery and sustainable development in Gaza.',
    financial: 'Financial support', partnership: 'Strategic partnership', technical: 'Material and technical support',
    donation: 'Request donation details', administration: 'Contact the administration', request: 'Send your request today',
    fromField: 'From the field', latest: 'News, events, and initiatives',
    featuredProjects: 'Featured implemented projects', photoMoments: 'Photos documenting the Association’s work',
    board: 'Board of Directors', partnersTitle: 'Partners and supporters',
    impactTitle: 'A journey of development', impactAccent: 'creating lasting impact',
    years: 'Years of work', implemented: 'Implemented projects', beneficiaries: 'Direct beneficiaries',
    phone: 'Phone', email: 'Email', address: 'Address', officeHours: 'Location and office hours',
    openMap: 'Open location in maps', strategic: 'Strategic programmes',
    interventions: 'Projects and interventions', latestNews: 'Latest news and activities',
    stories: 'Impact stories', galleryIntro: 'Photos from the Association’s projects and field activities.',
    aboutIntro: 'Learn about the Association, its mission, values, and elected bodies.',
    aboutUs: 'Association profile', origin: 'Establishment and origins', mission: 'Our mission', readLess: 'Read less',
    values: 'Our values', vision: 'Our vision', noContent: 'There is no published content in this section yet.',
    noMatch: 'No projects match the selected filters.',
    organizationsNote: 'Funders, implementers, and partners named in the Association’s project portfolio.',
    associationNews: 'Association news', project: 'Project', map: 'Open location in maps',
    contactIntro: 'We welcome your questions, suggestions, and partnership inquiries.',
    supportIntroPage: 'Help support agricultural and environmental development and community services.',
    photoGallery: 'Photo gallery', allPhotos: 'All photos', enlarge: 'Enlarge image',
    shareStory: 'Share a story', strategicProgrammes: 'Strategic programmes',
    latestActivities: 'Updates on the Association’s activities and initiatives.',
    backToTop: 'Back to top',
  },
};

const PROJECT_GALLERY_IMAGES = {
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

function Link(props) {
  return <NextLink {...props} prefetch={false} />;
}

const SUPPORT_CARDS = [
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

const DEFAULT_SDGS = {
  'strategic-1': ['SDG 8', 'SDG 16', 'SDG 17'],
  'strategic-2': ['SDG 2', 'SDG 12', 'SDG 13'],
  'strategic-3': ['SDG 2', 'SDG 8', 'SDG 9'],
  'strategic-4': ['SDG 1', 'SDG 2', 'SDG 8', 'SDG 10'],
  'strategic-5': ['SDG 6', 'SDG 12', 'SDG 13', 'SDG 15'],
};

function textFor(language, key) {
  return TEXT[language]?.[key] || TEXT.ar[key] || key;
}

function getText(item, key, language) {
  return getLocalizedValue(item, key, language);
}

function uniquePrograms(items) {
  const seenIds = new Set();
  const seenTitles = new Set();
  return (Array.isArray(items) ? items : []).filter(item => {
    if (!item || typeof item !== 'object') return false;
    const id = String(item.id || '').trim().toLowerCase();
    const titles = [item.title, item.titleEn]
      .map(value => String(value || '').trim().toLocaleLowerCase()).filter(Boolean);
    if ((id && seenIds.has(id)) || titles.some(title => seenTitles.has(title))) return false;
    if (id) seenIds.add(id);
    titles.forEach(title => seenTitles.add(title));
    return true;
  });
}

function paragraphs(value, className) {
  return String(value || '').split(/\r?\n+/).map(part => part.trim()).filter(Boolean)
    .map((part, index) => <p className={className || undefined} key={index}>{part}</p>);
}

function previewText(value, maxLength) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (text.length <= maxLength) return text;
  const boundary = text.lastIndexOf(' ', maxLength);
  return text.slice(0, boundary > 0 ? boundary : maxLength).trimEnd() + '…';
}

function showSdgHoverPreview(icon) {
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
  preview.style.left = (bounds.left + bounds.width / 2) + 'px';
  preview.style.top = (bounds.top + bounds.height / 2) + 'px';
  image.src = icon.currentSrc || icon.src;
  image.alt = icon.alt || '';
  preview.classList.add('is-visible');
}

function hideSdgHoverPreview() {
  document.getElementById('sdg-hover-preview')?.classList.remove('is-visible');
}

function languagePath(language, pageKind, section, collection, detailId, mode) {
  if (pageKind === 'section') return '/' + language + '/' + section + '/';
  if (pageKind === 'detail' && collection && detailId) {
    return '/' + language + '/detail/' + collection + '/' + detailId + '/';
  }
  if (mode === 'query-detail' && collection && detailId) {
    return '/' + language + '/detail/?collection=' + encodeURIComponent(collection)
      + '&id=' + encodeURIComponent(detailId);
  }
  return '/' + language + '/';
}

function SiteHeader({ language, data, pageKind, section, collection, detailId, mode, menuOpen, setMenuOpen }) {
  const t = key => textFor(language, key);
  const profile = data.profile || {};
  const organizationName = getText(profile, 'name', language)
    || getText(data, 'name', language)
    || (language === 'en'
      ? 'Cooperative Association for Agricultural Development and Environment – Gaza (CAADE)'
      : 'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة');
  const address = getText(profile, 'address', language);
  const officeHours = getText(profile, 'officeHours', language);
  const mapUrl = safeHref(profile.mapUrl) || (address
    ? 'https://www.google.com/maps/search/?query=' + encodeURIComponent(address) : '');
  const headClass = pageKind === 'section' ? 'site-header subpage-header'
    : pageKind.indexOf('detail') === 0 ? 'site-header detail-header' : 'site-header';
  const home = '/' + language + '/';
  const languageHref = languagePath(language === 'ar' ? 'en' : 'ar', pageKind, section, collection, detailId, mode);
  const navItems = [
    ['home', t('home'), home + '#home'],
    ['about', t('about'), home + '#about'],
    ['programs', t('programs'), home + '#programs'],
    ['news', t('news'), home + '#news'],
    ['projects', t('projects'), home + '#projects'],
    ['gallery', t('gallery'), home + 'gallery/'],
    ['partners', t('partners'), home + '#partners'],
    ['support', t('support'), home + '#support'],
  ];
  return (
    <header id='siteHeader' className={headClass}>
      <div className='header-utility'>
        <div className='header-utility-inner'>
          <nav className='header-utility-links' aria-label={language === 'en' ? 'Quick links' : 'روابط سريعة'}>
            <Link href={home + '#news'} data-nav='news'>{t('news')}</Link>
            <Link href={home + '#contact'} data-nav='contact'>{t('contact')}</Link>
          </nav>
          {(officeHours || mapUrl) && <div className='header-utility-location' id='locationCard'>
            <div className='header-utility-location-pill'>
              <span className='header-utility-location-icon' aria-hidden='true'>
                <svg viewBox='0 0 24 24' focusable='false'>
                  <path d='M19 10.1c0 5.1-7 10.3-7 10.3S5 15.2 5 10.1a7 7 0 1 1 14 0Z' />
                  <circle cx='12' cy='10' r='2.2' />
                </svg>
              </span>
              <div className='header-utility-location-copy'>
                <h3>{t('officeHours')}</h3>
                {officeHours && <p id='officeHoursText'>{officeHours}</p>}
              </div>
              {mapUrl && <a className='header-utility-map-link' id='mapLink' href={mapUrl}
                target='_blank' rel='noopener noreferrer'>
                {t('openMap')} <span aria-hidden='true'>↗</span>
              </a>}
            </div>
          </div>}
          <div className='header-utility-actions'>
            <Link className='language-toggle' id='languageToggle' href={languageHref}
              lang={language === 'ar' ? 'en' : 'ar'} aria-label={language === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}>
              {language === 'ar' ? 'English' : 'العربية'}
            </Link>
          </div>
        </div>
      </div>
      <div className='header-inner'>
        <Link className='brand' href={home + '#home'} aria-label={language === 'en' ? `CAADE homepage: ${organizationName}` : `الصفحة الرئيسية: ${organizationName}`}>
          <span className='brand-mark has-logo' aria-hidden='true'>
            <img src='/media/site/caade-logo-dark.webp' alt='' />
          </span>
          <span className='brand-name' data-organization-name>
            {organizationName}
          </span>
          <span className='brand-mobile-name' aria-hidden='true'>CAADE</span>
        </Link>
        <button className='menu-toggle' type='button' aria-expanded={menuOpen}
          aria-controls='mainNav' aria-label={menuOpen ? (language === 'en' ? 'Close menu' : 'إغلاق القائمة') : (language === 'en' ? 'Open menu' : 'فتح القائمة')}
          onClick={() => setMenuOpen(!menuOpen)}>
          <span></span><span></span><span></span>
        </button>
        <nav className={'main-nav' + (menuOpen ? ' is-open' : '')} id='mainNav'
          aria-label={language === 'en' ? 'Main navigation' : 'القائمة الرئيسية'}>
          {navItems.map(([key, label, href]) => (
            <Link key={key} className={key === 'support' ? 'nav-cta' : 'nav-link'}
              data-nav={key} href={href} onClick={() => setMenuOpen(false)}>
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

function SiteFooter({ language, data }) {
  const profile = data.profile || {};
  const phone = String(profile.phone || '').trim();
  const email = String(profile.email || '').trim();
  const address = getText(profile, 'address', language);
  const organizationName = getText(profile, 'name', language) || data.name;
  const whatsapp = safeHref(profile.whatsapp) || (phone ? 'https://wa.me/' + phone.replace(/\D/g, '') : '');
  const associationLinks = language === 'en'
    ? [['About the association', '/' + language + '/about/'], ['Impact and figures', '/' + language + '/#impact'], ['Implemented projects', '/' + language + '/projects/'], ['Partners and supporters', '/' + language + '/partners/']]
    : [['عن الجمعية والتأسيس', '/' + language + '/about/'], ['الأثر والأرقام', '/' + language + '/#impact'], ['المشاريع المنفذة', '/' + language + '/projects/'], ['الشركاء والداعمون', '/' + language + '/partners/']];
  const governanceLinks = language === 'en'
    ? [['Strategic programmes 2026–2030', '/' + language + '/programs/'], ['Board and Oversight Committee', '/' + language + '/about/#board'], ['News and activities', '/' + language + '/news/'], ['Contact us', '/' + language + '/contact/']]
    : [['البرامج الاستراتيجية 2026–2030', '/' + language + '/programs/'], ['مجلس الإدارة ولجنة الرقابة', '/' + language + '/about/#board'], ['الأخبار والفعاليات', '/' + language + '/news/'], ['تواصل معنا', '/' + language + '/contact/']];
  const motto = language === 'en'
    ? 'Through Cooperation, We Produce | Through Solidarity, We Grow | Through Sustainability, We Thrive'
    : 'بالتعاون ننتج | بالتكافل ننمو | بالاستدامة نرتقي';
  return (
    <footer className='site-footer'>
      <div className='container footer-main'>
        <div className='footer-org footer-contact-compact'>
          <div className='footer-org-heading'>
          <Link className='footer-brand' href={'/' + language + '/'} aria-label={language === 'en' ? 'CAADE home' : 'الصفحة الرئيسية للجمعية'}>
            <span className='brand-mark has-logo' aria-hidden='true'>
              <img src='/media/site/caade-logo-light.webp' alt='' />
            </span>
          </Link>
            <h2 data-organization-name>{organizationName}</h2>
          </div>
          <p className='footer-org-description'>{language === 'en'
            ? 'Supporting agricultural communities and strengthening resilience through cooperative work and sustainable development.'
            : 'ندعم المجتمعات الزراعية ونعزز صمودها من خلال العمل التعاوني وبرامج التنمية المستدامة.'}</p>
          <div className='footer-org-contact' id='publicContact'>
            {address && <p><span>{language === 'en' ? 'Address' : 'العنوان'}:</span> {address}</p>}
            {phone && <p><span>{language === 'en' ? 'Phone' : 'الهاتف'}:</span> <a href={'tel:' + phone.replace(/[^+\d]/g, '')}>{phone}</a></p>}
            {email && <p><span>{language === 'en' ? 'Email' : 'البريد الإلكتروني'}:</span> <a href={'mailto:' + email}>{email}</a></p>}
          </div>
        </div>
        <div className='footer-link-column footer-association-links'>
          <h2>{language === 'en' ? 'Association' : 'الجمعية'}</h2>
          <nav aria-label={language === 'en' ? 'Association links' : 'روابط الجمعية'}>
            {associationLinks.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}
          </nav>
        </div>
        <div className='footer-link-column footer-governance-links'>
          <h2>{language === 'en' ? 'Governance and officials' : 'الحوكمة والمسؤولون'}</h2>
          <nav aria-label={language === 'en' ? 'Governance links' : 'روابط الحوكمة'}>
            {governanceLinks.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}
          </nav>
        </div>
      </div>
      <div className='footer-bottom-wrap' id='contact' role='region'
        aria-label={language === 'en' ? 'Contact information' : 'بيانات التواصل'}>
        <div className='container footer-bottom'>
          <div className='footer-signoff'>
            <p>{motto}</p>
            {whatsapp && <a className='footer-whatsapp' href={whatsapp} target='_blank' rel='noopener noreferrer'>
              <svg viewBox='0 0 24 24' aria-hidden='true' focusable='false'><path d='M12.04 2C6.58 2 2.14 6.44 2.14 11.9c0 1.75.46 3.39 1.27 4.81L2 22l5.43-1.42a9.86 9.86 0 0 0 4.61 1.14c5.46 0 9.9-4.44 9.9-9.9S17.5 2 12.04 2m0 18.02c-1.45 0-2.87-.39-4.1-1.12l-.29-.17-3.22.84.86-3.14-.19-.32a8.09 8.09 0 0 1-1.24-4.31c0-4.48 3.65-8.13 8.13-8.13 2.17 0 4.21.85 5.75 2.38a8.08 8.08 0 0 1 2.38 5.75c0 4.48-3.65 8.13-8.13 8.13m4.47-6.08c-.24-.12-1.42-.7-1.64-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.95-1.2-.72-.64-1.21-1.43-1.35-1.67-.14-.24-.01-.37.11-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.47-.39-.4-.54-.41-.14-.01-.3-.01-.46-.01s-.42.06-.64.3c-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.51.58.18 1.11.16 1.53.1.47-.07 1.42-.58 1.62-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z' /></svg>
              <span>{language === 'en' ? 'WhatsApp us' : 'تواصل واتساب'}</span>
            </a>}
          </div>
          <span className='footer-copyright'>© {new Date().getFullYear()} {language === 'en' ? 'CAADE Cooperative Association. All rights reserved.' : 'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة. جميع الحقوق محفوظة.'}</span>
        </div>
      </div>
    </footer>
  );
}

function SdgList({ item, language }) {
  const goals = Array.isArray(item?.sdgs) && item.sdgs.length ? item.sdgs : DEFAULT_SDGS[item?.id] || [];
  if (!goals.length) return null;
  return (
    <ul className='sdg-list'>
      {goals.map((goal, index) => {
        const code = typeof goal === 'string' ? goal : goal.code || goal.id || '';
        const number = String(code).match(/\d+/)?.[0];
        const label = typeof goal === 'string' ? goal
          : language === 'en' ? goal.nameEn || goal.name || code : goal.name || goal.nameEn || code;
        const src = number
          ? 'https://www.un.org/sustainabledevelopment/ar/wp-content/uploads/sites/2/2018/07/A_SDG-goals_icons-individual-rgb-' + number + '.png'
          : '';
        return <li className='sdg-badge' key={code || index} title={label} aria-label={label}>
          {src && <img className='sdg-badge-icon' src={src} alt={label} loading='lazy' decoding='async'
            data-preview-bound='true'
            onPointerEnter={event => showSdgHoverPreview(event.currentTarget)}
            onPointerLeave={hideSdgHoverPreview}
            onError={event => { event.currentTarget.style.display = 'none'; hideSdgHoverPreview(); }} />}
        </li>;
      })}
    </ul>
  );
}

function NewsCard({ item, language, index, staticIds }) {
  const title = getText(item, 'title', language);
  const image = safeImage(item.image);
  const summary = getText(item, 'excerpt', language) || getText(item, 'description', language);
  return (
    <article className='news-card' key={item.id || index}>
      <div className='news-card-art'>
        {image
          ? <img src={image} {...responsiveImageProps(image, '(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw')} alt={title} loading='lazy' decoding='async' />
          : <span className='news-card-placeholder' />}
      </div>
      <div className='news-card-copy' dir={language === 'en' ? 'ltr' : 'rtl'}>
        <div className='news-card-meta'>
          <span className='news-card-category'>{getText(item, 'category', language) || textFor(language, 'associationNews')}</span>
          {item.date && <time className='news-card-date' dateTime={item.date}>{formatDate(item.date, language)}</time>}
        </div>
        <h3 className='news-card-title'>{title}</h3>
        {summary && <p className='news-card-excerpt'>{summary}</p>}
        <div className='news-card-actions'>
          <Link className='news-card-link' href={detailHref(language, 'news', item, staticIds)}>{textFor(language, 'readMore')}</Link>
          {/^https?:\/\//i.test(item.url || '') && <a className='news-card-external' href={item.url}
            target='_blank' rel='noopener noreferrer'>{textFor(language, 'external')}</a>}
        </div>
      </div>
    </article>
  );
}

function ProjectCard({ item, language, index, staticIds, stacked }) {
  const number = Number(String(item.id || '').match(/(\d+)$/)?.[1]) || index + 1;
  const image = safeImage(item.image)
    || (PROJECT_GALLERY_IMAGES[item.id] || []).concat(String(item.gallery || '').split(/\r?\n/))
      .map(safeImage).find(Boolean);
  return (
    <article className={'project-card project-featured-card' + (stacked ? ' is-stacked-project' : '')}
      data-index={String(number)} key={item.id || index}
      style={stacked ? { '--stack-top': (98 + Math.min(index, 3) * 12) + 'px', zIndex: index + 1 } : undefined}>
      <span className='project-card-number' aria-hidden='true'>{String(number).padStart(2, '0')}</span>
      <div className={'project-card-art' + (image ? '' : ' project-card-art--placeholder')}>
        {image
          ? <img src={image} {...responsiveImageProps(image, '(max-width: 700px) 85vw, (max-width: 1100px) 50vw, 33vw')} alt={getText(item, 'title', language)} loading='lazy' decoding='async' />
          : <span className='project-card-placeholder-icon' aria-hidden='true'>✳</span>}
      </div>
      <div className='project-card-copy' dir={language === 'en' ? 'ltr' : 'rtl'}>
        <span className='project-card-category'>{getText(item, 'category', language) || textFor(language, 'project')}</span>
        <h3 className='project-card-title'>{getText(item, 'title', language)}</h3>
        {item.date && <time className='project-card-date' dateTime={item.date}>{formatDate(item.date, language)}</time>}
        <SdgList item={item} language={language} />
        {getText(item, 'description', language) && <p className='project-card-description'>{getText(item, 'description', language)}</p>}
        <div className='project-card-links'>
          <Link className='detail-link' href={detailHref(language, 'projects', item, staticIds)}>
            {textFor(language, 'projectDetails')} {language === 'en' ? '→' : '←'}
          </Link>
          {/^https?:\/\//i.test(item.url || '') && <a className='external-link' href={item.url}
            target='_blank' rel='noopener noreferrer'>{textFor(language, 'external')} ↗</a>}
        </div>
      </div>
    </article>
  );
}

function BoardCard({ member, language, subpage = false }) {
  const name = getText(member, 'name', language);
  const role = getText(member, 'role', language);
  const image = safeImage(member.image);
  const initials = String(name || '').trim().split(/\s+/).filter(Boolean)[0]?.slice(0, 2) || '';
  return (
    <article className={'board-profile-card' + (subpage ? ' board-card' : '')} key={member.id}>
      {image
        ? <img className='board-profile-image' src={image} {...responsiveImageProps(image, '160px')}
            alt={language === 'en' ? `${name || 'Board member'}, board member photograph` : `صورة ${name || 'عضو مجلس الإدارة'}`} loading='lazy' decoding='async' />
        : <div className='board-profile-image board-profile-initials' aria-hidden='true'>{language === 'en' ? initials.toUpperCase() : initials}</div>}
      <div className='board-profile-caption'>
        {name && <h3>{name}</h3>}
        {role && <p>{role}</p>}
      </div>
    </article>
  );
}

function SupportCards({ language }) {
  return (
    <div className='support-gallery' role='group' aria-label={language === 'en' ? 'Support options' : 'صور لدعم الزراعة والتنمية المستدامة'}>
      {SUPPORT_CARDS.map((item, index) => (
        <article className={'support-gallery-item support-gallery-item--' + ['financial', 'partnership', 'technical'][index]} key={item.image}>
          <img src={item.image} {...responsiveImageProps(item.image, '(max-width: 700px) 100vw, 33vw')}
            alt={language === 'en' ? item.enTitle : item.arTitle} loading='lazy' decoding='async' />
          <div className='support-gallery-copy'>
            <div className='support-gallery-copy-top'>
              <h3>{language === 'en' ? item.enTitle : item.arTitle}</h3>
              <Link href={'/' + language + '/contact/'}>{language === 'en' ? item.enAction : item.arAction} <span aria-hidden='true'>↗</span></Link>
            </div>
            <p>{language === 'en' ? item.enDescription : item.arDescription}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

function HomePage({ language, data, staticIds, onOpenImage }) {
  const t = key => textFor(language, key);
  const boardGridRef = useRef(null);
  const boardControlsRef = useRef(null);
  const [expandedStoryCards, setExpandedStoryCards] = useState({});
  const profile = data.profile || {};
  const heroImages = (data.heroImages || []).filter(item => safeImage(item.image));
  const programs = uniquePrograms(data.programs).slice(0, 4);
  const news = (data.news || []).filter(item => item && item.id).slice(0, 3);
  const projects = [...(data.projects || [])].sort((a, b) => {
    const left = Number(String(a.id || '').match(/(\d+)$/)?.[1]) || 999;
    const right = Number(String(b.id || '').match(/(\d+)$/)?.[1]) || 999;
    return left - right;
  }).slice(0, 4);
  const about = getText(profile, 'about', language);
  const heroHeadline = heroImages.length ? getHomepageHeroHeadline(heroImages[0], language) : '';
  const storyCards = [
    [t('about'), about],
    [t('origin'), getText(profile, 'origin', language)],
    [t('mission'), getText(profile, 'mission', language)],
    [t('values'), getText(profile, 'values', language)],
    [t('vision'), getText(profile, 'vision', language)],
  ];

  useEffect(() => {
    if ((data.board || []).length < 2) return undefined;
    const sectionElement = document.getElementById('board');
    const grid = boardGridRef.current;
    const controls = boardControlsRef.current;
    if (!sectionElement || !grid || !controls) return undefined;

    const cards = Array.from(grid.querySelectorAll(':scope > .board-profile-card'));
    if (cards.length < 2) return undefined;

    const closestIndex = () => {
      const rtl = window.getComputedStyle(grid).direction === 'rtl';
      const bounds = grid.getBoundingClientRect();
      const start = rtl ? bounds.right : bounds.left;
      return cards.reduce((closest, card, index) => {
        const cardBounds = card.getBoundingClientRect();
        const edge = rtl ? cardBounds.right : cardBounds.left;
        const distance = Math.abs(edge - start);
        return distance < closest.distance ? { index, distance } : closest;
      }, { index: 0, distance: Number.POSITIVE_INFINITY }).index;
    };
    const goTo = index => {
      const target = cards[(index + cards.length) % cards.length];
      target?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'nearest',
        inline: 'start',
      });
    };
    const onKeyDown = event => {
      const rtl = window.getComputedStyle(grid).direction === 'rtl';
      const forwardKey = rtl ? 'ArrowLeft' : 'ArrowRight';
      const backwardKey = rtl ? 'ArrowRight' : 'ArrowLeft';
      if (event.key === forwardKey) { goTo(closestIndex() + 1); event.preventDefault(); }
      else if (event.key === backwardKey) { goTo(closestIndex() - 1); event.preventDefault(); }
    };
    const onPrevious = () => goTo(closestIndex() - 1);
    const onNext = () => goTo(closestIndex() + 1);
    const previous = controls.querySelector('[data-board-step="-1"]');
    const next = controls.querySelector('[data-board-step="1"]');
    grid.addEventListener('keydown', onKeyDown);
    previous?.addEventListener('click', onPrevious);
    next?.addEventListener('click', onNext);

    const timer = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? null
      : window.setInterval(() => {
        const bounds = sectionElement.getBoundingClientRect();
        const sectionIsVisible = bounds.bottom > 0 && bounds.top < window.innerHeight;
        const userIsInteracting = grid.matches(':hover') || controls.matches(':hover')
          || grid.contains(document.activeElement) || controls.contains(document.activeElement);
        if (document.hidden || !sectionIsVisible || userIsInteracting) return;
        goTo(closestIndex() + 1);
      }, 3000);

    return () => {
      if (timer !== null) window.clearInterval(timer);
      grid.removeEventListener('keydown', onKeyDown);
      previous?.removeEventListener('click', onPrevious);
      next?.removeEventListener('click', onNext);
    };
  }, [data.board, language]);

  return (
    <>
      <main id='main'>
        <section className={'hero' + (heroImages.length ? ' has-hero-photos' : '')} id='home'>
          <HeroImages images={heroImages} language={language} />
          <div className='container hero-layout'>
            <div className='hero-copy glass'>
              <p className='eyebrow'>{getText(profile, 'name', language) || data.name}</p>
              <h1 id='heroTitle'>{heroHeadline || getText(heroImages[0], 'title', language) || getText(profile, 'name', language) || data.name}</h1>
              <p className='hero-description' id='heroDescription'>
                {getText(heroImages[0], 'description', language) || getText(profile, 'heroIntro', language)}
              </p>
            </div>
            <div className='hero-visual'>
              <div className='hero-landscape' id='heroLandscape' role='img'
                aria-label={language === 'en' ? 'Illustration of agricultural fields and plants' : 'رسم توضيحي لحقول زراعية ونباتات'} />
              <div className='feature-card'>
                <span className='feature-kicker'>{t('fromField')}</span>
                <strong>{t('latest')}</strong>
                <Link href={'/' + language + '/news/'} aria-label={language === 'en' ? 'Go to news' : 'انتقل إلى الأخبار'}>↗</Link>
              </div>
              <span className='visual-note'>{language === 'en' ? 'We plant today, to grow together' : 'نزرع اليوم، لننمو معًا'}</span>
            </div>
          </div>
        </section>

        <section className='feature-story section-pad' id='about' aria-label={t('about')}>
          <div className='container'>
            <div className='feature-story-grid'>
              {storyCards.map(([heading, copy], index) => (
                <article className='feature-story-card' data-index={String(index + 1).padStart(2, '0')} key={heading}>
                  <span className='feature-story-index' aria-hidden='true'>{String(index + 1).padStart(2, '0')}</span>
                  <div className='feature-story-copy'>
                    <h2>{heading}</h2>
                    {index < 2 ? (() => {
                      const expanded = Boolean(expandedStoryCards[index]);
                      const copyId = `about-copy-${language}-${index}`;
                      return <>
                        {!expanded && <p className='feature-story-preview'>{previewText(copy, language === 'en' ? 210 : 190)}</p>}
                        <div className='feature-story-full-copy' id={copyId} hidden={!expanded} data-expanded={expanded}>{paragraphs(copy)}</div>
                        <div className='feature-story-details'>
                          <button className='feature-story-toggle' type='button' aria-expanded={expanded} aria-controls={copyId}
                            onClick={() => setExpandedStoryCards(current => ({ ...current, [index]: !current[index] }))}>
                            <span>{expanded ? t('readLess') : t('readMore')}</span>
                            <span className='feature-story-details-icon' aria-hidden='true'>⌄</span>
                          </button>
                        </div>
                      </>;
                    })() : paragraphs(copy)}
                  </div>
                </article>
              ))}
            </div>
            <Link className='button button-outline about-more-link' id='aboutMore' href={'/' + language + '/about/'}>{t('more')}</Link>
          </div>
        </section>

        <ImpactBand language={language} profile={profile} />

        {programs.length > 0 && <section className='program-section section-pad' id='programs'>
          <div className='container'>
            <div className='section-heading'><div>
              <h2>{language === 'en' ? 'Strategic Programmes (2026–2030)' : 'برامج استراتيجية (2026–2030)'}</h2>
            </div><p className='section-summary'>
              {language === 'en'
                ? 'Cooperative Work; Agricultural Development; Environment and Sustainability; Community Development; Livelihoods and Economic Empowerment.'
                : 'العمل التعاوني؛ التنمية الزراعية؛ البيئة والاستدامة؛ التنمية المجتمعية؛ سبل العيش والتمكين الاقتصادي.'}
            </p></div>
            <div className='program-grid' id='programGrid'>
              <div className='program-track'>
                {programs.map(program => <ProgramCard item={program} language={language}
                  showContactLink key={program.id} />)}
              </div>
              <Link className='section-page-link' href={'/' + language + '/programs/'}>
                <span className='program-seed-label'>{t('more')}</span>
              </Link>
            </div>
          </div>
        </section>}

        <section className='news-section section-pad' id='news'>
          <div className='container'>
            <div className='section-heading'>
              <div><p className='eyebrow'>{language === 'en' ? 'Latest updates' : 'آخر المستجدات'}</p><h2>{t('latest')}</h2></div>
              <p className='section-summary'>{textFor(language, 'latestActivities')}</p>
            </div>
            <div className='news-heading-actions'><Link className='news-all-link' href={'/' + language + '/news/'}>{t('allNews')} <span aria-hidden='true'>{language === 'en' ? '→' : '←'}</span></Link></div>
            <div className='news-content news-card-grid' id='newsGrid'>
              {news.length
                ? news.map((item, index) => <NewsCard item={item} language={language} index={index} staticIds={staticIds} key={item.id} />)
                : <p className='empty-content'>{t('noNews')}</p>}
            </div>
          </div>
        </section>

        <section className='projects-section section-pad' id='projects'>
          <div className='container'>
            <div className='section-heading'>
              <div><p className='eyebrow'>{t('projects')}</p><h2>{t('featuredProjects')}</h2></div>
              <p className='section-summary'>{language === 'en' ? 'Agricultural development, food security, and relief activities carried out by the Association.' : 'مشاريع وأنشطة تنموية وإغاثية نفذتها الجمعية.'}</p>
            </div>
            <div className='project-placeholder-grid' id='projectGrid'>
              <div className='project-stack'>
                {projects.map((item, index) => <ProjectCard item={item} language={language}
                  index={index} staticIds={staticIds} stacked key={item.id} />)}
              </div>
            </div>
            <Link className='btn button button-outline' id='projectMore' href={'/' + language + '/projects/'}>{t('more')}</Link>
          </div>
        </section>

        {!!(data.stories || []).length && <StoriesSection language={language} stories={data.stories} />}

        {!!(data.board || []).length && <section className='board-showcase-section section-pad' id='board' aria-labelledby='boardTitle'>
          <div className='container board-showcase-inner'>
            <div className='board-showcase-heading'><div><h2 id='boardTitle'>{t('board')}</h2><p id='boardSummary'>{language === 'en' ? 'Guiding cooperative action and advancing sustainable agricultural and environmental development.' : 'قيادة تعزز العمل التعاوني والتنمية الزراعية والبيئية المستدامة.'}</p></div></div>
            <div className='board-profile-grid' id='boardGrid' ref={boardGridRef} role='region'
              aria-roledescription={language === 'en' ? 'carousel' : 'شريط متحرك'}
              aria-label={t('board')} tabIndex={data.board.length > 1 ? 0 : -1}>
              {data.board.map(member => <BoardCard member={member} language={language} key={member.id} />)}
            </div>
            {data.board.length > 1 && <div className='board-carousel-controls' ref={boardControlsRef}
              role='group' aria-label={language === 'en' ? 'Board carousel controls' : 'أزرار تحريك صور مجلس الإدارة'}>
              <button className='board-carousel-btn' type='button' data-board-step='-1'
                aria-label={language === 'en' ? 'Previous board member' : 'العضو السابق'}>
                {language === 'en' ? '←' : '→'}
              </button>
              <button className='board-carousel-btn' type='button' data-board-step='1'
                aria-label={language === 'en' ? 'Next board member' : 'العضو التالي'}>
                {language === 'en' ? '→' : '←'}
              </button>
            </div>}
            <Link className='section-page-link' id='boardMore' href={'/' + language + '/about/#board'}>{language === 'en' ? 'Board and Oversight Committee' : 'مجلس الإدارة ولجنة الرقابة'}</Link>
          </div>
        </section>}

        {!!(data.partners || []).length && <section className='partners-section section-pad' id='partners'>
          <div className='container partners-layout'>
            <div><p className='eyebrow'>{language === 'en' ? 'Creating impact together' : 'أثر نصنعه معًا'}</p><h2>{t('partnersTitle')}</h2><p className='section-summary'>{language === 'en' ? 'Organizations supporting agricultural and community development.' : 'المؤسسات الشريكة والداعمة للعمل التنموي والمجتمعي.'}</p></div>
            <div className='partner-slots' id='partnerGrid' aria-label={t('partners')}>
              {data.partners.map(partner => <PartnerLogo partner={partner} language={language} key={partner.id} />)}
            </div>
          </div>
        </section>}

        <SupportSection language={language} />
      </main>
    </>
  );
}

function getHomepageHeroHeadline(item, language) {
  const headline = String(getText(item, 'headline', language) || '').trim();
  const existingGeneric = language === 'en'
    ? 'Participatory governance creates impact'
    : 'حوكمة تشاركية تصنع أثرًا';
  if (headline && headline !== existingGeneric) return headline;
  return language === 'en'
    ? 'We support Gaza’s farmers to restore food security and livelihoods'
    : 'ندعم مزارعي غزة لاستعادة الأمن الغذائي وسبل العيش';
}

function HeroImages({ images, language }) {
  const [active, setActive] = useState(0);
  const start = useRef(null);
  useEffect(() => {
    if (images.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setInterval(() => setActive(index => (index + 1) % images.length), 5000);
    return () => window.clearInterval(timer);
  }, [images.length]);
  const move = delta => setActive(index => (index + delta + images.length) % images.length);
  return (
    <div className='hero-pattern' id='heroPattern' aria-label={language === 'en' ? 'Homepage images' : 'صور الواجهة الرئيسية'}>
      <div className='hero-image-track' id='heroImageTrack' role={images.length > 1 ? 'region' : undefined}
        aria-roledescription={images.length > 1 ? (language === 'en' ? 'carousel' : 'عرض صور') : undefined}
        aria-label={images.length > 1 ? (language === 'en' ? 'Agricultural photo carousel' : 'عرض صور زراعية') : undefined}
        tabIndex={images.length > 1 ? 0 : -1}
        onKeyDown={event => {
          if (event.key === 'ArrowRight') { move(1); event.preventDefault(); }
          if (event.key === 'ArrowLeft') { move(-1); event.preventDefault(); }
        }}
        onPointerDown={event => { if (event.isPrimary) start.current = event.clientX; }}
        onPointerUp={event => {
          if (start.current === null) return;
          const distance = event.clientX - start.current;
          start.current = null;
          if (Math.abs(distance) > 40) move(distance < 0 ? 1 : -1);
        }}>
        {images.map((item, index) => (
          <div className={'hero-photo' + (index === active ? ' is-active' : '')} aria-hidden={index !== active} key={item.id || item.image}>
            <img src={safeImage(item.image)} {...responsiveImageProps(safeImage(item.image), '100vw')} alt={getText(item, 'title', language)}
              loading={index === 0 ? 'eager' : 'lazy'} decoding='async' fetchPriority={index === 0 ? 'high' : 'auto'} />
          </div>
        ))}
      </div>
    </div>
  );
}

function ImpactBand({ language, profile }) {
  const t = key => textFor(language, key);
  const note = getText(profile, 'impactNote', language);
  const impactNote = String(note || '')
    .replace(/\{projects\}/g, String(profile.statProjects || ''))
    .replace(/\{beneficiaries\}/g, String(profile.statBeneficiaries || ''))
    .replace(/\{years\}/g, String(profile.statYears || ''));
  const metrics = [
    ['years', profile.statYears, '/media/site/impact-icons__years.png'],
    ['implemented', profile.statProjects, '/media/site/impact-icons__projects.png'],
    ['beneficiaries', profile.statBeneficiaries, '/media/site/impact-icons__beneficiaries.png'],
  ];
  return <section className='impact-band' id='impact' aria-labelledby='impactTitle'>
    <div className='container impact-inner'>
      <div className='impact-heading'><h2 id='impactTitle'>{t('impactTitle')} <em>{t('impactAccent')}</em></h2>
        <p>{language === 'en' ? 'Key highlights of the Association’s work and community service.' : 'مؤشرات موجزة عن مسيرة الجمعية ومشاريعها وخدمة المجتمع.'}</p></div>
      <div className='impact-grid'>
        {metrics.map(([label, value, image]) => <article className='impact-card' key={label}>
          <span className='impact-icon' aria-hidden='true'><img src={image} alt='' loading='lazy' decoding='async' /></span>
          <span className='impact-number'>{value || '—'}</span><span className='impact-label'>{t(label)}</span>
        </article>)}
      </div>
      {impactNote && <p className='impact-note' id='impactNote'>{impactNote}</p>}
    </div>
  </section>;
}

function ProgramCard({ item, language, showContactLink = false }) {
  return <article className='program-card' id={item.id}>
    <div className='program-content'><h3>{getText(item, 'title', language)}</h3>
      <p>{getText(item, 'description', language)}</p><SdgList item={item} language={language} />
      {showContactLink && <a href='#contact'
        aria-label={(language === 'en' ? 'Ask about ' : 'استفسر عن ') + getText(item, 'title', language)}>↗</a>}
    </div><span className='program-tree-leaf' aria-hidden='true' />
  </article>;
}

function PartnerLogo({ partner, language }) {
  const logo = safeImage(partner.logo);
  const name = getText(partner, 'name', language);
  const href = safeHref(partner.url);
  const content = logo ? <img src={logo} {...responsiveImageProps(logo, '(max-width: 700px) 45vw, 180px')} alt={name} loading='lazy' decoding='async' /> : <span>{name}</span>;
  return href && /^https?:\/\//i.test(href)
    ? <a className={'partner-logo partner-' + partner.id} href={href} target='_blank' rel='noopener noreferrer' key={partner.id}>{content}</a>
    : <div className={'partner-logo partner-' + partner.id} key={partner.id}>{content}</div>;
}

function StoriesSection({ language, stories }) {
  const t = key => textFor(language, key);
  return <section className='stories-section section-pad' id='stories'>
    <div className='container stories-layout'>
      <div className='stories-heading'><p className='eyebrow'>{language === 'en' ? 'Stories from the field' : 'قصص من الميدان'}</p>
        <h2>{t('stories')}</h2><p>{language === 'en' ? 'Firsthand stories documenting the impact of community work.' : 'قصص وتجارب من أصحابها توثق أثر العمل المجتمعي.'}</p>
        <Link className='btn button button-light' href={'/' + language + '/contact/'}>{t('shareStory')} ↗</Link>
      </div>
      <div className='story-placeholder' id='storyList'>{stories.map(item =>
        <article className='story-card' key={item.id}><span className='quote-mark' aria-hidden='true'>“</span>
          <p>{getText(item, 'quote', language) || getText(item, 'description', language) || getText(item, 'title', language)}</p>
          {getText(item, 'attribution', language) && <span className='story-credit'>{getText(item, 'attribution', language)}</span>}
        </article>)}</div>
    </div>
  </section>;
}

function SupportSection({ language, subpage = false }) {
  const t = key => textFor(language, key);
  return <section className='support-section section-pad' id={subpage ? undefined : 'support'}>
    <div className='container'>
      <div className='section-heading'>
        <div><p className='eyebrow'>{t('support')}</p><h2>{t('supportTitle')}<br /><em>{t('supportSubtitle')}</em></h2></div>
        <p className='section-summary'>{subpage ? t('supportIntroPage') : t('supportIntro')}</p>
      </div>
      <SupportCards language={language} />
      <div className='support-cta-wrap'><Link className='button button-gold support-cta' href={'/' + language + '/contact/'}>
        {language === 'en' ? 'Contact us to support our projects' : 'تواصل معنا لدعم مشاريعنا'}
      </Link></div>
    </div>
  </section>;
}

function Subpage({ language, section, data, staticIds, onOpenImage }) {
  const t = key => textFor(language, key);
  const profile = data.profile || {};
  const title = {
    about: t('about'), programs: t('strategicProgrammes'), projects: t('interventions'),
    partners: t('partnersTitle'), news: t('news'), stories: t('stories'), gallery: t('photoGallery'),
    support: t('support'), contact: t('contact'),
  }[section] || t('about');
  const intro = {
    about: t('aboutIntro'), programs: language === 'en' ? 'Programmes supporting agriculture, the environment, and community resilience.' : 'برامج تدعم التنمية الزراعية والبيئية والصمود المجتمعي.',
    projects: language === 'en' ? 'Selected projects supporting households, farmers, and food security in Gaza.' : 'نماذج من المشاريع التي دعمت الأسر والمزارعين والأمن الغذائي في غزة.',
    partners: t('organizationsNote'), news: t('latestActivities'), stories: language === 'en' ? 'Firsthand stories documenting the impact of community work.' : 'قصص وتجارب من أصحابها توثق أثر العمل المجتمعي.',
    gallery: t('galleryIntro'), support: t('supportIntroPage'), contact: t('contactIntro'),
  }[section] || t('aboutIntro');

  return <main id='subpageMain' className='subpage-main'>
    <section className='subpage-hero'><div className='container'><div className='subpage-hero-copy'>
      <h1 id='pageTitle'>{title}</h1><p id='pageIntro'>{intro}</p>
    </div></div></section>
    <div id='pageContent' className='container subpage-content' aria-live='polite'>
      {section === 'about' && <AboutSubpage data={data} language={language} />}
      {section === 'programs' && <ProgramsSubpage items={data.programs || []} language={language} />}
      {section === 'projects' && <ProjectsSubpage items={data.projects || []} language={language} staticIds={staticIds} />}
      {section === 'partners' && <PartnersSubpage items={data.partners || []} language={language} />}
      {section === 'news' && <NewsSubpage items={data.news || []} language={language} staticIds={staticIds} />}
      {section === 'stories' && <StoriesSubpage items={data.stories || []} language={language} />}
      {section === 'gallery' && <GallerySubpage items={data.gallery || []} language={language} onOpenImage={onOpenImage} />}
      {section === 'support' && <SupportSection language={language} subpage />}
      {section === 'contact' && <ContactSubpage data={data} language={language} />}
    </div>
  </main>;
}

function AboutSubpage({ data, language }) {
  const p = data.profile || {};
  const cards = [
    [textFor(language, 'aboutUs'), getText(p, 'about', language)],
    [textFor(language, 'origin'), getText(p, 'origin', language)],
    [textFor(language, 'mission'), getText(p, 'mission', language)],
    [textFor(language, 'values'), getText(p, 'values', language)],
    [textFor(language, 'vision'), getText(p, 'vision', language)],
  ];
  return <>
    <section className='subpage-section'>
      <h2>{textFor(language, 'aboutUs')}</h2>
      <div className='feature-story-grid subpage-feature-story-grid'>
        {cards.map(([heading, copy], index) => <article className='feature-story-card subpage-feature-story-card'
          data-index={String(index + 1).padStart(2, '0')} key={heading}>
          <span className='feature-story-index' aria-hidden='true'>{String(index + 1).padStart(2, '0')}</span>
          <div className='feature-story-copy'><h3>{heading}</h3>{paragraphs(copy)}</div>
        </article>)}
      </div>
    </section>
    {!!(data.board || []).length && <section className='subpage-section leadership-section leadership-board-section' id='board'>
      <h2>{textFor(language, 'board')}</h2><div className='board-grid board-profile-grid'>
        {data.board.map(member => <BoardCard member={member} language={language} subpage key={member.id} />)}
      </div>
    </section>}
    {!!(data.oversightCommittee || []).length && <section className='subpage-section leadership-section oversight-section'>
      <h2>{language === 'en' ? 'Supervisory Committee' : 'لجنة الرقابة'}</h2>
      <div className='board-grid board-profile-grid oversight-profile-grid'>
        {data.oversightCommittee.map(member => <BoardCard member={member} language={language} subpage key={member.id} />)}
      </div>
    </section>}
  </>;
}

function ProgramsSubpage({ items, language }) {
  const programs = uniquePrograms(items);
  return <section className='subpage-section subpage-program-section' id='programs'>
    <h2>{textFor(language, 'strategicProgrammes')}</h2>
    <div className='program-grid' id='programGrid'><div className='program-track'>
      {programs.map(item => <ProgramCard item={item} language={language} key={item.id} />)}
    </div></div>
  </section>;
}

function ProjectsSubpage({ items, language, staticIds }) {
  return <section className='subpage-section projects-section' id='projects'>
    <h2>{textFor(language, 'interventions')}</h2>
    {items.length
      ? <div className='project-placeholder-grid subpage-home-project-grid' id='projectGrid'>
          <div className='project-stack'>{items.map((item, index) => <ProjectCard item={item}
            language={language} index={index} staticIds={staticIds} stacked key={item.id} />)}</div>
        </div>
      : <p className='empty-content'>{textFor(language, 'noProjects')}</p>}
  </section>;
}

function PartnersSubpage({ items, language }) {
  return <section className='subpage-section partners-section'>
    <p className='partners-lead'>{textFor(language, 'organizationsNote')}</p>
    <div className='subpage-cards'>
      {items.map(partner => <article className={'subpage-card partner-logo partner-subpage-card partner-subpage-' + partner.id} key={partner.id}>
        {safeImage(partner.logo) && <img className='partner-subpage-logo' src={safeImage(partner.logo)} {...responsiveImageProps(safeImage(partner.logo), '(max-width: 700px) 45vw, 25vw')}
          alt={getText(partner, 'name', language)} loading='lazy' decoding='async' />}
        <h2>{getText(partner, 'name', language)}</h2>
        {getText(partner, 'role', language) && <p>{getText(partner, 'role', language)}</p>}
      </article>)}
    </div>
  </section>;
}

function NewsSubpage({ items, language, staticIds }) {
  return <section className='subpage-section news-section' id='news'>
    <h2>{textFor(language, 'latestNews')}</h2>
    <div className='news-card-grid' id='newsGrid'>
      {items.length
        ? items.map((item, index) => <NewsCard item={item} language={language} index={index} staticIds={staticIds} key={item.id} />)
        : <p className='empty-content'>{textFor(language, 'noContent')}</p>}
    </div>
  </section>;
}

function StoriesSubpage({ items, language }) {
  return <section className='subpage-section stories-section'>
    <h2>{textFor(language, 'stories')}</h2>
    {items.length
      ? <div className='subpage-cards'>{items.map(item => <article className='subpage-card subpage-story story-card' key={item.id}>
          <span className='quote-mark' aria-hidden='true'>“</span>
          <p>{getText(item, 'quote', language) || getText(item, 'description', language) || getText(item, 'title', language)}</p>
          {getText(item, 'attribution', language) && <span className='story-credit'>{getText(item, 'attribution', language)}</span>}
        </article>)}</div>
      : <p className='empty-content'>{textFor(language, 'noStories')}</p>}
  </section>;
}

function GallerySubpage({ items, language, onOpenImage }) {
  const years = [...new Set(items.map(item => String(item.year || item.date || item.image?.match(/\/gallery\/(\d{4})\//)?.[1] || '').slice(0, 4)).filter(Boolean))].sort().reverse();
  const [year, setYear] = useState('');
  const filtered = items.filter(item => !year || String(item.year || item.date || item.image?.match(/\/gallery\/(\d{4})\//)?.[1] || '').startsWith(year));
  return <section className='subpage-section gallery-section'>
    <h2>{textFor(language, 'photoGallery')}</h2>
    <div className='gallery-filters' role='toolbar' aria-label={textFor(language, 'photoGallery')}>
      <button type='button' className={'gallery-filter' + (!year ? ' is-active' : '')}
        aria-pressed={!year} onClick={() => setYear('')}>{textFor(language, 'allPhotos')}</button>
      {years.map(value => <button type='button' className={'gallery-filter' + (year === value ? ' is-active' : '')}
        aria-pressed={year === value} onClick={() => setYear(value)} key={value}>{value}</button>)}
    </div>
    <div className='subpage-gallery subpage-home-gallery'>
      {filtered.map(item => <figure className='subpage-gallery-item gallery-tile' key={item.id}>
        <button className='subpage-gallery-open' type='button' onClick={() => onOpenImage(filtered, item.id)}
          aria-label={textFor(language, 'enlarge') + ': ' + getText(item, 'title', language)}>
          <img src={safeImage(item.image)} {...responsiveImageProps(safeImage(item.image), '(max-width: 430px) 33vw, (max-width: 700px) 25vw, (max-width: 1100px) 16vw, 12.5vw')} alt={getText(item, 'title', language)} loading='lazy' decoding='async' />
        </button>
        <figcaption>{getText(item, 'title', language)}{(item.year || year) ? ' · ' + (item.year || year) : ''}</figcaption>
      </figure>)}
    </div>
  </section>;
}

function ContactSubpage({ data, language }) {
  const p = data.profile || {};
  const phone = String(p.phone || '').trim();
  const email = String(p.email || '').trim();
  const address = getText(p, 'address', language);
  const map = safeHref(p.mapUrl) || (address ? 'https://www.google.com/maps/search/?query=' + encodeURIComponent(address) : '');
  const entries = [
    phone && ['phone', textFor(language, 'phone'), phone, 'tel:' + phone.replace(/[^+\d]/g, '')],
    email && ['email', textFor(language, 'email'), email, 'mailto:' + email],
    address && ['location', textFor(language, 'address'), address, ''],
  ].filter(Boolean);
  const social = [
    ['Facebook', p.facebook], ['Instagram', p.instagram],
    ['WhatsApp', p.whatsapp || (phone ? 'https://wa.me/' + phone.replace(/\D/g, '') : '')],
  ].filter(([, href]) => safeHref(href));
  return <section className='subpage-section contact-section'>
    <h2>{textFor(language, 'contact')}</h2>
    <p>{textFor(language, 'contactIntro')}</p>
    <div className='subpage-cards contact-cards'>
      {entries.map(([icon, label, value, href]) => {
        const content = <><span className='contact-icon' aria-hidden='true'><img className='contact-icon-symbol' src={'/media/site/contact-icons__' + icon + '.png'} alt='' /></span><span>{label}</span><strong>{value}</strong></>;
        return href ? <a className='contact-entry subpage-card' href={href} key={icon}>{content}</a>
          : <p className='contact-entry contact-entry--address subpage-card' key={icon}>{content}</p>;
      })}
      {social.map(([label, href]) => <a className='detail-link' href={safeHref(href)} target='_blank'
        rel='noopener noreferrer' key={label}>{label} ↗</a>)}
      {map && <a className='detail-link' href={map} target='_blank' rel='noopener noreferrer'>{textFor(language, 'map')} ↗</a>}
    </div>
    {getText(p, 'officeHours', language) && <p className='office-hours'>{getText(p, 'officeHours', language)}</p>}
  </section>;
}

function DetailPage({ language, item, collection, staticIds, onOpenImage }) {
  if (!item) return <main className='detail-page container' id='detailContent'>
    <p className='empty-content'>{textFor(language, 'noContent')}</p>
    <Link className='btn button button-outline detail-back-button' href={'/' + language + '/'}>{textFor(language, 'back')}</Link>
  </main>;
  const isNews = collection === 'news';
  const title = getText(item, 'title', language);
  const summary = getText(item, isNews ? 'excerpt' : 'description', language);
  const extras = isNews
    ? (Array.isArray(item.images) && item.images.length ? item.images : [item.image])
    : [item.image, ...(PROJECT_GALLERY_IMAGES[item.id] || []), ...String(item.gallery || '').split(/\r?\n/)];
  const images = extras.map(safeImage).filter((value, index, list) => value && list.indexOf(value) === index).slice(0, 12);
  const body = isNews ? getText(item, 'body', language) : getText(item, 'description', language);
  return <main className='detail-page container' id='detailContent' aria-live='polite'>
    <Link className='detail-back' href={'/' + language + '/#' + (isNews ? 'news' : 'projects')}>
      {language === 'en' ? '← Back to website' : '← العودة إلى الموقع'}
    </Link>
    <article className='detail-article'>
      {images.length > 1
        ? <div className={'detail-gallery' + (isNews ? '' : ' detail-gallery--project')}>{images.map((image, index) => <button className='detail-gallery-item' type='button'
            onClick={() => onOpenImage(images.map((source, imageIndex) => ({ id: String(imageIndex), image: source, title })), String(index))}
            key={image}><img className='detail-image' src={image} {...responsiveImageProps(image, '(max-width: 700px) 100vw, 70vw')} alt={title}
              loading={index < 2 ? 'eager' : 'lazy'} decoding='async' fetchPriority={index === 0 ? 'high' : 'auto'} /></button>)}</div>
        : images.length === 1 && <img className={'detail-image' + (isNews ? '' : ' detail-project-image')} src={images[0]} {...responsiveImageProps(images[0], '(max-width: 700px) 100vw, 70vw')} alt={title} fetchPriority='high' />}
      {getText(item, 'category', language) && <span className='content-tag'>{getText(item, 'category', language)}</span>}
      <h1>{title}</h1>
      {item.date && <time className='content-date' dateTime={item.date}>{formatDate(item.date, language)}</time>}
      {summary && <p className='detail-summary'>{summary}</p>}
      {body && body !== summary && <div className='detail-copy'>{paragraphs(body)}</div>}
      {!isNews && <SdgList item={item} language={language} />}
      {/^https?:\/\//i.test(item.url || '') && <a className='btn button button-outline detail-source'
        href={item.url} target='_blank' rel='noopener noreferrer'>
        {language === 'en' ? 'Visit the external source' : 'زيارة الرابط الخارجي'} ↗
      </a>}
    </article>
  </main>;
}

function FloatingActions({ language, data }) {
  const profile = data.profile || {};
  const phone = String(profile.phone || '').replace(/\D/g, '');
  const whatsapp = safeHref(profile.whatsapp) || (phone ? 'https://wa.me/' + phone : '');
  const facebook = safeHref(profile.facebook);
  const closeMenu = event => {
    const disclosure = event.currentTarget.closest('details');
    if (disclosure) disclosure.open = false;
  };
  return <aside className='site-floating-actions' aria-label={language === 'en' ? 'Quick actions' : 'إجراءات سريعة'}>
    <details className='floating-actions-panel'>
      <summary className='floating-actions-toggle'
        aria-label={language === 'en' ? 'Quick actions' : 'الإجراءات السريعة'}
        title={language === 'en' ? 'Quick actions' : 'الإجراءات السريعة'}>
        <span className='floating-actions-open-icon' aria-hidden='true'>+</span>
        <span className='floating-actions-close-icon' aria-hidden='true'>×</span>
      </summary>
      <div className='floating-actions-menu' role='group' aria-label={language === 'en' ? 'Quick actions' : 'إجراءات سريعة'}>
        <Link id='floatingSupportAction' className='floating-action floating-action--primary'
          href={'/' + language + '/support/'} onClick={closeMenu}
          aria-label={textFor(language, 'support')} title={textFor(language, 'support')}>
          <svg className='floating-actions-icon floating-actions-icon--support' viewBox='0 0 24 24' aria-hidden='true' focusable='false'>
            <path d='M12 10.2c-1.1-1.3-2.2-2.4-3.8-2.4-1.8 0-3.1 1.3-3.1 3 0 2.4 3.1 4.9 6.9 7.7 3.8-2.8 6.9-5.3 6.9-7.7 0-1.7-1.3-3-3.1-3-1.6 0-2.7 1.1-3.8 2.4Z' />
            <path d='M2.8 17.1h2.4l2.1-1.2c.4-.2.8-.3 1.2-.3h2.4a1.25 1.25 0 0 1 0 2.5H9.1l1.2.8h2.5l3.4-2c.7-.4 1.5-.2 1.9.4.4.6.2 1.4-.4 1.8l-4 2.3c-.4.2-.8.3-1.2.3H9.4c-.4 0-.8-.1-1.2-.3l-3.4-1.8H2.8' />
          </svg>
        </Link>
        {whatsapp && <a className='floating-menu-social-link floating-menu-social-link--whatsapp' href={whatsapp}
          target='_blank' rel='noopener noreferrer' onClick={closeMenu}
          title='WhatsApp'
          aria-label={language === 'en' ? 'WhatsApp' : 'واتساب'}>
          <svg className='floating-actions-icon floating-actions-icon--whatsapp' viewBox='0 0 24 24' aria-hidden='true' focusable='false'>
            <path d='M12.04 2C6.58 2 2.14 6.44 2.14 11.9c0 1.75.46 3.39 1.27 4.81L2 22l5.43-1.42a9.86 9.86 0 0 0 4.61 1.14c5.46 0 9.9-4.44 9.9-9.9S17.5 2 12.04 2m0 18.02c-1.45 0-2.87-.39-4.1-1.12l-.29-.17-3.22.84.86-3.14-.19-.32a8.09 8.09 0 0 1-1.24-4.31c0-4.48 3.65-8.13 8.13-8.13 2.17 0 4.21.85 5.75 2.38a8.08 8.08 0 0 1 2.38 5.75c0 4.48-3.65 8.13-8.13 8.13m4.47-6.08c-.24-.12-1.42-.7-1.64-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.95-1.2-.72-.64-1.21-1.43-1.35-1.67-.14-.24-.01-.37.11-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.47-.39-.4-.54-.41-.14-.01-.3-.01-.46-.01s-.42.06-.64.3c-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.51.58.18 1.11.16 1.53.1.47-.07 1.42-.58 1.62-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z' />
          </svg>
          <span className='floating-menu-social-icon' aria-hidden='true'>W</span>
          <span>{language === 'en' ? 'WhatsApp' : 'واتساب'}</span>
        </a>}
        {facebook && <a className='floating-menu-social-link floating-menu-social-link--facebook' href={facebook}
          target='_blank' rel='noopener noreferrer' onClick={closeMenu}
          aria-label={language === 'en' ? 'Facebook' : 'فيسبوك'}>
          <svg className='floating-actions-icon floating-actions-icon--facebook' viewBox='0 0 24 24' aria-hidden='true' focusable='false'>
            <path d='M12 2a10 10 0 0 0-1.6 19.9v-7h-2.3V12h2.3V9.9c0-2.3 1.4-3.6 3.5-3.6 1 0 2 .2 2 .2v2.3h-1.2c-1.1 0-1.5.7-1.5 1.5V12h2.6l-.4 2.9h-2.2v7A10 10 0 0 0 12 2Z' />
          </svg>
          <span className='floating-menu-social-icon' aria-hidden='true'>f</span>
          <span>{language === 'en' ? 'Facebook' : 'فيسبوك'}</span>
        </a>}
        <button className='floating-action floating-action--top' type='button'
          aria-label={textFor(language, 'backToTop')}
          onClick={event => { closeMenu(event); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
          <svg className='floating-actions-icon floating-actions-icon--top' viewBox='0 0 24 24' aria-hidden='true' focusable='false'>
            <path d='M12 19V5m-6 6 6-6 6 6' />
          </svg>
          <span aria-hidden='true'>↑</span><span>{textFor(language, 'backToTop')}</span>
        </button>
      </div>
    </details>
  </aside>;
}

function GalleryLightbox({ items, index, setIndex, onClose, language }) {
  useEffect(() => {
    if (index >= items.length) setIndex(Math.max(0, items.length - 1));
  }, [index, items.length, setIndex]);
  if (!items.length) return null;
  const item = items[index] || items[0];
  const title = getText(item, 'title', language) || item.alt || '';
  return <dialog className='gallery-lightbox' open aria-modal='true' aria-label={title}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}
    onKeyDown={event => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') setIndex((index + 1) % items.length);
      if (event.key === 'ArrowLeft') setIndex((index - 1 + items.length) % items.length);
    }}>
    <button className='gallery-lightbox-close' type='button' aria-label={textFor(language, 'close')} onClick={onClose}>×</button>
    <button className='gallery-lightbox-previous' type='button' aria-label={textFor(language, 'previous')}
      onClick={() => setIndex((index - 1 + items.length) % items.length)}>‹</button>
    <img className='gallery-lightbox-image' src={safeImage(item.image)} alt={title} />
    <p className='gallery-lightbox-caption'>{title}</p>
    <button className='gallery-lightbox-next' type='button' aria-label={textFor(language, 'next')}
      onClick={() => setIndex((index + 1) % items.length)}>›</button>
  </dialog>;
}

function NatureEffects({ pageKind }) {
  useEffect(() => {
    const effectsId = 'site-nature-effects';
    const green = ['#688d4f', '#8eaa6a', '#b79b55', '#547c48'];
    const timers = new Set();
    let scrollFrame = 0;
    let layer;

    const blockedFooterRects = (footer, origin) => {
      const originLeft = origin ? origin.left : 0;
      const originTop = origin ? origin.top : 0;
      const rects = [];
      footer.querySelectorAll('a, button, .contact-entry, .footer-copyright, .location-card').forEach(element => {
        if (element.hidden) return;
        const rect = element.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        rects.push({ left: rect.left - originLeft, top: rect.top - originTop,
          right: rect.right - originLeft, bottom: rect.bottom - originTop });
      });
      return rects;
    };
    const findLandingSpot = (footer, width) => {
      const footerRect = footer.getBoundingClientRect();
      if (!footerRect.width || !footerRect.height) return null;
      const blocked = blockedFooterRects(footer, footerRect).map(rect => ({
        left: rect.left - 6, top: rect.top - 6, right: rect.right + 6, bottom: rect.bottom + 6,
      }));
      const size = Math.max(width, 14) + 8;
      if (footerRect.width <= size || footerRect.height <= size) return null;
      for (let attempt = 0; attempt < 60; attempt += 1) {
        const left = Math.random() * (footerRect.width - size);
        const top = Math.random() * (footerRect.height - size);
        const overlaps = blocked.some(rect => left < rect.right && rect.left < left + size
          && top < rect.bottom && rect.top < top + size);
        if (!overlaps) return { left: left / footerRect.width * 100, top: top / footerRect.height * 100 };
      }
      return null;
    };
    const landLeaf = (leaf, pile) => {
      const footer = pile.closest('.site-footer');
      const width = parseFloat(leaf.dataset.leafWidth) || 14;
      const spot = footer ? findLandingSpot(footer, width) : null;
      if (!spot) return;
      const landed = document.createElement('span');
      landed.className = 'site-piled-leaf';
      landed.style.setProperty('--pile-left', spot.left.toFixed(1) + '%');
      landed.style.setProperty('--pile-top', spot.top.toFixed(1) + '%');
      landed.style.setProperty('--pile-width', leaf.dataset.leafWidth || '14px');
      landed.style.setProperty('--pile-rotation', Math.round(Math.random() * 150 - 65) + 'deg');
      landed.style.setProperty('--pile-color', leaf.dataset.leafColor || green[0]);
      pile.append(landed);
      window.requestAnimationFrame(() => landed.classList.add('is-landed'));
    };
    const createLeaf = (isInitial = false) => {
      if (!layer) return;
      const widths = [10, 13, 16, 12, 18, 11, 15, 13, 17];
      const leaf = document.createElement('span');
      leaf.className = 'site-falling-leaf';
      const left = 2 + Math.random() * 96;
      const endX = Math.round((Math.random() - 0.5) * 150);
      const width = widths[Math.floor(Math.random() * widths.length)];
      const color = green[Math.floor(Math.random() * green.length)];
      leaf.style.setProperty('--leaf-left', left.toFixed(1) + 'vw');
      leaf.style.setProperty('--leaf-width', width + 'px');
      leaf.style.setProperty('--leaf-color', color);
      leaf.style.setProperty('--leaf-duration', 18 + Math.random() * 10 + 's');
      leaf.style.setProperty('--leaf-delay', isInitial ? -Math.random() * 14 + 's' : '0s');
      leaf.style.setProperty('--leaf-mid-x', Math.round((Math.random() - 0.5) * 70) + 'px');
      leaf.style.setProperty('--leaf-drift', Math.round((Math.random() - 0.5) * 110) + 'px');
      leaf.style.setProperty('--leaf-end-x', endX + 'px');
      leaf.dataset.leafWidth = width + 'px';
      leaf.dataset.leafColor = color;
      leaf.addEventListener('animationend', () => {
        if (document.body.classList.contains('site-nature-active')) {
          const footer = document.querySelector('.site-footer');
          if (footer) {
            let pile = footer.querySelector('.site-leaf-pile');
            if (!pile) {
              pile = document.createElement('div');
              pile.className = 'site-leaf-pile';
              pile.setAttribute('aria-hidden', 'true');
              footer.prepend(pile);
            }
            landLeaf(leaf, pile);
          }
        }
        leaf.remove();
        if (!layer?.isConnected) return;
        const timer = window.setTimeout(() => { timers.delete(timer); if (layer?.isConnected) createLeaf(); }, 900 + Math.random() * 1800);
        timers.add(timer);
      }, { once: true });
      layer.append(leaf);
    };
    const updateMask = () => {
      const footer = document.querySelector('.site-footer');
      if (!layer || !footer) return;
      const clearMask = () => ['mask-image', '-webkit-mask-image', 'mask-size', '-webkit-mask-size',
        'mask-repeat', '-webkit-mask-repeat'].forEach(property => layer.style.removeProperty(property));
      const footerRect = footer.getBoundingClientRect();
      if (footerRect.bottom <= 0 || footerRect.top >= window.innerHeight) { clearMask(); return; }
      const width = window.innerWidth;
      const height = window.innerHeight;
      const holes = blockedFooterRects(footer, null).map(rect => ({
        left: Math.max(0, rect.left - 6), top: Math.max(0, rect.top - 6),
        right: Math.min(width, rect.right + 6), bottom: Math.min(height, rect.bottom + 6),
      })).filter(rect => rect.right > rect.left && rect.bottom > rect.top)
        .map(rect => 'M' + rect.left.toFixed(1) + ' ' + rect.top.toFixed(1)
          + 'H' + rect.right.toFixed(1) + 'V' + rect.bottom.toFixed(1)
          + 'H' + rect.left.toFixed(1) + 'Z').join('');
      if (!holes) { clearMask(); return; }
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height
        + '"><path fill="white" fill-rule="evenodd" d="M0 0H' + width + 'V' + height + 'H0Z '
        + holes + '"/></svg>';
      const mask = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
      layer.style.setProperty('mask-image', mask);
      layer.style.setProperty('-webkit-mask-image', mask);
      layer.style.setProperty('mask-size', '100% 100%');
      layer.style.setProperty('-webkit-mask-size', '100% 100%');
      layer.style.setProperty('mask-repeat', 'no-repeat');
      layer.style.setProperty('-webkit-mask-repeat', 'no-repeat');
    };
    const updateScroll = () => {
      scrollFrame = 0;
      const body = document.body;
      const hero = document.querySelector('#main > .hero');
      body.classList.toggle('site-nature-home', Boolean(hero));
      body.classList.toggle('site-nature-active', !hero || hero.getBoundingClientRect().bottom <= 0);
      updateMask();
      if (body.classList.contains('site-nature-active')) {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const mobile = window.matchMedia('(max-width: 640px)').matches;
        const offset = reduced ? 0 : -Math.min(window.scrollY * (mobile ? 0.025 : 0.035), mobile ? 16 : 28);
        body.style.setProperty('--site-tree-offset', offset.toFixed(1) + 'px');
      }
    };
    const scheduleScroll = () => {
      if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateScroll);
    };
    const header = document.querySelector('#siteHeader');
    const footer = document.querySelector('.site-footer');
    if (header && footer) {
      document.body.classList.add('site-nature-page');
      let pile = footer.querySelector('.site-leaf-pile');
      if (!pile) {
        pile = document.createElement('div');
        pile.className = 'site-leaf-pile';
        pile.setAttribute('aria-hidden', 'true');
        footer.prepend(pile);
      }
      layer = document.createElement('div');
      layer.id = effectsId;
      layer.className = 'site-nature-effects';
      layer.setAttribute('aria-hidden', 'true');
      document.body.append(layer);
      const count = window.matchMedia('(max-width: 640px)').matches ? 8 : 16;
      for (let index = 0; index < count; index += 1) createLeaf(true);
      window.addEventListener('scroll', scheduleScroll, { passive: true });
      window.addEventListener('resize', scheduleScroll, { passive: true });
      scheduleScroll();
    }
    return () => {
      window.removeEventListener('scroll', scheduleScroll);
      window.removeEventListener('resize', scheduleScroll);
      if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
      timers.forEach(timer => window.clearTimeout(timer));
      layer?.remove();
      document.getElementById(effectsId)?.remove();
      document.body.classList.remove('site-nature-page', 'site-nature-home', 'site-nature-active');
      document.body.style.removeProperty('--site-tree-offset');
      document.querySelector('.site-leaf-pile')?.remove();
    };
  }, [pageKind]);
  return null;
}

export default function PublicSite({
  language,
  pageKind,
  section,
  collection,
  detailId,
  mode,
  queryCollection,
  queryId,
  initialPayload,
  cmsConfig,
}) {
  const [data, setData] = useState(() => combineSitePayload(initialPayload));
  const [menuOpen, setMenuOpen] = useState(false);
  const [lightboxItems, setLightboxItems] = useState([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const staticIds = useMemo(() => new Set(['news', 'projects'].flatMap(kind =>
    ['ar', 'en'].flatMap(lang => (initialPayload?.[lang]?.[kind] || []).map(item => kind + ':' + item.id))
  )), [initialPayload]);

  useEffect(() => {
    setData(combineSitePayload(initialPayload));
    setLoadError(false);
  }, [initialPayload]);

  useEffect(() => {
    const baseUrl = String(cmsConfig?.supabaseUrl || '').trim().replace(/\/+$/, '');
    if (!baseUrl || !cmsConfig?.supabaseAnonKey) return undefined;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4000);
    fetch(baseUrl + '/rest/v1/site_content?id=eq.1&select=payload', {
      headers: { apikey: cmsConfig.supabaseAnonKey, Authorization: 'Bearer ' + cmsConfig.supabaseAnonKey },
      cache: 'no-store',
      signal: controller.signal,
    }).then(response => {
      if (!response.ok) throw new Error('Could not load the latest published content.');
      return response.json();
    }).then(rows => {
      const published = rows[0]?.payload;
      if (published?.ar && published?.en && Array.isArray(published.fieldGallery)) {
        setData(combineSitePayload(published));
        setLoadError(false);
      }
    }).catch(() => setLoadError(true)).finally(() => window.clearTimeout(timeout));
    return () => { controller.abort(); window.clearTimeout(timeout); };
  }, [cmsConfig?.supabaseUrl, cmsConfig?.supabaseAnonKey, initialPayload]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'en' ? 'ltr' : 'rtl';
    document.body.classList.toggle('english-layout', language === 'en');
    document.body.classList.toggle('subpage-body', pageKind === 'section');
    document.body.classList.toggle('detail-body', pageKind.indexOf('detail') === 0);
    document.body.classList.toggle('subpage-projects-page', section === 'projects');
    document.body.classList.toggle('subpage-programs-page', section === 'programs');
    document.body.classList.toggle('subpage-news-page', section === 'news');
    return () => {
      document.body.classList.remove('subpage-body', 'detail-body', 'english-layout',
        'subpage-projects-page', 'subpage-programs-page', 'subpage-news-page');
    };
  }, [language, pageKind, section]);

  useEffect(() => {
    const closeOnEscape = event => { if (event.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, []);

  useEffect(() => {
    const updateHeader = () => {
      const header = document.querySelector('.site-header');
      const surface = header?.querySelector('.header-inner');
      if (!header || !surface) return;
      const compact = window.scrollY > 24;
      header.classList.toggle('is-compact', compact);
      surface.style.setProperty('background-color', compact ? '#174b31' : '#fff', 'important');
      surface.style.setProperty('background-image', 'none', 'important');
      header.querySelectorAll('.brand-mark img').forEach(image => {
        image.src = compact ? '/media/site/caade-logo-light.webp' : '/media/site/caade-logo-dark.webp';
      });
      header.style.setProperty('--header-opacity', '0.25');
      header.style.setProperty('--header-light-opacity', '0.25');
    };
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => { frame = 0; updateHeader(); });
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    updateHeader();
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [language, pageKind, section]);

  useEffect(() => {
    const selectors = '.feature-story, .impact-band, .program-section, .news-section, .projects-section, .stories-section, .gallery-section, .partners-section, .support-section, .footer-contact-compact';
    const elements = document.querySelectorAll(selectors);
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      elements.forEach(element => {
        element.classList.add('is-revealed');
        if (element.matches('.program-section')) element.classList.add('is-visible');
      });
      return undefined;
    }
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('reveal-on-scroll', 'is-revealed');
        if (entry.target.matches('.program-section')) entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }), { threshold: 0.1 });
    elements.forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, [data, pageKind, section]);

  const openImage = (items, id) => {
    const normalized = items.map(item => typeof item === 'string'
      ? { id: item, image: item, title: '' }
      : item);
    const index = Math.max(0, normalized.findIndex(item => item.id === id));
    setLightboxItems(normalized);
    setLightboxIndex(index);
  };
  const closeImage = () => setLightboxItems([]);
  const pageDetail = pageKind === 'detail'
    ? (data[collection] || []).find(item => item.id === detailId)
    : pageKind === 'query-detail'
      ? (data[queryCollection] || []).find(item => item.id === queryId)
      : null;
  const validQueryCollection = queryCollection === 'news' || queryCollection === 'projects'
    ? queryCollection : 'news';
  const pageMode = pageKind === 'query-detail' ? 'query-detail' : mode;

  return (
    <div className='site-page-shell' data-language={language} data-page-kind={pageKind}>
      <a className='skip-link' href={pageKind === 'home' ? '#main' : pageKind === 'section' ? '#subpageMain' : '#detailContent'}>
        {language === 'en' ? 'Skip to content' : 'انتقل إلى المحتوى'}
      </a>
      <SiteHeader language={language} data={data} pageKind={pageKind} section={section}
        collection={validQueryCollection} detailId={detailId || queryId} mode={pageMode}
        menuOpen={menuOpen} setMenuOpen={setMenuOpen} />
      {pageKind === 'home'
        ? <HomePage language={language} data={data} staticIds={staticIds} onOpenImage={openImage} />
        : pageKind === 'section'
          ? <Subpage language={language} section={section} data={data} staticIds={staticIds} onOpenImage={openImage} />
          : <DetailPage language={language} collection={collection || validQueryCollection}
              item={pageDetail} staticIds={staticIds} onOpenImage={openImage} />}
      <SiteFooter language={language} data={data} />
      <FloatingActions language={language} data={data} />
      <NatureEffects pageKind={pageKind} />
      {lightboxItems.length > 0 && <GalleryLightbox items={lightboxItems} index={lightboxIndex}
        setIndex={setLightboxIndex} onClose={closeImage} language={language} />}
      {loadError && <span className='sr-only' role='status'>
        {language === 'en' ? 'Showing the latest available local content.' : 'يتم عرض آخر محتوى محفوظ محليًا.'}
      </span>}
    </div>
  );
}
