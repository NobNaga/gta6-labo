import { z } from 'astro:content';
import sharp from 'sharp';
import { defaultGuideImage, type Lang } from './guides';
import vehicles from './data/vehicles.json';
import weapons from './data/weapons.json';

const groups = {
  vehicles: {
    super: ['スーパーカー','Supercars'], sports: ['スポーツカー','Sports'], suv: ['SUV','SUVs'],
    bike: ['バイク','Bikes'], muscle: ['マッスルカー','Muscle'],
    heli: ['ヘリ','Helicopters'], plane: ['飛行機','Planes'], boat: ['ボート','Boats'],
    sedan:['セダン','Sedans'], coupe:['クーペ','Coupes'], pickup:['ピックアップ','Pickups'],
    offroad:['オフロード','Off-road'], cycle:['自転車','Bicycles'],
  },
  weapons: {
    pistol: ['ハンドガン','Pistols'], assault: ['ライフル','Rifles'], smg: ['SMG','SMGs'],
    shotgun: ['ショットガン','Shotguns'], sniper: ['狙撃銃','Sniper rifles'], lmg: ['機関銃','Machine guns'],
    melee: ['近接武器','Melee'], throw: ['投擲武器','Throwables'],
    launcher:['ランチャー','Launchers'],
  },
};
export type Catalog = keyof typeof groups;
const metrics = {
  vehicles: { speed: ['速度','Speed'], accel: ['加速','Acceleration'], road: ['舗装路','On-road'], dirt: ['悪路','Off-road'],
    registration: ['登録費','Reg. fee'], sale: ['売却例','Sale'] },
  weapons: { damage: ['威力','Damage'], range: ['射程','Range'], capacity: ['装弾数','Capacity'], price: ['価格','Price'] },
};
const score = z.number().min(0).max(10).optional();
const name = z.string().trim().min(1);
const localized = z.object({ ja: name, en: name }).optional();
const dollars = z.number().int().nonnegative().optional();
const item = z.object({
  id: name.regex(/^[a-z0-9-]+$/), category: name, name, alias: name.optional(),
  location: localized,
  image: z.object({
    file: name.regex(/^[a-z0-9-]+\.(webp|jpg|png)$/),
    kind: z.enum(['capture','licensed']), rightsChecked: z.literal(true),
  }).strict().optional(),
});
const schema = {
  vehicles: item.extend({ speed: score, accel: score, road: score, dirt: score, registration: dollars, sale: dollars, free: localized }).strict(),
  weapons: item.extend({ damage: score, range: score, capacity: z.number().int().positive().optional(), price: dollars }).strict(),
};
const folder = '/assets/catalog/';
type Media = { src: string; label: string };
const checked = new Map<string, Promise<boolean>>();
function available(src: string) {
  const seen = checked.get(src);
  if (seen && !import.meta.env.DEV) return seen;
  const result = sharp('public' + src).raw().toBuffer().then(() => true, () => {
    console.warn('[catalog] Could not decode ' + src);
    return false;
  });
  checked.set(src, result);
  return result;
}
export async function catalog(kind: Catalog, lang: Lang) {
  const ja = lang === 'ja';
  const cars = kind === 'vehicles';
  const pos = ja ? 0 : 1;
  const backup = [{ src: defaultGuideImage, label: ja ? '共通画像' : 'Site image' }];
  const icon = folder + kind + '.svg';
  if (await available(icon)) backup.unshift({ src: icon, label: ja ? '共通アイコン' : 'General icon' });
  const categories = await Promise.all(Object.entries(groups[kind]).map(async ([id, labels]) => {
    const media: Media[] = [...backup];
    const src = folder + id + (cars ? '.webp' : '.svg');
    if (!['cycle','pickup','sedan','coupe','offroad','launcher'].includes(id) && await available(src)) media.unshift({ src, label: cars
      ? (ja ? 'イメージ画像' : 'Illustration') : (ja ? 'カテゴリアイコン' : 'Category icon') });
    return { id, label: labels[pos], media };
  }));
  const fields = Object.entries(metrics[kind]).map(([key, labels]) => ({
    key, label: labels[pos], money: ['registration','sale','price'].includes(key),
  }));
  const seen = new Set<string>();
  const entries = schema[kind].array().parse(cars ? vehicles : weapons);
  const items = await Promise.all(entries.map(async entry => {
    const group = categories.find(g => g.id === entry.category);
    if (!group || seen.has(entry.id)) throw new Error('Check catalog ID/category: ' + kind + '/' + entry.id);
    seen.add(entry.id);
    const media = [...group.media];
    if (entry.image && await available(folder + entry.image.file)) {
      media.unshift({ src: folder + entry.image.file, label: entry.image.kind === 'capture'
        ? (ja ? 'ゲーム画面' : 'Game capture') : (ja ? '許諾画像' : 'Licensed image') });
    }
    const values = fields.map(({key, money}) => {
      const value: unknown = (entry as Record<string, unknown>)[key];
      if (typeof value !== 'number') return { raw: null, display: '—' };
      return { raw: value, display: money ? '$' + value.toLocaleString('en-US')
        : key === 'capacity' ? value + (ja ? '発' : '') : value.toFixed(1) };
    });
    const guide = cars ? (['plane','heli'].includes(group.id) ? 'aircraft-controls' :
      group.id === 'boat' ? 'swimming-and-boats' : ['bike','cycle'].includes(group.id) ? 'bicycles-and-bikes' : 'driving-controls')
      : group.id === 'melee' ? 'melee-combat' : 'shooting-controls';
    return { id: entry.id, name: entry.name, alias: entry.alias, category: group.id, label: group.label, media, values,
      free: 'free' in entry ? entry.free?.[lang] : undefined,
      location: entry.location?.[lang], guide: '/' + lang + '/howto/' + guide + '/' };
  }));
  return { categories, fields, items };
}
