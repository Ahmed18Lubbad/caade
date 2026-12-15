import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { readContentPayload } from './content';

const templateFiles = {
  ar: {
    home: 'ar/index.html',
    subpage: 'ar/subpage.html',
    detail: 'ar/detail.html',
  },
  en: {
    home: 'en/index.html',
    subpage: 'en/subpage.html',
    detail: 'en/detail.html',
  },
};

// Read the body of the static HTML templates and return only the markup
// required by the client-side page renderer.
export async function readTemplate(language, kind) {
  const filename = templateFiles[language]?.[kind];
  if (!filename) throw new Error(`Unknown page template: ${language}/${kind}`);
  const file = await readFile(path.join(process.cwd(), 'src', 'templates', filename), 'utf8');
  const body = file.match(/<body\b([^>]*)>([\s\S]*?)<\/body>/i);
  if (!body) throw new Error(`The ${filename} template has no body`);
  const className = body[1].match(/\bclass="([^"]*)"/i)?.[1] || '';
  let markup = body[2].replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '')
    .replaceAll('/media/caade-logo-dark.png', '/media/caade-logo-light.webp')
    .replaceAll('/media/caade-logo.png', '/media/caade-logo-light.webp')
    .replaceAll('/media/caade-logo.webp', '/media/caade-logo-light.webp')
    .replaceAll('<img src="/media/caade-logo-light.webp" alt="">', '<img src="/media/caade-logo-light.webp" alt="" fetchpriority="high" decoding="async">');
  if (kind === 'home') {
    const payload = await readContentPayload();
    const profile = payload[language]?.profile || {};
    const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[character]);
    const firstHero = (payload[language]?.heroImages || []).find((item) =>
      typeof item?.image === 'string' && item.image.startsWith('/media/') && !item.image.startsWith('//')
    );
    const values = {
      STAT_YEARS: profile.statYears || '—',
      STAT_PROJECTS: profile.statProjects || '—',
      STAT_BENEFICIARIES: profile.statBeneficiaries || '—',
    };
    for (const [key, value] of Object.entries(values)) {
      markup = markup.replaceAll(`{{${key}}}`, escapeHtml(value));
    }
    if (firstHero) {
      const title = firstHero.headline || firstHero.title || profile.name || payload[language]?.name || '';
      const description = firstHero.description || profile.heroIntro || '';
      const image = `<div class="hero-photo is-active" aria-hidden="false"><img src="${escapeHtml(firstHero.image)}" alt="${escapeHtml(firstHero.title || title)}" fetchpriority="high" loading="eager" decoding="async"></div>`;
      markup = markup.replace('<section class="hero" id="home">', '<section class="hero has-hero-photos" id="home">');
      markup = markup.replace(
        '<div class="hero-image-track" id="heroImageTrack" aria-live="polite"></div>',
        `<div class="hero-image-track" id="heroImageTrack" aria-live="polite">${image}</div>`
      );
      markup = markup.replace(/<h1 id="heroTitle">[\s\S]*?<\/h1>/, `<h1 id="heroTitle">${escapeHtml(title)}</h1>`);
      markup = markup.replace(/<p class="hero-description" id="heroDescription">[\s\S]*?<\/p>/, `<p class="hero-description" id="heroDescription">${escapeHtml(description)}</p>`);
    }
    const impactNote = String(profile.impactNote || '').replace(/\{projects\}/g, String(profile.statProjects || ''))
      .replace(/\{beneficiaries\}/g, String(profile.statBeneficiaries || ''))
      .replace(/\{years\}/g, String(profile.statYears || ''));
    markup = markup.replaceAll('{{IMPACT_NOTE}}', escapeHtml(impactNote));
  }
  return { body: markup, bodyClass: className };
}
