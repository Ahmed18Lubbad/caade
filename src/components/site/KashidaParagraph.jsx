'use client';

import { useEffect, useRef, useState } from 'react';

const TATWEEL = '\u0640';
const DUAL_JOINING =
  '\u0628\u062A\u062B\u062C\u062D\u062E\u0633\u0634\u0635\u0636\u0637\u0638\u0639\u063A\u0641\u0642\u0643\u0644\u0645\u0646\u0647\u064A';
const RIGHT_JOINING = '\u0622\u0623\u0625\u0627\u0629\u062F\u0630\u0631\u0632\u0648\u0649\u0624';
const DIACRITIC = /[\u064B-\u065F\u0670]/u;
const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/u;
const MAX_TATWEEL_PER_WORD = 2;

function kashidaPoint(word) {
  const unmarked = word.replace(/[\u064B-\u065F\u0670]/gu, '');
  if (/\u0627\u0644\u0644\u0647/u.test(unmarked)) return -1;

  let bestIndex = -1;
  let bestScore = 0;
  for (let index = 0; index < word.length; index += 1) {
    const before = word[index];
    if (!DUAL_JOINING.includes(before)) continue;

    let nextIndex = index + 1;
    while (nextIndex < word.length && DIACRITIC.test(word[nextIndex])) nextIndex += 1;
    const after = word[nextIndex];
    if (!after || !(DUAL_JOINING + RIGHT_JOINING).includes(after)) continue;
    if (before === '\u0644' && '\u0627\u0622\u0623\u0625'.includes(after)) continue;

    const score = '\u0633\u0634\u0635\u0636'.includes(before)
      ? 3
      : '\u0629\u0647\u062F'.includes(after)
        ? 2
        : 1;
    if (score >= bestScore) {
      bestIndex = nextIndex;
      bestScore = score;
    }
  }
  return bestIndex;
}

function stretchWord(word, count) {
  const point = kashidaPoint(word);
  if (point < 0 || count < 1) return word;
  return word.slice(0, point) + TATWEEL.repeat(count) + word.slice(point);
}

function stretchLine(words, measure, maxWidth, maxTatweelPerWord = MAX_TATWEEL_PER_WORD) {
  const result = [...words];
  const points = words.map(kashidaPoint);
  const counts = words.map(() => 0);
  let changed = true;

  while (changed) {
    changed = false;
    for (let index = words.length - 1; index >= 0; index -= 1) {
      if (points[index] < 0 || counts[index] >= maxTatweelPerWord) continue;
      const nextCount = counts[index] + 1;
      const candidate = stretchWord(words[index], nextCount);
      const previous = result[index];
      result[index] = candidate;
      if (measure(result.join(' ')) <= maxWidth) {
        counts[index] = nextCount;
        changed = true;
      } else {
        result[index] = previous;
      }
    }
  }

  return result.join(' ');
}

function makeLines(
  element,
  text,
  justifyLast,
  maxTatweelPerWord = MAX_TATWEEL_PER_WORD,
) {
  const probe = document.createElement('span');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText =
    'position:absolute;visibility:hidden;white-space:pre;width:max-content;max-width:none;padding:0;margin:0;border:0;font:inherit;letter-spacing:inherit;font-kerning:inherit';
  element.appendChild(probe);

  const measure = (value) => {
    probe.textContent = value;
    return probe.getBoundingClientRect().width;
  };
  const styles = window.getComputedStyle(element);
  const maxWidth =
    element.clientWidth -
    Number.parseFloat(styles.paddingInlineStart || styles.paddingLeft || '0') -
    Number.parseFloat(styles.paddingInlineEnd || styles.paddingRight || '0') -
    1;
  const words = text.trim().split(/\s+/u).filter(Boolean);
  const rows = [[]];

  if (maxWidth <= 0 || !words.length) {
    probe.remove();
    return [{ text, isLast: true, justifyLast: false }];
  }

  for (const word of words) {
    const row = rows[rows.length - 1];
    if (row.length && measure([...row, word].join(' ')) > maxWidth) rows.push([word]);
    else row.push(word);
  }

  const result = rows.map((row, index) => {
    const isLast = index === rows.length - 1;
    return {
      text:
        (!isLast || justifyLast) && row.length
          ? stretchLine(row, measure, maxWidth, maxTatweelPerWord)
          : row.join(' '),
      isLast,
      justifyLast: isLast && justifyLast,
    };
  });
  probe.remove();
  return result;
}

const visuallyHidden = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: 0,
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
  border: 0,
};

export function KashidaJustify({
  children,
  className,
  language = 'ar',
  id,
  style,
  as: Element = 'p',
  justifyLast = false,
  wideScreenMaxTatweelPerWord,
}) {
  const text = typeof children === 'string' ? children : '';
  const isArabicText = language === 'ar' && ARABIC_SCRIPT.test(text);
  const shouldJustify = isArabicText && text.trim().length >= 22;
  const paragraphRef = useRef(null);
  const [layout, setLayout] = useState(null);

  useEffect(() => {
    if (!shouldJustify || !paragraphRef.current) return undefined;

    let active = true;
    let frame = 0;
    const element = paragraphRef.current;
    const normalizedText = text.replace(/\s+/gu, ' ').trim();

    const layoutText = () => {
      if (!active || !element?.isConnected) return;
      const maxTatweelPerWord =
        wideScreenMaxTatweelPerWord &&
        window.matchMedia('(min-width: 1101px)').matches
          ? wideScreenMaxTatweelPerWord
          : MAX_TATWEEL_PER_WORD;
      const lines = makeLines(element, normalizedText, justifyLast, maxTatweelPerWord);
      setLayout((previous) => {
        if (
          previous?.source === normalizedText &&
          previous?.justifyLast === justifyLast &&
          JSON.stringify(previous.lines) === JSON.stringify(lines)
        ) {
          return previous;
        }
        return { source: normalizedText, justifyLast, lines };
      });
    };
    const scheduleLayout = () => {
      if (!active) return;
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(layoutText);
    };

    scheduleLayout();
    document.fonts?.ready?.then(scheduleLayout);
    document.fonts?.addEventListener?.('loadingdone', scheduleLayout);

    const observer = window.ResizeObserver ? new window.ResizeObserver(scheduleLayout) : null;
    observer?.observe(element);
    window.addEventListener('resize', scheduleLayout, { passive: true });
    window.addEventListener('orientationchange', scheduleLayout, { passive: true });
    window.visualViewport?.addEventListener?.('resize', scheduleLayout, { passive: true });
    window.visualViewport?.addEventListener?.('scroll', scheduleLayout, { passive: true });

    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', scheduleLayout);
      window.removeEventListener('orientationchange', scheduleLayout);
      window.visualViewport?.removeEventListener?.('resize', scheduleLayout);
      window.visualViewport?.removeEventListener?.('scroll', scheduleLayout);
      document.fonts?.removeEventListener?.('loadingdone', scheduleLayout);
    };
  }, [shouldJustify, text, justifyLast, wideScreenMaxTatweelPerWord]);

  const paragraphClass = [isArabicText ? 'kashida-paragraph' : '', className]
    .filter(Boolean)
    .join(' ');
  if (!shouldJustify) {
    return (
      <Element className={paragraphClass} id={id} lang={language} style={style}>
        {children}
      </Element>
    );
  }

  const visibleLines =
    layout?.source === text.replace(/\s+/gu, ' ').trim() && layout?.justifyLast === justifyLast
      ? layout.lines
      : null;
  return (
    <Element
      ref={paragraphRef}
      className={paragraphClass}
      id={id}
      lang="ar"
      dir="rtl"
      style={style}
    >
      <span className="kashida-visual" aria-hidden="true">
        {visibleLines
          ? visibleLines.map((line, index) => (
              <span
                className={
                  'kashida-line' +
                  (line.isLast ? ' is-last' : '') +
                  (line.justifyLast ? ' is-last-justified' : '')
                }
                key={`${index}-${line.text}`}
              >
                {line.text}
              </span>
            ))
          : text}
      </span>
      <span style={visuallyHidden}>{text}</span>
    </Element>
  );
}

export function KashidaParagraph(props) {
  return <KashidaJustify {...props} as="p" />;
}
