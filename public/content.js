// Reads the site content. The static build embeds it in the page, so this normally
// needs no network request; the fetch path stays as a fallback for local drafts.
let prebuiltDetailIds;

// The brand mark uses the bundled light emblem. Older CMS logo uploads and the
// default colored emblem are replaced by it; a newly uploaded CMS logo still wins.
window.caadeBrandLogoSrc = (profileLogo) => {
  const value = String(profileLogo || '').trim();
  const replacedLogos = new Set([
    '/media/caade-logo.webp',
    '/media/caade-logo.png',
    '/media/caade-logo-dark.webp',
    '/media/caade-logo-dark.png',
    'https://qhlalmufishtydodarzf.supabase.co/storage/v1/object/public/site-media/2026/3030b7e4-6b11-4cc2-ab8c-306b35642d36.png',
  ]);
  return !value || replacedLogos.has(value) ? '/media/caade-logo-light.webp' : value;
};

window.caadeDetailHref = (language, collection, id) => {
  if (!prebuiltDetailIds) {
    try {
      const payload = JSON.parse(document.getElementById('caade-content-data')?.textContent || '{}');
      prebuiltDetailIds = new Set(['news', 'projects'].flatMap((kind) =>
        ['ar', 'en'].flatMap((lang) => (payload[lang]?.[kind] || []).map((item) => `${kind}:${item.id}`))
      ));
    } catch {
      prebuiltDetailIds = new Set();
    }
  }
  if (prebuiltDetailIds.has(`${collection}:${id}`)) {
    return `/${language}/detail/${collection}/${encodeURIComponent(id)}/`;
  }
  return `/${language}/detail/?collection=${encodeURIComponent(collection)}&id=${encodeURIComponent(id)}`;
};

async function loadSiteContent() {
  if (window.__caadeSiteContentPromise) return window.__caadeSiteContentPromise;

  window.__caadeSiteContentPromise = (async () => {
  let ar, en, fieldGallery;
  const inline = document.getElementById('caade-content-data');
  if (inline && inline.textContent.trim()) {
    ({ ar, en, fieldGallery } = JSON.parse(inline.textContent));
  } else {
    const [arResponse, enResponse, fieldGalleryResponse] = await Promise.all([
      fetch('/data/ar.json'),
      fetch('/data/en.json'),
      fetch('/data/field-gallery.json'),
    ]);
    if (!arResponse.ok || !enResponse.ok || !fieldGalleryResponse.ok) throw new Error('Unable to load the language content files.');
    [ar, en, fieldGallery] = await Promise.all([arResponse.json(), enResponse.json(), fieldGalleryResponse.json()]);
  }

  // Pull the latest published JSON from Supabase when configured. The static
  // files remain the fallback so deployments keep working before setup.
  try {
    const configElement = document.getElementById('caade-cms-config');
    const config = configElement?.textContent ? JSON.parse(configElement.textContent) : {};
    const baseUrl = String(config.supabaseUrl || '').trim().replace(/\/+$/, '');
    if (baseUrl && config.supabaseAnonKey) {
      const response = await fetch(`${baseUrl}/rest/v1/site_content?id=eq.1&select=payload`, {
        headers: {
          apikey: config.supabaseAnonKey,
          Authorization: `Bearer ${config.supabaseAnonKey}`,
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(4000),
      });
      if (response.ok) {
        const rows = await response.json();
        const published = rows[0]?.payload;
        if (published?.ar && published?.en && Array.isArray(published.fieldGallery)) {
          ({ ar, en, fieldGallery } = published);
        }
      }
    }
  } catch {
    // Use the last built-in version if the shared store is unavailable.
  }

  function combine(arValue, enValue) {
    if (arValue === undefined) return enValue;
    if (enValue === undefined) return arValue;
    if (Array.isArray(arValue) || Array.isArray(enValue)) {
      const left = Array.isArray(arValue) ? arValue : [];
      const right = Array.isArray(enValue) ? enValue : [];
      const rightById = new Map(right.filter(item => item && typeof item === 'object' && item.id).map(item => [item.id, item]));
      const used = new Set();
      const merged = left.map((item, index) => {
        const match = item && typeof item === 'object' && item.id ? rightById.get(item.id) : right[index];
        if (match && typeof match === 'object' && match.id) used.add(match.id);
        return combine(item, match);
      });
      right.forEach((item, index) => {
        if (item && typeof item === 'object' && item.id && !used.has(item.id)) merged.push(combine(undefined, item));
        else if (index >= left.length && !(item && typeof item === 'object' && item.id)) merged.push(combine(undefined, item));
      });
      return merged;
    }
    if ((arValue && typeof arValue === 'object') || (enValue && typeof enValue === 'object')) {
      const left = arValue && typeof arValue === 'object' ? arValue : {};
      const right = enValue && typeof enValue === 'object' ? enValue : {};
      const result = {};
      for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) {
        const hasArabic = Object.hasOwn(left, key);
        const hasEnglish = Object.hasOwn(right, key);
        if (hasArabic && hasEnglish && left[key] && right[key] && typeof left[key] === 'object' && typeof right[key] === 'object') {
          result[key] = combine(left[key], right[key]);
        } else if (hasArabic && hasEnglish && left[key] !== right[key]) {
          result[key] = left[key];
          result[`${key}En`] = right[key];
        } else if (hasArabic) {
          result[key] = left[key];
          if (hasEnglish && right[key] && typeof right[key] === 'object') result[key] = combine(left[key], right[key]);
        } else if (hasEnglish) {
          result[`${key}En`] = right[key];
        }
      }
      return result;
    }
    return arValue === undefined ? enValue : arValue;
  }

  const combined = combine(ar, en);
  // The gallery manifest is the source of truth for the files currently stored
  // in public/media/gallery. Older language entries may reference retired files.
  combined.gallery = fieldGallery;
  combined.heroImages = [...(combined.heroImages || []), ...fieldGallery.filter(item => item.featured)];
  return combined;
  })();

  return window.__caadeSiteContentPromise;
}
