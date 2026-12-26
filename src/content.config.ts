import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const schema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  pubDate: z.coerce.date(),
  updatedDate: z.coerce.date().optional(),
  category: z.enum(['basics', 'howto', 'missions', 'system', 'collectibles', 'news']),
  sources: z.array(z.object({
    label: z.string().trim().min(1),
    url: z.string().url().regex(/^https?:\/\//i),
  })).default([]),
  // A source URL by itself does not establish how the guide was checked.
  review: z.object({
    method: z.enum(['official', 'playtest']),
    date: z.coerce.date(),
    scope: z.string().trim().min(1),
    version: z.string().trim().min(1).optional(),
    platform: z.enum(['PS5', 'Xbox Series X|S', 'PS5 + Xbox Series X|S']).optional(),
  }).refine(r => r.method !== 'playtest' || !!r.platform, '実機で確認した機種を指定してください').optional(),
  spoiler: z.boolean().optional(),
  draft: z.boolean().default(false),
  image: z.string().trim().min(1).optional(),
  related: z.array(z.string()).optional(),
}).refine(d => !d.updatedDate || d.updatedDate >= d.pubDate, '更新日が公開日より前です')
  .refine(d => !d.review || d.review.date.getTime() <= Date.now() + 9 * 3600000, '確認日が未来の日付です');

function columnCollection(base: string) {
  return defineCollection({
    loader: glob({ pattern: '*.md', base }),
    schema: z.object({
      title: z.string().trim().min(1),
      description: z.string().trim().min(1),
      pubDate: z.coerce.date(),
      image: z.string().regex(/^\/assets\/fig-column[\w-]+-eyecatch\.webp$/),
      imageAlt: z.string().trim().min(1),
      draft: z.boolean().default(true),
    }),
  });
}

export const collections = {
  column: columnCollection('./src/content/column'),
  'column-en': columnCollection('./src/content/column-en'),
  ja: defineCollection({ loader: glob({ pattern: '**/*.md', base: './src/content/ja' }), schema }),
  en: defineCollection({ loader: glob({ pattern: '**/*.md', base: './src/content/en' }), schema }),
};
