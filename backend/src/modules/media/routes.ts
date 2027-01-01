import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../database/prisma.js';
import { env } from '../../config/env.js';
import { requireAdmin } from '../../middleware/auth.js';
import { logAudit } from '../../utils/audit.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import {
  detectImageMime,
  looksLikeActiveMarkup,
  extensionForMime,
  isCompatibleDeclaredMime,
  hasAllowedExtension,
} from './file-type.js';

type ResolvedMediaFile =
  | { kind: 'ok'; filePath: string }
  | { kind: 'outside' }
  | { kind: 'not_found' };

function isInside(root: string, candidate: string): boolean {
  const relative = path.relative(root, candidate);
  if (path.isAbsolute(relative)) return false;
  const normalized = process.platform === 'win32' ? relative.toLowerCase() : relative;
  return normalized !== '' && normalized !== '..' && !normalized.startsWith(`..${path.sep}`);
}

async function resolveMediaFile(storageDir: string, recordPath: string): Promise<ResolvedMediaFile> {
  const root = path.resolve(storageDir);
  const candidate = path.resolve(root, recordPath);
  if (!isInside(root, candidate)) return { kind: 'outside' };

  let realRoot: string;
  try {
    realRoot = await fs.realpath(root);
  } catch {
    return { kind: 'not_found' };
  }

  let realFile: string;
  try {
    realFile = await fs.realpath(candidate);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') return { kind: 'not_found' };
    if (code === 'ELOOP') return { kind: 'outside' };
    throw error;
  }

  if (!isInside(realRoot, realFile)) return { kind: 'outside' };

  try {
    const stat = await fs.stat(realFile);
    if (!stat.isFile()) return { kind: 'not_found' };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') return { kind: 'not_found' };
    throw error;
  }

  return { kind: 'ok', filePath: realFile };
}

const QUARANTINE_SUBDIR = '.quarantine';

export async function mediaRoutes(app: FastifyInstance) {
  await fs.mkdir(env.STORAGE_DIR, { recursive: true });

  app.post('/admin/media', { preHandler: requireAdmin }, async (request, reply) => {
    const file = await request.file();
    if (!file) {
      reply.code(400).send({ error: 'No file' });
      return;
    }
    const chunks: Buffer[] = [];
    for await (const c of file.file) chunks.push(c);
    const buffer = Buffer.concat(chunks);
    if (buffer.length > env.MAX_UPLOAD_BYTES) {
      reply.code(413).send({ error: 'File too large' });
      return;
    }
    if (looksLikeActiveMarkup(buffer)) {
      reply.code(400).send({ error: 'Unsupported or active content' });
      return;
    }
    const detected = detectImageMime(buffer);
    if (!detected) {
      reply.code(400).send({ error: 'Unsupported or corrupt image' });
      return;
    }
    if (!isCompatibleDeclaredMime(file.mimetype, detected)) {
      reply.code(400).send({ error: 'Declared MIME type does not match file content' });
      return;
    }
    if (!hasAllowedExtension(detected, file.filename)) {
      reply.code(400).send({ error: 'File extension does not match file content' });
      return;
    }
    let encoded: Buffer;
    try {
      const pipeline = sharp(buffer);
      encoded = detected === 'image/png'
        ? await pipeline.png({ compressionLevel: 9 }).toBuffer()
        : detected === 'image/jpeg'
          ? await pipeline.jpeg({ quality: 90 }).toBuffer()
          : await pipeline.webp({ quality: 90 }).toBuffer();
    } catch {
      reply.code(400).send({ error: 'Unsupported or corrupt image' });
      return;
    }
    if (detectImageMime(encoded) !== detected) {
      reply.code(400).send({ error: 'Unsupported or corrupt image' });
      return;
    }
    if (encoded.length > env.MAX_UPLOAD_BYTES) {
      reply.code(413).send({ error: 'File too large' });
      return;
    }
    const ext = extensionForMime(detected);
    const filename = `${crypto.randomUUID()}.${ext}`;
    const fullPath = path.join(env.STORAGE_DIR, filename);
    await fs.writeFile(fullPath, encoded);
    const record = await prisma.mediaFile.create({
      data: { filename, mime: detected, size: encoded.length, path: filename },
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
    const resolved = await resolveMediaFile(env.STORAGE_DIR, record.path);
    if (resolved.kind === 'outside') {
      reply.code(400).send({ error: 'Invalid path' });
      return;
    }
    if (resolved.kind === 'not_found') {
      reply.code(404).send({ error: 'Not found' });
      return;
    }
    const data = await fs.readFile(resolved.filePath);
    const detected = detectImageMime(data);
    const safeImage = detected !== null && !looksLikeActiveMarkup(data);
    const filename = path.basename(record.filename || 'attachment').replace(/[\r\n"]/g, '_');
    reply.header('X-Content-Type-Options', 'nosniff');
    if (safeImage && detected) {
      reply.header('Content-Type', detected);
      reply.header('Content-Disposition', `inline; filename="${filename}"`);
    } else {
      reply.header('Content-Type', 'application/octet-stream');
      reply.header('Content-Disposition', `attachment; filename="${filename}"`);
    }
    reply.send(data);
  });

  app.delete('/admin/media/:id', { preHandler: requireAdmin }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const record = await prisma.mediaFile.findUnique({ where: { id } });
    if (!record) {
      reply.code(404).send({ error: 'Not found' });
      return;
    }
    const resolved = await resolveMediaFile(env.STORAGE_DIR, record.path);
    if (resolved.kind === 'outside') {
      reply.code(400).send({ error: 'Invalid path' });
      return;
    }
    if (resolved.kind === 'not_found') {
      reply.code(404).send({ error: 'Not found' });
      return;
    }
    // Filesystem and DB are not one atomic operation. A crash after the quarantine rename
    // but before commit can leave the DB record with the file quarantined; a crash after
    // commit but before quarantine cleanup can leave an orphan quarantine file. Normal
    // failures restore the file, or retain and report the quarantine when restore fails.
    const quarantineDir = path.join(env.STORAGE_DIR, QUARANTINE_SUBDIR);
    const originalPath = resolved.filePath;
    const quarantinePath = path.join(
      quarantineDir,
      `${crypto.randomUUID()}${path.extname(originalPath)}`,
    );

    try {
      await fs.mkdir(quarantineDir, { recursive: true });
      await fs.rename(originalPath, quarantinePath);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') {
        reply.code(404).send({ error: 'Not found' });
        return;
      }
      request.log.error({ err: error, mediaId: id, originalPath }, 'Media DELETE quarantine move failed');
      reply.code(500).send({ error: 'Could not delete media' });
      return;
    }

    try {
      await prisma.$transaction(async (tx) => {
        await tx.mediaFile.delete({ where: { id } });
        await tx.auditLog.create({
          data: {
            adminId: (request as any).admin.id,
            action: 'delete',
            entity: 'media',
            entityId: id,
            ip: request.ip,
          },
        });
      });
    } catch (error) {
      try {
        await fs.rename(quarantinePath, originalPath);
        request.log.warn({ err: error, mediaId: id, originalPath }, 'Media DELETE transaction failed; file restored');
        reply.code(500).send({ error: 'Could not delete media' });
        return;
      } catch (restoreError) {
        request.log.error(
          { err: restoreError, cause: error, mediaId: id, originalPath, quarantinePath },
          'Media DELETE transaction failed and file restore failed; quarantine retained',
        );
        reply.code(500).send({ error: 'Could not delete media' });
        return;
      }
    }

    try {
      await fs.unlink(quarantinePath);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') {
        reply.send({ ok: true });
        return;
      }
      request.log.error(
        { err: error, mediaId: id, originalPath, quarantinePath },
        'Media DELETE committed but quarantine cleanup failed; orphan file retained',
      );
      reply.send({ ok: true, cleanupRequired: true });
      return;
    }

    reply.send({ ok: true });
  });
}
