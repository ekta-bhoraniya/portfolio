/*
 * Content collections: text you edit as files, not code.
 *
 * work: the case study cards on Home 2 (Selected Work). Each case study is a
 * folder in src/content/work with an index.md. See src/content/work/README.md.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const work = defineCollection({
  loader: glob({ pattern: '*/index.md', base: './src/content/work' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      tags: z.array(z.string()).min(1),
      description: z.string(),
      thumbnail: image().optional(), // no image yet → grey placeholder
      link: z.url().optional(), // card opens this in a new tab
      order: z.number(),
      published: z.boolean().default(true),
    }),
});

export const collections = { work };
