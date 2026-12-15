import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { TOPICS } from './site';

const posts = defineCollection({
  loader: glob({ pattern: '*/index.md', base: './src/content/posts', generateId: ({ entry }) => entry.split('/')[0] }),
  schema: ({ image }) => z.object({
    title: z.string(),
    description: z.string().max(80),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    topic: z.enum(TOPICS.map((t) => t.id) as [string, ...string[]]),
    tags: z.array(z.string()).default([]),
    cover: image().optional(),
    coverAlt: z.string().optional(),
    blogger: z.string().url().optional(),
    threads: z.string().url().optional(), // Threads 短版貼文網址，文末顯示
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
