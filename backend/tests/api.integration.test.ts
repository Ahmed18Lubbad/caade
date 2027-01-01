import { describe, it, expect, vi, beforeEach, afterEach, afterAll, beforeAll } from 'vitest';
import crypto from 'node:crypto';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import argon2 from 'argon2';

vi.mock('../src/config/env.js', () => ({
  env: {
    DATABASE_URL: 'postgresql://localhost:5432/caade_test',
    SESSION_SECRET: 'test-secret-01234567890123456789012345678901',
    ADMIN_EMAIL: 'admin@example.com',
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
      $transaction: vi.fn(),
    },
  };
});

vi.mock('@fastify/rate-limit', () => ({ default: async () => {} }));

import { buildApp } from '../src/app.js';
import { prisma } from '../src/database/prisma.js';
import { env } from '../src/config/env.js';

const mockPrisma = prisma as unknown as Record<string, Record<string, ReturnType<typeof vi.fn>>>;
const txTransaction = (mockPrisma as any).$transaction as vi.fn;

type TransactionFailure = 'update' | 'revoke' | 'audit';

function installDefaultTransaction(): void {
  txTransaction.mockReset();
  txTransaction.mockImplementation(async (fn: (tx: any) => Promise<unknown>) => fn(mockPrisma));
}

function installRollbackTransaction(failure?: TransactionFailure) {
  const calls = { update: 0, revoke: 0, audit: 0 };
  txTransaction.mockReset();
  txTransaction.mockImplementation(async (fn: (tx: any) => Promise<unknown>) => {
    const ops: Array<() => Promise<unknown>> = [];
    const tx = {
      adminUser: {
        update: vi.fn(async (args: any) => {
          calls.update += 1;
          if (failure === 'update') throw new Error('password update failed');
          ops.push(() => mockPrisma.adminUser.update(args));
          return { id: 'admin-1', passwordHash: 'staged-hash' };
        }),
      },
      adminSession: {
        updateMany: vi.fn(async (args: any) => {
          calls.revoke += 1;
          if (failure === 'revoke') throw new Error('session revocation failed');
          ops.push(() => mockPrisma.adminSession.updateMany(args));
          return { count: 2 };
        }),
      },
      auditLog: {
        create: vi.fn(async (args: any) => {
          calls.audit += 1;
          if (failure === 'audit') throw new Error('audit insert failed');
          ops.push(() => mockPrisma.auditLog.create(args));
          return { id: 'audit-1' };
        }),
      },
    };
    try {
      const result = await fn(tx);
      for (const op of ops) await op();
      return result;
    } catch (error) {
      // Rollback: staged writes are discarded and the mocked Prisma state stays unchanged.
      throw error;
    }
  });
  return calls;
}

type MediaTransactionFailure = 'delete' | 'audit';

function installMediaRollbackTransaction(failure?: MediaTransactionFailure) {
  const calls = { delete: 0, audit: 0 };
  txTransaction.mockReset();
  txTransaction.mockImplementation(async (fn: (tx: any) => Promise<unknown>) => {
    const ops: Array<() => Promise<unknown>> = [];
    const tx = {
      mediaFile: {
        delete: vi.fn(async (args: any) => {
          calls.delete += 1;
          if (failure === 'delete') throw new Error('media delete failed');
          ops.push(() => mockPrisma.mediaFile.delete(args));
          return { id: validUuid };
        }),
      },
      auditLog: {
        create: vi.fn(async (args: any) => {
          calls.audit += 1;
          if (failure === 'audit') throw new Error('audit insert failed');
          ops.push(() => mockPrisma.auditLog.create(args));
          return { id: 'audit-1' };
        }),
      },
    };
    try {
      const result = await fn(tx);
      for (const op of ops) await op();
      return result;
    } catch (error) {
      throw error;
    }
  });
  return calls;
}

async function quarantineEntries(): Promise<string[]> {
  try {
    return await fs.readdir(join('storage', '.quarantine'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

async function changePasswordRequest(token: string, currentPassword: string, newPassword: string) {
  return app.inject({
    method: 'POST',
    url: '/api/v1/auth/change-password',
    ...jsonOptions({ ...sessionCookieHeader(token), ...csrfHeaders }, { currentPassword, newPassword }),
  });
}

let app: Awaited<ReturnType<typeof buildApp>>;

const allowedOrigin = 'http://localhost:3000';
const csrfHeaders = { origin: allowedOrigin, referer: `${allowedOrigin}/` };
const testPassword = 'TestPassword12345678';
const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const jpgBase64 = '/9j/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAAEAAQDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAj/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABwn/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdAAYqm//Z';
const validWebpPath = fileURLToPath(new URL('../../public/media/site/responsive__33d1dl4y0grkc-400.webp', import.meta.url));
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
  installDefaultTransaction();
  mockPrisma.auditLog.create.mockResolvedValue({ id: 'audit-1' });
});

afterEach(() => {
  resetPrismaMocks();
  installDefaultTransaction();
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

  it('change-password rejects a new password shorter than 12 characters with 400 and writes nothing', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const res = await changePasswordRequest(token, testPassword, 'Short12345');
    expect(res.statusCode).toBe(400);
    expect(res.json().issues.some((issue: { path: string }) => issue.path === 'newPassword')).toBe(true);
    expect(mockPrisma.adminUser.update).not.toHaveBeenCalled();
    expect(mockPrisma.adminSession.updateMany).not.toHaveBeenCalled();
    expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('change-password rejects a new password equal to the current password with 400 and writes nothing', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const res = await changePasswordRequest(token, testPassword, testPassword);
    expect(res.statusCode).toBe(400);
    expect(res.json().issues.some((issue: { path: string }) => issue.path === 'newPassword')).toBe(true);
    expect(mockPrisma.adminUser.update).not.toHaveBeenCalled();
    expect(mockPrisma.adminSession.updateMany).not.toHaveBeenCalled();
    expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('change-password with wrong current password returns 401 and changes nothing', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const res = await changePasswordRequest(token, 'WrongPassword12345678', 'NewPassword12345678');
    expect(res.statusCode).toBe(401);
    expect(res.json()).toEqual({ error: 'Invalid credentials' });
    expect(mockPrisma.adminUser.update).not.toHaveBeenCalled();
    expect(mockPrisma.adminSession.updateMany).not.toHaveBeenCalled();
    expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('change-password with valid credentials updates the password, revokes all sessions, and audits', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    const admin = await buildValidAdmin();
    await mockValidSession(token);
    mockPrisma.adminSession.updateMany.mockResolvedValue({ count: 2 });

    const res = await changePasswordRequest(token, testPassword, 'NewPassword12345678');

    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ ok: true });
    expect(mockPrisma.adminUser.update).toHaveBeenCalledWith({
      where: { id: admin.id },
      data: { passwordHash: expect.any(String) },
    });
    expect(mockPrisma.adminSession.updateMany).toHaveBeenCalledWith({
      where: { adminId: admin.id },
      data: { revokedAt: expect.any(Date) },
    });
    expect(mockPrisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        adminId: admin.id,
        action: 'change_password',
        entity: 'admin',
        entityId: admin.id,
      }),
    });
    const newHash = mockPrisma.adminUser.update.mock.calls[0][0].data.passwordHash;
    expect(newHash).not.toBe(admin.passwordHash);
    const setCookie = res.headers['set-cookie'];
    const cookieHeader = Array.isArray(setCookie) ? setCookie.join('; ') : setCookie;
    expect(cookieHeader).toMatch(/session=;/);
    expect(cookieHeader).toMatch(/Expires=Thu, 01 Jan 1970|Max-Age=0/);
    expect(JSON.stringify(res.body)).not.toContain('NewPassword12345678');
    expect(JSON.stringify(res.body)).not.toContain(newHash);
  });

  it('change-password clears the current session cookie and revokes the current session', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const res = await changePasswordRequest(token, testPassword, 'NewPassword12345678');
    expect(res.statusCode).toBe(200);
    expect(mockPrisma.adminSession.updateMany).toHaveBeenCalledWith({
      where: { adminId: 'admin-1' },
      data: { revokedAt: expect.any(Date) },
    });
    const setCookie = res.headers['set-cookie'];
    const cookieHeader = Array.isArray(setCookie) ? setCookie.join('; ') : setCookie;
    expect(cookieHeader).toMatch(/session=;/);
    expect(cookieHeader).toMatch(/Expires=Thu, 01 Jan 1970|Max-Age=0/);
  });

  it('change-password revokes every session for the admin by adminId, not just the current token', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const res = await changePasswordRequest(token, testPassword, 'NewPassword12345678');
    expect(res.statusCode).toBe(200);
    const revokeArgs = mockPrisma.adminSession.updateMany.mock.calls[0][0];
    expect(revokeArgs.where).toEqual({ adminId: 'admin-1' });
    expect(revokeArgs.where).not.toHaveProperty('tokenHash');
    expect(revokeArgs.data.revokedAt).toBeInstanceOf(Date);
  });

  it('login succeeds with the new password after a password change', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    const admin = await buildValidAdmin();
    await mockValidSession(token);
    mockPrisma.adminSession.updateMany.mockResolvedValue({ count: 1 });
    const changeRes = await changePasswordRequest(token, testPassword, 'NewPassword12345678');
    expect(changeRes.statusCode).toBe(200);
    const newHash = mockPrisma.adminUser.update.mock.calls[0][0].data.passwordHash;
    mockPrisma.adminUser.findUnique.mockResolvedValue({ id: admin.id, email: env.ADMIN_EMAIL, passwordHash: newHash });
    mockPrisma.adminSession.create.mockResolvedValue({ id: 'session-new' });

    const loginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      ...jsonOptions(csrfHeaders, { email: env.ADMIN_EMAIL, password: 'NewPassword12345678' }),
    });

    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.headers['set-cookie']).toMatch(/session=/);
    expect(mockPrisma.adminSession.create).toHaveBeenCalled();
  });

  it('login fails with the old password after a password change', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    const admin = await buildValidAdmin();
    await mockValidSession(token);
    mockPrisma.adminSession.updateMany.mockResolvedValue({ count: 1 });
    const changeRes = await changePasswordRequest(token, testPassword, 'NewPassword12345678');
    expect(changeRes.statusCode).toBe(200);
    const newHash = mockPrisma.adminUser.update.mock.calls[0][0].data.passwordHash;
    mockPrisma.adminUser.findUnique.mockResolvedValue({ id: admin.id, email: env.ADMIN_EMAIL, passwordHash: newHash });
    mockPrisma.adminSession.create.mockResolvedValue({ id: 'session-new' });

    const loginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      ...jsonOptions(csrfHeaders, { email: env.ADMIN_EMAIL, password: testPassword }),
    });

    expect(loginRes.statusCode).toBe(401);
    expect(mockPrisma.adminSession.create).not.toHaveBeenCalled();
  });

  it('change-password update failure revokes no sessions and writes no audit', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const calls = installRollbackTransaction('update');
    const res = await changePasswordRequest(token, testPassword, 'NewPassword12345678');
    expect(res.statusCode).toBe(500);
    expect(calls).toEqual({ update: 1, revoke: 0, audit: 0 });
    expect(mockPrisma.adminUser.update).not.toHaveBeenCalled();
    expect(mockPrisma.adminSession.updateMany).not.toHaveBeenCalled();
    expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('change-password audit failure rolls back the password update and session revocation', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const calls = installRollbackTransaction('audit');
    const res = await changePasswordRequest(token, testPassword, 'NewPassword12345678');
    expect(res.statusCode).toBe(500);
    expect(calls).toEqual({ update: 1, revoke: 1, audit: 1 });
    expect(mockPrisma.adminUser.update).not.toHaveBeenCalled();
    expect(mockPrisma.adminSession.updateMany).not.toHaveBeenCalled();
    expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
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

async function uploadMedia(token: string, filename: string, mime: string, content: Buffer) {
  return app.inject({
    method: 'POST',
    url: '/api/v1/admin/media',
    headers: { ...sessionCookieHeader(token), ...csrfHeaders, 'content-type': 'multipart/form-data; boundary=----CaadeTestBoundary' },
    body: multipartBody([{ name: 'file', filename, mime, content }]),
  });
}

function mockMediaCreate(): void {
  mockPrisma.mediaFile.create.mockImplementation(async (args: any) => ({ id: validUuid, ...args.data }));
}

async function withUploadLimit<T>(limit: number, fn: () => Promise<T>): Promise<T> {
  const original = env.MAX_UPLOAD_BYTES;
  env.MAX_UPLOAD_BYTES = limit;
  try {
    return await fn();
  } finally {
    env.MAX_UPLOAD_BYTES = original;
  }
}

async function writeStorageFile(relativePath: string, content: Buffer | string): Promise<string> {
  const filePath = join('storage', relativePath);
  await fs.mkdir(dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content);
  return filePath;
}

async function removeStorageFile(relativePath: string): Promise<void> {
  await fs.rm(join('storage', relativePath), { force: true });
}

function mediaRecord(path: string, overrides: Record<string, unknown> = {}) {
  return { id: validUuid, filename: basename(path), mime: 'image/jpeg', size: 10, path, ...overrides };
}

async function createOutsideFixture(): Promise<{ dir: string; file: string; content: string }> {
  const dir = await fs.mkdtemp(join(tmpdir(), 'caade-media-outside-'));
  const content = 'SECRET_OUTSIDE_STORAGE_CONTENT';
  const file = join(dir, 'secret.txt');
  await fs.writeFile(file, content);
  return { dir, file, content };
}

function corruptPngCrc(input: Buffer): Buffer {
  const out = Buffer.from(input);
  let offset = 8;
  while (offset + 12 <= out.length) {
    const length = out.readUInt32BE(offset);
    const type = out.subarray(offset + 4, offset + 8).toString('latin1');
    const dataEnd = offset + 8 + length;
    if (type === 'IDAT') {
      out[dataEnd + 3] ^= 0xff;
      break;
    }
    offset = dataEnd + 4;
  }
  return out;
}

async function createDirectoryLink(target: string, linkPath: string): Promise<void> {
  await fs.mkdir(dirname(linkPath), { recursive: true });
  await fs.symlink(resolve(target), linkPath, process.platform === 'win32' ? 'junction' : 'dir');
}

async function removeDirectoryLink(linkPath: string): Promise<void> {
  try {
    await fs.unlink(linkPath);
  } catch {
    await fs.rm(linkPath, { force: true }).catch(() => undefined);
  }
}

describe('Media', () => {
  const originalMaxUploadBytes = env.MAX_UPLOAD_BYTES;

  beforeAll(async () => {
    env.MAX_UPLOAD_BYTES = 100000;
    app = await buildApp();
  });

  afterAll(() => {
    env.MAX_UPLOAD_BYTES = originalMaxUploadBytes;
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

  it('POST /admin/media valid PNG returns 201 and stores the detected type', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    mockMediaCreate();
    const content = Buffer.from(pngBase64, 'base64');

    const res = await uploadMedia(token, 'pixel.png', 'image/png', content);

    expect(res.statusCode).toBe(201);
    const created = res.json();
    const stored = await fs.readFile(join('storage', created.filename));
    expect(created).toMatchObject({ id: validUuid, mime: 'image/png' });
    expect(created.size).toBe(stored.length);
    expect(created.filename).toMatch(/\.png$/);
    expect(mockPrisma.mediaFile.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ mime: 'image/png', size: stored.length, filename: expect.stringMatching(/\.png$/) }),
    });
  });

  it('POST /admin/media accepts a valid JPEG and stores the detected type', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    mockMediaCreate();
    const content = Buffer.from(jpgBase64, 'base64');

    await withUploadLimit(100000, async () => {
      const res = await uploadMedia(token, 'photo.jpg', 'image/jpeg', content);
      expect(res.statusCode).toBe(201);
      const created = res.json();
      const stored = await fs.readFile(join('storage', created.filename));
      expect(created).toMatchObject({ id: validUuid, mime: 'image/jpeg' });
      expect(created.size).toBe(stored.length);
      expect(created.filename).toMatch(/\.jpg$/);
    });
  });

  it('POST /admin/media accepts a valid WebP and stores the detected type', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    mockMediaCreate();
    const content = await fs.readFile(validWebpPath);

    await withUploadLimit(100000, async () => {
      const res = await uploadMedia(token, 'site.webp', 'image/webp', content);
      expect(res.statusCode).toBe(201);
      const created = res.json();
      const stored = await fs.readFile(join('storage', created.filename));
      expect(created).toMatchObject({ id: validUuid, mime: 'image/webp' });
      expect(created.size).toBe(stored.length);
      expect(created.filename).toMatch(/\.webp$/);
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

  it('POST /admin/media rejects SVG even with a fake MIME and extension', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', 'utf8');

    const fake = await uploadMedia(token, 'fake.png', 'image/png', svg);
    const declared = await uploadMedia(token, 'real.svg', 'image/svg+xml', svg);

    expect(fake.statusCode).toBe(400);
    expect(declared.statusCode).toBe(400);
    expect(mockPrisma.mediaFile.create).not.toHaveBeenCalled();
  });

  it('POST /admin/media rejects HTML disguised as an image', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const html = Buffer.from('<!DOCTYPE html><html><body><script>alert(1)</script></body></html>', 'utf8');

    const res = await uploadMedia(token, 'fake.png', 'image/png', html);

    expect(res.statusCode).toBe(400);
    expect(mockPrisma.mediaFile.create).not.toHaveBeenCalled();
  });

  it('POST /admin/media rejects an image whose declared MIME or extension contradicts its content', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const content = Buffer.from(pngBase64, 'base64');

    const res = await uploadMedia(token, 'fake.jpg', 'image/jpeg', content);

    expect(res.statusCode).toBe(400);
    expect(mockPrisma.mediaFile.create).not.toHaveBeenCalled();
  });

  it('POST /admin/media rejects a file with an unknown or corrupt signature', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const res = await uploadMedia(token, 'broken.png', 'image/png', Buffer.from('not an image', 'utf8'));

    expect(res.statusCode).toBe(400);
    expect(mockPrisma.mediaFile.create).not.toHaveBeenCalled();
  });

  it('POST /admin/media rejects a truncated JPEG', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const content = Buffer.from(jpgBase64, 'base64').subarray(0, -2);

    await withUploadLimit(100000, async () => {
      const res = await uploadMedia(token, 'truncated.jpg', 'image/jpeg', content);
      expect(res.statusCode).toBe(400);
      expect(mockPrisma.mediaFile.create).not.toHaveBeenCalled();
    });
  });

  it('POST /admin/media rejects an image with a corrupt chunk CRC', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const content = corruptPngCrc(Buffer.from(pngBase64, 'base64'));

    await withUploadLimit(100000, async () => {
      const res = await uploadMedia(token, 'bad-crc.png', 'image/png', content);
      expect(res.statusCode).toBe(400);
      expect(mockPrisma.mediaFile.create).not.toHaveBeenCalled();
    });
  });

  it('POST /admin/media rejects a truncated PNG', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const content = Buffer.from(pngBase64, 'base64').subarray(0, -20);

    await withUploadLimit(100000, async () => {
      const res = await uploadMedia(token, 'truncated.png', 'image/png', content);
      expect(res.statusCode).toBe(400);
      expect(mockPrisma.mediaFile.create).not.toHaveBeenCalled();
    });
  });

  it('POST /admin/media rejects a truncated WebP', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const content = (await fs.readFile(validWebpPath)).subarray(0, -20);

    await withUploadLimit(100000, async () => {
      const res = await uploadMedia(token, 'truncated.webp', 'image/webp', content);
      expect(res.statusCode).toBe(400);
      expect(mockPrisma.mediaFile.create).not.toHaveBeenCalled();
    });
  });

  it('POST /admin/media oversized file returns 413', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    await withUploadLimit(100, async () => {
      const res = await uploadMedia(token, 'big.jpg', 'image/jpeg', Buffer.from(jpgBase64, 'base64').subarray(0, 200));
      expect(res.statusCode).toBe(413);
      expect(mockPrisma.mediaFile.create).not.toHaveBeenCalled();
    });
  });

  it('GET /media/:id valid returns file with safe headers', async () => {
    await fs.mkdir('storage', { recursive: true });
    const filePath = join('storage', 'valid.jpg');
    const content = Buffer.from(jpgBase64, 'base64');
    await fs.writeFile(filePath, content);
    try {
      mockPrisma.mediaFile.findUnique.mockResolvedValue({ id: validUuid, filename: 'valid.jpg', mime: 'image/jpeg', size: content.length, path: 'valid.jpg' });

      const res = await app.inject({ method: 'GET', url: `/api/v1/media/${validUuid}`, headers: { origin: allowedOrigin } });
      expect(res.statusCode).toBe(200);
      expect(res.headers['content-type']).toBe('image/jpeg');
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['content-disposition']).toMatch(/^inline/);
      expect(Buffer.from((res as any).rawPayload)).toEqual(content);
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

  it('GET /media/:id serves a legacy SVG as an attachment instead of active SVG', async () => {
    await fs.mkdir('storage', { recursive: true });
    const filePath = join('storage', 'legacy-f4.svg');
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', 'utf8');
    await fs.writeFile(filePath, svg);
    try {
      mockPrisma.mediaFile.findUnique.mockResolvedValue({ id: validUuid, filename: 'legacy-f4.svg', mime: 'image/svg+xml', size: svg.length, path: 'legacy-f4.svg' });

      const res = await app.inject({ method: 'GET', url: `/api/v1/media/${validUuid}`, headers: { origin: allowedOrigin } });

      expect(res.statusCode).toBe(200);
      expect(res.headers['content-type']).toBe('application/octet-stream');
      expect(res.headers['content-disposition']).toMatch(/^attachment/);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(Buffer.from((res as any).rawPayload)).toEqual(svg);
    } finally {
      await fs.unlink(filePath).catch(() => undefined);
    }
  });

  it('DELETE /admin/media/:id without session returns 401', async () => {
    const res = await app.inject({ method: 'DELETE', url: `/api/v1/admin/media/${validUuid}`, headers: { ...csrfHeaders } });
    expect(res.statusCode).toBe(401);
  });

  it('DELETE /admin/media/:id valid returns 200 and removes file', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    const admin = await buildValidAdmin();
    await mockValidSession(token);
    const content = Buffer.from(jpgBase64, 'base64');
    const filePath = await writeStorageFile('todelete.jpg', content);
    mockPrisma.mediaFile.findUnique.mockResolvedValue({ id: validUuid, filename: 'todelete.jpg', mime: 'image/jpeg', size: content.length, path: 'todelete.jpg' });
    mockPrisma.mediaFile.delete.mockResolvedValue({ id: validUuid });

    try {
      const res = await app.inject({
        method: 'DELETE',
        url: `/api/v1/admin/media/${validUuid}`,
        headers: { ...sessionCookieHeader(token), ...csrfHeaders },
      });

      expect(res.statusCode).toBe(200);
      expect(res.json()).toEqual({ ok: true });
      expect(txTransaction).toHaveBeenCalledTimes(1);
      expect(mockPrisma.mediaFile.delete).toHaveBeenCalledWith({ where: { id: validUuid } });
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          adminId: admin.id,
          action: 'delete',
          entity: 'media',
          entityId: validUuid,
          ip: expect.any(String),
        }),
      });
      await expect(fs.access(filePath)).rejects.toMatchObject({ code: 'ENOENT' });
      expect(await quarantineEntries()).toEqual([]);
    } finally {
      await removeStorageFile('todelete.jpg');
      await fs.rm(join('storage', '.quarantine'), { recursive: true, force: true });
    }
  });

  it('GET /media/:id rejects a relative path outside storage', async () => {
    const outside = await createOutsideFixture();
    try {
      mockPrisma.mediaFile.findUnique.mockResolvedValue(mediaRecord(relative('storage', outside.file)));
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/media/${validUuid}`,
        headers: { origin: allowedOrigin },
      });
      expect(res.statusCode).toBe(400);
      expect(res.body).not.toContain(outside.content);
      expect(await fs.readFile(outside.file, 'utf8')).toBe(outside.content);
    } finally {
      await fs.rm(outside.dir, { recursive: true, force: true });
    }
  });

  it('GET /media/:id rejects an absolute path outside storage', async () => {
    const outside = await createOutsideFixture();
    try {
      mockPrisma.mediaFile.findUnique.mockResolvedValue(mediaRecord(outside.file));
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/media/${validUuid}`,
        headers: { origin: allowedOrigin },
      });
      expect(res.statusCode).toBe(400);
      expect(res.body).not.toContain(outside.content);
      expect(await fs.readFile(outside.file, 'utf8')).toBe(outside.content);
    } finally {
      await fs.rm(outside.dir, { recursive: true, force: true });
    }
  });

  it.skipIf(process.platform !== 'win32')('GET /media/:id rejects backslash traversal', async () => {
    mockPrisma.mediaFile.findUnique.mockResolvedValue(mediaRecord('..\\..\\Windows\\win.ini'));
    const res = await app.inject({
      method: 'GET',
      url: `/api/v1/media/${validUuid}`,
      headers: { origin: allowedOrigin },
    });
    expect(res.statusCode).toBe(400);
  });

  it('GET /media/:id rejects a symlink/junction pointing outside storage', async () => {
    const outside = await createOutsideFixture();
    const linkName = `outside-get-link-${crypto.randomUUID()}`;
    const linkPath = join('storage', linkName);
    await createDirectoryLink(outside.dir, linkPath);
    try {
      mockPrisma.mediaFile.findUnique.mockResolvedValue(mediaRecord(join(linkName, 'secret.txt')));
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/media/${validUuid}`,
        headers: { origin: allowedOrigin },
      });
      expect(res.statusCode).toBe(400);
      expect(res.body).not.toContain(outside.content);
      expect(await fs.readFile(outside.file, 'utf8')).toBe(outside.content);
    } finally {
      await removeDirectoryLink(linkPath);
      await fs.rm(outside.dir, { recursive: true, force: true });
    }
  });

  it('GET /media/:id allows a symlink/junction inside storage', async () => {
    const content = Buffer.from(jpgBase64, 'base64');
    const targetDir = join('storage', `inside-target-${crypto.randomUUID()}`);
    await fs.mkdir(targetDir, { recursive: true });
    const targetFile = join(targetDir, 'real.jpg');
    await fs.writeFile(targetFile, content);
    const linkName = `inside-link-${crypto.randomUUID()}`;
    const linkPath = join('storage', linkName);
    await createDirectoryLink(targetDir, linkPath);
    try {
      mockPrisma.mediaFile.findUnique.mockResolvedValue(mediaRecord(join(linkName, 'real.jpg')));
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/media/${validUuid}`,
        headers: { origin: allowedOrigin },
      });
      expect(res.statusCode).toBe(200);
      expect(res.headers['content-type']).toBe('image/jpeg');
      expect(Buffer.from((res as any).rawPayload)).toEqual(content);
    } finally {
      await removeDirectoryLink(linkPath);
      await fs.rm(targetDir, { recursive: true, force: true });
    }
  });

  it('GET /media/:id missing file returns 404', async () => {
    mockPrisma.mediaFile.findUnique.mockResolvedValue(mediaRecord('missing-file.jpg'));
    const res = await app.inject({
      method: 'GET',
      url: `/api/v1/media/${validUuid}`,
      headers: { origin: allowedOrigin },
    });
    expect(res.statusCode).toBe(404);
  });

  it('DELETE /admin/media/:id missing file returns 404 and keeps DB record', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    mockPrisma.mediaFile.findUnique.mockResolvedValue(mediaRecord('missing-delete.jpg'));
    mockPrisma.mediaFile.delete.mockResolvedValue({ id: validUuid });

    const res = await app.inject({
      method: 'DELETE',
      url: `/api/v1/admin/media/${validUuid}`,
      headers: { ...sessionCookieHeader(token), ...csrfHeaders },
    });

    expect(res.statusCode).toBe(404);
    expect(mockPrisma.mediaFile.delete).not.toHaveBeenCalled();
    expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('DELETE quarantine rename failure returns 500 and keeps file and DB record', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const content = Buffer.from(jpgBase64, 'base64');
    const filePath = await writeStorageFile('rename-failure.jpg', content);
    mockPrisma.mediaFile.findUnique.mockResolvedValue(mediaRecord('rename-failure.jpg', { size: content.length }));
    mockPrisma.mediaFile.delete.mockResolvedValue({ id: validUuid });
    const renameSpy = vi.spyOn(fs, 'rename').mockRejectedValue(new Error('rename failed'));

    try {
      const res = await app.inject({
        method: 'DELETE',
        url: `/api/v1/admin/media/${validUuid}`,
        headers: { ...sessionCookieHeader(token), ...csrfHeaders },
      });

      expect(res.statusCode).toBe(500);
      expect(mockPrisma.mediaFile.delete).not.toHaveBeenCalled();
      expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
      await expect(fs.access(filePath)).resolves.toBeUndefined();
      expect(await quarantineEntries()).toEqual([]);
    } finally {
      renameSpy.mockRestore();
      await removeStorageFile('rename-failure.jpg');
      await fs.rm(join('storage', '.quarantine'), { recursive: true, force: true });
    }
  });

  it('DELETE /admin/media/:id rejects a relative path outside storage', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const outside = await createOutsideFixture();
    try {
      mockPrisma.mediaFile.findUnique.mockResolvedValue(mediaRecord(relative('storage', outside.file)));
      mockPrisma.mediaFile.delete.mockResolvedValue({ id: validUuid });
      const res = await app.inject({
        method: 'DELETE',
        url: `/api/v1/admin/media/${validUuid}`,
        headers: { ...sessionCookieHeader(token), ...csrfHeaders },
      });
      expect(res.statusCode).toBe(400);
      expect(mockPrisma.mediaFile.delete).not.toHaveBeenCalled();
      expect(await fs.readFile(outside.file, 'utf8')).toBe(outside.content);
    } finally {
      await fs.rm(outside.dir, { recursive: true, force: true });
    }
  });

  it('DELETE /admin/media/:id rejects an absolute path outside storage', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const outside = await createOutsideFixture();
    try {
      mockPrisma.mediaFile.findUnique.mockResolvedValue(mediaRecord(outside.file));
      mockPrisma.mediaFile.delete.mockResolvedValue({ id: validUuid });
      const res = await app.inject({
        method: 'DELETE',
        url: `/api/v1/admin/media/${validUuid}`,
        headers: { ...sessionCookieHeader(token), ...csrfHeaders },
      });
      expect(res.statusCode).toBe(400);
      expect(mockPrisma.mediaFile.delete).not.toHaveBeenCalled();
      expect(await fs.readFile(outside.file, 'utf8')).toBe(outside.content);
    } finally {
      await fs.rm(outside.dir, { recursive: true, force: true });
    }
  });

  it.skipIf(process.platform !== 'win32')('DELETE /admin/media/:id rejects backslash traversal', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    mockPrisma.mediaFile.findUnique.mockResolvedValue(mediaRecord('..\\..\\Windows\\win.ini'));
    mockPrisma.mediaFile.delete.mockResolvedValue({ id: validUuid });

    const res = await app.inject({
      method: 'DELETE',
      url: `/api/v1/admin/media/${validUuid}`,
      headers: { ...sessionCookieHeader(token), ...csrfHeaders },
    });

    expect(res.statusCode).toBe(400);
    expect(mockPrisma.mediaFile.delete).not.toHaveBeenCalled();
  });

  it('DELETE /admin/media/:id rejects a symlink/junction outside storage', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const outside = await createOutsideFixture();
    const linkName = `outside-delete-link-${crypto.randomUUID()}`;
    const linkPath = join('storage', linkName);
    await createDirectoryLink(outside.dir, linkPath);
    try {
      mockPrisma.mediaFile.findUnique.mockResolvedValue(mediaRecord(join(linkName, 'secret.txt')));
      mockPrisma.mediaFile.delete.mockResolvedValue({ id: validUuid });
      const res = await app.inject({
        method: 'DELETE',
        url: `/api/v1/admin/media/${validUuid}`,
        headers: { ...sessionCookieHeader(token), ...csrfHeaders },
      });
      expect(res.statusCode).toBe(400);
      expect(mockPrisma.mediaFile.delete).not.toHaveBeenCalled();
      expect(await fs.readFile(outside.file, 'utf8')).toBe(outside.content);
    } finally {
      await removeDirectoryLink(linkPath);
      await fs.rm(outside.dir, { recursive: true, force: true });
    }
  });

  it('DELETE quarantine cleanup failure after DB success reports cleanupRequired and keeps orphan', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const content = Buffer.from(jpgBase64, 'base64');
    const filePath = await writeStorageFile('quarantine-cleanup.jpg', content);
    mockPrisma.mediaFile.findUnique.mockResolvedValue(mediaRecord('quarantine-cleanup.jpg', { size: content.length }));
    mockPrisma.mediaFile.delete.mockResolvedValue({ id: validUuid });
    const unlinkSpy = vi.spyOn(fs, 'unlink').mockRejectedValue(new Error('quarantine cleanup failed'));

    try {
      const res = await app.inject({
        method: 'DELETE',
        url: `/api/v1/admin/media/${validUuid}`,
        headers: { ...sessionCookieHeader(token), ...csrfHeaders },
      });

      expect(res.statusCode).toBe(200);
      expect(res.json()).toEqual({ ok: true, cleanupRequired: true });
      expect(mockPrisma.mediaFile.delete).toHaveBeenCalledWith({ where: { id: validUuid } });
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ action: 'delete', entity: 'media', entityId: validUuid }),
      });
      await expect(fs.access(filePath)).rejects.toMatchObject({ code: 'ENOENT' });
      const entries = await quarantineEntries();
      expect(entries).toHaveLength(1);
      expect(await fs.readFile(join('storage', '.quarantine', entries[0]))).toEqual(content);
    } finally {
      unlinkSpy.mockRestore();
      await fs.rm(join('storage', '.quarantine'), { recursive: true, force: true });
      await removeStorageFile('quarantine-cleanup.jpg');
    }
  });

  it('DELETE DB transaction failure restores file and writes no audit', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const content = Buffer.from(jpgBase64, 'base64');
    const filePath = await writeStorageFile('db-transaction-failure.jpg', content);
    mockPrisma.mediaFile.findUnique.mockResolvedValue(mediaRecord('db-transaction-failure.jpg', { size: content.length }));
    const calls = installMediaRollbackTransaction('delete');

    try {
      const res = await app.inject({
        method: 'DELETE',
        url: `/api/v1/admin/media/${validUuid}`,
        headers: { ...sessionCookieHeader(token), ...csrfHeaders },
      });

      expect(res.statusCode).toBe(500);
      expect(calls).toEqual({ delete: 1, audit: 0 });
      expect(mockPrisma.mediaFile.delete).not.toHaveBeenCalled();
      expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
      await expect(fs.access(filePath)).resolves.toBeUndefined();
      expect(await quarantineEntries()).toEqual([]);
    } finally {
      await removeStorageFile('db-transaction-failure.jpg');
      await fs.rm(join('storage', '.quarantine'), { recursive: true, force: true });
    }
  });

  it('DELETE audit failure inside transaction rolls back delete and restores file', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const content = Buffer.from(jpgBase64, 'base64');
    const filePath = await writeStorageFile('db-audit-failure.jpg', content);
    mockPrisma.mediaFile.findUnique.mockResolvedValue(mediaRecord('db-audit-failure.jpg', { size: content.length }));
    const calls = installMediaRollbackTransaction('audit');

    try {
      const res = await app.inject({
        method: 'DELETE',
        url: `/api/v1/admin/media/${validUuid}`,
        headers: { ...sessionCookieHeader(token), ...csrfHeaders },
      });

      expect(res.statusCode).toBe(500);
      expect(calls).toEqual({ delete: 1, audit: 1 });
      expect(mockPrisma.mediaFile.delete).not.toHaveBeenCalled();
      expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
      await expect(fs.access(filePath)).resolves.toBeUndefined();
      expect(await quarantineEntries()).toEqual([]);
    } finally {
      await removeStorageFile('db-audit-failure.jpg');
      await fs.rm(join('storage', '.quarantine'), { recursive: true, force: true });
    }
  });

  it('DELETE restore failure keeps quarantine and returns a generic error', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const content = Buffer.from(jpgBase64, 'base64');
    const filePath = await writeStorageFile('restore-failure.jpg', content);
    mockPrisma.mediaFile.findUnique.mockResolvedValue(mediaRecord('restore-failure.jpg', { size: content.length }));
    const calls = installMediaRollbackTransaction('delete');
    const realRename = fs.rename.bind(fs);
    let attempts = 0;
    const renameSpy = vi.spyOn(fs, 'rename').mockImplementation(async (from, to) => {
      attempts += 1;
      if (attempts === 1) return realRename(from, to);
      throw new Error('restore failed');
    });

    try {
      const res = await app.inject({
        method: 'DELETE',
        url: `/api/v1/admin/media/${validUuid}`,
        headers: { ...sessionCookieHeader(token), ...csrfHeaders },
      });

      expect(res.statusCode).toBe(500);
      expect(res.body).not.toContain('restore-failure.jpg');
      expect(calls).toEqual({ delete: 1, audit: 0 });
      expect(mockPrisma.mediaFile.delete).not.toHaveBeenCalled();
      expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
      await expect(fs.access(filePath)).rejects.toMatchObject({ code: 'ENOENT' });
      const entries = await quarantineEntries();
      expect(entries).toHaveLength(1);
      expect(await fs.readFile(join('storage', '.quarantine', entries[0]))).toEqual(content);
    } finally {
      renameSpy.mockRestore();
      await fs.rm(join('storage', '.quarantine'), { recursive: true, force: true });
      await removeStorageFile('restore-failure.jpg').catch(() => undefined);
    }
  });

  it('DELETE only removes the target file and record', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    const targetContent = Buffer.from(jpgBase64, 'base64');
    const otherContent = Buffer.from(pngBase64, 'base64');
    const targetPath = await writeStorageFile('target-only-delete.jpg', targetContent);
    const otherPath = await writeStorageFile('other-only-delete.png', otherContent);
    mockPrisma.mediaFile.findUnique.mockResolvedValue(mediaRecord('target-only-delete.jpg', { size: targetContent.length }));
    mockPrisma.mediaFile.delete.mockResolvedValue({ id: validUuid });

    try {
      const res = await app.inject({
        method: 'DELETE',
        url: `/api/v1/admin/media/${validUuid}`,
        headers: { ...sessionCookieHeader(token), ...csrfHeaders },
      });

      expect(res.statusCode).toBe(200);
      await expect(fs.access(targetPath)).rejects.toMatchObject({ code: 'ENOENT' });
      await expect(fs.access(otherPath)).resolves.toBeUndefined();
      expect(await fs.readFile(otherPath)).toEqual(otherContent);
      expect(mockPrisma.mediaFile.delete).toHaveBeenCalledTimes(1);
      expect(mockPrisma.mediaFile.delete).toHaveBeenCalledWith({ where: { id: validUuid } });
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ action: 'delete', entity: 'media', entityId: validUuid }),
      });
    } finally {
      await removeStorageFile('target-only-delete.jpg');
      await removeStorageFile('other-only-delete.png');
      await fs.rm(join('storage', '.quarantine'), { recursive: true, force: true });
    }
  });

  it('GET /media/:id remains unauthenticated in the current implementation', async () => {
    const content = Buffer.from(jpgBase64, 'base64');
    const filePath = await writeStorageFile('public-get.jpg', content);
    mockPrisma.mediaFile.findUnique.mockResolvedValue(mediaRecord('public-get.jpg', { size: content.length }));
    try {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/media/${validUuid}`,
        headers: { origin: allowedOrigin },
      });
      expect(res.statusCode).toBe(200);
      expect(Buffer.from((res as any).rawPayload)).toEqual(content);
    } finally {
      await removeStorageFile('public-get.jpg');
    }
  });

  it('uploaded media can be fetched and deleted through the existing routes', async () => {
    const token = crypto.randomBytes(32).toString('hex');
    await mockValidSession(token);
    mockMediaCreate();
    const content = Buffer.from(pngBase64, 'base64');

    const uploadRes = await uploadMedia(token, 'roundtrip.png', 'image/png', content);
    expect(uploadRes.statusCode).toBe(201);

    const created = mockPrisma.mediaFile.create.mock.calls[0][0].data;
    const stored = await fs.readFile(join('storage', created.filename));
    mockPrisma.mediaFile.findUnique.mockResolvedValue({ id: validUuid, ...created });

    const getRes = await app.inject({ method: 'GET', url: `/api/v1/media/${validUuid}`, headers: { origin: allowedOrigin } });
    expect(getRes.statusCode).toBe(200);
    expect(getRes.headers['content-type']).toBe('image/png');
    expect(getRes.headers['x-content-type-options']).toBe('nosniff');
    expect(Buffer.from((getRes as any).rawPayload)).toEqual(stored);

    const deleteRes = await app.inject({
      method: 'DELETE',
      url: `/api/v1/admin/media/${validUuid}`,
      headers: { ...sessionCookieHeader(token), ...csrfHeaders },
    });
    expect(deleteRes.statusCode).toBe(200);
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

  it('POST /contact database failure returns 500 without leaking submitted values', async () => {
    mockPrisma.contactMessage.create.mockRejectedValueOnce(new Error('database failure'));
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/contact',
      ...jsonOptions({ origin: allowedOrigin }, { name: 'Member', email: 'user@example.com', message: 'hello' }),
    });

    expect(res.statusCode).toBe(500);
    const text = JSON.stringify(res.body);
    expect(text).not.toContain('user@example.com');
    expect(text).not.toContain('hello');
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
      body: multipartBody([{ name: 'file', filename: 'pixel.png', mime: 'image/png', content: Buffer.from(pngBase64, 'base64') }]),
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
