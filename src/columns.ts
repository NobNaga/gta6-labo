import { getCollection, type CollectionEntry } from 'astro:content';

export type Column = CollectionEntry<'column'>;
export const columnUrl = (post: Column) => '/ja/column/' + post.id + '/';

export async function columns() {
  const posts = await getCollection('column', post => !post.data.draft);
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf() || a.id.localeCompare(b.id));
}
