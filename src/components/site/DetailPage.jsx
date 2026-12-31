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
import { formatDate, safeImage } from '../../lib/site-content';

export function DetailPage({ language, item, collection, onOpenImage, relatedProgram }) {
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
  const listing = isNews ? 'news' : 'projects';
  const title = getText(item, 'title', language);
  const category = getText(item, 'category', language);
  const summary = isNews ? getText(item, 'excerpt', language) : getText(item, 'summary', language);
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
  const body = isNews
    ? getText(item, 'body', language) || getText(item, 'description', language)
    : getText(item, 'description', language);
  const kindLabel = isNews
    ? language === 'en' ? 'Association news' : 'أخبار الجمعية'
    : language === 'en' ? 'Project profile' : 'ملف المشروع';
  const factsTitle = isNews
    ? language === 'en' ? 'News information' : 'معلومات الخبر'
    : language === 'en' ? 'Project information' : 'معلومات المشروع';
  const bodyTitle = isNews
    ? language === 'en' ? 'Full story' : 'تفاصيل الخبر'
    : language === 'en' ? 'Project details' : 'تفاصيل المشروع';

  return (
    <main
      className={'detail-page detail-page--editorial detail-page--' + listing}
      id="detailContent"
      aria-live="polite"
    >
      <nav className="detail-breadcrumbs" aria-label={language === 'en' ? 'Breadcrumb' : 'مسار الصفحة'}>
        <Link className="detail-home-button" href={'/' + language + '/'}>
          <span aria-hidden="true">⌂</span>
          {language === 'en' ? 'Back to home' : 'العودة للرئيسية'}
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={'/' + language + '/' + listing + '/'}>
          {isNews
            ? language === 'en' ? 'News' : 'الأخبار'
            : language === 'en' ? 'Projects' : 'المشاريع'}
        </Link>
      </nav>

      <article className="detail-article detail-article--editorial" dir={language === 'en' ? 'ltr' : 'rtl'}>
        <header className="detail-header">
          <div className="detail-header-topline">
            <span className="detail-kind">{kindLabel}</span>
            {category && <span className="detail-category">{category}</span>}
          </div>
          <h1>{title}</h1>
          {item.date && (
            <time className="detail-header-date" dateTime={item.date}>
              <span aria-hidden="true">◷</span> {formatDate(item.date, language)}
            </time>
          )}
          {summary && (
            <KashidaParagraph className="detail-summary" language={language}>
              {summary}
            </KashidaParagraph>
          )}
        </header>

        <div className="detail-layout">
          <aside className="detail-aside">
            <h2>{factsTitle}</h2>
            <dl className="detail-facts">
              {category && (
                <div>
                  <dt>{language === 'en' ? 'Category' : 'التصنيف'}</dt>
                  <dd>{category}</dd>
                </div>
              )}
              {item.date && (
                <div>
                  <dt>{language === 'en' ? 'Date' : 'التاريخ'}</dt>
                  <dd>{formatDate(item.date, language)}</dd>
                </div>
              )}
              {!isNews && relatedProgram && (
                <div>
                  <dt>{language === 'en' ? 'Programme' : 'البرنامج'}</dt>
                  <dd>
                    <Link href={'/' + language + '/programs/#' + encodeURIComponent(relatedProgram.id)}>
                      {getText(relatedProgram, 'title', language)} ↗
                    </Link>
                  </dd>
                </div>
              )}
            </dl>
            {!isNews && <SdgList item={item} language={language} />}
            {/^(https?:\/\/)/i.test(item.url || '') && (
              <a
                className="btn button button-outline detail-source"
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {language === 'en' ? 'Visit the external source' : 'زيارة الرابط الخارجي'} ↗
              </a>
            )}
          </aside>
          <div className="detail-main-column">
            {images.length > 1 ? (
              <div className="detail-gallery detail-gallery--editorial">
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
                    aria-label={(language === 'en' ? 'Enlarge image ' : 'تكبير الصورة ') + (index + 1)}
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
                <button
                  className="detail-feature-image-button"
                  type="button"
                  onClick={() => onOpenImage([{ id: '0', image: images[0], title }], '0')}
                  aria-label={language === 'en' ? 'Enlarge image' : 'تكبير الصورة'}
                >
                  <img
                    className="detail-image detail-feature-image"
                    src={images[0]}
                    {...responsiveImageProps(images[0], '(max-width: 700px) 100vw, 70vw')}
                    alt={title}
                    fetchPriority="high"
                  />
                  <span className="detail-image-hint">
                    {language === 'en' ? 'View image' : 'عرض الصورة'}
                  </span>
                </button>
              )
            )}

            {body && body !== summary && (
              <section className="detail-body-section">
                <h2>{bodyTitle}</h2>
                <div className="detail-copy">{paragraphs(body, undefined, language)}</div>
              </section>
            )}
          </div>

        </div>
      </article>
    </main>
  );
}
