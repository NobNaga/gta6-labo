import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const schema = z.object({
  title: z.string(),
  description: z.string(),
  pubDate: z.coerce.date(),
  updatedDate: z.coerce.date().optional(),
  category: z.enum(['basics', 'howto', 'missions', 'system', 'collectibles', 'news']),
  sources: z.array(z.object({ label: z.string(), url: z.string().url() })).default([]),
  draft: z.boolean().default(false),
  image: z.string().optional(),
  related: z.array(z.string()).optional(),
});

export const collections = {
  ja: defineCollection({ loader: glob({ pattern: '**/*.md', base: './src/content/ja' }), schema }),
  en: defineCollection({ loader: glob({ pattern: '**/*.md', base: './src/content/en' }), schema }),
};
