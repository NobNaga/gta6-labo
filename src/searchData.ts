import { createHash } from 'node:crypto';
import { directory } from './searchDirectory';
import { articleData } from './articleData';
import type { Guide, Lang } from './guides';

export function searchData(posts:Guide[],lang:Lang) {
  const body = JSON.stringify({
    directory: directory(posts,lang),
    sections: Object.fromEntries(posts.map(post=>[post.id,articleData(post).sections])),
  });
  const id = lang + '-' + createHash('sha256').update(body).digest('hex').slice(0,16);
  return { id, body };
}
