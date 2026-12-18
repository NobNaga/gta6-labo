import { getCollection, type CollectionEntry } from 'astro:content';
import { existsSync } from 'node:fs';

export const languages = ['ja', 'en'] as const;
export type Lang = typeof languages[number];
export type Guide = CollectionEntry<Lang>;
export const categories = {
  howto: { ja: '操作方法・設定', en: 'Controls & Settings' },
  basics: { ja: '基本情報', en: 'Basics' },
  system: { ja: 'システム解説', en: 'Systems' },
  missions: { ja: 'ミッション', en: 'Missions' },
  collectibles: { ja: '収集・やり込み', en: 'Collectibles' },
  news: { ja: 'ニュース', en: 'News' },
};
export type Category = keyof typeof categories;
export const slugs = Object.keys(categories) as Category[];

export function hasSpoilers(post: Guide) {
  return post.data.spoiler ?? post.data.category === 'missions';
}

const warned = new Set<string>();
function publicGuide(post: Guide): Guide {
  // Editors sometimes commit Markdown before the optional thumbnail. Recheck on each build.
  const image = post.data.image;
  if (image?.startsWith('/assets/') && !existsSync('public' + image)) {
    if (!warned.has(image)) {
      console.warn('[thumbnail] ' + image + ' が未登録です。記事の画像を省略し、共有には共通画像を使用します。');
      warned.add(image);
    }
    post = { ...post, data: { ...post.data, image: undefined } };
  }
  // Keep story details out of titles, link tooltips, saved lists and share text.
  if (!hasSpoilers(post)) return post;
  const title = post.data.title.split(/｜| \| /)[0].trim();
  const description = post.collection === 'ja'
    ? title + 'の詳細を紹介します。ストーリーに関わる内容は、記事内で選択して表示できます。'
    : title + '. This guide contains story spoilers. Choose when to reveal the details.';
  return { ...post, data: { ...post.data, title, description } };
}

export async function guides(lang: Lang) {
  const preview = import.meta.env.DEV && import.meta.env.MODE === 'development';
  return (await getCollection(lang)).filter(p => preview || !p.data.draft)
    .map(publicGuide)
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf() || a.id.localeCompare(b.id));
}
export const guideUrl = (p: Guide) => `/${p.collection}/${p.data.category}/${p.id}/`;
