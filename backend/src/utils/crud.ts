import { FastifyInstance, FastifyReply } from 'fastify';
import { z, ZodError } from 'zod';
import { prisma } from '../database/prisma.js';
import { requireAdmin } from '../middleware/auth.js';
import { logAudit } from './audit.js';

const idParam = z.object({ id: z.string().uuid() });

export interface CrudSchemas {
  create?: z.ZodTypeAny;
  update?: z.ZodTypeAny;
}

function validationResponse(reply: FastifyReply, error: ZodError) {
  return reply.code(400).send({
    error: 'Validation failed',
    issues: error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
  });
}

function isNotFound(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'P2025';
}

export function registerCrud(app: FastifyInstance, path: string, model: any, entity: string, schemas: CrudSchemas = {}) {
  app.get(path, async () => model.findMany({ orderBy: { createdAt: 'desc' } }));

  app.get(`${path}/:id`, async (request, reply) => {
    const parsed = idParam.safeParse(request.params);
    if (!parsed.success) return validationResponse(reply, parsed.error);
    const item = await model.findUnique({ where: { id: parsed.data.id } });
    if (!item) return reply.code(404).send({ error: 'Not found' });
    return reply.send(item);
  });

  app.post(`/admin${path}`, { preHandler: requireAdmin }, async (request, reply) => {
    try {
      const body = schemas.create ? schemas.create.parse(request.body) : request.body;
      const item = await model.create({ data: body });
      await logAudit((request as any).admin?.id ?? null, 'create', entity, item.id, request.ip);
      return reply.code(201).send(item);
    } catch (error) {
      if (error instanceof ZodError) return validationResponse(reply, error);
      throw error;
    }
  });

  app.put(`/admin${path}/:id`, { preHandler: requireAdmin }, async (request, reply) => {
    const parsed = idParam.safeParse(request.params);
    if (!parsed.success) return validationResponse(reply, parsed.error);
    try {
      const body = schemas.update ? schemas.update.parse(request.body) : request.body;
      const item = await model.update({ where: { id: parsed.data.id }, data: body });
      await logAudit((request as any).admin?.id ?? null, 'update', entity, parsed.data.id, request.ip);
      return reply.send(item);
    } catch (error) {
      if (error instanceof ZodError) return validationResponse(reply, error);
      if (isNotFound(error)) return reply.code(404).send({ error: 'Not found' });
      throw error;
    }
  });

  app.delete(`/admin${path}/:id`, { preHandler: requireAdmin }, async (request, reply) => {
    const parsed = idParam.safeParse(request.params);
    if (!parsed.success) return validationResponse(reply, parsed.error);
    try {
      await model.delete({ where: { id: parsed.data.id } });
      await logAudit((request as any).admin?.id ?? null, 'delete', entity, parsed.data.id, request.ip);
      return reply.send({ ok: true });
    } catch (error) {
      if (error instanceof ZodError) return validationResponse(reply, error);
      if (isNotFound(error)) return reply.code(404).send({ error: 'Not found' });
      throw error;
    }
  });
}
