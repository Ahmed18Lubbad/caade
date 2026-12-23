import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  getText,
  KashidaParagraph,
  Link,
  paragraphs,
  previewText,
  textFor,
  uniquePrograms,
} from '../site-shared';
import { BoardCard, NewsCard, ProjectCard } from '../ContentCards';
import { safeImage } from '../../../lib/site-content';
import { getHomepageHeroHeadline, HeroImages } from './HomeHero';
import { ImpactBand } from './ImpactBand';
import { ProgramCard } from './ProgramCard';
import { PartnerLogo } from './PartnerLogo';
import { StoriesSection } from './StoriesSection';
import { SupportSection } from './SupportSection';

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function HomePage({ language, data, staticIds, onOpenImage }) {
  const t = (key) => textFor(language, key);
  const boardGridRef = useRef(null);
  const boardControlsRef = useRef(null);
  const [expandedStoryCards, setExpandedStoryCards] = useState({});
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);
  const profile = data.profile || {};
  const heroImages = (data.heroImages || []).filter((item) => safeImage(item.image));
  const activeHeroImage = heroImages[activeHeroIndex] || heroImages[0];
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
  const heroHeadline = activeHeroImage ? getHomepageHeroHeadline(activeHeroImage, language) : '';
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

  useBrowserLayoutEffect(() => {
    const grid = document.getElementById('programGrid');
    const track = grid?.querySelector('.program-track');
    const cards = track ? Array.from(track.querySelectorAll(':scope > .program-card')) : [];
    if (!track || !cards.length) return undefined;

    const treeLayout = window.matchMedia('(min-width: 761px)');
    let frame = 0;
    let active = true;

    const updateLayout = () => {
      if (!active) return;
      if (!treeLayout.matches) {
        track.style.removeProperty('height');
        cards.forEach((card) => card.style.removeProperty('--tree-top-runtime'));
        return;
      }

      const trackStyles = window.getComputedStyle(track);
      const rowGap = Number.parseFloat(trackStyles.rowGap) || 6;
      const bottomClearance =
        Number.parseFloat(trackStyles.getPropertyValue('--tree-bottom-clearance')) || 108;
      let nextTop = 4;

      cards.forEach((card) => {
        card.style.setProperty('--tree-top-runtime', `${nextTop}px`);
        nextTop += card.offsetHeight + rowGap;
      });

      track.style.height = `${Math.ceil(nextTop - rowGap + bottomClearance)}px`;
    };
    const scheduleLayout = () => {
      if (!active) return;
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(updateLayout);
    };

    updateLayout();
    const observer = window.ResizeObserver ? new window.ResizeObserver(updateLayout) : null;
    cards.forEach((card) => observer?.observe(card));
    window.addEventListener('resize', scheduleLayout, { passive: true });
    window.addEventListener('orientationchange', scheduleLayout, { passive: true });
    document.fonts?.ready?.then(updateLayout);
    document.fonts?.addEventListener?.('loadingdone', updateLayout);

    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', scheduleLayout);
      window.removeEventListener('orientationchange', scheduleLayout);
      document.fonts?.removeEventListener?.('loadingdone', updateLayout);
      track.style.removeProperty('height');
      cards.forEach((card) => card.style.removeProperty('--tree-top-runtime'));
    };
  }, [data.programs, language]);

  return (
    <>
      <main id="main">
        <section className={'hero' + (heroImages.length ? ' has-hero-photos' : '')} id="home">
          <HeroImages
            images={heroImages}
            language={language}
            activeIndex={activeHeroIndex}
            onActiveChange={setActiveHeroIndex}
          />
          <div className="container hero-layout">
            <div className="hero-copy glass">
              <p className="eyebrow">{getText(profile, 'name', language) || data.name}</p>
              <h1 id="heroTitle">
                {heroHeadline ||
                  getText(activeHeroImage, 'title', language) ||
                  getText(profile, 'name', language) ||
                  data.name}
              </h1>
              <p
                className="hero-description home-section-summary"
                id="heroDescription"
                lang={language}
                dir={language === 'en' ? 'ltr' : 'rtl'}
              >
                {getText(activeHeroImage, 'description', language) ||
                  getText(profile, 'heroIntro', language)}
              </p>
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
                                <KashidaParagraph
                                  className="feature-story-preview"
                                  language={language}
                                >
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
                <p
                  className="section-summary home-section-summary"
                  lang={language}
                  dir={language === 'en' ? 'ltr' : 'rtl'}
                >
                  {language === 'en'
                    ? 'Cooperative Work; Agricultural Development; Environment and Sustainability; Community Development; Livelihoods and Economic Empowerment.'
                    : 'العمل التعاوني؛ التنمية الزراعية؛ البيئة والاستدامة؛ التنمية المجتمعية؛ سبل العيش والتمكين الاقتصادي.'}
                </p>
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
              <p
                className="section-summary home-section-summary news-section-summary"
                dir={language === 'en' ? 'ltr' : 'rtl'}
                lang={language}
              >
                {textFor(language, 'latestActivities')}
              </p>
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
              <p
                className="section-summary home-section-summary"
                lang={language}
                dir={language === 'en' ? 'ltr' : 'rtl'}
              >
                {language === 'en'
                  ? 'Agricultural development, food security, and relief activities carried out by the Association.'
                  : 'مشاريع وأنشطة تنموية وإغاثية نفذتها الجمعية.'}
              </p>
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
                  <p
                    className="home-section-summary"
                    id="boardSummary"
                    lang={language}
                    dir={language === 'en' ? 'ltr' : 'rtl'}
                  >
                    {language === 'en'
                      ? 'Guiding cooperative action and advancing sustainable agricultural and environmental development.'
                      : 'قيادة تعزز العمل التعاوني والتنمية الزراعية والبيئية المستدامة.'}
                  </p>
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
                <p
                  className="section-summary home-section-summary"
                  lang={language}
                  dir={language === 'en' ? 'ltr' : 'rtl'}
                >
                  {language === 'en'
                    ? 'Organizations supporting agricultural and community development.'
                    : 'المؤسسات الشريكة والداعمة للعمل التنموي والمجتمعي.'}
                </p>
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
