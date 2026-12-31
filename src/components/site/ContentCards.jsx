import {
  DEFAULT_SDGS,
  getText,
  hideSdgHoverPreview,
  KashidaParagraph,
  Link,
  PROJECT_GALLERY_IMAGES,
  responsiveImageProps,
  showSdgHoverPreview,
  SUPPORT_CARDS,
  textFor,
} from './site-shared';
import {
  detailHref,
  formatDate,
  getLocalizedValue,
  safeHref,
  safeImage,
} from '../../lib/site-content';

function sdgIconPath(number, language) {
  const goalNumber = Number(number);
  if (!Number.isInteger(goalNumber) || goalNumber < 1 || goalNumber > 17) return '';
  const iconLanguage = language === 'en' ? 'en' : 'ar';
  return `/media/site/sdg/goal-${iconLanguage}-${String(goalNumber).padStart(2, '0')}.png`;
}

export function SdgList({ item, language }) {
  const goals =
    Array.isArray(item?.sdgs) && item.sdgs.length ? item.sdgs : DEFAULT_SDGS[item?.id] || [];
  if (!goals.length) return null;
  return (
    <ul className="sdg-list">
      {goals.map((goal, index) => {
        const code = typeof goal === 'string' ? goal : goal.code || goal.id || '';
        const number = String(code).match(/\d+/)?.[0];
        const label =
          typeof goal === 'string'
            ? goal
            : language === 'en'
              ? goal.nameEn || goal.name || code
              : goal.name || goal.nameEn || code;
        const src = number ? sdgIconPath(number, language) : '';
        return (
          <li className="sdg-badge" key={code || index} title={label} aria-label={label}>
            {src && (
              <img
                className="sdg-badge-icon"
                src={src}
                alt={label}
                loading="lazy"
                decoding="async"
                data-preview-bound="true"
                onPointerEnter={(event) => showSdgHoverPreview(event.currentTarget)}
                onPointerLeave={hideSdgHoverPreview}
                onError={(event) => {
                  event.currentTarget.style.display = 'none';
                  hideSdgHoverPreview();
                }}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function NewsCard({ item, language, index, staticIds }) {
  const title = getText(item, 'title', language);
  const image = safeImage(item.image);
  const summary = getText(item, 'excerpt', language) || getText(item, 'description', language);
  return (
    <article className="news-card" key={item.id || index}>
      <Link
        className="news-card-full-link"
        href={detailHref(language, 'news', item, staticIds)}
        aria-label={(language === 'en' ? 'Read news: ' : 'اقرأ الخبر: ') + title}
      />
      <div className="news-card-art">
        {image ? (
          <img
            src={image}
            {...responsiveImageProps(
              image,
              '(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw',
            )}
            alt={title}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <span className="news-card-placeholder" />
        )}
      </div>
      <div className="news-card-copy" dir={language === 'en' ? 'ltr' : 'rtl'}>
        <div className="news-card-meta">
          <span className="news-card-category">
            {getText(item, 'category', language) || textFor(language, 'associationNews')}
          </span>
          {item.date && (
            <time className="news-card-date" dateTime={item.date}>
              {formatDate(item.date, language)}
            </time>
          )}
        </div>
        <h3 className="news-card-title">{title}</h3>
        {summary && (
          <KashidaParagraph className="news-card-excerpt" language={language} justify={false}>
            {summary}
          </KashidaParagraph>
        )}
        <div className="news-card-actions">
          <Link className="news-card-link" href={detailHref(language, 'news', item, staticIds)}>
            {textFor(language, 'readMore')}
          </Link>
          {/^https?:\/\//i.test(item.url || '') && (
            <a
              className="news-card-external"
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {textFor(language, 'external')}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProjectCard({ item, language, index, staticIds, stacked, program }) {
  const number = Number(String(item.id || '').match(/(\d+)$/)?.[1]) || index + 1;
  const image =
    safeImage(item.image) ||
    (PROJECT_GALLERY_IMAGES[item.id] || [])
      .concat(String(item.gallery || '').split(/\r?\n/))
      .map(safeImage)
      .find(Boolean);
  return (
    <article
      className={'project-card project-featured-card' + (stacked ? ' is-stacked-project' : '')}
      data-index={String(number)}
      key={item.id || index}
      style={
        stacked
          ? { '--stack-top': 98 + Math.min(index, 3) * 12 + 'px', zIndex: index + 1 }
          : undefined
      }
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest('a, button')) return;
        event.currentTarget.querySelector('.project-card-full-link')?.click();
      }}
    >
      <Link
        className="project-card-full-link"
        href={detailHref(language, 'projects', item, staticIds)}
        aria-label={
          (language === 'en' ? 'Open project: ' : 'فتح صفحة المشروع: ') +
          getText(item, 'title', language)
        }
      />
      <div className={'project-card-art' + (image ? '' : ' project-card-art--placeholder')}>
        {image ? (
          <img
            src={image}
            {...responsiveImageProps(
              image,
              '(max-width: 700px) 85vw, (max-width: 1100px) 50vw, 33vw',
            )}
            alt={getText(item, 'title', language)}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <span className="project-card-placeholder-icon" aria-hidden="true">
            ✳
          </span>
        )}
      </div>
      <div className="project-card-copy" dir={language === 'en' ? 'ltr' : 'rtl'}>
        <span className="project-card-number" aria-hidden="true">
          {String(number).padStart(2, '0')}
        </span>
        {program && (
          <Link
            className="project-program-link"
            href={'/' + language + '/programs/#' + encodeURIComponent(program.id)}
          >
            {language === 'en' ? 'Part of programme: ' : 'ضمن برنامج: '}
            {getText(program, 'title', language)}
          </Link>
        )}
        <span className="project-card-category">
          {getText(item, 'category', language) || textFor(language, 'project')}
        </span>
        <h3 className="project-card-title">{getText(item, 'title', language)}</h3>
        {item.date && (
          <time className="project-card-date" dateTime={item.date}>
            {formatDate(item.date, language)}
          </time>
        )}
        <SdgList item={item} language={language} />
        {getText(item, 'description', language) && (
          <KashidaParagraph className="project-card-description" language={language} justify={false}>
            {getText(item, 'description', language)}
          </KashidaParagraph>
        )}
        <div className="project-card-links">
          <Link className="detail-link" href={detailHref(language, 'projects', item, staticIds)}>
            {textFor(language, 'projectDetails')} {language === 'en' ? '→' : '←'}
          </Link>
          {/^https?:\/\//i.test(item.url || '') && (
            <a className="external-link" href={item.url} target="_blank" rel="noopener noreferrer">
              {textFor(language, 'external')} ↗
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function BoardCard({ member, language, subpage = false, href }) {
  const name = getText(member, 'name', language);
  const role = getText(member, 'role', language);
  const image = safeImage(member.image);
  const initials =
    String(name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)[0]
      ?.slice(0, 2) || '';
  return (
    <article
      className={'board-profile-card' + (subpage ? ' board-card' : '')}
      id={'person-' + member.id}
      key={member.id}
    >
      {href && (
        <Link
          className="board-profile-full-link"
          href={href}
          aria-label={(language === 'en' ? 'View board member: ' : 'عرض عضو مجلس الإدارة: ') + name}
        />
      )}
      {image ? (
        <img
          className="board-profile-image"
          src={image}
          {...responsiveImageProps(image, '160px')}
          alt={
            language === 'en'
              ? `${name || 'Board member'}, board member photograph`
              : `صورة ${name || 'عضو مجلس الإدارة'}`
          }
          loading="lazy"
          decoding="async"
        />
      ) : (
        <div className="board-profile-image board-profile-initials" aria-hidden="true">
          {language === 'en' ? initials.toUpperCase() : initials}
        </div>
      )}
      <div className="board-profile-caption">
        {name && <h3>{name}</h3>}
        {role && <p>{role}</p>}
      </div>
    </article>
  );
}

export function SupportCards({ language }) {
  return (
    <div
      className="support-gallery"
      role="group"
      aria-label={language === 'en' ? 'Support options' : 'صور لدعم الزراعة والتنمية المستدامة'}
    >
      {SUPPORT_CARDS.map((item, index) => (
        <article
          className={
            'support-gallery-item support-gallery-item--' +
            ['financial', 'partnership', 'technical'][index]
          }
          id={'support-' + ['financial', 'partnership', 'technical'][index]}
          key={item.image}
        >
          <Link
            className="support-gallery-full-link"
            href={'/' + language + '/contact/'}
            aria-label={language === 'en' ? item.enAction : item.arAction}
          />
          <img
            src={item.image}
            {...responsiveImageProps(item.image, '(max-width: 700px) 100vw, 33vw')}
            alt={language === 'en' ? item.enTitle : item.arTitle}
            loading="lazy"
            decoding="async"
          />
          <div className="support-gallery-copy">
            <div className="support-gallery-copy-top">
              <h3>{language === 'en' ? item.enTitle : item.arTitle}</h3>
              <Link href={'/' + language + '/contact/'}>
                {language === 'en' ? item.enAction : item.arAction}{' '}
                <span aria-hidden="true">↗</span>
              </Link>
            </div>
            <KashidaParagraph language={language}>
              {language === 'en' ? item.enDescription : item.arDescription}
            </KashidaParagraph>
          </div>
        </article>
      ))}
    </div>
  );
}
