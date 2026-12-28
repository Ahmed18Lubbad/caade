import imageAliases from './image-aliases.json';

const aliases = imageAliases as Record<string, string>;

function resolveImagePath(source: string): string {
  if (!source.startsWith('/media/')) return source;
  const normalized = source.startsWith('/media/site/')
    ? source
    : '/media/site/' + source.slice('/media/'.length).replaceAll('/', '__');
  return aliases[normalized] || normalized;
}

export function getLocalizedValue(
  item: Record<string, unknown> | null | undefined,
  field: string,
  language: string,
): string {
  if (language === 'en') return String(item?.[`${field}En`] || item?.[field] || '');
  return String(item?.[field] || item?.[`${field}En`] || '');
}

export function getLocalizedStringArray(
  profile: Record<string, unknown> | null | undefined,
  key: string,
  language: string,
): string[] {
  const strings = (value: unknown): string[] | null =>
    Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : null;

  const arabic = strings(profile?.[key]);
  const english = strings(profile?.[`${key}En`]);
  const selected = language === 'en' ? english ?? arabic : arabic ?? english;
  return selected ?? [];
}

export function normalizeImagePaths(value: unknown): unknown {
  if (typeof value === 'string') {
    return value.replace(
      /(^|[\s"'(])\/media\/((?:site\/)?[\w./-]+\.(?:avif|gif|jpe?g|png|svg|webp|ico))(?=$|[\s"'(),?#])/gi,
      (_, prefix: string, imagePath: string) => `${prefix}${resolveImagePath(`/media/${imagePath}`)}`,
    );
  }
  if (Array.isArray(value)) return value.map(normalizeImagePaths);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, entry]) => [
        key,
        normalizeImagePaths(entry),
      ]),
    );
  }
  return value;
}

function combineLocalizedValues(arValue: unknown, enValue: unknown): unknown {
  if (arValue === undefined) return enValue;
  if (enValue === undefined) return arValue;

  if (Array.isArray(arValue) || Array.isArray(enValue)) {
    const left = (Array.isArray(arValue) ? arValue : []) as unknown[];
    const right = (Array.isArray(enValue) ? enValue : []) as unknown[];
    const rightById = new Map(
      right
        .filter((item) => item && typeof item === 'object' && (item as { id?: unknown }).id)
        .map((item) => [(item as { id: string }).id, item]),
    );
    const used = new Set<string>();
    const merged = left.map((item, index) => {
      const record = item as { id?: string } | null;
      const match =
        record && typeof record === 'object' && record.id
          ? rightById.get(record.id)
          : right[index];
      if (match && typeof match === 'object' && (match as { id?: unknown }).id)
        used.add((match as { id: string }).id);
      return combineLocalizedValues(item, match);
    });
    right.forEach((item, index) => {
      const record = item as { id?: string } | null;
      if (record && typeof record === 'object' && record.id && !used.has(record.id)) {
        merged.push(combineLocalizedValues(undefined, item));
      } else if (index >= left.length && !(record && typeof record === 'object' && record.id)) {
        merged.push(combineLocalizedValues(undefined, item));
      }
    });
    return merged;
  }

  if ((arValue && typeof arValue === 'object') || (enValue && typeof enValue === 'object')) {
    const left = (arValue && typeof arValue === 'object' ? arValue : {}) as Record<string, unknown>;
    const right = (enValue && typeof enValue === 'object' ? enValue : {}) as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) {
      const hasArabic = Object.hasOwn(left, key);
      const hasEnglish = Object.hasOwn(right, key);
      const leftValue = left[key];
      const rightValue = right[key];
      if (
        hasArabic &&
        hasEnglish &&
        leftValue &&
        rightValue &&
        typeof leftValue === 'object' &&
        typeof rightValue === 'object' &&
        !(
          Array.isArray(leftValue) &&
          Array.isArray(rightValue) &&
          leftValue.every((x) => typeof x === 'string') &&
          rightValue.every((x) => typeof x === 'string')
        )
      ) {
        result[key] = combineLocalizedValues(leftValue, rightValue);
      } else if (hasArabic && hasEnglish && leftValue !== rightValue) {
        result[key] = leftValue;
        result[key + 'En'] = rightValue;
      } else if (hasArabic) {
        result[key] = leftValue;
        if (hasEnglish && rightValue && typeof rightValue === 'object') {
          result[key] = combineLocalizedValues(leftValue, rightValue);
        }
      } else if (hasEnglish) {
        result[key + 'En'] = rightValue;
      }
    }
    return result;
  }

  return arValue === undefined ? enValue : arValue;
}

export function combineSitePayload(payload: unknown): Record<string, unknown> {
  const normalizedPayload = normalizeImagePaths(payload) as
    | Record<string, unknown>
    | undefined;
  const combined = combineLocalizedValues(
    (normalizedPayload?.ar as Record<string, unknown>) || {},
    (normalizedPayload?.en as Record<string, unknown>) || {},
  ) as Record<string, unknown>;
  const fieldGallery = Array.isArray(normalizedPayload?.fieldGallery)
    ? (normalizedPayload.fieldGallery as Record<string, unknown>[])
    : [];
  combined.gallery = fieldGallery;
  const existingHero = combined.heroImages;
  combined.heroImages = [
    ...(Array.isArray(existingHero) ? (existingHero as Record<string, unknown>[]) : []),
    ...fieldGallery.filter((item) => item?.featured),
  ];
  return combined;
}

export function safeImage(value: unknown): string {
  const source = String(value || '').trim();
  if (source.startsWith('/media/')) return resolveImagePath(source);
  return /^https:\/\//i.test(source) ? source : '';
}

export function safeHref(value: unknown): string {
  const source = String(value || '').trim();
  return /^(https?:\/\/|mailto:|tel:|#|\/media\/)/i.test(source) ? source : '';
}

export function detailHref(
  language: string,
  collection: string,
  item: Record<string, unknown> | null | undefined,
  staticIds?: Set<string>,
): string {
  const id = String(item?.id || '');
  const route = language + '/detail/' + collection + '/' + encodeURIComponent(id) + '/';
  if (staticIds?.has(collection + ':' + id)) return '/' + route;
  return (
    '/' +
    language +
    '/detail/?collection=' +
    encodeURIComponent(collection) +
    '&id=' +
    encodeURIComponent(id)
  );
}

export function formatDate(
  value: string | number | Date | null | undefined,
  language: string,
  options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' },
): string {
  if (value === null || value === undefined || value === '') return (value || '') as string;
  const str = String(value).trim();
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(str);
  const date = isDateOnly ? new Date(str + 'T00:00:00Z') : new Date(str);
  if (Number.isNaN(date.getTime())) return (value || '') as string;
  const formatOptions = isDateOnly ? { ...options, timeZone: 'UTC' } : options;
  return new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'ar', formatOptions).format(date);
}