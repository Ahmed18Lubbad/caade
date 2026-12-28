import { describe, it, expect } from 'vitest';
import {
  getLocalizedValue,
  getLocalizedStringArray,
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

describe('getLocalizedStringArray', () => {
  const profile = {
    partnershipPriorities: ['AR priority', 42, null, { nested: true }],
    partnershipPrioritiesEn: ['EN priority', 'EN priority 2'],
    strategicObjectives: ['AR objective', { nested: true }],
    strategicObjectivesEn: ['EN objective'],
    institutionalManualAreas: ['AR manual', 7],
    institutionalManualAreasEn: ['EN manual', 'EN manual 2'],
  };

  it('selects the English arrays for the three fields and filters non-strings', () => {
    expect(getLocalizedStringArray(profile, 'partnershipPriorities', 'en')).toEqual(['EN priority', 'EN priority 2']);
    expect(getLocalizedStringArray(profile, 'strategicObjectives', 'en')).toEqual(['EN objective']);
    expect(getLocalizedStringArray(profile, 'institutionalManualAreas', 'en')).toEqual(['EN manual', 'EN manual 2']);
  });

  it('selects the Arabic arrays for the three fields and filters non-strings', () => {
    expect(getLocalizedStringArray(profile, 'partnershipPriorities', 'ar')).toEqual(['AR priority']);
    expect(getLocalizedStringArray(profile, 'strategicObjectives', 'ar')).toEqual(['AR objective']);
    expect(getLocalizedStringArray(profile, 'institutionalManualAreas', 'ar')).toEqual(['AR manual']);
  });

  it('falls back when the preferred value is not an array', () => {
    const fallback = {
      a: ['AR a'],
      aEn: 'not an array',
      b: ['AR b'],
      bEn: null,
      c: ['AR c'],
      cEn: { value: 1 },
      dEn: ['EN d'],
    };
    expect(getLocalizedStringArray(fallback, 'a', 'en')).toEqual(['AR a']);
    expect(getLocalizedStringArray(fallback, 'b', 'en')).toEqual(['AR b']);
    expect(getLocalizedStringArray(fallback, 'c', 'en')).toEqual(['AR c']);
    expect(getLocalizedStringArray(fallback, 'd', 'ar')).toEqual(['EN d']);
  });

  it('returns an empty array when neither version is an array', () => {
    expect(getLocalizedStringArray({}, 'missing', 'en')).toEqual([]);
    expect(getLocalizedStringArray({ missing: 'text' }, 'missing', 'ar')).toEqual([]);
  });

  it('preserves an empty preferred array instead of falling back', () => {
    expect(getLocalizedStringArray({ a: ['AR a'], aEn: [] }, 'a', 'en')).toEqual([]);
    expect(getLocalizedStringArray({ a: [], aEn: ['EN a'] }, 'a', 'ar')).toEqual([]);
  });

  it('returns an empty array when an existing array has no strings', () => {
    expect(getLocalizedStringArray({ aEn: [1, 2] }, 'a', 'en')).toEqual([]);
  });
});

describe('combineSitePayload string arrays', () => {
  it('still creates *En keys for the three About arrays', () => {
    const combined = combineSitePayload({
      ar: {
        profile: {
          strategicObjectives: ['AR objective 1', 'AR objective 2'],
          institutionalManualAreas: ['AR manual'],
          partnershipPriorities: ['AR priority'],
        },
      },
      en: {
        profile: {
          strategicObjectives: ['EN objective 1', 'EN objective 2'],
          institutionalManualAreas: ['EN manual'],
          partnershipPriorities: ['EN priority'],
        },
      },
      fieldGallery: [],
    });

    const combinedProfile = combined.profile as Record<string, unknown>;
    expect(combinedProfile.strategicObjectives).toEqual(['AR objective 1', 'AR objective 2']);
    expect(combinedProfile.strategicObjectivesEn).toEqual(['EN objective 1', 'EN objective 2']);
    expect(combinedProfile.institutionalManualAreas).toEqual(['AR manual']);
    expect(combinedProfile.institutionalManualAreasEn).toEqual(['EN manual']);
    expect(combinedProfile.partnershipPriorities).toEqual(['AR priority']);
    expect(combinedProfile.partnershipPrioritiesEn).toEqual(['EN priority']);
  });
});
