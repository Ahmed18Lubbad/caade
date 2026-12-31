import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../database/prisma.js';
import { registerCrud } from '../../utils/crud.js';

const newsSchema = z.object({ titleAr: z.string(), titleEn: z.string().optional(), excerptAr: z.string().optional(), excerptEn: z.string().optional(), descriptionAr: z.string().optional(), descriptionEn: z.string().optional(), date: z.string().optional(), category: z.string().optional(), image: z.string().optional(), images: z.array(z.string()).optional() }).strict();
const projectSchema = z.object({ category: z.string().optional(), titleAr: z.string(), titleEn: z.string().optional(), descriptionAr: z.string().optional(), descriptionEn: z.string().optional(), date: z.string().optional(), image: z.string().optional(), gallery: z.string().optional(), url: z.string().optional(), sdgs: z.any().optional(), programId: z.string().nullable().optional() }).strict();
const programSchema = z.object({ icon: z.string().optional(), titleAr: z.string(), titleEn: z.string().optional(), descriptionAr: z.string().optional(), descriptionEn: z.string().optional(), sdgs: z.any().optional(), order: z.number().optional() }).strict();
const partnerSchema = z.object({ nameAr: z.string(), nameEn: z.string().optional(), logo: z.string().optional(), url: z.string().optional(), order: z.number().optional() }).strict();
const boardSchema = z.object({ name: z.string(), role: z.string().optional(), image: z.string().optional(), order: z.number().optional() }).strict();
const oversightSchema = z.object({ name: z.string(), role: z.string().optional(), order: z.number().optional() }).strict();
const gallerySchema = z.object({ titleAr: z.string().optional(), titleEn: z.string().optional(), image: z.string(), year: z.string().optional() }).strict();
const heroSchema = z.object({ titleAr: z.string().optional(), titleEn: z.string().optional(), headlineAr: z.string().optional(), headlineEn: z.string().optional(), descriptionAr: z.string().optional(), descriptionEn: z.string().optional(), image: z.string(), order: z.number().optional() }).strict();
const factSchema = z.object({ label: z.string(), value: z.string(), order: z.number().optional() }).strict();

export async function resourceRoutes(app: FastifyInstance) {
  registerCrud(app, '/news', prisma.newsItem, 'news', { create: newsSchema, update: newsSchema.partial() });
  registerCrud(app, '/projects', prisma.project, 'project', { create: projectSchema, update: projectSchema.partial() });
  registerCrud(app, '/programs', prisma.program, 'program', { create: programSchema, update: programSchema.partial() });
  registerCrud(app, '/partners', prisma.partner, 'partner', { create: partnerSchema, update: partnerSchema.partial() });
  registerCrud(app, '/board', prisma.boardMember, 'board', { create: boardSchema, update: boardSchema.partial() });
  registerCrud(app, '/oversight', prisma.oversightMember, 'oversight', { create: oversightSchema, update: oversightSchema.partial() });
  registerCrud(app, '/gallery', prisma.galleryItem, 'gallery', { create: gallerySchema, update: gallerySchema.partial() });
  registerCrud(app, '/hero', prisma.heroImage, 'hero', { create: heroSchema, update: heroSchema.partial() });
  registerCrud(app, '/facts', prisma.institutionFact, 'fact', { create: factSchema, update: factSchema.partial() });
}
