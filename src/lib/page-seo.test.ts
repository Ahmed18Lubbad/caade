import { describe, it, expect } from 'vitest';
import { SITE_URL, SITE_SOCIAL_IMAGE, PUBLIC_SECTIONS, SECTION_METADATA, localizedDetailMetadata } from './page-seo';

describe('page-seo helpers', () => {
  it('exports base constants', () => {
    expect(SITE_SOCIAL_IMAGE).toBe('/media/site/og__caade-social.jpg');
    expect(Array.isArray(PUBLIC_SECTIONS)).toBe(true);
    expect(PUBLIC_SECTIONS).toContain('about');
    expect(PUBLIC_SECTIONS).toContain('contact');
  });

  it('contains metadata for every public section', () => {
    for (const section of PUBLIC_SECTIONS) {
      expect(SECTION_METADATA[section]).toBeDefined();
      expect(Array.isArray(SECTION_METADATA[section].ar)).toBe(true);
      expect(Array.isArray(SECTION_METADATA[section].en)).toBe(true);
    }
  });

  it('builds localized detail metadata with fallbacks', () => {
    const meta = localizedDetailMetadata({ title: 'Test', description: 'Desc' }, 'en', 'projects');
    expect(meta.title).toContain('Test');
    expect(meta.description).toBe('Desc');

    const newsMeta = localizedDetailMetadata({ title: 'News', excerpt: 'Summary' }, 'en', 'news');
    expect(newsMeta.description).toBe('Summary');

    const fallback = localizedDetailMetadata({}, 'ar', 'projects');
    expect(fallback.title).toContain('الجمعية');
  });

  it('truncates long descriptions', () => {
    const long = 'a'.repeat(300);
    const meta = localizedDetailMetadata({ title: 'T', description: long }, 'en', 'projects');
    expect(meta.description.length).toBeLessThanOrEqual(200);
  });
});
