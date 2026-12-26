import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from './guides';

export type Column = CollectionEntry<'column' | 'column-en'>;
export const columnLang = (post: Column): Lang => post.collection === 'column' ? 'ja' : 'en';
export const columnUrl = (post: Column) => '/' + columnLang(post) + '/column/' + post.id + '/';

export async function columns(lang: Lang): Promise<Column[]> {
  const posts = await getCollection(lang === 'ja' ? 'column' : 'column-en', post => !post.data.draft);
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf() || a.id.localeCompare(b.id));
}
