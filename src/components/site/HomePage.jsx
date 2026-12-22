import { useEffect, useRef, useState } from 'react';
import {
  getText,
  KashidaParagraph,
  Link,
  paragraphs,
  previewText,
  responsiveImageProps,
  textFor,
  uniquePrograms,
} from './site-shared';
import { BoardCard, NewsCard, ProjectCard, SdgList, SupportCards } from './ContentCards';
import {
  detailHref,
  formatDate,
  getLocalizedValue,
  safeHref,
  safeImage,
} from '../../lib/site-content';

export function HomePage({ language, data, staticIds, onOpenImage }) {
  const t = (key) => textFor(language, key);
  const boardGridRef = useRef(null);
  const boardControlsRef = useRef(null);
  const [expandedStoryCards, setExpandedStoryCards] = useState({});
  const profile = data.profile || {};
  const heroImages = (data.heroImages || []).filter((item) => safeImage(item.image));
  const programs = uniquePrograms(data.programs).slice(0, 4);
  const news = (data.news || []).filter((item) => item && item.id).slice(0, 3);
  const projects = [...(data.projects || [])]
    .sort((a, b) => {
      const left = Number(String(a.id || '').match(/(\d+)$/)?.[1]) || 999;
      const right = Number(String(b.id || '').match(/(\d+)$/)?.[1]) || 999;
      return left - right;
    })
    .slice(0, 4);
  const about = getText(profile, 'about', language);
  const heroHeadline = heroImages.length ? getHomepageHeroHeadline(heroImages[0], language) : '';
  const heroMetrics = [
    ['years', profile.statYears, '/media/site/impact-icons__years.png'],
    ['implemented', profile.statProjects, '/media/site/impact-icons__projects.png'],
    ['beneficiaries', profile.statBeneficiaries, '/media/site/impact-icons__beneficiaries.png'],
  ];
  const storyCards = [
    [t('about'), about],
    [t('origin'), getText(profile, 'origin', language)],
    [t('mission'), getText(profile, 'mission', language)],
    [t('values'), getText(profile, 'values', language)],
    [t('vision'), getText(profile, 'vision', language)],
  ];

  useEffect(() => {
    if ((data.board || []).length < 2) return undefined;
    const sectionElement = document.getElementById('board');
    const grid = boardGridRef.current;
    const controls = boardControlsRef.current;
    if (!sectionElement || !grid || !controls) return undefined;

    const cards = Array.from(grid.querySelectorAll(':scope > .board-profile-card'));
    if (cards.length < 2) return undefined;

    const closestIndex = () => {
      const rtl = window.getComputedStyle(grid).direction === 'rtl';
      const bounds = grid.getBoundingClientRect();
      const start = rtl ? bounds.right : bounds.left;
      return cards.reduce(
        (closest, card, index) => {
          const cardBounds = card.getBoundingClientRect();
          const edge = rtl ? cardBounds.right : cardBounds.left;
          const distance = Math.abs(edge - start);
          return distance < closest.distance ? { index, distance } : closest;
        },
        { index: 0, distance: Number.POSITIVE_INFINITY },
      ).index;
    };
    const goTo = (index) => {
      const target = cards[(index + cards.length) % cards.length];
      target?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'nearest',
        inline: 'start',
      });
    };
    const onKeyDown = (event) => {
      const rtl = window.getComputedStyle(grid).direction === 'rtl';
      const forwardKey = rtl ? 'ArrowLeft' : 'ArrowRight';
      const backwardKey = rtl ? 'ArrowRight' : 'ArrowLeft';
      if (event.key === forwardKey) {
        goTo(closestIndex() + 1);
        event.preventDefault();
      } else if (event.key === backwardKey) {
        goTo(closestIndex() - 1);
        event.preventDefault();
      }
    };
    const onPrevious = () => goTo(closestIndex() - 1);
    const onNext = () => goTo(closestIndex() + 1);
    const previous = controls.querySelector('[data-board-step="-1"]');
    const next = controls.querySelector('[data-board-step="1"]');
    grid.addEventListener('keydown', onKeyDown);
    previous?.addEventListener('click', onPrevious);
    next?.addEventListener('click', onNext);

    const timer = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? null
      : window.setInterval(() => {
          const bounds = sectionElement.getBoundingClientRect();
          const sectionIsVisible = bounds.bottom > 0 && bounds.top < window.innerHeight;
          const userIsInteracting =
            grid.matches(':hover') ||
            controls.matches(':hover') ||
            grid.contains(document.activeElement) ||
            controls.contains(document.activeElement);
          if (document.hidden || !sectionIsVisible || userIsInteracting) return;
          goTo(closestIndex() + 1);
        }, 3000);

    return () => {
      if (timer !== null) window.clearInterval(timer);
      grid.removeEventListener('keydown', onKeyDown);
      previous?.removeEventListener('click', onPrevious);
      next?.removeEventListener('click', onNext);
    };
  }, [data.board, language]);

  return (
    <>
      <main id="main">
        <section className={'hero' + (heroImages.length ? ' has-hero-photos' : '')} id="home">
          <HeroImages images={heroImages} language={language} />
          <div className="container hero-layout">
            <div className="hero-copy glass">
              <p className="eyebrow">{getText(profile, 'name', language) || data.name}</p>
              <h1 id="heroTitle">
                {heroHeadline ||
                  getText(heroImages[0], 'title', language) ||
                  getText(profile, 'name', language) ||
                  data.name}
              </h1>
              <KashidaParagraph className="hero-description" id="heroDescription" language={language}>
                {getText(heroImages[0], 'description', language) ||
                  getText(profile, 'heroIntro', language)}
              </KashidaParagraph>
              <ul
                className="hero-metrics"
                aria-label={
                  language === 'en' ? 'Association impact statistics' : 'مؤشرات أثر الجمعية'
                }
              >
                {heroMetrics.map(([label, value, icon]) => (
                  <li className="hero-metric" key={label}>
                    <div className="hero-metric-value">
                      <img src={icon} alt="" aria-hidden="true" />
                      <strong>{value || '—'}</strong>
                    </div>
                    <span className="hero-metric-label">{t(label)}</span>
                  </li>
                ))}
              </ul>
              <div className="hero-actions">
                <Link className="button button-gold" href={'/' + language + '/#programs'}>
                  {language === 'en' ? 'Explore programs' : 'استكشف البرامج'}
                </Link>
                <Link className="button hero-action-secondary" href={'/' + language + '/projects/'}>
                  {language === 'en' ? 'Explore projects' : 'استكشف المشاريع'}
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="feature-story section-pad" id="about" aria-label={t('about')}>
          <div className="container">
            <div className="feature-story-grid">
              {storyCards.map(([heading, copy], index) => (
                <article
                  className="feature-story-card"
                  data-index={String(index + 1).padStart(2, '0')}
                  key={heading}
                >
                  <span className="feature-story-index" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="feature-story-copy">
                    <h2>{heading}</h2>
                    {index < 2
                      ? (() => {
                          const expanded = Boolean(expandedStoryCards[index]);
                          const copyId = `about-copy-${language}-${index}`;
                          return (
                            <>
                              {!expanded && (
                                <KashidaParagraph className="feature-story-preview" language={language}>
                                  {previewText(copy, language === 'en' ? 210 : 190)}
                                </KashidaParagraph>
                              )}
                              <div
                                className="feature-story-full-copy"
                                id={copyId}
                                hidden={!expanded}
                                data-expanded={expanded}
                              >
                                {paragraphs(copy, undefined, language)}
                              </div>
                              <div className="feature-story-details">
                                <button
                                  className="feature-story-toggle"
                                  type="button"
                                  aria-expanded={expanded}
                                  aria-controls={copyId}
                                  onClick={() =>
                                    setExpandedStoryCards((current) => ({
                                      ...current,
                                      [index]: !current[index],
                                    }))
                                  }
                                >
                                  <span>{expanded ? t('readLess') : t('readMore')}</span>
                                  <span className="feature-story-details-icon" aria-hidden="true">
                                    ⌄
                                  </span>
                                </button>
                              </div>
                            </>
                          );
                        })()
                      : paragraphs(copy, undefined, language)}
                  </div>
                </article>
              ))}
            </div>
            <Link
              className="button button-outline about-more-link"
              id="aboutMore"
              href={'/' + language + '/about/'}
            >
              {t('more')}
            </Link>
          </div>
        </section>

        <ImpactBand language={language} profile={profile} />

        {programs.length > 0 && (
          <section className="program-section section-pad" id="programs">
            <div className="container">
              <div className="section-heading">
                <div>
                  <h2>
                    {language === 'en'
                      ? 'Strategic Programmes (2026–2030)'
                      : 'برامج استراتيجية (2026–2030)'}
                  </h2>
                </div>
                <KashidaParagraph className="section-summary" language={language}>
                  {language === 'en'
                    ? 'Cooperative Work; Agricultural Development; Environment and Sustainability; Community Development; Livelihoods and Economic Empowerment.'
                    : 'العمل التعاوني؛ التنمية الزراعية؛ البيئة والاستدامة؛ التنمية المجتمعية؛ سبل العيش والتمكين الاقتصادي.'}
                </KashidaParagraph>
              </div>
              <div className="program-grid" id="programGrid">
                <div className="program-track">
                  {programs.map((program) => (
                    <ProgramCard
                      item={program}
                      language={language}
                      showContactLink
                      key={program.id}
                    />
                  ))}
                  <Link
                    className="section-page-link"
                    href={'/' + language + '/programs/'}
                    aria-label={t('more')}
                  >
                    <span className="program-seed-label">{t('more')}</span>
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="news-section section-pad" id="news">
          <div className="container">
            <div className="section-heading">
              <div>
                <p className="eyebrow">{language === 'en' ? 'Latest updates' : 'آخر المستجدات'}</p>
                <h2>{t('latest')}</h2>
              </div>
              <KashidaParagraph className="section-summary" language={language}>
                {textFor(language, 'latestActivities')}
              </KashidaParagraph>
            </div>
            <div className="news-heading-actions">
              <Link className="news-all-link" href={'/' + language + '/news/'}>
                {t('allNews')} <span aria-hidden="true">{language === 'en' ? '→' : '←'}</span>
              </Link>
            </div>
            <div className="news-content news-card-grid" id="newsGrid">
              {news.length ? (
                news.map((item, index) => (
                  <NewsCard
                    item={item}
                    language={language}
                    index={index}
                    staticIds={staticIds}
                    key={item.id}
                  />
                ))
              ) : (
                <p className="empty-content">{t('noNews')}</p>
              )}
            </div>
          </div>
        </section>

        <section className="projects-section section-pad" id="projects">
          <div className="container">
            <div className="section-heading">
              <div>
                <p className="eyebrow">{t('projects')}</p>
                <h2>{t('featuredProjects')}</h2>
              </div>
              <KashidaParagraph className="section-summary" language={language}>
                {language === 'en'
                  ? 'Agricultural development, food security, and relief activities carried out by the Association.'
                  : 'مشاريع وأنشطة تنموية وإغاثية نفذتها الجمعية.'}
              </KashidaParagraph>
            </div>
            <div className="project-placeholder-grid" id="projectGrid">
              <div className="project-stack">
                {projects.map((item, index) => (
                  <ProjectCard
                    item={item}
                    language={language}
                    index={index}
                    staticIds={staticIds}
                    stacked
                    key={item.id}
                  />
                ))}
              </div>
            </div>
            <Link
              className="btn button button-outline"
              id="projectMore"
              href={'/' + language + '/projects/'}
            >
              {t('more')}
            </Link>
          </div>
        </section>

        {!!(data.stories || []).length && (
          <StoriesSection language={language} stories={data.stories} />
        )}

        {!!(data.board || []).length && (
          <section
            className="board-showcase-section section-pad"
            id="board"
            aria-labelledby="boardTitle"
          >
            <div className="container board-showcase-inner">
              <div className="board-showcase-heading">
                <div>
                  <h2 id="boardTitle">{t('board')}</h2>
                  <KashidaParagraph id="boardSummary" language={language}>
                    {language === 'en'
                      ? 'Guiding cooperative action and advancing sustainable agricultural and environmental development.'
                      : 'قيادة تعزز العمل التعاوني والتنمية الزراعية والبيئية المستدامة.'}
                  </KashidaParagraph>
                </div>
              </div>
              <div
                className="board-profile-grid"
                id="boardGrid"
                ref={boardGridRef}
                role="region"
                aria-roledescription={language === 'en' ? 'carousel' : 'شريط متحرك'}
                aria-label={t('board')}
                tabIndex={data.board.length > 1 ? 0 : -1}
              >
                {data.board.map((member) => (
                  <BoardCard member={member} language={language} key={member.id} />
                ))}
              </div>
              {data.board.length > 1 && (
                <div
                  className="board-carousel-controls"
                  ref={boardControlsRef}
                  role="group"
                  aria-label={
                    language === 'en' ? 'Board carousel controls' : 'أزرار تحريك صور مجلس الإدارة'
                  }
                >
                  <button
                    className="board-carousel-btn"
                    type="button"
                    data-board-step="-1"
                    aria-label={language === 'en' ? 'Previous board member' : 'العضو السابق'}
                  >
                    {language === 'en' ? '←' : '→'}
                  </button>
                  <button
                    className="board-carousel-btn"
                    type="button"
                    data-board-step="1"
                    aria-label={language === 'en' ? 'Next board member' : 'العضو التالي'}
                  >
                    {language === 'en' ? '→' : '←'}
                  </button>
                </div>
              )}
              <Link
                className="section-page-link"
                id="boardMore"
                href={'/' + language + '/about/#board'}
              >
                {language === 'en' ? 'Board and Oversight Committee' : 'مجلس الإدارة ولجنة الرقابة'}
              </Link>
            </div>
          </section>
        )}

        {!!(data.partners || []).length && (
          <section className="partners-section section-pad" id="partners">
            <div className="container partners-layout">
              <div>
                <p className="eyebrow">
                  {language === 'en' ? 'Creating impact together' : 'أثر نصنعه معًا'}
                </p>
                <h2>{t('partnersTitle')}</h2>
                <KashidaParagraph className="section-summary" language={language}>
                  {language === 'en'
                    ? 'Organizations supporting agricultural and community development.'
                    : 'المؤسسات الشريكة والداعمة للعمل التنموي والمجتمعي.'}
                </KashidaParagraph>
              </div>
              <div className="partner-slots" id="partnerGrid" aria-label={t('partners')}>
                {data.partners.map((partner) => (
                  <PartnerLogo partner={partner} language={language} key={partner.id} />
                ))}
              </div>
            </div>
          </section>
        )}

        <SupportSection language={language} />
      </main>
    </>
  );
}

export function getHomepageHeroHeadline(item, language) {
  const headline = String(getText(item, 'headline', language) || '').trim();
  const existingGeneric =
    language === 'en' ? 'Participatory governance creates impact' : 'حوكمة تشاركية تصنع أثرًا';
  if (headline && headline !== existingGeneric) return headline;
  return language === 'en'
    ? 'We support Gaza’s farmers to restore food security and livelihoods'
    : 'ندعم مزارعي غزة لاستعادة الأمن الغذائي وسبل العيش';
}

export function HeroImages({ images, language }) {
  const [active, setActive] = useState(0);
  const start = useRef(null);
  useEffect(() => {
    if (images.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      return undefined;
    const timer = window.setInterval(() => setActive((index) => (index + 1) % images.length), 5000);
    return () => window.clearInterval(timer);
  }, [images.length]);
  const move = (delta) => setActive((index) => (index + delta + images.length) % images.length);
  return (
    <div
      className="hero-pattern"
      id="heroPattern"
      aria-label={language === 'en' ? 'Homepage images' : 'صور الواجهة الرئيسية'}
    >
      <div
        className="hero-image-track"
        id="heroImageTrack"
        role={images.length > 1 ? 'region' : undefined}
        aria-roledescription={
          images.length > 1 ? (language === 'en' ? 'carousel' : 'عرض صور') : undefined
        }
        aria-label={
          images.length > 1
            ? language === 'en'
              ? 'Agricultural photo carousel'
              : 'عرض صور زراعية'
            : undefined
        }
        tabIndex={images.length > 1 ? 0 : -1}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') {
            move(1);
            event.preventDefault();
          }
          if (event.key === 'ArrowLeft') {
            move(-1);
            event.preventDefault();
          }
        }}
        onPointerDown={(event) => {
          if (event.isPrimary) start.current = event.clientX;
        }}
        onPointerUp={(event) => {
          if (start.current === null) return;
          const distance = event.clientX - start.current;
          start.current = null;
          if (Math.abs(distance) > 40) move(distance < 0 ? 1 : -1);
        }}
      >
        {images.map((item, index) => (
          <div
            className={'hero-photo' + (index === active ? ' is-active' : '')}
            aria-hidden={index !== active}
            key={item.id || item.image}
          >
            <img
              src={safeImage(item.image)}
              {...responsiveImageProps(safeImage(item.image), '100vw')}
              alt={getText(item, 'title', language)}
              loading={index === 0 ? 'eager' : 'lazy'}
              decoding="async"
              fetchPriority={index === 0 ? 'high' : 'auto'}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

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
          <KashidaParagraph language={language}>
            {language === 'en'
              ? 'Key highlights of the Association’s work and community service.'
              : 'مؤشرات موجزة عن مسيرة الجمعية ومشاريعها وخدمة المجتمع.'}
          </KashidaParagraph>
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
          <KashidaParagraph className="impact-note" id="impactNote" language={language}>
            {impactNote}
          </KashidaParagraph>
        )}
      </div>
    </section>
  );
}

export function ProgramCard({ item, language, showContactLink = false }) {
  return (
    <article className="program-card" id={item.id}>
      <div className="program-content">
        <h3>{getText(item, 'title', language)}</h3>
        <KashidaParagraph language={language}>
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

export function PartnerLogo({ partner, language }) {
  const logo = safeImage(partner.logo);
  const name = getText(partner, 'name', language);
  const href = safeHref(partner.url);
  const content = logo ? (
    <img
      src={logo}
      {...responsiveImageProps(logo, '(max-width: 700px) 45vw, 180px')}
      alt={name}
      loading="lazy"
      decoding="async"
    />
  ) : (
    <span>{name}</span>
  );
  return href && /^https?:\/\//i.test(href) ? (
    <a
      className={'partner-logo partner-' + partner.id}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      key={partner.id}
    >
      {content}
    </a>
  ) : (
    <div className={'partner-logo partner-' + partner.id} key={partner.id}>
      {content}
    </div>
  );
}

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
          <KashidaParagraph language={language}>
            {language === 'en'
              ? 'Firsthand stories documenting the impact of community work.'
              : 'قصص وتجارب من أصحابها توثق أثر العمل المجتمعي.'}
          </KashidaParagraph>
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
