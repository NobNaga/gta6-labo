import { getCollection, type CollectionEntry } from 'astro:content';
import sharp from 'sharp';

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
  return post.data.spoiler === true;
}

export const defaultGuideImage = '/assets/guide-default.webp';
// The production build writes these smaller files after Astro copies public/.
export const thumbnail = (src:string) => import.meta.env.DEV ? src :
  src.replace(/^\/assets\/((?:thumb-[\w-]+|guide-default)\.webp)$/, '/assets/preview/$1');
const images = new Map<string, Promise<string>>();
const dimensions = new Map<string,{width:number;height:number}>();
export const coverDimensions = (src:string) => dimensions.get(src);
function guideImage(path?:string):string|Promise<string> {
  const src=path || defaultGuideImage;
  if (!src.startsWith('/assets/')) return src;
  // Decode each file once per build. A text file containing Base64 can have a .webp extension.
  const cached = images.get(src);
  if (cached && !import.meta.env.DEV) return cached;
  const checked = sharp('public' + src).rotate().raw().toBuffer({resolveWithObject:true}).then(({info}) => {
    dimensions.set(src,{width:info.width,height:info.height});
    return src;
  }).catch((err) => {
    if (src===defaultGuideImage) throw err;
    console.warn('[thumbnail] ' + src + ' が未登録か画像として読み込めません。共通画像を使用します。');
    return guideImage(defaultGuideImage);
  });
  images.set(src, checked);
  return checked;
}

async function publicGuide(post: Guide): Promise<Guide> {
  const image = await guideImage(post.data.image);
  post = { ...post, data: { ...post.data, image } };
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
  const posts = (await getCollection(lang)).filter(p => preview || !p.data.draft);
  return (await Promise.all(posts.map(publicGuide)))
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf() || a.id.localeCompare(b.id));
}
export const guideUrl = (p: Guide) => `/${p.collection}/${p.data.category}/${p.id}/`;
