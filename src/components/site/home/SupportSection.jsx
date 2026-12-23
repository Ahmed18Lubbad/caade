import { KashidaParagraph, Link, textFor } from '../site-shared';
import { SupportCards } from '../ContentCards';

export function SupportSection({ language, subpage = false }) {
  const t = (key) => textFor(language, key);
  return (
    <section className="support-section section-pad" id={subpage ? undefined : 'support'}>
      <div className="container">
        <div className="section-heading">
          <div>
            <p className="eyebrow">{t('support')}</p>
            <h2>
              {t('supportTitle')}
              <br />
              <em>{t('supportSubtitle')}</em>
            </h2>
          </div>
          <KashidaParagraph className="section-summary" language={language}>
            {subpage ? t('supportIntroPage') : t('supportIntro')}
          </KashidaParagraph>
        </div>
        <SupportCards language={language} />
        <div className="support-cta-wrap">
          <Link className="button button-gold support-cta" href={'/' + language + '/contact/'}>
            {language === 'en' ? 'Contact us to support our projects' : 'تواصل معنا لدعم مشاريعنا'}
          </Link>
        </div>
      </div>
    </section>
  );
}
