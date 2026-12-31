import { useEffect, useRef, useState } from 'react';
import {
  getText,
  Link,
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
import WeatherSection from '../WeatherSection';
import { useBoardCarousel } from './hooks/useBoardCarousel';
import { useProgramTreeLayout } from './hooks/useProgramTreeLayout';

export function HomePage({ language, data, staticIds, onOpenImage }) {
  const t = (key) => textFor(language, key);
  const boardGridRef = useRef(null);
  const boardControlsRef = useRef(null);
  const aboutCopyRef = useRef(null);
  const aboutImageRef = useRef(null);
  const aboutValuesCardRef = useRef(null);
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);
  const [activeAboutTab, setActiveAboutTab] = useState('origin');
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
  const aboutSummary = language === 'en'
    ? 'An independent Palestinian cooperative founded in 2021, empowering farmers and local communities. It advances food security and sustainable agricultural development in Gaza.'
    : 'جمعية فلسطينية مستقلة تأسست عام 2021، تمكّن المزارعين والمجتمعات المحلية. وتدعم الأمن الغذائي والتنمية الزراعية المستدامة في غزة.';
  const origin = getText(profile, 'origin', language);
  const aboutTabs = [
    {
      id: 'origin',
      label: language === 'en' ? 'Origins' : 'النشأة',
      items: [{ id: 'origin-copy', label: t('origin'), copy: origin }],
    },
    {
      id: 'vision-values',
      label: language === 'en' ? 'Vision & Values' : 'الرؤية والقيم',
      items: [
        { id: 'vision-copy', label: t('vision'), copy: getText(profile, 'vision', language) },
        { id: 'values-copy', label: t('values'), copy: getText(profile, 'values', language) },
      ],
    },
    {
      id: 'mission',
      label: t('mission'),
      items: [{ id: 'mission-copy', label: t('mission'), copy: getText(profile, 'mission', language) }],
    },
  ].map((tab) => ({ ...tab, items: tab.items.filter((item) => item.copy) }))
    .filter((tab) => tab.items.length);
  const selectedAboutTab = aboutTabs.find((item) => item.id === activeAboutTab) || aboutTabs[0];
  const aboutProject =
    (data.projects || []).find((item) => item.id === 'caade-project-08' && safeImage(item.image)) ||
    (data.projects || []).find((item) => safeImage(item.image));
  const aboutImage = safeImage(aboutProject?.image || heroImages[0]?.image);
  const heroHeadline = activeHeroImage ? getHomepageHeroHeadline(activeHeroImage, language) : '';

  useEffect(() => {
    if (heroImages.length < 2) return undefined;
    const hero = document.getElementById('home');
    if (!hero) return undefined;
    hero.classList.add('is-changing');
    const timer = window.setTimeout(() => hero.classList.remove('is-changing'), 450);
    return () => window.clearTimeout(timer);
  }, [activeHeroIndex, heroImages.length]);

  useEffect(() => {
    const copy = aboutCopyRef.current;
    const image = aboutImageRef.current;
    const card = aboutValuesCardRef.current;
    if (!copy || !card) return undefined;

    const syncCardHeight = () => {
      if (window.innerWidth <= 900 || !image) {
        card.style.removeProperty('height');
        return;
      }
      const height = image.getBoundingClientRect().bottom - card.getBoundingClientRect().top;
      if (height > 0 && Math.abs(card.getBoundingClientRect().height - height) > 0.5) {
        card.style.height = `${height}px`;
      }
    };

    syncCardHeight();
    const observer = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(syncCardHeight);
    observer?.observe(copy);
    if (image) observer?.observe(image);
    window.addEventListener('resize', syncCardHeight);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', syncCardHeight);
    };
  }, [aboutImage]);

  useBoardCarousel(boardGridRef, boardControlsRef, data.board, language);
  useProgramTreeLayout(data.programs, language);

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
            </div>
          </div>
          {heroImages.length > 0 && <WeatherSection language={language} variant="hero" />}
        </section>

        <section className="feature-story section-pad" id="about" aria-label={t('about')}>
          <div className="container">
            <div className="about-layout" dir={language === 'en' ? 'ltr' : 'rtl'}>
              <div className="about-copy" ref={aboutCopyRef}>
                <h2 className="about-section-title">{t('about')}</h2>
                <p className="about-summary" lang={language}>
                  {aboutSummary}
                </p>
                {aboutImage && (
                  <figure className="about-image" ref={aboutImageRef}>
                    <img
                      src={aboutImage}
                      alt={getText(aboutProject || heroImages[0] || {}, 'title', language)}
                      loading="lazy"
                      decoding="async"
                    />
                  </figure>
                )}
              </div>

              {selectedAboutTab && (
                <section className="about-values-card" ref={aboutValuesCardRef} aria-label={t('about')}>
                  <div className="about-tabs" role="tablist" aria-label={t('about')}>
                    {aboutTabs.map((item) => (
                      <button
                        className={'about-tab' + (item.id === selectedAboutTab.id ? ' is-active' : '')}
                        id={'about-tab-' + item.id}
                        type="button"
                        role="tab"
                        aria-selected={item.id === selectedAboutTab.id}
                        aria-controls="about-tab-panel"
                        tabIndex={item.id === selectedAboutTab.id ? 0 : -1}
                        key={item.id}
                        onClick={() => setActiveAboutTab(item.id)}
                        onKeyDown={(event) => {
                          const currentIndex = aboutTabs.findIndex((tab) => tab.id === item.id);
                          const step = language === 'en' ? 1 : -1;
                          let nextIndex = currentIndex;
                          if (event.key === 'ArrowRight') nextIndex = currentIndex + step;
                          if (event.key === 'ArrowLeft') nextIndex = currentIndex - step;
                          if (event.key === 'Home') nextIndex = 0;
                          if (event.key === 'End') nextIndex = aboutTabs.length - 1;
                          if (nextIndex === currentIndex) return;
                          event.preventDefault();
                          nextIndex = (nextIndex + aboutTabs.length) % aboutTabs.length;
                          setActiveAboutTab(aboutTabs[nextIndex].id);
                          event.currentTarget.parentElement
                            ?.querySelectorAll('[role="tab"]')
                            [nextIndex]?.focus();
                        }}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                  <div
                    className="about-tab-panel"
                    id="about-tab-panel"
                    role="tabpanel"
                    tabIndex={0}
                    aria-labelledby={'about-tab-' + selectedAboutTab.id}
                    lang={language}
                  >
                    {selectedAboutTab.items.map((item) => (
                      <div className="about-tab-item" key={item.id}>
                        {selectedAboutTab.id === 'vision-values' && (
                          <h3 className="about-tab-item-title">{item.label}</h3>
                        )}
                        <p>{item.copy}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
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

        <WeatherSection language={language} variant="home" />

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
                  <BoardCard
                    member={member}
                    language={language}
                    href={'/' + language + '/about/#person-' + encodeURIComponent(member.id)}
                    key={member.id}
                  />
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
                  {language === 'en' ? 'Creating impact together' : 'أثر نصنعه معاً'}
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
              <div
                className="partner-marquee"
                id="partnerGrid"
                role="region"
                aria-label={t('partners')}
                tabIndex={data.partners.length > 1 ? 0 : -1}
              >
                <div
                  className={
                    'partner-marquee-track' + (data.partners.length > 1 ? ' is-moving' : '')
                  }
                >
                  <div className="partner-marquee-group">
                    {data.partners.map((partner) => (
                      <PartnerLogo partner={partner} language={language} key={partner.id} />
                    ))}
                  </div>
                  {data.partners.length > 1 && (
                    <div className="partner-marquee-group" aria-hidden="true" inert>
                      {data.partners.map((partner) => (
                        <PartnerLogo partner={partner} language={language} key={partner.id} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        <SupportSection language={language} />
      </main>
    </>
  );
}
