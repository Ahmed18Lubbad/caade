import { getText, languagePath, Link, textFor } from './site-shared';
import { safeHref, safeImage } from '../../lib/site-content';

export function SiteHeader({
  language,
  data,
  pageKind,
  section,
  collection,
  detailId,
  mode,
  menuOpen,
  setMenuOpen,
}) {
  const t = (key) => textFor(language, key);
  const profile = data.profile || {};
  const organizationName =
    getText(profile, 'name', language) ||
    getText(data, 'name', language) ||
    (language === 'en'
      ? 'Cooperative Association for Agricultural Development and Environment – Gaza (CAADE)'
      : 'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة');
  const address = getText(profile, 'address', language);
  const officeHours = getText(profile, 'officeHours', language);
  const mapUrl =
    safeHref(profile.mapUrl) ||
    (address ? 'https://www.google.com/maps/search/?query=' + encodeURIComponent(address) : '');
  const headClass =
    pageKind === 'section'
      ? 'site-header subpage-header'
      : pageKind.indexOf('detail') === 0
        ? 'site-header detail-header'
        : 'site-header';
  const home = '/' + language + '/';
  const languageHref = languagePath(
    language === 'ar' ? 'en' : 'ar',
    pageKind,
    section,
    collection,
    detailId,
    mode,
  );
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
    <header id="siteHeader" className={headClass}>
      <div className="header-utility">
        <div className="header-utility-inner">
          <nav
            className="header-utility-links"
            aria-label={language === 'en' ? 'Quick links' : 'روابط سريعة'}
          >
            <Link href={home + '#news'} data-nav="news">
              {t('news')}
            </Link>
            <Link href={home + '#contact'} data-nav="contact">
              {t('contact')}
            </Link>
          </nav>
          {(officeHours || mapUrl) && (
            <div className="header-utility-location" id="locationCard">
              <div className="header-utility-location-pill">
                <span className="header-utility-location-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" focusable="false">
                    <path d="M19 10.1c0 5.1-7 10.3-7 10.3S5 15.2 5 10.1a7 7 0 1 1 14 0Z" />
                    <circle cx="12" cy="10" r="2.2" />
                  </svg>
                </span>
                <div className="header-utility-location-copy">
                  <h3>{t('officeHours')}</h3>
                  {officeHours && <p id="officeHoursText">{officeHours}</p>}
                </div>
                {mapUrl && (
                  <a
                    className="header-utility-map-link"
                    id="mapLink"
                    href={mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t('openMap')} <span aria-hidden="true">↗</span>
                  </a>
                )}
              </div>
            </div>
          )}
          <div className="header-utility-actions">
            <Link
              className="language-toggle"
              id="languageToggle"
              href={languageHref}
              lang={language === 'ar' ? 'en' : 'ar'}
              aria-label={language === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
            >
              {language === 'ar' ? 'English' : 'العربية'}
            </Link>
          </div>
        </div>
      </div>
      <div className="header-inner">
        <Link
          className="brand"
          href={home + '#home'}
          aria-label={
            language === 'en'
              ? `CAADE homepage: ${organizationName}`
              : `الصفحة الرئيسية: ${organizationName}`
          }
        >
          <span className="brand-mark has-logo" aria-hidden="true">
            <img src="/media/site/caade-logo-dark.webp" alt="" />
          </span>
          <span className="brand-name" data-organization-name>
            {organizationName}
          </span>
          <span className="brand-mobile-name" aria-hidden="true">
            CAADE
          </span>
        </Link>
        <button
          className="menu-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mainNav"
          aria-label={
            menuOpen
              ? language === 'en'
                ? 'Close menu'
                : 'إغلاق القائمة'
              : language === 'en'
                ? 'Open menu'
                : 'فتح القائمة'
          }
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
        <nav
          className={'main-nav' + (menuOpen ? ' is-open' : '')}
          id="mainNav"
          aria-label={language === 'en' ? 'Main navigation' : 'القائمة الرئيسية'}
        >
          {navItems.map(([key, label, href]) => (
            <Link
              key={key}
              className={key === 'support' ? 'nav-cta' : 'nav-link'}
              data-nav={key}
              href={href}
              onClick={() => setMenuOpen(false)}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter({ language, data }) {
  const profile = data.profile || {};
  const phone = String(profile.phone || '').trim();
  const email = String(profile.email || '').trim();
  const whatsapp =
    safeHref(profile.whatsapp) || (phone ? 'https://wa.me/' + phone.replace(/\D/g, '') : '');
  const address = getText(profile, 'address', language);
  const organizationName = getText(profile, 'name', language) || data.name;
  const associationLinks =
    language === 'en'
      ? [
          ['About the association', '/' + language + '/about/'],
          ['Impact and figures', '/' + language + '/#impact'],
          ['Implemented projects', '/' + language + '/projects/'],
          ['Partners and supporters', '/' + language + '/partners/'],
        ]
      : [
          ['عن الجمعية والتأسيس', '/' + language + '/about/'],
          ['الأثر والأرقام', '/' + language + '/#impact'],
          ['المشاريع المنفذة', '/' + language + '/projects/'],
          ['الشركاء والداعمون', '/' + language + '/partners/'],
        ];
  const governanceLinks =
    language === 'en'
      ? [
          ['Strategic programmes 2026–2030', '/' + language + '/programs/'],
          ['Board and Oversight Committee', '/' + language + '/about/#board'],
          ['News and activities', '/' + language + '/news/'],
          ['Contact us', '/' + language + '/contact/'],
        ]
      : [
          ['البرامج الاستراتيجية 2026–2030', '/' + language + '/programs/'],
          ['مجلس الإدارة ولجنة الرقابة', '/' + language + '/about/#board'],
          ['الأخبار والفعاليات', '/' + language + '/news/'],
          ['تواصل معنا', '/' + language + '/contact/'],
        ];
  const motto =
    language === 'en'
      ? 'Through Cooperation, We Produce | Through Solidarity, We Grow | Through Sustainability, We Thrive'
      : 'بالتعاون ننتج | بالتكافل ننمو | بالاستدامة نرتقي';
  return (
    <footer className="site-footer">
      <div className="container footer-main">
        <div className="footer-org footer-contact-compact">
          <div className="footer-org-heading">
            <Link
              className="footer-brand"
              href="/admin/"
              aria-label={language === 'en' ? 'Open content management' : 'فتح إدارة المحتوى'}
            >
              <span className="brand-mark has-logo" aria-hidden="true">
                <img src="/media/site/caade-logo.png" alt="" />
              </span>
            </Link>
            <h2 data-organization-name>{organizationName}</h2>
          </div>
          <p className="footer-org-description">
            {language === 'en'
              ? 'Supporting agricultural communities and strengthening resilience through cooperative work and sustainable development.'
              : 'ندعم المجتمعات الزراعية ونعزز صمودها من خلال العمل التعاوني وبرامج التنمية المستدامة.'}
          </p>
          <div className="footer-org-contact" id="publicContact">
            {address && (
              <p>
                <span>{language === 'en' ? 'Address' : 'العنوان'}:</span> {address}
              </p>
            )}
            {phone && (
              <p>
                <span>{language === 'en' ? 'Phone' : 'الهاتف'}:</span>{' '}
                <a href={'tel:' + phone.replace(/[^+\d]/g, '')}>{phone}</a>
              </p>
            )}
            {email && (
              <p>
                <span>{language === 'en' ? 'Email' : 'البريد الإلكتروني'}:</span>{' '}
                <a href={'mailto:' + email}>{email}</a>
              </p>
            )}
          </div>
        </div>
        <div className="footer-link-column footer-association-links">
          <h2>{language === 'en' ? 'Association' : 'الجمعية'}</h2>
          <nav aria-label={language === 'en' ? 'Association links' : 'روابط الجمعية'}>
            {associationLinks.map(([label, href]) => (
              <Link key={label} href={href}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="footer-link-column footer-governance-links">
          <h2>{language === 'en' ? 'Governance and officials' : 'الحوكمة والمسؤولون'}</h2>
          <nav aria-label={language === 'en' ? 'Governance links' : 'روابط الحوكمة'}>
            {governanceLinks.map(([label, href]) => (
              <Link key={label} href={href}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <div
        className="footer-bottom-wrap"
        id="contact"
        role="region"
        aria-label={language === 'en' ? 'Contact information' : 'بيانات التواصل'}
      >
        <div className="container footer-bottom">
          <div className="footer-signoff">
            <p>{motto}</p>
            {whatsapp && (
              <a
                className="footer-whatsapp-mobile"
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={language === 'en' ? 'Contact us on WhatsApp' : 'تواصل معنا عبر واتساب'}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M12.04 2C6.58 2 2.14 6.44 2.14 11.9c0 1.75.46 3.39 1.27 4.81L2 22l5.43-1.42a9.86 9.86 0 0 0 4.61 1.14c5.46 0 9.9-4.44 9.9-9.9S17.5 2 12.04 2m0 18.02c-1.45 0-2.87-.39-4.1-1.12l-.29-.17-3.22.84.86-3.14-.19-.32a8.09 8.09 0 0 1-1.24-4.31c0-4.48 3.65-8.13 8.13-8.13 2.17 0 4.21.85 5.75 2.38a8.08 8.08 0 0 1 2.38 5.75c0 4.48-3.65 8.13-8.13 8.13m4.47-6.08c-.24-.12-1.42-.7-1.64-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.95-1.2-.72-.64-1.21-1.43-1.35-1.67-.14-.24-.01-.37.11-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.47-.39-.4-.54-.41-.14-.01-.3-.01-.46-.01s-.42.06-.64.3c-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.51.58.18 1.11.16 1.53.1.47-.07 1.42-.58 1.62-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z" />
                </svg>
                <span>{language === 'en' ? 'WhatsApp' : 'واتساب'}</span>
              </a>
            )}
          </div>
          <span className="footer-copyright">
            © {new Date().getFullYear()}{' '}
            {language === 'en'
              ? 'CAADE Cooperative Association. All rights reserved.'
              : 'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة. جميع الحقوق محفوظة.'}
          </span>
        </div>
      </div>
    </footer>
  );
}
