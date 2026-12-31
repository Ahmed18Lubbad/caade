import { FastifyInstance, FastifyReply } from 'fastify';
import { z, ZodError } from 'zod';
import { prisma } from '../../database/prisma.js';
import { requireAdmin } from '../../middleware/auth.js';
import { logAudit } from '../../utils/audit.js';

const updateSchema = z
  .object({ payload: z.any() })
  .strict()
  .superRefine((value, ctx) => {
    if (!Object.prototype.hasOwnProperty.call(value, 'payload')) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'payload is required', path: ['payload'] });
    }
  });

function validationResponse(reply: FastifyReply, error: ZodError) {
  return reply.code(400).send({
    error: 'Validation failed',
    issues: error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
  });
}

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
    const parsed = updateSchema.safeParse(request.body);
    if (!parsed.success) return validationResponse(reply, parsed.error);
    const { section } = request.params as { section: string };
    const row = await prisma.siteContent.findUnique({ where: { id: 1 } });
    const payload = (row?.payload as Record<string, unknown>) || {};
    payload[section] = parsed.data.payload;
    await prisma.siteContent.upsert({
      where: { id: 1 },
      update: { payload, updatedBy: (request as any).admin.id },
      create: { id: 1, payload, updatedBy: (request as any).admin.id },
    });
    await logAudit((request as any).admin.id, 'update', 'site_content', String(section), request.ip);
    return reply.send({ ok: true });
  });
}
