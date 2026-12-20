// Offline copies are explicitly created from the Saved screen. Never cache network traffic here.
const prefix='gta6labo-offline-v1-';
self.addEventListener('install', event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event=>event.waitUntil(self.clients.claim()));

async function stored(path,lang) {
  try {
    for(const code of lang?[lang]:['ja','en']) {
      const hit=await caches.match(path,{cacheName:prefix+code,ignoreVary:true});
      if(hit) return hit;
    }
  } catch { /* Private browsing may disable Cache Storage. */ }
}

function unavailable(lang) {
  const ja=lang==='ja';
  const links=[['saved','保存した記事','Saved guides'],['map','攻略マップ','Map'],['controls','操作早見表','Controls']];
  return new Response(`<!doctype html><html lang="${lang}"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>GTA6 Labo · Offline</title>
    <body style="background:#0d0e19;color:white;font:1rem/1.6 system-ui;padding:12vh 6vw">
    <strong>GTA6 Labo</strong><h1 style="font-size:1.35rem">${ja?'このページは未保存です':'This page is unavailable offline'}</h1>
    <p>${ja?'通信が戻ったら再読み込みしてください。':'Reconnect and reload this page.'}</p>
    ${links.map(([path,j,e])=>`<a style="display:block;padding:12px 0;color:#80ecfa" href="/${lang}/${path}/">${ja?j:e}</a>`).join('')}
    </body></html>`,{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}

self.addEventListener('fetch', event=>{
  const req=event.request;
  if(req.method!=='GET' || req.headers.has('range')) return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin) return;
  const path=url.pathname;
  const lang=path.match(/^\/(ja|en)\//)?.[1];
  const page=req.mode==='navigate' && lang;
  const hashed=/^\/(_astro|search-data)\//.test(path);
  if(!page && !hashed && !/^\/(map-points|icons)\/|^\/assets\/(sunset\.svg|guide-default\.webp|catalog\/(vehicles|weapons)\.svg)$|^\/(ja|en)\/app\.webmanifest$/.test(path)) return;
  event.respondWith((async()=>{
    if(hashed && req.cache!=='reload') {
      const hit=await stored(path);
      if(hit) return hit;
    }
    try {
      return await fetch(req);
    } catch {
      const hit=await stored(path,lang);
      if(hit) return hit;
      if(page) return unavailable(lang);
      return Response.error();
    }
  })());
});
