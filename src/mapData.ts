import points from './data/map/points.json';
import vehicles from './data/vehicles.json';
import weapons from './data/weapons.json';

// Never strip a special edition or quest suffix when connecting to a base model.
const models = {
  vehicle: new Map(vehicles.map(item => [item.name,item] as const)),
  weapon: new Map(weapons.map(item => [item.name,item] as const)),
};
const spellings = new Map([
  ["Imponte Phoenix ('77)", "'77 Imponte Phoenix"], ["Imponte '77 Phoenix", "'77 Imponte Phoenix"],
  ["Imponte Phoenix '77", "'77 Imponte Phoenix"], ['Duke 556 Assault Rifle','Duke 556'],
  ['SM-69 Sniper Rifle','Shrewsbury SM-69'], ['FF-SR Sniper Rifle','Fairview FF-SR'],
  ['Fairview FF-SR Sniper Rifle (billboard)','Fairview FF-SR'],
]);
export const pins = points.pins.map(({group,name,...rest}) => {
  const model = (group === 'vehicle' || group === 'weapon') && models[group].get(spellings.get(name) ?? name);
  return { ...rest, group, name, item: model ? model.id : '', alias: model ? model.alias : '' };
});
export const towns = points.towns;
const ids = new Set<string>();
for (const pin of pins) {
  if (ids.has(pin.id) || !pin.id || !pin.name || ![pin.x,pin.y].every(n=>Number.isFinite(n)&&n>=0&&n<1024)) {
    throw new Error('Invalid map location: ' + pin.id);
  }
  ids.add(pin.id);
}
export const mapCounts = new Map<string,number>();
for (const p of pins) if (p.item) {
  const key = p.group + 's/' + p.item;
  mapCounts.set(key,(mapCounts.get(key) ?? 0) + 1);
}
const diveSites = pins.filter(p=>p.group==='underwater');
if (diveSites.length !== 33 || new Set(diveSites.map(p=>p.x+','+p.y)).size !== 33) {
  throw new Error('Review underwater checklist total');
}
