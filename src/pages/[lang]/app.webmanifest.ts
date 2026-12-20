import { languages, type Lang } from '../../guides';

export function getStaticPaths() {
  return languages.map(lang=>({params:{lang}}));
}
export function GET({params:{lang}}:{params:{lang:Lang}}) {
  const base='/'+lang+'/';
  return new Response(JSON.stringify({
    id:base, name:lang==='ja'?'GTA6 Labo 攻略ガイド':'GTA6 Labo Guides',
    short_name:'GTA6 Labo', lang, start_url:base, scope:base, display:'standalone',
    theme_color:'#0d0e19', background_color:'#0d0e19',
    icons:[192,512].map(size=>({src:'/icons/'+size+'.png',sizes:size+'x'+size,type:'image/png'})),
    shortcuts:[['saved','お気に入り','Saved'],['map','攻略マップ','Map'],['controls','操作早見表','Controls']]
      .map(([path,ja,en])=>({name:lang==='ja'?ja:en,url:base+path+'/'})),
  }),{headers:{'Content-Type':'application/manifest+json'}});
}
