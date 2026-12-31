import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../database/prisma.js';
import { requireAdmin } from '../../middleware/auth.js';
import { logAudit } from '../../utils/audit.js';

const updateSchema = z.object({ payload: z.any() });

export async function contentRoutes(app: FastifyInstance) {
  app.get('/content', async () => {
    const row = await prisma.siteContent.findUnique({ where: { id: 1 } });
    return { payload: row?.payload ?? null };
  });

  app.get('/content/:section', async (request, reply) => {
    const { section } = request.params as { section: string };
    const row = await prisma.siteContent.findUnique({ where: { id: 1 } });
    const payload = (row?.payload as Record<string, unknown>) || {};
    if (!(section in payload)) {
      reply.code(404).send({ error: 'Not found' });
      return;
    }
    reply.send({ section, data: payload[section] });
  });

  app.put('/admin/content/:section', { preHandler: requireAdmin }, async (request, reply) => {
    const { section } = request.params as { section: string };
    const body = updateSchema.parse(request.body);
    const row = await prisma.siteContent.findUnique({ where: { id: 1 } });
    const payload = (row?.payload as Record<string, unknown>) || {};
    payload[section] = body.payload;
    await prisma.siteContent.upsert({
      where: { id: 1 },
      update: { payload, updatedBy: (request as any).admin.id },
      create: { id: 1, payload, updatedBy: (request as any).admin.id },
    });
    await logAudit((request as any).admin.id, 'update', 'site_content', String(section), request.ip);
    reply.send({ ok: true });
  });
}
