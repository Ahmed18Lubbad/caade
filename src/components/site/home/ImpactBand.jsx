import { getText, textFor } from '../site-shared';

export function ImpactBand({ language, profile }) {
  const t = (key) => textFor(language, key);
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
  return (
    <section className="impact-band" id="impact" aria-labelledby="impactTitle">
      <div className="container impact-inner">
        <div className="impact-heading">
          <h2 id="impactTitle">
            {t('impactTitle')} <em>{t('impactAccent')}</em>
          </h2>
          <p
            className="home-section-summary"
            lang={language}
            dir={language === 'en' ? 'ltr' : 'rtl'}
          >
            {language === 'en'
              ? 'Key highlights of the Association’s work and community service.'
              : 'مؤشرات موجزة عن مسيرة الجمعية ومشاريعها وخدمة المجتمع.'}
          </p>
        </div>
        <div className="impact-grid">
          {metrics.map(([label, value, image]) => (
            <article className="impact-card" key={label}>
              <span className="impact-icon" aria-hidden="true">
                <img src={image} alt="" loading="lazy" decoding="async" />
              </span>
              <span className="impact-number">{value || '—'}</span>
              <span className="impact-label">{t(label)}</span>
            </article>
          ))}
        </div>
        {impactNote && (
          <p
            className="impact-note home-section-summary"
            id="impactNote"
            lang={language}
            dir={language === 'en' ? 'ltr' : 'rtl'}
          >
            {impactNote}
          </p>
        )}
      </div>
    </section>
  );
}
