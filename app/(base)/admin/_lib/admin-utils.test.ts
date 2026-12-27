import { describe, it, expect } from 'vitest';
import { normalizeBaseUrl } from './admin-utils';

describe('admin-utils', () => {
  it('normalizes base URLs', () => {
    expect(normalizeBaseUrl('https://example.com/')).toBe('https://example.com');
    expect(normalizeBaseUrl(undefined)).toBe('');
  });
});
