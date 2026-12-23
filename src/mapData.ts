import points from './data/map/points.json';
import safeInfo from './data/map/safeInfo.json';
import bankTake from './data/map/bankTake.json';
import placeHints from './data/map/placeHints.json';
import { z } from 'astro:content';
import vehicles from './data/vehicles.json';
import weapons from './data/weapons.json';

// Never strip a special edition or quest suffix when connecting to a base model.
const models = {
  vehicle: new Map(vehicles.map(item => [item.name,item] as const)),
  weapon: new Map(weapons.map(item => [item.name,item] as const)),
};
const spellings = new Map([
  ['Rocket Launcher H-AT','Hauners H-AT'], ['Hauners H-AT Rocket Launchers','Hauners H-AT'],
  ['Hauners H-AT Rocket Launcher (Casa Guardia roof)','Hauners H-AT'],
  ['Molotov Cocktails','Molotov Cocktail'], ['Molotov','Molotov Cocktail'], ['Golf Clubs','Golf Club'],
  ['Sticky Bombs','Sticky Bomb'], ['Frag Grenades','Frag Grenade'],
  ["Imponte Phoenix ('77)", "'77 Imponte Phoenix"], ["Imponte '77 Phoenix", "'77 Imponte Phoenix"],
  ["Imponte Phoenix '77", "'77 Imponte Phoenix"], ['Duke 556 Assault Rifle','Duke 556'],
  ['SM-69 Sniper Rifle','Shrewsbury SM-69'], ['FF-SR Sniper Rifle','Fairview FF-SR'],
  ['Fairview FF-SR Sniper Rifle (billboard)','Fairview FF-SR'],
]);
// Keep reported combinations as strings, including any leading zeroes.
const safeSchema=z.object({
  mode:z.enum(['fixed','reported','variable','onsite','free','clue','required','unknown']),
  codes:z.array(z.string().regex(/^\d{4,6}$/)).nonempty().optional(),
  cash:z.number().int().positive().optional(),
  cashMax:z.number().int().positive().optional(),
  alsoFree:z.literal(true).optional(),
  note:z.tuple([z.string().min(1),z.string().min(1)]).optional(),
}).strict().refine(s=>!s.cashMax || (!!s.cash && s.cashMax>s.cash))
  .refine(s=>s.mode==='fixed'?s.codes?.length===1:s.mode==='reported'?!!s.codes:s.mode==='variable'||!s.codes);
const banks=new Map(Object.entries(bankTake));
const localizedHint=z.tuple([z.string().trim().min(1),z.string().trim().min(1)]);
const hintSchema=z.object({
  landmark:localizedHint.optional(),
  entrance:localizedHint.optional(),
  reference:z.object({name:localizedHint,x:z.number().min(0).lt(1024),y:z.number().min(0).lt(1024)}).strict().optional(),
}).strict().refine(h=>h.landmark || h.entrance,'Missing landmark or entrance');
const hints=new Map(Object.entries(placeHints).map(([id,hint])=>[id,hintSchema.parse(hint)] as const));
const safes=new Map(Object.entries(safeInfo).map(([id,info])=>[id,safeSchema.parse(info)] as const));
const safeIds=new Set(points.pins.filter(p=>p.group==='safe').map(p=>p.id));
for(const id of safes.keys()) if(!safeIds.has(id)) throw new Error('Missing safe pin: '+id);
export const pins = points.pins.map(({group,name,...rest}) => {
  const model = (group === 'vehicle' || group === 'weapon') && models[group].get(spellings.get(name) ?? name);
  const alias = 'alias' in rest ? rest.alias : '';
  if (typeof alias !== 'string') throw new Error('Invalid map alias: ' + rest.id);
  return { ...rest, group, name, item: model ? model.id : '', alias: (model && model.alias) || alias.trim(),
    hint:hints.get(rest.id),safe:safes.get(rest.id),bank:group==='bank'?banks.get(rest.id):undefined };
});
export const towns = points.towns;
const ids = new Set<string>();
for (const pin of pins) {
  const ref=pin.hint?.reference;
  if (ref && ref.x===pin.x && ref.y===pin.y) throw new Error('Reference overlaps pin: '+pin.id);
  if (ids.has(pin.id) || !pin.id || !pin.name || ![pin.x,pin.y].every(n=>Number.isFinite(n)&&n>=0&&n<1024)) {
    throw new Error('Invalid map location: ' + pin.id);
  }
  ids.add(pin.id);
}
for (const id of hints.keys()) if (!ids.has(id)) throw new Error('Unknown place hint pin: '+id);
export const mapCounts = new Map<string,number>();
for (const p of pins) if (p.item) {
  const key = p.group + 's/' + p.item;
  mapCounts.set(key,(mapCounts.get(key) ?? 0) + 1);
}
const diveSites = pins.filter(p=>p.group==='underwater');
if (diveSites.length !== 33 || new Set(diveSites.map(p=>p.x+','+p.y)).size !== 33) {
  throw new Error('Review underwater checklist total');
}
