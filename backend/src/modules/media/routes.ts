import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../database/prisma.js';
import { env } from '../../config/env.js';
import { requireAdmin } from '../../middleware/auth.js';
import { logAudit } from '../../utils/audit.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const allowedMime = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']);

export async function mediaRoutes(app: FastifyInstance) {
  await fs.mkdir(env.STORAGE_DIR, { recursive: true });

  app.post('/admin/media', { preHandler: requireAdmin }, async (request, reply) => {
    const file = await request.file();
    if (!file) {
      reply.code(400).send({ error: 'No file' });
      return;
    }
    if (!allowedMime.has(file.mimetype)) {
      reply.code(400).send({ error: 'Unsupported mime type' });
      return;
    }
    const chunks: Buffer[] = [];
    for await (const c of file.file) chunks.push(c);
    const buffer = Buffer.concat(chunks);
    if (buffer.length > env.MAX_UPLOAD_BYTES) {
      reply.code(413).send({ error: 'File too large' });
      return;
    }
    const ext = file.mimetype.split('/')[1];
    const filename = `${crypto.randomUUID()}.${ext}`;
    const fullPath = path.join(env.STORAGE_DIR, filename);
    await fs.writeFile(fullPath, buffer);
    const record = await prisma.mediaFile.create({
      data: { filename, mime: file.mimetype, size: buffer.length, path: filename },
    });
    await logAudit((request as any).admin.id, 'upload', 'media', record.id, request.ip);
    reply.code(201).send(record);
  });

  app.get('/media/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const record = await prisma.mediaFile.findUnique({ where: { id } });
    if (!record) {
      reply.code(404).send({ error: 'Not found' });
      return;
    }
    const fullPath = path.resolve(env.STORAGE_DIR, record.path);
    const storageRoot = path.resolve(env.STORAGE_DIR);
    if (!fullPath.startsWith(storageRoot + path.sep)) {
      reply.code(400).send({ error: 'Invalid path' });
      return;
    }
    const data = await fs.readFile(fullPath);
    reply.header('Content-Type', record.mime);
    reply.send(data);
  });

  app.delete('/admin/media/:id', { preHandler: requireAdmin }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const record = await prisma.mediaFile.findUnique({ where: { id } });
    if (!record) {
      reply.code(404).send({ error: 'Not found' });
      return;
    }
    const fullPath = path.resolve(env.STORAGE_DIR, record.path);
    const storageRoot = path.resolve(env.STORAGE_DIR);
    if (!fullPath.startsWith(storageRoot + path.sep)) {
      reply.code(400).send({ error: 'Invalid path' });
      return;
    }
    await fs.unlink(fullPath).catch(() => undefined);
    await prisma.mediaFile.delete({ where: { id } });
    await logAudit((request as any).admin.id, 'delete', 'media', id, request.ip);
    reply.send({ ok: true });
  });
}
