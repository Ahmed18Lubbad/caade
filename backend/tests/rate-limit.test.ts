import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';

vi.mock('../src/config/env.js', () => ({
  env: {
    DATABASE_URL: 'postgresql://localhost:5432/caade_test',
    SESSION_SECRET: 'test-secret-01234567890123456789012345678901',
    ADMIN_EMAIL: 'admin@example.com',
    RESEND_API_KEY: 'test-resend-key',
    CONTACT_TO: 'to@example.com',
    CONTACT_FROM: 'from@example.com',
    STORAGE_DIR: 'storage',
    MAX_UPLOAD_BYTES: 100,
    PORT: 4000,
    NODE_ENV: 'test',
    CORS_ORIGIN: 'http://localhost:3000',
  },
  corsOrigins: ['http://localhost:3000'],
}));

vi.mock('../src/database/prisma.js', () => {
  const empty = () => ({ findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() });
  return {
    prisma: {
      adminUser: { findUnique: vi.fn().mockResolvedValue(null), update: vi.fn() },
      adminSession: { create: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
      siteContent: { findUnique: vi.fn(), upsert: vi.fn() },
      newsItem: empty(),
      project: empty(),
      program: empty(),
      partner: empty(),
      boardMember: empty(),
      oversightMember: empty(),
      galleryItem: empty(),
      heroImage: empty(),
      institutionFact: empty(),
      mediaFile: empty(),
      contactMessage: { create: vi.fn() },
      auditLog: { findMany: vi.fn(), create: vi.fn() },
    },
  };
});

vi.mock('resend', () => ({
  Resend: vi.fn(() => ({ emails: { send: vi.fn().mockResolvedValue({ id: 'email-test' }) } })),
}));

import { buildApp } from '../src/app.js';

const allowedOrigin = 'http://localhost:3000';
const csrfHeaders = { origin: allowedOrigin, referer: `${allowedOrigin}/` };

describe('Rate limiting (real @fastify/rate-limit)', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    await app.close().catch(() => undefined);
  });

  it('login returns 429 after the 5-attempt limit is exceeded within a minute', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 7; i += 1) {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        headers: { 'content-type': 'application/json', ...csrfHeaders },
        body: JSON.stringify({ email: 'nobody@example.com', password: 'WrongPass123' }),
      });
      statuses.push(res.statusCode);
    }

    expect(statuses.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
    expect(statuses[5]).toBe(429);
    expect(statuses[6]).toBe(429);
  });
});
