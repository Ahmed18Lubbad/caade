import { FastifyRequest, FastifyReply } from 'fastify';
import { corsOrigins } from '../config/env.js';

export async function csrfGuard(request: FastifyRequest, reply: FastifyReply) {
  const method = request.method.toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return;
  const origin = request.headers.origin;
  const referer = request.headers.referer;
  if (!origin && !referer) {
    reply.code(403).send({ error: 'Forbidden' });
    return;
  }
  const candidates = [origin, referer].filter(Boolean) as string[];
  if (origin && referer && !referer.startsWith(origin)) {
    reply.code(403).send({ error: 'Forbidden' });
    return;
  }
  const ok = candidates.some((value) => corsOrigins.some((allowed) => value.startsWith(allowed)));
  if (!ok) {
    reply.code(403).send({ error: 'Forbidden' });
    return;
  }
}
