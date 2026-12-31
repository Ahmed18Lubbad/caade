import { useState } from 'react';
import {
  DEFAULT_SDGS,
  getText,
  KashidaJustify,
  KashidaParagraph,
  Link,
  paragraphs,
  responsiveImageProps,
  textFor,
  uniquePrograms,
} from './site-shared';
import { BoardCard, NewsCard, ProjectCard, SdgList } from './ContentCards';
import ContactForm from './ContactForm';
import WeatherSection from './WeatherSection';
import { PartnerLogo, ProgramCard, StoriesSection, SupportSection } from './home';
import { sectionIntro, sectionTitle } from './section-config';
import {
  detailHref,
  formatDate,
  getLocalizedValue,
  getLocalizedStringArray,
  safeHref,
  safeImage,
} from '../../lib/site-content';

export function Subpage({ language, section, data, staticIds, onOpenImage }) {
  const t = (key) => textFor(language, key);
  const profile = data.profile || {};
  const title = sectionTitle(section, t);
  const intro = sectionIntro(section, language, t);

  return (
    <main id="subpageMain" className="subpage-main">
      <section className="subpage-hero">
        <div className="container">
          <div className="subpage-hero-copy">
            <Link className="subpage-home-button" href={'/' + language + '/'}>
              <span aria-hidden="true">⌂</span>
              {language === 'en' ? 'Back to home' : 'العودة للرئيسية'}
            </Link>
            <KashidaJustify as="h1" id="pageTitle" language={language}>
              {title}
            </KashidaJustify>
            <KashidaParagraph id="pageIntro" language={language}>
              {intro}
            </KashidaParagraph>
          </div>
        </div>
      </section>
      <div id="pageContent" className="container subpage-content" aria-live="polite">
        {section === 'about' && <AboutSubpage data={data} language={language} />}
        {section === 'programs' && (
          <ProgramsSubpage
            items={data.programs || []}
            projects={data.projects || []}
            language={language}
            staticIds={staticIds}
          />
        )}
        {section === 'weather' && <WeatherSection language={language} variant="page" />}
        {section === 'projects' && (
          <ProjectsSubpage
            items={data.projects || []}
            programs={data.programs || []}
            language={language}
            staticIds={staticIds}
          />
        )}
        {section === 'partners' && (
          <PartnersSubpage items={data.partners || []} language={language} />
        )}
        {section === 'news' && (
          <NewsSubpage items={data.news || []} language={language} staticIds={staticIds} />
        )}
        {section === 'stories' && <StoriesSubpage items={data.stories || []} language={language} />}
        {section === 'gallery' && (
          <GallerySubpage
            items={data.gallery || []}
            language={language}
            onOpenImage={onOpenImage}
          />
        )}
        {section === 'support' && <SupportSection language={language} subpage />}
        {section === 'contact' && <ContactSubpage data={data} language={language} />}
      </div>
    </main>
  );
}

export function AboutSubpage({ data, language }) {
  const p = data.profile || {};
  const aboutHeading = language === 'en' ? 'About Us' : 'من نحن';
  const priorities = getLocalizedStringArray(p, 'partnershipPriorities', language);
  const objectives = getLocalizedStringArray(p, 'strategicObjectives', language);
  const manuals = getLocalizedStringArray(p, 'institutionalManualAreas', language);
  const cards = [
    [textFor(language, 'aboutUs'), getText(p, 'about', language)],
    [textFor(language, 'origin'), getText(p, 'origin', language)],
    [textFor(language, 'mission'), getText(p, 'mission', language)],
    [textFor(language, 'values'), getText(p, 'values', language)],
    [textFor(language, 'vision'), getText(p, 'vision', language)],
  ];
  return (
    <>
      <section className="about section-pad" id="about" aria-label={aboutHeading}>
        <div className="container about-wrap">
          <div className="about-copy">
            <h2 className="t" data-r>{aboutHeading}</h2>
            <p className="lead" data-r>{getText(p, 'about', language)}</p>
            <h3 className="about-vision-heading" id="about-vision-heading" data-r>
              {textFor(language, 'vision')}
            </h3>
            <p data-r>{getText(p, 'vision', language)}</p>
            <figure className="mask" data-r>
              <img src="/media/site/hero__farmers-greenhouse1.jpg" alt="" />
            </figure>
          </div>
          <div className="creed" data-r>
            <img className="pat" src="/media/site/tatreez.svg" alt="" />
            <div className="creed-sections">
              <section className="creed-section" aria-labelledby="about-origin-heading">
                <h3 id="about-origin-heading">{textFor(language, 'origin')}</h3>
                <p>{getText(p, 'origin', language)}</p>
              </section>
              <section className="creed-section" aria-labelledby="about-mission-heading">
                <h3 id="about-mission-heading">{language === 'en' ? 'Mission' : 'الرسالة'}</h3>
                <p>{getText(p, 'mission', language)}</p>
              </section>
              <section className="creed-section" aria-labelledby="about-values-heading">
                <h3 id="about-values-heading">{language === 'en' ? 'Values' : 'القيم'}</h3>
                <p>{getText(p, 'values', language)}</p>
              </section>
            </div>
          </div>
        </div>
      </section>
      {priorities.length > 0 && (
        <section className="subpage-section about-priorities-section" id="priorities">
          <h2>{language === 'en' ? 'Partnership Priority Areas' : 'أولويات الشراكة والتعاون'}</h2>
          <ul>
            {priorities.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>
      )}
      {objectives.length > 0 && (
        <section className="subpage-section about-objectives-section" id="objectives">
          <h2>{language === 'en' ? 'Strategic Objectives' : 'الأهداف الاستراتيجية'}</h2>
          <ol>
            {objectives.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ol>
        </section>
      )}
      {manuals.length > 0 && (
        <section className="subpage-section about-manuals-section" id="manuals">
          <h2>{language === 'en' ? 'Institutional Manuals and Policies (14)' : 'الكتيبات والسياسات المؤسسية (14)'}</h2>
          <p>{language === 'en' ? 'The Association is working to update 14 institutional manuals, policies and procedures. Documented coverage areas:' : 'تعمل الجمعية على تحديث 14 كتيباً وسياسة وإجراء مؤسسي. مجالات التغطية الموثقة:'}</p>
          <ul>
            {manuals.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>
      )}
      {!!(data.board || []).length && (
        <section className="subpage-section leadership-section leadership-board-section" id="board">
          <h2>{textFor(language, 'board')}</h2>
          <div className="board-grid board-profile-grid">
            {data.board.map((member) => (
              <BoardCard
                member={member}
                language={language}
                subpage
                href={'/' + language + '/about/#person-' + encodeURIComponent(member.id)}
                key={member.id}
              />
            ))}
          </div>
        </section>
      )}
      {!!(data.oversightCommittee || []).length && (
        <section className="subpage-section leadership-section oversight-section" id="oversight">
          <h2>{language === 'en' ? 'Supervisory Committee' : 'لجنة الرقابة'}</h2>
          <div className="board-grid board-profile-grid oversight-profile-grid">
            {data.oversightCommittee.map((member) => (
              <BoardCard
                member={member}
                language={language}
                subpage
                href={'/' + language + '/about/#person-' + encodeURIComponent(member.id)}
                key={member.id}
              />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export function ProgramsSubpage({ items, projects = [], language, staticIds }) {
  const programs = uniquePrograms(items);
  const projectGroups = programs
    .map((program) => ({
      program,
      projects: projects.filter((project) => String(project.programId || '') === String(program.id || '')),
    }))
    .filter(({ projects: linkedProjects }) => linkedProjects.length > 0);
  return (
    <section className="subpage-section subpage-program-section" id="programs">
      <h2>{textFor(language, 'strategicProgrammes')}</h2>
      <div className="program-grid" id="programGrid">
        <div className="program-track">
          {programs.map((item) => (
            <ProgramCard item={item} language={language} key={item.id} />
          ))}
        </div>
      </div>
      {projectGroups.length > 0 && (
        <div className="program-project-groups">
          {projectGroups.map(({ program, projects: linkedProjects }) => (
            <section className="program-project-group" key={program.id}>
              <h3>
                {language === 'en' ? 'Projects under ' : 'مشاريع ضمن برنامج '}
                {getText(program, 'title', language)}
              </h3>
              <div className="project-placeholder-grid subpage-home-project-grid program-related-project-grid">
                <div className="project-stack">
                  {linkedProjects.map((item, index) => (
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
            </section>
          ))}
        </div>
      )}
    </section>
  );
}

export function ProjectsSubpage({ items, programs = [], language, staticIds }) {
  return (
    <section className="subpage-section projects-section" id="projects">
      <h2>{textFor(language, 'interventions')}</h2>
      {items.length ? (
        <div className="project-placeholder-grid subpage-home-project-grid" id="projectGrid">
          <div className="project-stack">
            {items.map((item, index) => (
              <ProjectCard
                item={item}
                language={language}
                index={index}
                staticIds={staticIds}
                program={
                  item.programId
                    ? programs.find((program) => String(program.id || '') === String(item.programId))
                    : undefined
                }
                stacked
                key={item.id}
              />
            ))}
          </div>
        </div>
      ) : (
        <p className="empty-content">{textFor(language, 'noProjects')}</p>
      )}
    </section>
  );
}

export function PartnersSubpage({ items, language }) {
  return (
    <section className="subpage-section partners-section">
      <KashidaParagraph className="partners-lead" language={language}>
        {textFor(language, 'organizationsNote')}
      </KashidaParagraph>
      <div className="subpage-cards">
        {items.map((partner) => {
          const href = safeHref(partner.url);
          const card = (
            <>
              {safeImage(partner.logo) && (
                <img
                  className="partner-subpage-logo"
                  src={safeImage(partner.logo)}
                  {...responsiveImageProps(safeImage(partner.logo), '(max-width: 700px) 45vw, 25vw')}
                  alt={getText(partner, 'name', language)}
                  loading="lazy"
                  decoding="async"
                />
              )}
              <h2>{getText(partner, 'name', language)}</h2>
              {getText(partner, 'role', language) && <p>{getText(partner, 'role', language)}</p>}
            </>
          );
          const className =
            'subpage-card partner-logo partner-subpage-card partner-subpage-' + partner.id;
          const isExternal = /^https?:\/\//i.test(href);
          return href ? (
            <a
              className={className + ' partner-subpage-card-link'}
              id={partner.id}
              href={href}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
              key={partner.id}
            >
              {card}
            </a>
          ) : (
            <article className={className} id={partner.id} key={partner.id}>
              {card}
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function NewsSubpage({ items, language, staticIds }) {
  return (
    <section className="subpage-section news-section" id="news">
      <h2>{textFor(language, 'latestNews')}</h2>
      <div className="news-card-grid" id="newsGrid">
        {items.length ? (
          items.map((item, index) => (
            <NewsCard
              item={item}
              language={language}
              index={index}
              staticIds={staticIds}
              key={item.id}
            />
          ))
        ) : (
          <p className="empty-content">{textFor(language, 'noContent')}</p>
        )}
      </div>
    </section>
  );
}

export function StoriesSubpage({ items, language }) {
  return (
    <section className="subpage-section stories-section">
      <h2>{textFor(language, 'stories')}</h2>
      {items.length ? (
        <div className="subpage-cards">
          {items.map((item) => (
            <article className="subpage-card subpage-story story-card" id={item.id} key={item.id}>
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
      ) : (
        <p className="empty-content">{textFor(language, 'noStories')}</p>
      )}
    </section>
  );
}

export function GallerySubpage({ items, language, onOpenImage }) {
  const years = [
    ...new Set(
      items
        .map((item) =>
          String(
            item.year || item.date || item.image?.match(/\/gallery\/(\d{4})\//)?.[1] || '',
          ).slice(0, 4),
        )
        .filter(Boolean),
    ),
  ]
    .sort()
    .reverse();
  const [year, setYear] = useState('');
  const filtered = items.filter(
    (item) =>
      !year ||
      String(
        item.year || item.date || item.image?.match(/\/gallery\/(\d{4})\//)?.[1] || '',
      ).startsWith(year),
  );
  return (
    <section className="subpage-section gallery-section" id="gallery">
      <h2>{textFor(language, 'photoGallery')}</h2>
      {items.length === 0 ? (
        <p className="empty-content">{textFor(language, 'noGallery')}</p>
      ) : (
        <>
          <div
            className="gallery-filters"
            id="gallery-filters"
            role="toolbar"
            aria-label={textFor(language, 'photoGallery')}
          >
            <button
              type="button"
              className={'gallery-filter' + (!year ? ' is-active' : '')}
              aria-pressed={!year}
              onClick={() => setYear('')}
            >
              {textFor(language, 'allPhotos')}
            </button>
            {years.map((value) => (
              <button
                type="button"
                className={'gallery-filter' + (year === value ? ' is-active' : '')}
                aria-pressed={year === value}
                onClick={() => setYear(value)}
                key={value}
              >
                {value}
              </button>
            ))}
          </div>
          <div className="subpage-gallery subpage-home-gallery" id="gallery-items">
            {filtered.map((item) => (
              <figure className="subpage-gallery-item gallery-tile" key={item.id}>
                <button
                  className="subpage-gallery-open"
                  type="button"
                  onClick={() => onOpenImage(filtered, item.id)}
                  aria-label={textFor(language, 'enlarge') + ': ' + getText(item, 'title', language)}
                >
                  <img
                    src={safeImage(item.image)}
                    {...responsiveImageProps(
                      safeImage(item.image),
                      '(max-width: 430px) 33vw, (max-width: 700px) 25vw, (max-width: 1100px) 16vw, 12.5vw',
                    )}
                    alt={getText(item, 'title', language)}
                    loading="lazy"
                    decoding="async"
                  />
                </button>
                <figcaption>
                  {getText(item, 'title', language)}
                  {item.year || year ? ' · ' + (item.year || year) : ''}
                </figcaption>
              </figure>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function ContactIcon({ type }) {
  return (
    <svg
      className="contact-icon-symbol"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      {type === 'phone' && (
        <path d="M7.2 3.5 4.6 4.7c-.7.3-1.1 1-1 1.8.8 7.1 6.4 12.7 13.5 13.5.8.1 1.5-.3 1.8-1l1.2-2.6-4.4-2.1-1.4 1.8a14.4 14.4 0 0 1-6.3-6.3l1.8-1.4-2.1-4.4Z" />
      )}
      {type === 'email' && (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </>
      )}
      {type === 'location' && (
        <>
          <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
          <circle cx="12" cy="10" r="2.5" />
        </>
      )}
    </svg>
  );
}

export function ContactSubpage({ data, language }) {
  const p = data.profile || {};
  const phone = String(p.phone || '').trim();
  const email = String(p.email || '').trim();
  const address = getText(p, 'address', language);
  const map =
    safeHref(p.mapUrl) ||
    (address ? 'https://www.google.com/maps/search/?query=' + encodeURIComponent(address) : '');
  const entries = [
    phone && ['phone', textFor(language, 'phone'), phone, 'tel:' + phone.replace(/[^+\d]/g, '')],
    email && ['email', textFor(language, 'email'), email, 'mailto:' + email],
    address && ['location', textFor(language, 'address'), address, ''],
  ].filter(Boolean);
  const social = [
    ['Facebook', p.facebook],
    ['Instagram', p.instagram],
    ['WhatsApp', p.whatsapp || (phone ? 'https://wa.me/' + phone.replace(/\D/g, '') : '')],
  ].filter(([, href]) => safeHref(href));
  return (
    <section className="subpage-section contact-section contact-page-layout">
      <div className="contact-information-panel" dir={language === 'en' ? 'ltr' : 'rtl'}>
        <div className="contact-info-lead">
          <KashidaJustify as="h2" language={language}>
            {textFor(language, 'contact')}
          </KashidaJustify>
          <KashidaParagraph language={language}>
            {textFor(language, 'contactIntro')}
          </KashidaParagraph>
        </div>
        <div className="contact-details">
          <div className="subpage-cards contact-cards">
            {entries.map(([icon, label, value, href]) => {
              const entryHref = href || (icon === 'location' ? map : '');
              const isExternal = /^https?:\/\//i.test(entryHref);
              const content = (
                <>
                  <span className="contact-icon" aria-hidden="true">
                    <ContactIcon type={icon} />
                  </span>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </>
              );
              return entryHref ? (
                <a
                  className="contact-entry subpage-card"
                  href={entryHref}
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noopener noreferrer' : undefined}
                  key={icon}
                >
                  {content}
                </a>
              ) : (
                <p className="contact-entry contact-entry--address subpage-card" key={icon}>
                  {content}
                </p>
              );
            })}
            {social.map(([label, href]) => (
              <a
                className="detail-link"
                href={safeHref(href)}
                target="_blank"
                rel="noopener noreferrer"
                key={label}
              >
                {label} ↗
              </a>
            ))}
            {map && (
              <a className="detail-link" href={map} target="_blank" rel="noopener noreferrer">
                {textFor(language, 'map')} ↗
              </a>
            )}
          </div>
          {getText(p, 'officeHours', language) && (
            <p className="office-hours">{getText(p, 'officeHours', language)}</p>
          )}
        </div>
      </div>
      <ContactForm language={language} />
    </section>
  );
}
