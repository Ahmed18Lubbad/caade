import { describe, it, expect } from 'vitest';
import { BUCKET, MAX_IMAGE_BYTES, SESSION_KEY, sections } from './content-schema';

describe('content-schema constants', () => {
  it('exports expected constants', () => {
    expect(BUCKET).toBe('site-media');
    expect(MAX_IMAGE_BYTES).toBe(8 * 1024 * 1024);
    expect(SESSION_KEY).toBe('caade-admin-session');
  });

  it('defines non-empty sections with fields', () => {
    expect(Array.isArray(sections)).toBe(true);
    expect(sections.length).toBeGreaterThan(0);
    for (const section of sections) {
      expect(typeof section.key).toBe('string');
      expect(Array.isArray(section.fields)).toBe(true);
      expect(section.fields.length).toBeGreaterThan(0);
    }
  });

  it('includes a gallery section', () => {
    expect(sections.some((section) => section.gallery)).toBe(true);
  });
});
