import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';

const read=path=>readFileSync('dist'+path,'utf8');
const assets=readdirSync('dist/_astro').filter(name=>/\.(js|css|bin)$/.test(name)).map(name=>'/_astro/'+name);
assets.push('/assets/sunset.svg','/assets/guide-default.webp','/icons/180.png','/icons/192.png','/icons/512.png');
assets.push('/assets/catalog/vehicles.svg','/assets/catalog/weapons.svg');
for(const lang of ['ja','en']) {
  const root='/'+lang+'/';
  const pages=['','controls/','saved/','map/','vehicles/','weapons/','money/','progress/','search/'].map(path=>root+path);
  const index=read(root+'search/index.html').match(/data-index="(\/search-data\/[^"]+\.json)"/)?.[1];
  if(!index || !index.startsWith('/search-data/'+lang+'-')) throw Error('Missing search data for '+lang);
  const core=[...assets,...pages,index,root+'app.webmanifest'];
  for(const url of core) {
    if (!existsSync('dist'+url+(url.endsWith('/')?'index.html':''))) throw Error('Missing offline file '+url);
  }
  const maps={};
  for(const category of ['howto','basics','system','missions','collectibles','news']) {
    const dir=root+category+'/';
    if(!existsSync('dist'+dir)) continue;
    for(const entry of readdirSync('dist'+dir,{withFileTypes:true})) {
      if(!entry.isDirectory()) continue;
      const url=dir+entry.name+'/';
      const html=read(url+'index.html');
      maps[url]=[...html.matchAll(/class="guide-map" data-set="([\w-]+)"/g)].map(m=>'/map-points/'+m[1]+'.json');
    }
  }
  writeFileSync('dist'+root+'offline.json',JSON.stringify({core,maps}));
}
