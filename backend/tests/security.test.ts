import { describe, it, expect, vi } from 'vitest';

vi.mock('../src/config/env.js', () => ({
  env: { CORS_ORIGIN: 'http://localhost:3000' },
  corsOrigins: ['http://localhost:3000'],
}));

import { isTrustedOrigin, normalizeAllowedOrigins } from '../src/middleware/csrf.js';

const allowed = normalizeAllowedOrigins(['https://caade.vercel.app', 'http://localhost:3000']);

describe('CSRF origin validation', () => {
  it('allows exact allowed origins', () => {
    expect(isTrustedOrigin('https://caade.vercel.app', allowed)).toBe(true);
    expect(isTrustedOrigin('http://localhost:3000', allowed)).toBe(true);
  });

  it('rejects suffix lookalike domains and subdomains', () => {
    expect(isTrustedOrigin('https://caade.vercel.app.evil.com', allowed)).toBe(false);
    expect(isTrustedOrigin('https://evil.caade.vercel.app', allowed)).toBe(false);
  });

  it('rejects different ports', () => {
    expect(isTrustedOrigin('http://localhost:30000', allowed)).toBe(false);
    expect(isTrustedOrigin('http://localhost:3001', allowed)).toBe(false);
  });

  it('rejects different protocols', () => {
    expect(isTrustedOrigin('http://caade.vercel.app', allowed)).toBe(false);
  });

  it('rejects malformed and serialized null origins', () => {
    expect(isTrustedOrigin('null', allowed)).toBe(false);
    expect(isTrustedOrigin('not a url', allowed)).toBe(false);
    expect(isTrustedOrigin('', allowed)).toBe(false);
  });

  it('normalizes default ports, trailing slashes, and host case', () => {
    const normalized = normalizeAllowedOrigins(['https://caade.vercel.app:443/', 'http://localhost:3000/']);
    expect(isTrustedOrigin('https://caade.vercel.app', normalized)).toBe(true);
    expect(isTrustedOrigin('http://localhost:3000', normalized)).toBe(true);
    expect(isTrustedOrigin('HTTPS://Caade.Vercel.App', normalized)).toBe(true);
  });

  it('fails closed when no valid allowed origins remain', () => {
    const empty = normalizeAllowedOrigins(['not a url', '']);
    expect(isTrustedOrigin('https://caade.vercel.app', empty)).toBe(false);
  });
});
