import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One markdown file per project per language:
//   src/content/projects/en/<slug>.md
//   src/content/projects/zh/<slug>.md
// Media is shared between languages and lives in public/media/<slug>/.
const projects = defineCollection({
  loader: glob({ pattern: '{en,zh}/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    tagline: z.string(),
    summary: z.string(),
    kind: z.enum(['product', 'research', 'hardware']),
    order: z.number(),
    featured: z.boolean().default(false),
    year: z.string().optional(),
    tags: z.array(z.string()).default([]),
    stats: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
    links: z.array(z.object({ label: z.string(), url: z.string() })).default([]),
    facts: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
    cover: z.string().optional(), // /media/... image
    coverAlt: z.string().optional(),
    video: z.string().optional(), // /media/... video (may differ per language)
    poster: z.string().optional(),
    videoCaption: z.string().optional(),
  }),
});

export const collections = { projects };
