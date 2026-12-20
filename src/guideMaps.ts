import { parseFragment } from 'parse5';
import { pins } from './mapData';
import { inSafeGuide, labId, shedId } from './mapSafes';
import { guideUrl, hasSpoilers, type Guide, type Lang } from './guides';
import sections from './data/map/categories.json';

const groups = new Map(sections.flatMap(s => s.items.map(([key,ja,en]) => [key,{ja,en}] as const)));
const subsets: Record<string,string> = { spray:"Pay 'n' Spray", modshop:'Mod shop' };
export const mapSets = new Map([...groups.keys()].map(key => [key,pins.filter(p => p.group===key)]));
for (const id of [labId,shedId]) if (!pins.some(p=>p.id===id)) throw Error('Missing Pelican Valley pin '+id);
mapSets.set('safe',pins.filter(inSafeGuide));
for (const [key,type] of Object.entries(subsets)) mapSets.set(key,pins.filter(p => p.type===type));
const byId = new Map(pins.map(p => [p.id,p]));

function resolve(token:string, label:string, lang:Lang) {
  const [kind,key] = token.split(':');
  const single = kind === 'pin';
  const point = single ? byId.get(key) : undefined;
  const set = single ? point?.group : key;
  const results = set ? mapSets.get(set) : undefined;
  if (!set || !results?.length) throw new Error('地図のIDを確認してください ' + token + ' / ' + label);
  const group = results[0].group;
  const query = new URLSearchParams({group});
  if (point) query.set('pin',point.id);
  if (Object.hasOwn(subsets,set)) query.set('q',subsets[set]);
  return { key, set, single, label, group, groupLabel:groups.get(group)![lang],
    count:single?1:results.length, href:'/'+lang+'/map/?'+query.toString() };
}
export type GuideMap = ReturnType<typeof resolve>;

export function mappedBlocks(html:string,lang:Lang) {
  const parts: (string|GuideMap)[] = [];
  let offset=0;
  if (html.includes('data-guide-map')) {
    for (const node of parseFragment(html,{sourceCodeLocationInfo:true}).childNodes) {
      if (!('tagName' in node) || node.tagName!=='p') continue;
      const token=node.attrs.find(a=>a.name==='data-guide-map')?.value;
      if (!token) continue;
      const loc=node.sourceCodeLocation!;
      const label=node.childNodes.map(n=>'value' in n?n.value:'').join('');
      parts.push(html.slice(offset,loc.startOffset),resolve(token,label,lang));
      offset=loc.endOffset;
    }
  }
  parts.push(html.slice(offset));
  return parts;
}

// Exact locations take precedence over shop types and broader categories.
export function guideIndex(posts:Guide[]) {
  const index:Record<string,{title:string;href:string;spoiler:boolean}[]>={};
  for (const post of posts) {
    if (post.data.draft) continue;
    for (const part of mappedBlocks(post.rendered?.html ?? '',post.collection)) {
      if (typeof part==='string') continue;
      const key=part.single?'pin:'+part.key:Object.hasOwn(subsets,part.set)?'type:'+subsets[part.set]:'group:'+part.group;
      const links=index[key]??=[];
      const href=guideUrl(post);
      if (!links.some(l=>l.href===href)) links.push({href,title:post.data.title.split(/｜| \| /)[0],spoiler:hasSpoilers(post)});
    }
  }
  return index;
}
