import fs from 'node:fs/promises';
import path from 'node:path';

const outputDirectory = path.join(process.cwd(), 'out');

async function collectHtml(directory, relativeDirectory = '') {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const absolute = path.join(directory, entry.name);
    const relative = path.posix.join(relativeDirectory, entry.name);
    if (entry.isDirectory()) results.push(...await collectHtml(absolute, relative));
    else if (entry.isFile() && entry.name.endsWith('.html')) results.push({ absolute, relative });
  }
  return results;
}

const pages = (await collectHtml(outputDirectory)).filter(({ relative }) =>
  relative === 'index.html' || /^(?:ar|en)\//.test(relative)
);
let removedScripts = 0;
let removedFlightScripts = 0;

for (const page of pages) {
  let html = await fs.readFile(page.absolute, 'utf8');
  html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi, (tag, attributes, body) => {
    if (/\bsrc\s*=\s*(["'])\/_next\//i.test(attributes) || /\bnomodule\b/i.test(attributes)) {
      removedScripts += 1;
      return '';
    }
    if (/\bid\s*=\s*(["'])_R_\1/i.test(attributes) || /(?:self\.__next_f|globalThis\[\s*["']TURBOPACK["']\s*\])/i.test(body)) {
      removedFlightScripts += 1;
      return '';
    }
    return tag;
  });
  html = html.replace(/<link\b(?=[^>]*\brel\s*=\s*(["'])(?:preload|modulepreload)\1)(?=[^>]*\bhref\s*=\s*(["'])\/_next\/)[^>]*\/?\s*>/gi, '');
  const isHomePage = page.relative === 'index.html' || /^(?:ar|en)\/index\.html$/.test(page.relative);
  if (isHomePage) {
    html = html.replace(/<link\b(?=[^>]*\bhref\s*=\s*(["'])\/subpage\.css(?:\?[^"']*)?\1)[^>]*\/?\s*>/gi, '');
  } else if (!/href="\/subpage\.css(?:\?|"|')/i.test(html)) {
    html = html.replace(/<\/head>/i, '<link rel="stylesheet" href="/subpage.css?v=subpage-loading-skeleton-20261214"></head>');
  }
  const fontSubset = /^(?:en)\//.test(page.relative) ? 'latin' : 'arabic';
  const imagePreloads = [
    `<link rel="preload" as="font" href="/fonts/tajawal/tajawal-700-${fontSubset}.woff2" type="font/woff2" crossorigin>`,
    '<link rel="preload" as="image" href="/media/caade-logo.webp" fetchpriority="high">',
  ];
  if (isHomePage) {
    const heroImage = html.match(/<div class="hero-photo is-active"[^>]*>\s*<img\b[^>]*\bsrc="(\/media\/[^"]+)"/i)?.[1];
    if (heroImage) imagePreloads.push(`<link rel="preload" as="image" href="${heroImage}" fetchpriority="high">`);
  }
  html = html.replace(/(<meta\s+charSet="utf-8"\s*\/>)/i, `$1${imagePreloads.join('')}`);
  await fs.writeFile(page.absolute, html, 'utf8');
}

console.log(`Static page runtime stripped from ${pages.length} HTML files (${removedScripts} script requests, ${removedFlightScripts} flight payloads).`);
