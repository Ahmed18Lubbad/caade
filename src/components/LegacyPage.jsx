export default function LegacyPage({ html, language, kind }) {
  const isEnglish = language === 'en';
  return <>
    <p id="legacyStatus" className="legacy-status" role="status" aria-live="polite" hidden>
      {isEnglish ? 'Loading…' : 'جارٍ تحميل الصفحة…'}
    </p>
    <div className="legacy-page-shell" data-language={language} data-page-kind={kind}>
      <div id="legacyPageHost" dangerouslySetInnerHTML={{ __html: html.body }} />
      <aside className="site-floating-actions" aria-label={isEnglish ? 'Quick actions' : 'إجراءات سريعة'}>
        <a id="floatingSupportAction" className="floating-action floating-action--primary" href={`/${language}/support/`}>
          {isEnglish ? 'Support us' : 'ادعمنا'}
        </a>
        <div className="floating-social-actions" role="group" aria-label={isEnglish ? 'Social media' : 'التواصل الاجتماعي'}>
          <a className="floating-social-link floating-social-link--whatsapp" href="https://wa.me/970599807090" target="_blank" rel="noopener noreferrer" aria-label={isEnglish ? 'Contact us via WhatsApp' : 'تواصل معنا عبر واتساب'} title="WhatsApp">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12.04 2a9.96 9.96 0 0 0-8.55 15.07L2.15 22l5.08-1.31A9.96 9.96 0 1 0 12.04 2Zm0 18.2a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3 .78.8-2.92-.2-.3A8.2 8.2 0 1 1 12.04 20.2Z"/><path d="M17.5 14.5l-1.6-.8a.9.9 0 0 0-1 .2l-.7.8a7.7 7.7 0 0 1-3.3-3.3l.8-.7a.9.9 0 0 0 .2-1l-.8-1.6a.9.9 0 0 0-1.1-.4l-.9.3a1 1 0 0 0-.7.9A9.5 9.5 0 0 0 17 18a1 1 0 0 0 .9-.7l.3-.9a.9.9 0 0 0-.7-1.1Z"/></svg>
          </a>
          <a className="floating-social-link floating-social-link--facebook" href="https://www.facebook.com/p/%D8%A7%D9%84%D8%AC%D9%85%D8%B9%D9%8A%D8%A9-%D8%A7%D9%84%D8%AA%D8%B9%D8%A7%D9%88%D9%86%D9%8A%D8%A9-%D9%84%D9%84%D8%AA%D9%86%D9%85%D9%8A%D8%A9-%D8%A7%D9%84%D8%B2%D8%B1%D8%A7%D8%B9%D9%8A%D8%A9-%D9%88%D8%A7%D9%84%D8%A8%D9%8A%D8%A6%D8%A9-%D8%BA%D8%B2%D8%A9-100076959926696" target="_blank" rel="noopener noreferrer" aria-label={isEnglish ? 'Follow us on Facebook' : 'تابعونا على فيسبوك'} title="Facebook">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15.3 24V13.1h3.66l.55-4.25H15.3V6.14c0-1.23.34-2.07 2.1-2.07h2.24V.27C19.25.1 17.9 0 16.34 0c-3.3 0-5.57 2.01-5.57 5.7v3.15H7.03v4.25h3.74V24h4.53Z"/></svg>
          </a>
        </div>
        <button className="floating-action floating-action--top" type="button" aria-label={isEnglish ? 'Back to top' : 'العودة إلى الأعلى'}>↑</button>
      </aside>
    </div>
    <script src="/page-shell.js?v=media-webp-20261215-1" defer />
  </>;
}
