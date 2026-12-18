import { getCollection, type CollectionEntry } from 'astro:content';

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

export async function guides(lang: Lang) {
  const preview = import.meta.env.DEV && import.meta.env.MODE === 'development';
  return (await getCollection(lang)).filter(p => preview || !p.data.draft)
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf() || a.id.localeCompare(b.id));
}
export const guideUrl = (p: Guide) => `/${p.collection}/${p.data.category}/${p.id}/`;
