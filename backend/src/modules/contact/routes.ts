import { FastifyInstance, FastifyReply } from 'fastify';
import { z, ZodError } from 'zod';
import { prisma } from '../../database/prisma.js';
import { Resend } from 'resend';
import { env } from '../../config/env.js';

const schema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  message: z.string().min(1),
});

function validationResponse(reply: FastifyReply, error: ZodError) {
  return reply.code(400).send({
    error: 'Validation failed',
    issues: error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
  });
}

export async function contactRoutes(app: FastifyInstance) {
  app.post('/contact', async (request, reply) => {
    let body: z.infer<typeof schema>;
    try {
      body = schema.parse(request.body);
    } catch (error) {
      if (error instanceof ZodError) return validationResponse(reply, error);
      throw error;
    }

    await prisma.contactMessage.create({ data: { name: body.name, email: body.email, message: body.message } });

    if (env.RESEND_API_KEY && env.CONTACT_TO && env.CONTACT_FROM) {
      try {
        const resend = new Resend(env.RESEND_API_KEY);
        await resend.emails.send({
          from: env.CONTACT_FROM,
          to: env.CONTACT_TO,
          subject: `Contact form: ${body.name}`,
          text: `${body.name} <${body.email}>\n\n${body.message}`,
        });
      } catch (error) {
        const err = error as { name?: string; code?: string } | null;
        request.log.error({ err: { name: err?.name, code: err?.code } }, 'contact email send failed');
        return reply.code(502).send({ error: 'Email service unavailable. Please try again later.' });
      }
    }

    return reply.send({ ok: true });
  });
}
