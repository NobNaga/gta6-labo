import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { variants } from './image-tools.mjs';

// Limit transformations to editorial images. Leave catalog captures, QR codes and logos alone.
const directory='dist/assets/';
await mkdir(directory+'preview',{recursive:true});
const stats={ count:0, original:0, published:0, previews:0, previewBytes:0 };
for(const name of (await readdir(directory)).sort()) {
  const columnCover=/^fig-column[\w-]+-eyecatch\.webp$/.test(name);
  const preview=columnCover || /^(thumb-[\w-]+|guide-default)\.webp$/.test(name);
  const diagram=/^fig-[\w-]+\.webp$/.test(name);
  if(!preview && !diagram) continue;
  const input=await readFile('public/assets/'+name);
  let output;
  try {
    output=await variants(input,{preview,diagram,previewWidth:columnCover ? 720 : 192});
  } catch(error) {
    // guides.ts already substitutes the default for an unreadable cover.
    if(!preview || columnCover || name==='guide-default.webp') throw error;
    console.warn('[images] Invalid cover: '+name);
    continue;
  }
  const {full,small}=output;
  if(full!==input) {
    await writeFile(directory+name,full);
    stats.count++;
  }
  if(preview) {
    const list=small && small.length<full.length ? small : full;
    await writeFile(directory+'preview/'+name,list);
    stats.previews++;
    stats.previewBytes+=list.length;
  }
  stats.original+=input.length;
  stats.published+=full.length;
}
console.log('[images]',stats);
