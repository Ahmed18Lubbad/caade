import { getText, KashidaParagraph, Link, textFor } from '../site-shared';

export function StoriesSection({ language, stories }) {
  const t = (key) => textFor(language, key);
  return (
    <section className="stories-section section-pad" id="stories">
      <div className="container stories-layout">
        <div className="stories-heading">
          <p className="eyebrow">
            {language === 'en' ? 'Stories from the field' : 'قصص من الميدان'}
          </p>
          <h2>{t('stories')}</h2>
          <p
            className="home-section-summary"
            lang={language}
            dir={language === 'en' ? 'ltr' : 'rtl'}
          >
            {language === 'en'
              ? 'Firsthand stories documenting the impact of community work.'
              : 'قصص وتجارب من أصحابها توثق أثر العمل المجتمعي.'}
          </p>
          <Link className="btn button button-light" href={'/' + language + '/contact/'}>
            {t('shareStory')} ↗
          </Link>
        </div>
        <div className="story-placeholder" id="storyList">
          {stories.map((item) => (
            <article className="story-card" key={item.id}>
              <span className="quote-mark" aria-hidden="true">
                “
              </span>
              <KashidaParagraph language={language}>
                {getText(item, 'quote', language) ||
                  getText(item, 'description', language) ||
                  getText(item, 'title', language)}
              </KashidaParagraph>
              {getText(item, 'attribution', language) && (
                <span className="story-credit">{getText(item, 'attribution', language)}</span>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
