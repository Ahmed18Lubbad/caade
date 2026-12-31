import { FastifyInstance, FastifyReply } from 'fastify';
import { z, ZodError } from 'zod';
import { prisma } from '../../database/prisma.js';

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

    return reply.send({ ok: true });
  });
}
