import { getText, KashidaParagraph, Link } from '../site-shared';
import { SdgList } from '../ContentCards';

export function ProgramCard({ item, language, showContactLink = false }) {
  return (
    <article
      className="program-card"
      id={item.id}
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest('a, button')) return;
        event.currentTarget.querySelector('.program-card-full-link')?.click();
      }}
    >
      <Link
        className="program-card-full-link"
        href={'/' + language + '/programs/#' + encodeURIComponent(item.id)}
        aria-label={
          (language === 'en' ? 'View programme: ' : 'عرض البرنامج: ') +
          getText(item, 'title', language)
        }
      />
      <div className="program-content">
        <h3>{getText(item, 'title', language)}</h3>
        <KashidaParagraph
          className={showContactLink ? 'program-description home-program-description' : 'program-description'}
          language={language}
          justify={false}
        >
          {getText(item, 'description', language)}
        </KashidaParagraph>
        <SdgList item={item} language={language} />
        {showContactLink && (
          <a
            href="#contact"
            aria-label={
              (language === 'en' ? 'Ask about ' : 'استفسر عن ') + getText(item, 'title', language)
            }
          >
            ↗
          </a>
        )}
      </div>
      <span className="program-tree-leaf" aria-hidden="true" />
    </article>
  );
}
