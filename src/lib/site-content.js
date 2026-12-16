export function getLocalizedValue(item, field, language) {
  if (language === 'en') return item?.[field + 'En'] || item?.[field] || '';
  return item?.[field] || item?.[field + 'En'] || '';
}

function combineLocalizedValues(arValue, enValue) {
  if (arValue === undefined) return enValue;
  if (enValue === undefined) return arValue;

  if (Array.isArray(arValue) || Array.isArray(enValue)) {
    const left = Array.isArray(arValue) ? arValue : [];
    const right = Array.isArray(enValue) ? enValue : [];
    const rightById = new Map(right
      .filter(item => item && typeof item === 'object' && item.id)
      .map(item => [item.id, item]));
    const used = new Set();
    const merged = left.map((item, index) => {
      const match = item && typeof item === 'object' && item.id
        ? rightById.get(item.id)
        : right[index];
      if (match && typeof match === 'object' && match.id) used.add(match.id);
      return combineLocalizedValues(item, match);
    });
    right.forEach((item, index) => {
      if (item && typeof item === 'object' && item.id && !used.has(item.id)) {
        merged.push(combineLocalizedValues(undefined, item));
      } else if (index >= left.length && !(item && typeof item === 'object' && item.id)) {
        merged.push(combineLocalizedValues(undefined, item));
      }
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
      if (hasArabic && hasEnglish && left[key] && right[key]
        && typeof left[key] === 'object' && typeof right[key] === 'object') {
        result[key] = combineLocalizedValues(left[key], right[key]);
      } else if (hasArabic && hasEnglish && left[key] !== right[key]) {
        result[key] = left[key];
        result[key + 'En'] = right[key];
      } else if (hasArabic) {
        result[key] = left[key];
        if (hasEnglish && right[key] && typeof right[key] === 'object') {
          result[key] = combineLocalizedValues(left[key], right[key]);
        }
      } else if (hasEnglish) {
        result[key + 'En'] = right[key];
      }
    }
    return result;
  }

  return arValue === undefined ? enValue : arValue;
}

export function combineSitePayload(payload) {
  const combined = combineLocalizedValues(payload?.ar || {}, payload?.en || {});
  const fieldGallery = Array.isArray(payload?.fieldGallery) ? payload.fieldGallery : [];
  combined.gallery = fieldGallery;
  combined.heroImages = [
    ...(Array.isArray(combined.heroImages) ? combined.heroImages : []),
    ...fieldGallery.filter(item => item?.featured),
  ];
  return combined;
}

export function safeImage(value) {
  const source = String(value || '').trim();
  return source.startsWith('/media/') || /^https:\/\//i.test(source) ? source : '';
}

export function safeHref(value) {
  const source = String(value || '').trim();
  return /^(https?:\/\/|mailto:|tel:|#|\/media\/)/i.test(source) ? source : '';
}

export function detailHref(language, collection, item, staticIds) {
  const id = String(item?.id || '');
  const route = language + '/detail/' + collection + '/' + encodeURIComponent(id) + '/';
  if (staticIds?.has(collection + ':' + id)) return '/' + route;
  return '/' + language + '/detail/?collection=' + encodeURIComponent(collection)
    + '&id=' + encodeURIComponent(id);
}

export function formatDate(value, language, options = { year: 'numeric', month: 'long', day: 'numeric' }) {
  const date = new Date(String(value || '') + 'T00:00:00');
  if (Number.isNaN(date.getTime())) return value || '';
  return new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'ar', options).format(date);
}
