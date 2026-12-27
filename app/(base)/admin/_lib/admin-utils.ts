import type { Section } from './content-schema';

export interface SdgGoal {
  code: string;
  name: string;
  nameEn: string;
}

export interface ContentItem {
  id?: string;
  [key: string]: unknown;
}

export interface SitePayload {
  ar?: Record<string, unknown>;
  en?: Record<string, unknown>;
  fieldGallery?: ContentItem[];
  [key: string]: unknown;
}

export function normalizeBaseUrl(url: string | null | undefined): string {
  return String(url || '')
    .trim()
    .replace(/\/+$/, '');
}

export function currentRows(payload: SitePayload, section: Section): ContentItem[] {
  if (section.gallery) return Array.isArray(payload.fieldGallery) ? payload.fieldGallery : [];
  return Array.isArray(payload.ar?.[section.key]) ? (payload.ar[section.key] as ContentItem[]) : [];
}

export function itemLabel(
  item: Record<string, unknown> | null | undefined,
  section: Section,
): string {
  const field = section.fields.find((candidate) => candidate.localized);
  return String(
    item?.[field?.key] || item?.title || item?.name || item?.label || item?.id || 'عنصر جديد',
  );
}

export function createId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ||
    `item-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
  );
}

export function formatSdgGoals(goals: unknown): string {
  return Array.isArray(goals)
    ? goals
        .map((goal) => {
          const g = goal as SdgGoal | undefined;
          return [g?.code, g?.name, g?.nameEn].filter(Boolean).join(' | ');
        })
        .join('\n')
    : '';
}

export function parseSdgGoals(value: unknown): SdgGoal[] {
  return String(value || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [code = '', name = '', nameEn = ''] = line.split('|').map((part) => part.trim());
      return { code, name, nameEn: nameEn || name };
    });
}

export function getTablePayload(row: unknown): SitePayload | null {
  if (!Array.isArray(row) || !row[0]?.payload) return null;
  const payload = row[0].payload;
  return payload &&
    typeof payload === 'object' &&
    payload.ar &&
    payload.en &&
    Array.isArray(payload.fieldGallery)
    ? (payload as SitePayload)
    : null;
}

export function fieldForEnglishTitle(section: Section): string {
  return section.fields.find((field) => field.key === 'title')?.specialEnKey || 'titleEn';
}