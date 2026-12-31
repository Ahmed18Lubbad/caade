import { FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../database/prisma.js';
import crypto from 'node:crypto';

export async function requireAdmin(request: FastifyRequest, reply: FastifyReply) {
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
  (request as any).admin = session.admin;
}
