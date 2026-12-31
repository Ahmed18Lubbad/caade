import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../database/prisma.js';
import argon2 from 'argon2';
import crypto from 'node:crypto';
import { env } from '../../config/env.js';
import { requireAdmin } from '../../middleware/auth.js';
import { logAudit } from '../../utils/audit.js';

const loginSchema = z.object({ email: z.string().email(), password: z.string().min(8) });
const changeSchema = z.object({ currentPassword: z.string().min(8), newPassword: z.string().min(8) });

export async function authRoutes(app: FastifyInstance) {
  app.post('/login', { config: { rateLimit: { max: 5, timeWindow: '1 minute' } } }, async (request, reply) => {
    const body = loginSchema.parse(request.body);
    if (body.email !== env.ADMIN_EMAIL) {
      reply.code(401).send({ error: 'Invalid credentials' });
      return;
    }
    const admin = await prisma.adminUser.findUnique({ where: { email: body.email } });
    if (!admin) {
      await logAudit(null, 'login_failed', 'admin', undefined, request.ip);
      reply.code(401).send({ error: 'Invalid credentials' });
      return;
    }
    const ok = await argon2.verify(admin.passwordHash, body.password);
    if (!ok) {
      await logAudit(null, 'login_failed', 'admin', admin.id, request.ip);
      reply.code(401).send({ error: 'Invalid credentials' });
      return;
    }
    const token = crypto.randomBytes(32).toString('hex');
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);
    await prisma.adminSession.create({ data: { adminId: admin.id, tokenHash: hash, expiresAt } });
    await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
    await logAudit(admin.id, 'login', 'admin', admin.id, request.ip);
    reply.setCookie('session', token, { httpOnly: true, sameSite: 'lax', secure: env.NODE_ENV === 'production', path: '/' });
    reply.send({ ok: true });
  });

  app.post('/logout', async (request, reply) => {
    const token = request.cookies?.session;
    if (token) {
      const hash = crypto.createHash('sha256').update(token).digest('hex');
      await prisma.adminSession.updateMany({ where: { tokenHash: hash }, data: { revokedAt: new Date() } });
      const session = await prisma.adminSession.findUnique({ where: { tokenHash: hash } });
      if (session) await logAudit(session.adminId, 'logout', 'admin', session.adminId, request.ip);
    }
    reply.clearCookie('session', { path: '/' });
    reply.send({ ok: true });
  });

  app.get('/session', async (request, reply) => {
    const token = request.cookies?.session;
    if (!token) {
      reply.code(401).send({ error: 'Unauthorized' });
      return;
    }
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    const session = await prisma.adminSession.findUnique({ where: { tokenHash: hash }, include: { admin: true } });
    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      reply.code(401).send({ error: 'Unauthorized' });
      return;
    }
    reply.send({ email: session.admin.email });
  });

  app.post('/change-password', { preHandler: requireAdmin }, async (request, reply) => {
    const body = changeSchema.parse(request.body);
    const admin = (request as any).admin;
    const ok = await argon2.verify(admin.passwordHash, body.currentPassword);
    if (!ok) {
      reply.code(401).send({ error: 'Invalid credentials' });
      return;
    }
    const hash = await argon2.hash(body.newPassword, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
    await prisma.adminUser.update({ where: { id: admin.id }, data: { passwordHash: hash } });
    await logAudit(admin.id, 'change_password', 'admin', admin.id, request.ip);
    reply.send({ ok: true });
  });
}
