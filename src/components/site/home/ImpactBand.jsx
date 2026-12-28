import { useEffect, useRef, useState } from 'react';
import { getText, textFor } from '../site-shared';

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

function ImpactNumber({ value }) {
  const finalText = String(value || '—');
  const target = parseMetric(value);
  const [displayed, setDisplayed] = useState(finalText);
  const elementRef = useRef(null);

  useEffect(() => {
    if (target === null) return undefined;

    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionPreference.matches || !('IntersectionObserver' in window)) return undefined;

    let frame = 0;
    let startedAt = 0;
    let hasStarted = false;
    let finished = false;
    let observer;
    const duration = 1350;
    const finishForReducedMotion = (event) => {
      if (!event.matches) return;
      finished = true;
      observer?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      setDisplayed(finalText);
    };
    const animate = (now) => {
      if (!hasStarted) {
        startedAt = now;
        hasStarted = true;
        setDisplayed(formatMetric(0));
      }
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayed(formatMetric(Math.round(target * eased)));
      if (progress < 1) frame = window.requestAnimationFrame(animate);
      else finished = true;
    };
    observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting) || finished) return;
        observer.disconnect();
        frame = window.requestAnimationFrame(animate);
      },
      { rootMargin: '0px 0px -25% 0px', threshold: 0 },
    );
    if (elementRef.current) observer.observe(elementRef.current);
    if (motionPreference.addEventListener)
      motionPreference.addEventListener('change', finishForReducedMotion);
    else motionPreference.addListener?.(finishForReducedMotion);

    return () => {
      observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      if (motionPreference.removeEventListener)
        motionPreference.removeEventListener('change', finishForReducedMotion);
      else motionPreference.removeListener?.(finishForReducedMotion);
    };
  }, [finalText, target]);

  return (
    <span className="impact-number" ref={elementRef} aria-label={finalText}>
      {displayed}
    </span>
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
        <div className="impact-grid">
          {metrics.map(([label, value, image]) => (
            <article className="impact-card" key={label}>
              <span className="impact-icon" aria-hidden="true">
                <img src={image} alt="" loading="lazy" decoding="async" />
              </span>
              <ImpactNumber key={String(value)} value={value} />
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
