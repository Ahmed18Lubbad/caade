import { getText, KashidaParagraph } from '../site-shared';
import { SdgList } from '../ContentCards';

export function ProgramCard({ item, language, showContactLink = false }) {
  return (
    <article className="program-card" id={item.id}>
      <div className="program-content">
        <h3>{getText(item, 'title', language)}</h3>
        <KashidaParagraph
          className={showContactLink ? 'program-description home-program-description' : 'program-description'}
          language={language}
          wideScreenMaxTatweelPerWord={showContactLink ? 1 : undefined}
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
