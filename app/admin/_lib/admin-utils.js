export function normalizeBaseUrl(url) {
  return String(url || '')
    .trim()
    .replace(/\/+$/, '');
}

export function currentRows(payload, section) {
  if (section.gallery) return Array.isArray(payload.fieldGallery) ? payload.fieldGallery : [];
  return Array.isArray(payload.ar?.[section.key]) ? payload.ar[section.key] : [];
}

export function itemLabel(item, section) {
  const field = section.fields.find((candidate) => candidate.localized);
  return String(
    item?.[field?.key] || item?.title || item?.name || item?.label || item?.id || 'عنصر جديد',
  );
}

export function createId() {
  return (
    globalThis.crypto?.randomUUID?.() ||
    `item-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
  );
}

export function formatSdgGoals(goals) {
  return Array.isArray(goals)
    ? goals
        .map((goal) => [goal.code, goal.name, goal.nameEn].filter(Boolean).join(' | '))
        .join('\n')
    : '';
}

export function parseSdgGoals(value) {
  return String(value || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [code = '', name = '', nameEn = ''] = line.split('|').map((part) => part.trim());
      return { code, name, nameEn: nameEn || name };
    });
}

export function getTablePayload(row) {
  if (!Array.isArray(row) || !row[0]?.payload) return null;
  const payload = row[0].payload;
  return payload &&
    typeof payload === 'object' &&
    payload.ar &&
    payload.en &&
    Array.isArray(payload.fieldGallery)
    ? payload
    : null;
}

export function fieldForEnglishTitle(section) {
  return section.fields.find((field) => field.key === 'title')?.specialEnKey || 'titleEn';
}
