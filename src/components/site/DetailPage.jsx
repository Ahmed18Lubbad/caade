import {
  getText,
  KashidaParagraph,
  Link,
  paragraphs,
  PROJECT_GALLERY_IMAGES,
  responsiveImageProps,
  textFor,
} from './site-shared';
import { SdgList } from './ContentCards';
import {
  detailHref,
  formatDate,
  getLocalizedValue,
  safeHref,
  safeImage,
} from '../../lib/site-content';

export function DetailPage({ language, item, collection, staticIds, onOpenImage }) {
  if (!item)
    return (
      <main className="detail-page container" id="detailContent">
        <p className="empty-content">{textFor(language, 'noContent')}</p>
        <Link className="btn button button-outline detail-back-button" href={'/' + language + '/'}>
          {textFor(language, 'back')}
        </Link>
      </main>
    );
  const isNews = collection === 'news';
  const title = getText(item, 'title', language);
  const summary = getText(item, isNews ? 'excerpt' : 'description', language);
  const extras = isNews
    ? Array.isArray(item.images) && item.images.length
      ? item.images
      : [item.image]
    : [
        item.image,
        ...(PROJECT_GALLERY_IMAGES[item.id] || []),
        ...String(item.gallery || '').split(/\r?\n/),
      ];
  const images = extras
    .map(safeImage)
    .filter((value, index, list) => value && list.indexOf(value) === index)
    .slice(0, 12);
  const body = isNews ? getText(item, 'body', language) : getText(item, 'description', language);
  return (
    <main className="detail-page container" id="detailContent" aria-live="polite">
      <Link className="detail-back" href={'/' + language + '/#' + (isNews ? 'news' : 'projects')}>
        {language === 'en' ? '← Back to website' : '← العودة إلى الموقع'}
      </Link>
      <article className="detail-article">
        {images.length > 1 ? (
          <div className={'detail-gallery' + (isNews ? '' : ' detail-gallery--project')}>
            {images.map((image, index) => (
              <button
                className="detail-gallery-item"
                type="button"
                onClick={() =>
                  onOpenImage(
                    images.map((source, imageIndex) => ({
                      id: String(imageIndex),
                      image: source,
                      title,
                    })),
                    String(index),
                  )
                }
                key={image}
              >
                <img
                  className="detail-image"
                  src={image}
                  {...responsiveImageProps(image, '(max-width: 700px) 100vw, 70vw')}
                  alt={title}
                  loading={index < 2 ? 'eager' : 'lazy'}
                  decoding="async"
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                />
              </button>
            ))}
          </div>
        ) : (
          images.length === 1 && (
            <img
              className={'detail-image' + (isNews ? '' : ' detail-project-image')}
              src={images[0]}
              {...responsiveImageProps(images[0], '(max-width: 700px) 100vw, 70vw')}
              alt={title}
              fetchPriority="high"
            />
          )
        )}
        {getText(item, 'category', language) && (
          <span className="content-tag">{getText(item, 'category', language)}</span>
        )}
        <h1>{title}</h1>
        {item.date && (
          <time className="content-date" dateTime={item.date}>
            {formatDate(item.date, language)}
          </time>
        )}
        {summary && (
          <KashidaParagraph className="detail-summary" language={language}>
            {summary}
          </KashidaParagraph>
        )}
        {body && body !== summary && (
          <div className="detail-copy">{paragraphs(body, undefined, language)}</div>
        )}
        {!isNews && <SdgList item={item} language={language} />}
        {/^https?:\/\//i.test(item.url || '') && (
          <a
            className="btn button button-outline detail-source"
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {language === 'en' ? 'Visit the external source' : 'زيارة الرابط الخارجي'} ↗
          </a>
        )}
      </article>
    </main>
  );
}
