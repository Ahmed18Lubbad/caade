import { FastifyInstance } from 'fastify';
import { prisma } from '../../database/prisma.js';
import { requireAdmin } from '../../middleware/auth.js';

export async function auditRoutes(app: FastifyInstance) {
  app.get('/admin/audit-logs', { preHandler: requireAdmin }, async () => {
    return prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
  });
}
