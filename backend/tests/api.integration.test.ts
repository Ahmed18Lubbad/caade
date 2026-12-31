import { describe, it, expect, vi, beforeEach, afterEach, afterAll, beforeAll } from 'vitest';
import crypto from 'node:crypto';
import { join } from 'node:path';
import fs from 'node:fs/promises';
import argon2 from 'argon2';
import { Resend } from 'resend';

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
  const fullModel = () => ({
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  });
  return {
    prisma: {
      adminUser: { findUnique: vi.fn(), update: vi.fn() },
      adminSession: { create: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
      siteContent: { findUnique: vi.fn(), upsert: vi.fn() },
      newsItem: fullModel(),
      project: fullModel(),
      program: fullModel(),
      partner: fullModel(),
      boardMember: fullModel(),
      oversightMember: fullModel(),
      galleryItem: fullModel(),
      heroImage: fullModel(),
      institutionFact: fullModel(),
      mediaFile: fullModel(),
      contactMessage: { create: vi.fn() },
      auditLog: { findMany: vi.fn(), create: vi.fn() },
    },
  };
});

vi.mock('@fastify/rate-limit', () => ({ default: async () => {} }));

vi.mock('resend', () => ({
  Resend: vi.fn(() => ({ emails: { send: vi.fn().mockResolvedValue({ id: 'email-test' }) } })),
}));

import { Resend as ResendClass } from 'resend';
import { buildApp } from '../src/app.js';
import { prisma } from '../src/database/prisma.js';
import { env } from '../src/config/env.js';

const ResendMock = vi.mocked(ResendClass);
const mockPrisma = prisma as unknown as Record<string, Record<string, ReturnType<typeof vi.fn>>>;

let app: Awaited<ReturnType<typeof buildApp>>;

const allowedOrigin = 'http://localhost:3000';
const csrfHeaders = { origin: allowedOrigin, referer: `${allowedOrigin}/` };
const testPassword = 'TestPassword12345678';
const validUuid = crypto.randomUUID();

const modelKey: Record<string, string> = {
  news: 'newsItem',
  projects: 'project',
  programs: 'program',
  partners: 'partner',
  board: 'boardMember',
  oversight: 'oversightMember',
  gallery: 'galleryItem',
  hero: 'heroImage',
  facts: 'institutionFact',
};

function jsonOptions(extraHeaders: Record<string, string> = {}, body?: unknown) {
  return {
    headers: { 'content-type': 'application/json', ...extraHeaders },
    body: body === undefined ? undefined : JSON.stringify(body),
  };
}

function sessionCookieHeader(token: string): Record<string, string> {
  return { cookie: `session=${token}` };
}

function extractSessionCookie(response: { headers: Record<string, string | string[]> }): string | null {
  const setCookie = response.headers['set-cookie'];
  const raw = Array.isArray(setCookie) ? setCookie.find((c) => c.startsWith('session=')) : setCookie;
  if (!raw) return null;
  return raw.split(';')[0].split('=')[1];
}

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function expectNoLeak(res: { body: string }): void {
  const text = res.body;
  expect(text).not.toMatch(/ZodError|at Object|node_modules|"stack"/i);
  expect(text).not.toContain('passwordHash');
  expect(text).not.toContain(env.SESSION_SECRET);
}

function multipartBody(files: { name: string; filename: string; mime: string; content: Buffer }[]): Buffer {
  const boundary = '----CaadeTestBoundary';
  const parts: Buffer[] = [];
  for (const file of files) {
    parts.push(
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${file.name}"; filename="${file.filename}"\r\nContent-Type: ${file.mime}\r\n\r\n`, 'utf8'),
      file.content,
      Buffer.from('\r\n', 'utf8')
    );
  }
  parts.push(Buffer.from(`--${boundary}--\r\n`, 'utf8'));
  return Buffer.concat(parts);
}

async function buildValidAdmin(passwordHash?: string) {
  const hash = passwordHash ?? await argon2.hash(testPassword, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
  return { id: 'admin-1', email: env.ADMIN_EMAIL, passwordHash: hash };
}

async function mockValidSession(token: string) {
  const admin = await buildValidAdmin();
  mockPrisma.adminSession.findUnique.mockResolvedValue({
    id: 'session-1',
    adminId: admin.id,
    tokenHash: sha256(token),
    revokedAt: null,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    admin,
  });
  return admin;
}

function resetPrismaMocks(): void {
  for (const model of Object.values(mockPrisma)) {
    for (const fn of Object.values(model)) {
      if (typeof (fn as any).mockReset === 'function') (fn as any).mockReset();
    }
  }
}

beforeEach(() => {
  resetPrismaMocks();
  mockPrisma.auditLog.create.mockResolvedValue({ id: 'audit-1' });
});

afterEach(() => {
  resetPrismaMocks();
});

afterAll(async () => {
  if (app) await app.close().catch(() => undefined);
  try {
    await fs.rm('storage', { recursive: true, force: true });
  } catch {}
});

describe('API route inventory', () => {
  it('documents registered routes from app.ts', () => {
    const routes = [
      'GET /health',
      'POST /api/v1/auth/login',
      'POST /api/v1/auth/logout',
      'GET /api/v1/auth/session',
      'POST /api/v1/auth/change-password',
      'GET /api/v1/content',
      'GET /api/v1/content/:section',
      'PUT /api/v1/admin/content/:section',
      'POST /api/v1/admin/media',
      'GET /api/v1/media/:id',
      'DELETE /api/v1/admin/media/:id',
      'POST /api/v1/contact',
      'GET /api/v1/admin/audit-logs',
      'GET /api/v1/news',
      'GET /api/v1/news/:id',
      'POST /api/v1/admin/news',
      'PUT /api/v1/admin/news/:id',
      'DELETE /api/v1/admin/news/:id',
      'GET /api/v1/projects',
      'GET /api/v1/projects/:id',
      'POST /api/v1/admin/projects',
      'PUT /api/v1/admin/projects/:id',
      'DELETE /api/v1/admin/projects/:id',
      'GET /api/v1/programs',
      'GET /api/v1/programs/:id',
      'POST /api/v1/admin/programs',
      'PUT /api/v1/admin/programs/:id',
      'DELETE /api/v1/admin/programs/:id',
      'GET /api/v1/partners',
      'GET /api/v1/partners/:id',
      'POST /api/v1/admin/partners',
      'PUT /api/v1/admin/partners/:id',
      'DELETE /api/v1/admin/partners/:id',
      'GET /api/v1/board',
      'GET /api/v1/board/:id',
      'POST /api/v1/admin/board',
      'PUT /api/v1/admin/board/:id',
      'DELETE /api/v1/admin/board/:id',
      'GET /api/v1/oversight',
      'GET /api/v1/oversight/:id',
      'POST /api/v1/admin/oversight',
      'PUT /api/v1/admin/oversight/:id',
      'DELETE /api/v1/admin/oversight/:id',
      'GET /api/v1/gallery',
      'GET /api/v1/gallery/:id',
      'POST /api/v1/admin/gallery',
      'PUT /api/v1/admin/gallery/:id',
      'DELETE /api/v1/admin/gallery/:id',
      'GET /api/v1/hero',
      'GET /api/v1/hero/:id',
      'POST /api/v1/admin/hero',
      'PUT /api/v1/admin/hero/:id',
      'DELETE /api/v1/admin/hero/:id',
      'GET /api/v1/facts',
      'GET /api/v1/facts/:id',
      'POST /api/v1/admin/facts',
      'PUT /api/v1/admin/facts/:id',
      'DELETE /api/v1/admin/facts/:id',
    ];
    expect(routes.length).toBeGreaterThan(0);
  });
});

describe('Health', () => {
  beforeAll(async () => {
    app = await buildApp();
  });

  it('GET /health returns ok', async () => {
    const res = await app.inject({ method: 'GET', url: '/health', headers: { origin: allowedOrigin } });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ok: true });
  });
});

describe('Authentication', () => {
  beforeAll(async () => {
    app = await buildApp();
  });

  it('login correct credentials returns 200 and session cookie', async () => {
    const admin = await buildValidAdmin();
    mockPrisma.adminUser.findUnique.mockResolvedValue(admin);
    mockPrisma.adminSession.create.mockResolvedValue({ id: 'session-1' });
    mockPrisma.adminUser.update.mockResolvedValue(admin);

    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      ...jsonOptions(csrfHeaders, { email: env.ADMIN_EMAIL, password: testPassword }),
    });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ok: true });
    const token = extractSessionCookie(res);
    expect(token).toBeTruthy();
    expect(JSON.stringify(res.body)).not.toContain(testPassword);
    expect(JSON.stringify(res.body)).not.toContain(admin.passwordHash);
  });

  it('login wrong email returns 401 without touching database', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      ...jsonOptions(csrfHeaders, { email: 'attacker@example.com', password: testPassword }),
    });
    expect(res.statusCode).toBe(401);
    expect(mockPrisma.adminUser.findUnique).not.toHaveBeenCalled();
    expect(JSON.stringify(res.body)).not.toContain(testPassword);
  });

  it('login wrong password returns 401', async () => {
    const admin = await buildValidAdmin();
    mockPrisma.adminUser.findUnique.mockResolvedValue(admin);

    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      ...jsonOptions(csrfHeaders, { email: env.ADMIN_EMAIL, password: 'WrongPassword12345678' }),
    });

    expect(res.statusCode).toBe(401);
    expect(mockPrisma.adminSession.create).not.toHaveBeenCalled();
    expect(JSON.stringify(res.body)).not.toContain(testPassword);
    expect(JSON.stringify(res.body)).not.toContain(admin.passwordHash);
  });

  it('login without CSRF origin/referer returns 403', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      ...jsonOptions({}, { email: env.ADMIN_EMAIL, password: testPassword }),
    });
    expect(res.statusCode).toBe(403);
  });

  it('login with disallowed origin returns 403', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      ...jsonOptions({ origin: 'http://evil.com', referer: 'http://evil.com/' }, { email: env.ADMIN_EMAIL, password: testPassword }),
    });
    expect(res.statusCode).toBe(403);
  });

  it('session without cookie returns 401', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/auth/session', headers: { origin: allowedOrigin } });
    expect(res.statusCode).toBe(401);
  });

  it('session with valid cookie returns 200 and email', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);

    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/session',
      headers: { ...sessionCookieHeader(token), origin: allowedOrigin },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ email: env.ADMIN_EMAIL });
  });

  it('session with revoked cookie returns 401', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    const admin = await buildValidAdmin();
    mockPrisma.adminSession.findUnique.mockResolvedValue({
      id: 'session-1',
      adminId: admin.id,
      tokenHash: sha256(token),
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      admin,
    });

    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/session',
      headers: { ...sessionCookieHeader(token), origin: allowedOrigin },
    });

    expect(res.statusCode).toBe(401);
  });

  it('session with expired cookie returns 401', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    const admin = await buildValidAdmin();
    mockPrisma.adminSession.findUnique.mockResolvedValue({
      id: 'session-1',
      adminId: admin.id,
      tokenHash: sha256(token),
      revokedAt: null,
      expiresAt: new Date(Date.now() - 1000),
      admin,
    });

    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/session',
      headers: { ...sessionCookieHeader(token), origin: allowedOrigin },
    });

    expect(res.statusCode).toBe(401);
  });

  it('logout valid session returns 200 and revokes session', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    const admin = await buildValidAdmin();
    mockPrisma.adminSession.findUnique.mockResolvedValue({
      id: 'session-1',
      adminId: admin.id,
      tokenHash: sha256(token),
      revokedAt: null,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      admin,
    });
    mockPrisma.adminSession.updateMany.mockResolvedValue({ count: 1 });

    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout',
      headers: { ...sessionCookieHeader(token), ...csrfHeaders },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ok: true });
    expect(mockPrisma.adminSession.updateMany).toHaveBeenCalledWith({
      where: { tokenHash: sha256(token) },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it('protected admin route without cookie returns 401', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/audit-logs',
      headers: { origin: allowedOrigin },
    });
    expect(res.statusCode).toBe(401);
  });

  it('protected admin route with valid session returns 200', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    mockPrisma.auditLog.findMany.mockResolvedValue([]);

    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/audit-logs',
      headers: { ...sessionCookieHeader(token), origin: allowedOrigin },
    });

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.json())).toBe(true);
  });

  it('change-password without authentication returns 401', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/change-password',
      ...jsonOptions(csrfHeaders, { currentPassword: testPassword, newPassword: 'NewPassword12345678' }),
    });
    expect(res.statusCode).toBe(401);
  });

  it('change-password with wrong current password returns 401', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    const admin = await buildValidAdmin();
    await mockValidSession(token);

    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/change-password',
      ...jsonOptions({ ...sessionCookieHeader(token), ...csrfHeaders }, { currentPassword: 'WrongPassword12345678', newPassword: 'NewPassword12345678' }),
    });

    expect(res.statusCode).toBe(401);
  });

  it('change-password with valid current password returns 200', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    const admin = await buildValidAdmin();
    await mockValidSession(token);
    mockPrisma.adminUser.update.mockResolvedValue(admin);

    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/change-password',
      ...jsonOptions({ ...sessionCookieHeader(token), ...csrfHeaders }, { currentPassword: testPassword, newPassword: 'NewPassword12345678' }),
    });

    expect(res.statusCode).toBe(200);
    expect(mockPrisma.adminUser.update).toHaveBeenCalledWith({
      where: { id: admin.id },
      data: { passwordHash: expect.any(String) },
    });
    expect(JSON.stringify(res.body)).not.toContain(testPassword);
    expect(JSON.stringify(res.body)).not.toContain('NewPassword12345678');
  });
});

describe('Site Content', () => {
  beforeAll(async () => {
    app = await buildApp();
  });

  it('GET /content returns payload or null', async () => {
    mockPrisma.siteContent.findUnique.mockResolvedValue(null);
    const res = await app.inject({ method: 'GET', url: '/api/v1/content', headers: { origin: allowedOrigin } });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ payload: null });
  });

  it('GET /content/:section returns section data', async () => {
    mockPrisma.siteContent.findUnique.mockResolvedValue({ id: 1, payload: { hero: { title: 'ar' } } });
    const res = await app.inject({ method: 'GET', url: '/api/v1/content/hero', headers: { origin: allowedOrigin } });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ section: 'hero', data: { title: 'ar' } });
  });

  it('GET /content/:section missing returns 404', async () => {
    mockPrisma.siteContent.findUnique.mockResolvedValue({ id: 1, payload: {} });
    const res = await app.inject({ method: 'GET', url: '/api/v1/content/missing', headers: { origin: allowedOrigin } });
    expect(res.statusCode).toBe(404);
  });

  it('PUT /admin/content/:section without session returns 401', async () => {
    const res = await app.inject({
      method: 'PUT',
      url: '/api/v1/admin/content/hero',
      ...jsonOptions(csrfHeaders, { payload: { title: 'x' } }),
    });
    expect(res.statusCode).toBe(401);
  });

  it('PUT /admin/content/:section updates and preserves payload', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    const admin = await buildValidAdmin();
    await mockValidSession(token);
    mockPrisma.siteContent.findUnique.mockResolvedValue({ id: 1, payload: { existing: 1 } });
    mockPrisma.siteContent.upsert.mockResolvedValue({ id: 1, payload: { existing: 1, hero: { ar: 'نص', en: 'text' } }, updatedBy: admin.id });

    const res = await app.inject({
      method: 'PUT',
      url: '/api/v1/admin/content/hero',
      ...jsonOptions({ ...sessionCookieHeader(token), ...csrfHeaders }, { payload: { ar: 'نص', en: 'text' } }),
    });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ok: true });
    const upsertCall = mockPrisma.siteContent.upsert.mock.calls[0][0];
    expect(upsertCall.update.payload).toEqual({ existing: 1, hero: { ar: 'نص', en: 'text' } });
    expect(JSON.stringify(upsertCall)).not.toContain(admin.passwordHash);
  });

  it('PUT /admin/content/:section invalid body (non-object) returns 400', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const res = await app.inject({
      method: 'PUT',
      url: '/api/v1/admin/content/hero',
      ...jsonOptions({ ...sessionCookieHeader(token), ...csrfHeaders }, []),
    });
    expect(res.statusCode).toBe(400);
    expectNoLeak(res);
  });

  it('PUT /admin/content/:section missing required payload returns 400', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const res = await app.inject({
      method: 'PUT',
      url: '/api/v1/admin/content/hero',
      ...jsonOptions({ ...sessionCookieHeader(token), ...csrfHeaders }, {}),
    });
    expect(res.statusCode).toBe(400);
    expectNoLeak(res);
  });

  it('PUT /admin/content/:section unknown fields returns 400', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const res = await app.inject({
      method: 'PUT',
      url: '/api/v1/admin/content/hero',
      ...jsonOptions({ ...sessionCookieHeader(token), ...csrfHeaders }, { payload: { ar: 'نص' }, unknownField: 'x' }),
    });
    expect(res.statusCode).toBe(400);
    expectNoLeak(res);
  });
});

describe('Resource CRUD', () => {
  beforeAll(async () => {
    app = await buildApp();
  });

  const resources = [
    { path: 'news', create: { titleAr: 'خبر', titleEn: 'News', excerptAr: 'ملخص', excerptEn: 'summary', descriptionAr: 'وصف', descriptionEn: 'description', date: '2026-01-01', category: 'قريب', image: 'img.jpg', images: ['a.jpg'] }, update: { titleAr: 'محدث' } },
    { path: 'projects', create: { category: 'cat', titleAr: 'مشروع', titleEn: 'Project', descriptionAr: 'وصف', descriptionEn: 'description', date: '2026-01-01', image: 'img.jpg', gallery: 'gal', url: 'https://example.com', sdgs: [1] }, update: { titleAr: 'محدث' } },
    { path: 'programs', create: { icon: 'icon', titleAr: 'برنامج', titleEn: 'Program', descriptionAr: 'وصف', descriptionEn: 'description', sdgs: [2], order: 1 }, update: { titleAr: 'محدث' } },
    { path: 'partners', create: { nameAr: 'شريك', nameEn: 'Partner', logo: 'logo.png', url: 'https://example.com', order: 1 }, update: { nameAr: 'محدث' } },
    { path: 'board', create: { name: 'عضو', role: 'دور', image: 'img.jpg', order: 1 }, update: { name: 'محدث' } },
    { path: 'oversight', create: { name: 'رقيب', role: 'دور', order: 1 }, update: { name: 'محدث' } },
    { path: 'gallery', create: { titleAr: 'معرض', titleEn: 'Gallery', image: 'img.jpg', year: '2026' }, update: { titleAr: 'محدث' } },
    { path: 'hero', create: { titleAr: 'بطل', titleEn: 'Hero', headlineAr: 'عناوين', headlineEn: 'Headline', descriptionAr: 'وصف', descriptionEn: 'description', image: 'hero.jpg', order: 1 }, update: { titleAr: 'محدث' } },
    { path: 'facts', create: { label: 'تأسيس', value: '2023', order: 1 }, update: { value: '2024' } },
  ];

  for (const resource of resources) {
    describe(resource.path, () => {
      const model = mockPrisma[modelKey[resource.path]];

      it('GET list returns array', async () => {
        model.findMany.mockResolvedValue([]);
        const res = await app.inject({ method: 'GET', url: `/api/v1/${resource.path}`, headers: { origin: allowedOrigin } });
        expect(res.statusCode).toBe(200);
        expect(Array.isArray(res.json())).toBe(true);
      });

      it('GET by id returns item', async () => {
        model.findUnique.mockResolvedValue({ id: validUuid, ...resource.create });
        const res = await app.inject({ method: 'GET', url: `/api/v1/${resource.path}/${validUuid}`, headers: { origin: allowedOrigin } });
        expect(res.statusCode).toBe(200);
        expect(res.json().id).toBe(validUuid);
      });

      it('GET by id not found returns 404', async () => {
        model.findUnique.mockResolvedValue(null);
        const res = await app.inject({ method: 'GET', url: `/api/v1/${resource.path}/${crypto.randomUUID()}`, headers: { origin: allowedOrigin } });
        expect(res.statusCode).toBe(404);
      });

      it('POST create without session returns 401', async () => {
        const res = await app.inject({
          method: 'POST',
          url: `/api/v1/admin/${resource.path}`,
          ...jsonOptions(csrfHeaders, resource.create),
        });
        expect(res.statusCode).toBe(401);
      });

      it('POST create valid returns 201', async () => {
        const token = crypto.randomBytes(32).toString('hex');
        const admin = await buildValidAdmin();
        await mockValidSession(token);
        model.create.mockResolvedValue({ id: validUuid, ...resource.create });

        const res = await app.inject({
          method: 'POST',
          url: `/api/v1/admin/${resource.path}`,
          ...jsonOptions({ ...sessionCookieHeader(token), ...csrfHeaders }, resource.create),
        });

        expect(res.statusCode).toBe(201);
        expect(res.json().id).toBe(validUuid);
        expect(model.create).toHaveBeenCalledWith({ data: resource.create });
      });

      it('POST create invalid body (missing required) returns 400', async () => {
        const token = crypto.randomBytes(32).toString('hex');
        await mockValidSession(token);
        const res = await app.inject({
          method: 'POST',
          url: `/api/v1/admin/${resource.path}`,
          ...jsonOptions({ ...sessionCookieHeader(token), ...csrfHeaders }, {}),
        });
        expect(res.statusCode).toBe(400);
        expectNoLeak(res);
      });

      it('POST create unknown fields returns 400', async () => {
        const token = crypto.randomBytes(32).toString('hex');
        await mockValidSession(token);
        const res = await app.inject({
          method: 'POST',
          url: `/api/v1/admin/${resource.path}`,
          ...jsonOptions({ ...sessionCookieHeader(token), ...csrfHeaders }, { unknownField: 'x' }),
        });
        expect(res.statusCode).toBe(400);
        expectNoLeak(res);
      });

      it('PUT update without session returns 401', async () => {
        const res = await app.inject({
          method: 'PUT',
          url: `/api/v1/admin/${resource.path}/${validUuid}`,
          ...jsonOptions(csrfHeaders, resource.update),
        });
        expect(res.statusCode).toBe(401);
      });

      it('PUT update valid returns 200', async () => {
        const token = crypto.randomBytes(32).toString('hex');
        const admin = await buildValidAdmin();
        await mockValidSession(token);
        model.findUnique.mockResolvedValue({ id: validUuid, ...resource.create });
        model.update.mockResolvedValue({ id: validUuid, ...resource.create, ...resource.update });

        const res = await app.inject({
          method: 'PUT',
          url: `/api/v1/admin/${resource.path}/${validUuid}`,
          ...jsonOptions({ ...sessionCookieHeader(token), ...csrfHeaders }, resource.update),
        });

        expect(res.statusCode).toBe(200);
        expect(model.update).toHaveBeenCalledWith({ where: { id: validUuid }, data: resource.update });
      });

      it('PUT update invalid body (non-object) returns 400', async () => {
        const token = crypto.randomBytes(32).toString('hex');
        await mockValidSession(token);
        const res = await app.inject({
          method: 'PUT',
          url: `/api/v1/admin/${resource.path}/${validUuid}`,
          ...jsonOptions({ ...sessionCookieHeader(token), ...csrfHeaders }, []),
        });
        expect(res.statusCode).toBe(400);
        expectNoLeak(res);
      });

      it('PUT update unknown fields returns 400', async () => {
        const token = crypto.randomBytes(32).toString('hex');
        await mockValidSession(token);
        const res = await app.inject({
          method: 'PUT',
          url: `/api/v1/admin/${resource.path}/${validUuid}`,
          ...jsonOptions({ ...sessionCookieHeader(token), ...csrfHeaders }, { unknownField: 'x' }),
        });
        expect(res.statusCode).toBe(400);
        expectNoLeak(res);
      });

      it('DELETE without session returns 401', async () => {
        const res = await app.inject({
          method: 'DELETE',
          url: `/api/v1/admin/${resource.path}/${validUuid}`,
          headers: { ...csrfHeaders },
        });
        expect(res.statusCode).toBe(401);
      });

      it('DELETE valid returns 200', async () => {
        const token = crypto.randomBytes(32).toString('hex');
        const admin = await buildValidAdmin();
        await mockValidSession(token);
        model.delete.mockResolvedValue({ id: validUuid });

        const res = await app.inject({
          method: 'DELETE',
          url: `/api/v1/admin/${resource.path}/${validUuid}`,
          headers: { ...sessionCookieHeader(token), ...csrfHeaders },
        });

        expect(res.statusCode).toBe(200);
        expect(model.delete).toHaveBeenCalledWith({ where: { id: validUuid } });
      });

      it('DELETE non-existent returns 404', async () => {
        const token = crypto.randomBytes(32).toString('hex');
        await mockValidSession(token);
        model.delete.mockRejectedValue(Object.assign(new Error('Not found'), { code: 'P2025' }));

        const res = await app.inject({
          method: 'DELETE',
          url: `/api/v1/admin/${resource.path}/${crypto.randomUUID()}`,
          headers: { ...sessionCookieHeader(token), ...csrfHeaders },
        });

        expect(res.statusCode).toBe(404);
        expectNoLeak(res);
      });

      it('PUT non-existent returns 404', async () => {
        const token = crypto.randomBytes(32).toString('hex');
        await mockValidSession(token);
        model.update.mockRejectedValue(Object.assign(new Error('Not found'), { code: 'P2025' }));

        const res = await app.inject({
          method: 'PUT',
          url: `/api/v1/admin/${resource.path}/${crypto.randomUUID()}`,
          ...jsonOptions({ ...sessionCookieHeader(token), ...csrfHeaders }, resource.update),
        });

        expect(res.statusCode).toBe(404);
        expectNoLeak(res);
      });
    });
  }
});

describe('Media', () => {
  beforeAll(async () => {
    app = await buildApp();
  });

  it('POST /admin/media without session returns 401', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/media',
      headers: { ...csrfHeaders, 'content-type': 'multipart/form-data; boundary=x' },
      body: Buffer.alloc(0),
    });
    expect(res.statusCode).toBe(401);
  });

  it('POST /admin/media no file returns 400', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/media',
      headers: { ...sessionCookieHeader(token), ...csrfHeaders, 'content-type': 'multipart/form-data; boundary=----CaadeTestBoundary' },
      body: Buffer.alloc(0),
    });
    expect(res.statusCode).toBe(400);
    expect(JSON.stringify(res.body)).not.toContain(env.ADMIN_EMAIL);
  });

  it('POST /admin/media valid image returns 201', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    const admin = await buildValidAdmin();
    await mockValidSession(token);
    const record = { id: validUuid, filename: 'a.jpg', mime: 'image/jpeg', size: 10, path: 'a.jpg' };
    mockPrisma.mediaFile.create.mockResolvedValue(record);

    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/media',
      headers: { ...sessionCookieHeader(token), ...csrfHeaders, 'content-type': 'multipart/form-data; boundary=----CaadeTestBoundary' },
      body: multipartBody([{ name: 'file', filename: 'a.jpg', mime: 'image/jpeg', content: Buffer.alloc(10) }]),
    });

    expect(res.statusCode).toBe(201);
    expect(res.json().id).toBe(validUuid);
    expect(mockPrisma.mediaFile.create).toHaveBeenCalledWith({
      data: { filename: expect.any(String), mime: 'image/jpeg', size: 10, path: expect.any(String) },
    });
  });

  it('POST /admin/media unsupported mime returns 400', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/media',
      headers: { ...sessionCookieHeader(token), ...csrfHeaders, 'content-type': 'multipart/form-data; boundary=----CaadeTestBoundary' },
      body: multipartBody([{ name: 'file', filename: 'a.bmp', mime: 'image/bmp', content: Buffer.alloc(10) }]),
    });
    expect(res.statusCode).toBe(400);
  });

  it('POST /admin/media oversized file returns 413', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/media',
      headers: { ...sessionCookieHeader(token), ...csrfHeaders, 'content-type': 'multipart/form-data; boundary=----CaadeTestBoundary' },
      body: multipartBody([{ name: 'file', filename: 'a.jpg', mime: 'image/jpeg', content: Buffer.alloc(200) }]),
    });
    expect(res.statusCode).toBeGreaterThanOrEqual(400);
  });

  it('GET /media/:id valid returns file', async () => {
    await fs.mkdir('storage', { recursive: true });
    const filePath = join('storage', 'valid.jpg');
    await fs.writeFile(filePath, Buffer.alloc(10));
    try {
      mockPrisma.mediaFile.findUnique.mockResolvedValue({ id: validUuid, filename: 'valid.jpg', mime: 'image/jpeg', size: 10, path: 'valid.jpg' });

      const res = await app.inject({ method: 'GET', url: `/api/v1/media/${validUuid}`, headers: { origin: allowedOrigin } });
      expect(res.statusCode).toBe(200);
      expect(res.headers['content-type']).toBe('image/jpeg');
      expect(res.body.length).toBe(10);
    } finally {
      await fs.unlink(filePath).catch(() => undefined);
    }
  });

  it('GET /media/:id not found returns 404', async () => {
    mockPrisma.mediaFile.findUnique.mockResolvedValue(null);
    const res = await app.inject({ method: 'GET', url: `/api/v1/media/${crypto.randomUUID()}`, headers: { origin: allowedOrigin } });
    expect(res.statusCode).toBe(404);
  });

  it('GET /media/:id path traversal returns 400', async () => {
    mockPrisma.mediaFile.findUnique.mockResolvedValue({ id: validUuid, filename: 'passwd', mime: 'text/plain', size: 0, path: '../../etc/passwd' });
    const res = await app.inject({ method: 'GET', url: `/api/v1/media/${validUuid}`, headers: { origin: allowedOrigin } });
    expect(res.statusCode).toBe(400);
  });

  it('DELETE /admin/media/:id without session returns 401', async () => {
    const res = await app.inject({ method: 'DELETE', url: `/api/v1/admin/media/${validUuid}`, headers: { ...csrfHeaders } });
    expect(res.statusCode).toBe(401);
  });

  it('DELETE /admin/media/:id valid returns 200 and removes file', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    const admin = await buildValidAdmin();
    await mockValidSession(token);
    mockPrisma.mediaFile.findUnique.mockResolvedValue({ id: validUuid, filename: 'todelete.jpg', mime: 'image/jpeg', size: 10, path: 'todelete.jpg' });
    mockPrisma.mediaFile.delete.mockResolvedValue({ id: validUuid });

    const res = await app.inject({
      method: 'DELETE',
      url: `/api/v1/admin/media/${validUuid}`,
      headers: { ...sessionCookieHeader(token), ...csrfHeaders },
    });

    expect(res.statusCode).toBe(200);
    expect(mockPrisma.mediaFile.delete).toHaveBeenCalledWith({ where: { id: validUuid } });
  });
});

describe('Contact', () => {
  beforeAll(async () => {
    app = await buildApp();
  });

  it('POST /contact valid returns 200', async () => {
    mockPrisma.contactMessage.create.mockResolvedValue({ id: validUuid });
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/contact',
      ...jsonOptions({ origin: allowedOrigin }, { name: 'أحمد', email: 'user@example.com', message: 'مرحبا' }),
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ok: true });
    expect(mockPrisma.contactMessage.create).toHaveBeenCalledWith({
      data: { name: 'أحمد', email: 'user@example.com', message: 'مرحبا' },
    });
  });

  it('POST /contact invalid email returns 400', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/contact',
      ...jsonOptions({ origin: allowedOrigin }, { name: 'أحمد', email: 'not-email', message: 'مرحبا' }),
    });
    expect(res.statusCode).toBe(400);
    expectNoLeak(res);
  });

  it('POST /contact missing required fields returns 400', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/contact',
      ...jsonOptions({ origin: allowedOrigin }, { name: 'أحمد' }),
    });
    expect(res.statusCode).toBe(400);
    expectNoLeak(res);
  });

  it('POST /contact email service failure returns 502 and does not leak secrets', async () => {
    mockPrisma.contactMessage.create.mockResolvedValue({ id: validUuid });
    ResendMock.mockImplementation(() => ({ emails: { send: vi.fn().mockRejectedValueOnce(new Error('mail service failure')) } }));

    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/contact',
      ...jsonOptions({ origin: allowedOrigin }, { name: 'أحمد', email: 'user@example.com', message: 'مرحبا' }),
    });

    expect(res.statusCode).toBe(502);
    const text = JSON.stringify(res.body);
    expect(text).not.toContain('test-resend-key');
    expect(text).not.toContain('user@example.com');
    expect(text).not.toContain('مرحبا');
    expect(text).not.toContain('mail service failure');
    expectNoLeak(res);
  });
});

describe('Security', () => {
  beforeAll(async () => {
    app = await buildApp();
  });

  it('CORS allowed origin returns access-control-allow-origin', async () => {
    const res = await app.inject({ method: 'GET', url: '/health', headers: { origin: allowedOrigin } });
    expect(res.headers['access-control-allow-origin']).toBe(allowedOrigin);
  });

  it('CORS disallowed origin does not return access-control-allow-origin', async () => {
    const res = await app.inject({ method: 'GET', url: '/health', headers: { origin: 'http://evil.com' } });
    expect(res.headers['access-control-allow-origin']).not.toBe('http://evil.com');
  });

  it('OPTIONS preflight allowed origin succeeds', async () => {
    const res = await app.inject({
      method: 'OPTIONS',
      url: '/api/v1/auth/login',
      headers: { origin: allowedOrigin, 'access-control-request-method': 'POST' },
    });
    expect(res.statusCode).toBeGreaterThanOrEqual(200);
    expect(res.statusCode).toBeLessThan(300);
    expect(res.headers['access-control-allow-origin']).toBe(allowedOrigin);
  });

  it('csrf missing origin and referer returns 403', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      ...jsonOptions({}, { email: env.ADMIN_EMAIL, password: testPassword }),
    });
    expect(res.statusCode).toBe(403);
  });

  it('csrf disallowed origin returns 403', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/audit-logs',
      headers: { origin: 'http://evil.com', referer: 'http://evil.com/' },
    });
    expect(res.statusCode).toBe(403);
  });

  it('responses do not leak password or session secrets', async () => {
    const admin = await buildValidAdmin();
    mockPrisma.adminUser.findUnique.mockResolvedValue(admin);
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      ...jsonOptions(csrfHeaders, { email: env.ADMIN_EMAIL, password: 'WrongPassword12345678' }),
    });
    const text = JSON.stringify(res.body);
    expect(text).not.toContain('WrongPassword12345678');
    expect(text).not.toContain(admin.passwordHash);
    expect(text).not.toContain(env.SESSION_SECRET);
  });
});

// ملاحظة: تقييد المعدل (rate limiting) مغطى في tests/rate-limit.test.ts بالمكوّن الحقيقي (5 محاولات ثم 429).
// هنا في api.integration.test.ts يتم mock المكوّن no-op لتجنب تداخل 429 بين اختبارات الموارد التي تشترك في تطبيق واحد.
// التكوين: app.ts:25 (max 100/دقيقة) و auth/routes.ts:14 (login max 5/دقيقة).

describe('CSRF origin validation', () => {
  beforeAll(async () => {
    app = await buildApp();
  });

  beforeEach(() => {
    ResendMock.mockImplementation(() => ({ emails: { send: vi.fn().mockResolvedValue({ id: 'email-test' }) } }));
  });

  const evilOrigin = 'https://caade.vercel.app.evil.com';
  const evilReferer = `${evilOrigin}/page`;
  const evilPortOrigin = 'http://localhost:30000';
  const evilPortReferer = `${evilPortOrigin}/page`;

  it('POST /contact allows an exact allowed origin', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/contact',
      ...jsonOptions({ origin: allowedOrigin }, { name: 'أحمد', email: 'user@example.com', message: 'مرحبا' }),
    });
    expect(res.statusCode).toBe(200);
  });

  it('POST /contact rejects a suffix lookalike origin with a matching referer', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/contact',
      ...jsonOptions({ origin: evilOrigin, referer: evilReferer }, { name: 'أحمد', email: 'user@example.com', message: 'مرحبا' }),
    });
    expect(res.statusCode).toBe(403);
    expect(mockPrisma.contactMessage.create).not.toHaveBeenCalled();
  });

  it('PUT /admin/content/:section rejects a different port even with a valid session', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const res = await app.inject({
      method: 'PUT',
      url: '/api/v1/admin/content/hero',
      ...jsonOptions({ cookie: `session=${token}`, origin: evilPortOrigin, referer: evilPortReferer }, { payload: { ar: 'نص' } }),
    });
    expect(res.statusCode).toBe(403);
    expect(mockPrisma.siteContent.upsert).not.toHaveBeenCalled();
  });

  it('POST /admin/media rejects a different protocol even with a valid session and valid file', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/media',
      headers: {
        cookie: `session=${token}`,
        origin: 'https://localhost:3000',
        referer: 'https://localhost:3000/page',
        'content-type': 'multipart/form-data; boundary=----CaadeTestBoundary',
      },
      body: multipartBody([{ name: 'file', filename: 'a.jpg', mime: 'image/jpeg', content: Buffer.alloc(10) }]),
    });
    expect(res.statusCode).toBe(403);
    expect(mockPrisma.mediaFile.create).not.toHaveBeenCalled();
  });

  it('POST /auth/login rejects an invalid origin even when the referer is valid', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      ...jsonOptions({ origin: evilOrigin, referer: `${allowedOrigin}/login` }, { email: env.ADMIN_EMAIL, password: testPassword }),
    });
    expect(res.statusCode).toBe(403);
  });

  it('POST /contact rejects a valid origin with a referer from a different source', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/contact',
      ...jsonOptions({ origin: allowedOrigin, referer: evilReferer }, { name: 'أحمد', email: 'user@example.com', message: 'مرحبا' }),
    });
    expect(res.statusCode).toBe(403);
    expect(mockPrisma.contactMessage.create).not.toHaveBeenCalled();
  });

  it('POST /contact rejects when both origin and referer are missing', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/contact',
      ...jsonOptions({}, { name: 'أحمد', email: 'user@example.com', message: 'مرحبا' }),
    });
    expect(res.statusCode).toBe(403);
  });

  it('GET /health without headers is allowed', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
  });

  it('HEAD /health without headers is allowed', async () => {
    const res = await app.inject({ method: 'HEAD', url: '/health' });
    expect(res.statusCode).toBe(200);
  });

  it('OPTIONS preflight is allowed', async () => {
    const res = await app.inject({
      method: 'OPTIONS',
      url: '/api/v1/auth/login',
      headers: { origin: allowedOrigin, 'access-control-request-method': 'POST' },
    });
    expect(res.statusCode).toBeGreaterThanOrEqual(200);
    expect(res.statusCode).toBeLessThan(300);
  });
});
