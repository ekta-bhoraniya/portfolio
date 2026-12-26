/*
 * Content collections: text you edit as files, not code.
 *
 * work: the case study cards on Home 2 (Selected Work). Each case study is a
 * folder in src/content/work with an index.md. See src/content/work/README.md.
 * projects: the big playable cards on Home 2 (things built with AI). Each is
 * a folder in src/content/projects. See src/content/projects/README.md.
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

const projects = defineCollection({
  loader: glob({ pattern: '*/index.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(), // one line
      embed: z.url().optional(), // playable preview inside the card; none → thumbnail or grey
      thumbnail: image().optional(),
      link: z.url().optional(), // "Play now" opens this in a new tab
      order: z.number(),
      published: z.boolean().default(true),
    }),
});

export const collections = { work, projects };
