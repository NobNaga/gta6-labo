// Run on the actual static output before Cloudflare publishes it. No network access needed.
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'parse5';
import sharp from 'sharp';

// The fallback must work even if every published article currently has its own image.
await sharp('dist/assets/guide-default.webp').raw().toBuffer();

const read = path => readFileSync('dist/' + path, 'utf8');
const files = new Set(readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => (entry.parentPath + '/' + entry.name).replaceAll('\\', '/').replace(/^dist\//, '')));
const origin = 'https://gta6labo.com';
const pages = new Map();
const links = [];
const problems = new Set();
const sitemap = [...files].filter(file => /^sitemap-\d+\.xml$/.test(file)).map(read).join('');
const articles = JSON.parse(read('article-ids.json'));
const mapPoints = JSON.parse(readFileSync('src/data/map/points.json','utf8')).pins;
const hints = JSON.parse(readFileSync('src/data/map/placeHints.json','utf8'));
const landmarks = JSON.parse(readFileSync('src/data/map/landmarks.json','utf8'));
for (const {ja,en,x,y,zoom} of landmarks) {
  if (!ja?.trim() || !en?.trim() || ![x,y].every(n=>Number.isFinite(n)&&n>=0&&n<1024) ||
      !Number.isInteger(zoom) || zoom<0 || zoom>8) throw Error('Invalid map landmark: '+en);
}
for (const {reference} of Object.values(hints)) {
  if (!reference) continue;
  const matched=landmarks.find(place=>place.en===reference.name[1]);
  if (matched && (matched.x!==reference.x || matched.y!==reference.y || matched.ja!==reference.name[0]))
    throw Error('Inconsistent reference and landmark: '+matched.en);
}
const embeddedHints = new Map();
for (const group of new Set(mapPoints.filter(p=>hints[p.id]).map(p=>p.group))) {
  for (const pin of JSON.parse(read('map-points/'+group+'.json')).pins) {
    if (pin.hint) embeddedHints.set(pin.id,pin.hint);
  }
}
const catalogAliases = new Map();
for (const group of ['vehicle','weapon']) {
  const items = JSON.parse(readFileSync('src/data/'+group+'s.json','utf8'));
  for (const item of items) catalogAliases.set(group+'/'+item.id,item.alias);
}
for(const pick of JSON.parse(readFileSync('src/data/picks.json','utf8'))) {
  if(pick.draft) continue;
  for(const id of pick.guides??[]) {
    if(!articles.ja.includes(id) || !articles.en.includes(id))
      throw Error('厳選動画・投稿の関連記事IDが見つかりません '+id+' / '+pick.url);
  }
}
const fail = (page, reason) => problems.add(page + '  ' + reason);

if (!read('404.html').includes('noindex') || !files.has('sw.js')) throw Error('Missing 404 page or service worker');
for (const lang of ['ja','en']) {
  const root='/'+lang+'/';
  const {core,maps}=JSON.parse(read(lang+'/offline.json'));
  const index=JSON.parse(read(core.find(path=>path.startsWith('/search-data/')).slice(1)));
  const manifest=JSON.parse(read(lang+'/app.webmanifest'));
  if(manifest.start_url!==root || !core.includes(root)) fail(root,'起動先の設定を確認してください');
  for(const {src,sizes} of manifest.icons) {
    const {width,height}=await sharp('dist'+src).metadata();
    if(sizes!==width+'x'+height) fail(root,'アイコンのサイズが一致しません '+src);
  }
  for(const path of [...core,...Object.keys(maps),...Object.values(maps).flat()]) links.push([root,path]);
  for(const id of articles[lang]) {
    if(!index.sections[id]?.length || !Object.keys(maps).some(url=>url.endsWith('/'+id+'/'))) {
      fail(root,'全文検索またはオフラインの対象から漏れています '+id);
    }
  }
}

function walk(node, visit) {
  if (node.tagName) visit(node, Object.fromEntries(node.attrs.map(a => [a.name, a.value])));
  for (const child of node.childNodes ?? []) walk(child, visit);
  if (node.content) walk(node.content, visit);
}

for (const file of files) {
  if (!/^(ja|en)\/.*index\.html$/.test(file)) continue;
  const path = '/' + file.slice(0, -10);
  const ids = new Set();
  const actions = new Set();
  const html = read(file);
  if (html.split('googletagmanager.com/gtag/js?id=').length !== 2 ||
      !html.includes("adsFirst ? 'AW-18647338889' : 'G-JHHY98BYVG'") ||
      ['G-JHHY98BYVG','AW-18647338889'].some(id => html.split("gtag('config', '" + id + "'").length !== 2)) {
    fail(path, 'Google タグの重複または送信先の欠落を確認してください');
  }
  let titles = 0;
  let noindex = false;
  let guide;
  let languageLink;
  const translations = new Map();
  const trophies = new Set();
  const chapterList = /^\/(ja|en)\/missions\/mission-chapter\d+-list\/$/.test(path);
  const likes = [];
  let bodyFound = false;
  pages.set(path, ids);
  walk(parse(html), ({ tagName,childNodes }, attrs) => {
    if (attrs.class === 'prose') bodyFound = childNodes.some(n => ['p','ul','ol','table','h2'].includes(n.tagName));
    // A cached Markdown render can outlive a remark plugin change on the build server.
    if (chapterList && ['td','p','li','strong','em'].includes(tagName) &&
        childNodes.some(n => n.nodeName === '#text' && /【(後戻り不可|時限|任意)】|\[(No Return|Timed|Optional)\]/i.test(n.value))) {
      fail(path,'ミッションのバッジが変換されていません');
    }
    if (attrs.class === 'guide-map') links.push([path, '/map-points/' + attrs['data-set'] + '.json']);
    if (attrs.id === 'atlas-data') {
      const data = JSON.parse(childNodes[0].value);
      const published = new Map(data.pins.map(pin => [pin.id,pin]));
      for (const id of Object.keys(hints)) {
        const hint = published.get(id)?.hint;
        if (!hint || JSON.stringify(hint)!==JSON.stringify(embeddedHints.get(id)))
          fail(path,'建物の案内が攻略マップまたは記事内地図に反映されていません '+id);
      }
      for (const point of mapPoints) {
        const pin = published.get(point.id);
        const expected = catalogAliases.get(point.group+'/'+pin?.item) || point.alias?.trim() || '';
        if (!pin || pin.name !== point.name || (pin.alias ?? '') !== expected)
          fail(path,'地図の地点名または日本語名が一致しません '+point.id);
      }
      for (const row of Object.values(data.related)) for(const guide of row) links.push([path,guide.href]);
    }
    if (attrs.id) {
      if (ids.has(attrs.id)) fail(path, 'IDが重複しています #' + attrs.id);
      ids.add(attrs.id);
    }
    if (attrs['data-action']) {
      const key = attrs['data-action'];
      if (actions.has(key)) fail(path, '操作の保存キーが重複しています ' + key);
      actions.add(key);
    }
    if (tagName === 'h1') titles++;
    if (tagName === 'a' && attrs.class === 'language') languageLink = attrs.href;
    if (tagName === 'link' && attrs.rel === 'alternate' && attrs.hreflang) translations.set(attrs.hreflang, attrs.href);
    if (tagName === 'article') guide = attrs['data-guide-id'];
    if (tagName === 'tr' && attrs['data-trophy']) trophies.add(attrs['data-trophy']);
    if (attrs['data-like'] !== undefined) likes.push(attrs['data-like']);
    if (attrs.name === 'robots') noindex = attrs.content.includes('noindex');
    if (tagName === 'img' && !attrs.src) fail(path, '画像のパスが空です');
    if (attrs.href !== undefined) links.push([path, attrs.href]);
    if (attrs.src) links.push([path, attrs.src]);
    if (attrs.property === 'og:image' || attrs.name === 'twitter:image') links.push([path, attrs.content]);
  });
  if (titles !== 1) fail(path, 'H1は1件必要です');
  if (guide === 'trophy-list' && (trophies.size !== 55 || !html.includes('class="trophy-progress"'))) {
    fail(path, 'トロフィーの進捗欄・55件の保存IDを確認してください');
  }
  if (guide && (likes.length !== 1 || likes[0] !== guide)) fail(path, '記事のいいねの重複・欠落またはIDの不一致');
  if (guide && (!bodyFound || /(?:<p[^>]*>[^<]*::map\[|data-guide-map=)/.test(html))) {
    fail(path,'記事本文が空か、地図の記法が正しくありません');
  }
  if (guide && /【要編集】|最初に結論と、操作できる条件を書きます。|\/assets\/thumb-example\.webp/.test(html)) {
    fail(path, 'テンプレートの仮文または仮画像が残っています');
  }
  const utility = /^\/(ja|en)\/(saved|search)\/$/.test(path);
  if (noindex !== utility || sitemap.includes('<loc>' + origin + path + '</loc>') === utility) {
    fail(path, '検索対象の設定とサイトマップを確認してください');
  }
  if (/^\/(ja|en)\/column\/(?:[^/]+\/)?$/.test(path)) {
    const [, lang, , slug] = path.split('/');
    const other = lang === 'ja' ? 'en' : 'ja';
    const list = other + '/column/';
    const target = slug ? list + slug + '/' : list;
    const paired = files.has(target + 'index.html');
    if (languageLink !== '/' + (paired ? target : list) ||
        (paired ? translations.get(other) !== '/' + target || translations.get(lang) !== path : translations.size))
      fail(path, 'コラムの言語切替または対訳リンクを確認してください');
    if (slug && (!bodyFound || guide || !html.includes('data-column-id="' + slug + '"')))
      fail(path, 'コラムの本文またはIDを確認してください');
    if (slug && !read(lang + '/column/index.html').includes('href="' + path + '"'))
      fail(path, 'コラム一覧にリンクがありません');
  } else if (path.split('/').length === 5) {
    const [, lang, , slug] = path.split('/');
    if (!guide || guide !== slug || !articles[lang]?.includes(slug)) fail(path, '記事IDまたは公開設定を確認してください');
    const other = path.replace(/^\/(ja|en)\//, lang === 'ja' ? '/en/' : '/ja/');
    if (!files.has(other.slice(1) + 'index.html')) fail(path, '対訳の公開状態・カテゴリを確認してください ' + other);
  }
}
for (const [page, value] of links) {
  if (!value?.trim()) { fail(page, 'リンクが空です'); continue; }
  try {
    const url = new URL(value, origin + page);
    if (url.origin !== origin) continue;
    const path = decodeURIComponent(url.pathname).replace(/index\.html$/, '');
    const key = path.endsWith('/') ? path : path + '/';
    if (pages.has(key)) {
      const id = decodeURIComponent(url.hash.slice(1));
      if (id && !pages.get(key).has(id)) fail(page, '見出しがありません ' + value);
    } else if (!files.has(path.slice(1)) && !files.has(key.slice(1) + 'index.html')) {
      fail(page, 'リンク先または画像がありません ' + value);
    }
  } catch {
    fail(page, 'URLの形式を確認してください ' + value);
  }
}
if (!pages.size) throw new Error('公開ページが見つかりません');
if (problems.size) {
  for (const problem of problems) console.error(problem);
  process.exitCode = 1;
} else {
  console.log('Checked ' + pages.size + ' pages, ' + links.length + ' references and the sitemap.');
}
