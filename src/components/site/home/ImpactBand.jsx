import { useEffect, useRef, useState } from 'react';
import { getText, Link, textFor } from '../site-shared';

const digitMap = new Map(Array.from('٠١٢٣٤٥٦٧٨٩', (digit, index) => [digit, String(index)]));
const metricFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

function parseMetric(value) {
  const text = String(value ?? '').trim();
  if (!text || !/^[\d٠-٩,٬.\s]+$/u.test(text)) return null;
  const normalized = [...text].map((digit) => digitMap.get(digit) ?? digit).join('');
  const number = Number(normalized.replace(/[٬,\s]/g, ''));
  return Number.isFinite(number) ? number : null;
}

function formatMetric(number) {
  return metricFormatter.format(number);
}

function ImpactNumber({ value, progress }) {
  const finalText = String(value || '—');
  const target = parseMetric(value);
  const displayed = target === null
    ? finalText
    : progress === null
      ? formatMetric(target)
      : formatMetric(Math.round(target * progress));

  return (
    <span className="impact-number" aria-label={finalText}>
      {displayed}
    </span>
  );
}
export function ImpactBand({ language, profile }) {
  const t = (key) => textFor(language, key);
  const impactGridRef = useRef(null);
  const [impactProgress, setImpactProgress] = useState(null);
  const note = getText(profile, 'impactNote', language);
  const impactNote = String(note || '')
    .replace(/\{projects\}/g, String(profile.statProjects || ''))
    .replace(/\{beneficiaries\}/g, String(profile.statBeneficiaries || ''))
    .replace(/\{years\}/g, String(profile.statYears || ''));
  const metrics = [
    ['years', profile.statYears, '/media/site/impact-icons__years.png', 'about'],
    ['implemented', profile.statProjects, '/media/site/impact-icons__projects.png', 'projects'],
    ['beneficiaries', profile.statBeneficiaries, '/media/site/impact-icons__beneficiaries.png', 'stories'],
  ];

  useEffect(() => {
    const grid = impactGridRef.current;
    if (!grid) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || !('IntersectionObserver' in window)) {
      setImpactProgress(1);
      return undefined;
    }

    let active = false;
    let frame = 0;
    let startedAt = 0;
    const duration = 1350;
    const animate = (now) => {
      if (!active) return;
      if (!startedAt) startedAt = now;
      const linearProgress = Math.min(1, (now - startedAt) / duration);
      const progress = 1 - Math.pow(1 - linearProgress, 3);
      setImpactProgress(progress);
      if (linearProgress < 1) frame = window.requestAnimationFrame(animate);
      else frame = 0;
    };
    const enter = () => {
      if (active) return;
      active = true;
      startedAt = 0;
      setImpactProgress(0);
      frame = window.requestAnimationFrame(animate);
    };
    const leave = () => {
      active = false;
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      startedAt = 0;
      setImpactProgress(null);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) enter();
          else leave();
        });
      },
      { rootMargin: '0px 0px -18% 0px', threshold: 0 },
    );
    observer.observe(grid);
    return () => {
      observer.disconnect();
      active = false;
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section className="impact-band" id="impact" aria-labelledby="impactTitle">
      <div className="container impact-inner">
        <div className="impact-heading">
          <h2 id="impactTitle">
            {t('impactTitle')} <em>{t('impactAccent')}</em>
          </h2>
          <p
            className="home-section-summary"
            lang={language}
            dir={language === 'en' ? 'ltr' : 'rtl'}
          >
            {language === 'en'
              ? 'Key highlights of the Association’s work and community service.'
              : 'مؤشرات موجزة عن مسيرة الجمعية ومشاريعها وخدمة المجتمع.'}
          </p>
        </div>
        <div className="impact-grid" ref={impactGridRef}>
          {metrics.map(([label, value, image, page]) => (
            <article className="impact-card" key={label}>
              <Link
                className="impact-card-full-link"
                href={'/' + language + '/' + page + '/'}
                aria-label={t(label)}
              />
              <span className="impact-card-border" aria-hidden="true">
                <svg viewBox="0 0 100 100" focusable="false">
                  <circle
                    className="impact-card-track"
                    cx="50"
                    cy="50"
                    r="47.5"
                    transform="rotate(126 50 50)"
                  />
                  <circle
                    className="impact-card-progress"
                    cx="50"
                    cy="50"
                    r="47.5"
                    transform="rotate(126 50 50)"
                    style={{
                      strokeDasharray: `${238.76 * (impactProgress ?? 0)} ${298.45 - 238.76 * (impactProgress ?? 0)}`,
                    }}
                  />
                </svg>
              </span>
              <span className="impact-icon" aria-hidden="true">
                <img src={image} alt="" loading="lazy" decoding="async" />
              </span>
              <ImpactNumber key={String(value)} value={value} progress={impactProgress} />
              <span className="impact-label">{t(label)}</span>
            </article>
          ))}
        </div>
        {impactNote && (
          <p
            className="impact-note home-section-summary"
            id="impactNote"
            lang={language}
            dir={language === 'en' ? 'ltr' : 'rtl'}
          >
            {impactNote}
          </p>
        )}
      </div>
    </section>
  );
}
