import { textFor } from '../site-shared';
import SupportForm from '../SupportForm';

const EMAIL = 'caade.coop@gmail.com';
const WHATSAPP = '970XXXXXXXXX'; // your number, digits only

export function SupportSection({ language, subpage = false }) {
  const t = (key) => textFor(language, key);
  const ar = language !== 'en';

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
        </div>
        <div className="section-heading">
          <div>
            <p className="section-summary home-section-summary">{t('supportIntro')}</p>
          </div>
        </div>

        <div className="cu-layout" dir={ar ? 'rtl' : 'ltr'} lang={ar ? 'ar' : 'en'}>
          <div className="cu-cards">
            <div className="cu-card">
              <span className="cu-icon" aria-hidden="true">✉</span>
              <div>
                <h3>{ar ? 'تفضّل التواصل عبر البريد؟' : 'Prefer email?'}</h3>
                <p>{ar ? 'راسلنا مباشرة على العنوان التالي وسنرد في أقرب وقت.' : 'Write to us and we will reply soon.'}</p>
                <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
              </div>
            </div>
            <div className="cu-card">
              <span className="cu-icon" aria-hidden="true">✆</span>
              <div>
                <h3>{ar ? 'تفضّل التواصل عبر واتساب؟' : 'Prefer WhatsApp?'}</h3>
                <p>{ar ? 'راسلنا مباشرة عبر واتساب وسنرد في أقرب وقت.' : 'Message us and we will reply soon.'}</p>
                <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer">
                  {ar ? 'فتح محادثة واتساب' : 'Open WhatsApp chat'}
                </a>
              </div>
            </div>
          </div>

          <SupportForm language={language} />
        </div>
      </div>
    </section>
  );
}