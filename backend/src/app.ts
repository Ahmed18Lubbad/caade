import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import multipart from '@fastify/multipart';
import { env, corsOrigins } from './config/env.js';
import { csrfGuard } from './middleware/csrf.js';
import { healthRoutes } from './modules/health/routes.js';
import { authRoutes } from './modules/auth/routes.js';
import { contentRoutes } from './modules/content/routes.js';
import { mediaRoutes } from './modules/media/routes.js';
import { contactRoutes } from './modules/contact/routes.js';
import { auditRoutes } from './modules/audit/routes.js';
import { resourceRoutes } from './modules/resources/routes.js';

export async function buildApp() {
  const app = Fastify({ logger: true });

  await app.register(cookie, { secret: env.SESSION_SECRET });
  await app.register(helmet);
  await app.register(cors, { origin: corsOrigins, credentials: true });
  await app.register(rateLimit, { max: 100, timeWindow: '1 minute' });
  await app.register(multipart, { limits: { fileSize: env.MAX_UPLOAD_BYTES } });
  app.addHook('onRequest', csrfGuard);

  if (env.NODE_ENV !== 'production') {
    await app.register(swagger, {
      openapi: { info: { title: 'CAADE Backend', version: '1.0.0' } },
    });
    await app.register(swaggerUi, { routePrefix: '/docs' });
  }

  await app.register(healthRoutes);
  await app.register(authRoutes, { prefix: '/api/v1/auth' });
  await app.register(contentRoutes, { prefix: '/api/v1' });
  await app.register(mediaRoutes, { prefix: '/api/v1' });
  await app.register(contactRoutes, { prefix: '/api/v1' });
  await app.register(auditRoutes, { prefix: '/api/v1' });
  await app.register(resourceRoutes, { prefix: '/api/v1' });

  return app;
}
