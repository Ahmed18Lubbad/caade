import { describe, it, expect } from 'vitest';
import {
  getLocalizedValue,
  normalizeImagePaths,
  combineSitePayload,
  safeImage,
  safeHref,
  detailHref,
  formatDate,
} from './site-content';

describe('site-content helpers', () => {
  it('returns localized value', () => {
    const item = { title: 'AR', titleEn: 'EN' };
    expect(getLocalizedValue(item, 'title', 'ar')).toBe('AR');
    expect(getLocalizedValue(item, 'title', 'en')).toBe('EN');
  });

  it('normalizes image paths', () => {
    expect(normalizeImagePaths('https://example.com/x.jpg')).toBe('https://example.com/x.jpg');
    expect(normalizeImagePaths(42)).toBe(42);
  });

  it('combines site payload', () => {
    const payload = { ar: { title: 'AR' }, en: { title: 'EN' }, fieldGallery: [] };
    const combined = combineSitePayload(payload);
    expect(combined.title).toBe('AR');
    expect(combined.titleEn).toBe('EN');
  });

  it('validates safe image and href', () => {
    expect(safeImage('https://example.com/x.jpg')).toBe('https://example.com/x.jpg');
    expect(safeImage('javascript:alert(1)')).toBe('');
    expect(safeHref('https://example.com')).toBe('https://example.com');
    expect(safeHref('bad')).toBe('');
  });

  it('builds detail href', () => {
    const item = { id: '123' };
    const staticIds = new Set(['news:123']);
    expect(detailHref('en', 'news', item, staticIds)).toBe('/en/detail/news/123/');
    expect(detailHref('ar', 'news', item)).toContain('/ar/detail/?collection=news');
  });

  it('formats date-only values in UTC', () => {
    expect(formatDate('2026-01-01', 'en')).toContain('2026');
    expect(formatDate('', 'en')).toBe('');
  });
});
