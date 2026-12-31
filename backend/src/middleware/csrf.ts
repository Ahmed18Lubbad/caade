import { FastifyRequest, FastifyReply } from 'fastify';
import { corsOrigins } from '../config/env.js';

function parseOrigin(value: string): string | null {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export function normalizeAllowedOrigins(values: string[]): Set<string> {
  const allowed = new Set<string>();
  for (const value of values) {
    const origin = parseOrigin(value);
    if (origin !== null) allowed.add(origin);
  }
  return allowed;
}

export function isTrustedOrigin(value: string, allowed: Set<string>): boolean {
  const origin = parseOrigin(value);
  return origin !== null && allowed.has(origin);
}

export async function csrfGuard(request: FastifyRequest, reply: FastifyReply) {
  const method = request.method.toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return;

  const origin = request.headers.origin;
  const referer = request.headers.referer;
  const allowed = normalizeAllowedOrigins(corsOrigins);

  if (!origin && !referer) {
    reply.code(403).send({ error: 'Forbidden' });
    return;
  }

  if (origin) {
    if (!isTrustedOrigin(origin, allowed)) {
      reply.code(403).send({ error: 'Forbidden' });
      return;
    }
    if (referer) {
      if (!isTrustedOrigin(referer, allowed)) {
        reply.code(403).send({ error: 'Forbidden' });
        return;
      }
      if (parseOrigin(referer) !== parseOrigin(origin)) {
        reply.code(403).send({ error: 'Forbidden' });
        return;
      }
    }
    return;
  }

  if (!referer || !isTrustedOrigin(referer, allowed)) {
    reply.code(403).send({ error: 'Forbidden' });
    return;
  }
}
