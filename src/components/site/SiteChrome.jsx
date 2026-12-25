import { getText, KashidaParagraph, languagePath, Link, textFor } from './site-shared';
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
            <img src="/media/site/caade-logo-light.webp" alt="" />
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
          <KashidaParagraph className="footer-org-description" language={language} justify={false}>
            {language === 'en'
              ? 'Supporting agricultural communities and strengthening resilience through cooperative work and sustainable development.'
              : 'ندعم المجتمعات الزراعية ونعزز صمودها من خلال العمل التعاوني وبرامج التنمية المستدامة.'}
          </KashidaParagraph>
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
            <KashidaParagraph language={language} justify={false}>{motto}</KashidaParagraph>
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
