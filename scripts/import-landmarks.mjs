// Curated orientation labels from Open GTA 6 Map, CC BY 4.0. See docs/map.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import assert from 'node:assert/strict';

function source(file,hash) {
  const data=readFileSync(join(process.argv[2],file+'.json'));
  assert.equal(createHash('sha256').update(data).digest('hex'),hash);
  return new Map(JSON.parse(data).map(p=>[p.id,p]));
}
const locations=source('locations','06cc83f17c6d3cbac588cd96c6642dcea55d04b107e31100d5b795a6f48b6b8d');
const places=source('places','70e5565ec7c271d585343e606b0f4962413211d8a5a9fb3df97124a11ec075ab');
const labels=[];
function add(p,zoom,ja,en=p.name) {
  assert(ja && en && [p.x,p.y].every(n=>Number.isFinite(n)&&n>=0&&n<1024));
  labels.push({x:p.x,y:p.y,zoom,ja,en});
}
function group(prefix,zoom,names) {
  for (const [id,ja] of Object.entries(names)) add(locations.get(prefix+'-'+id.padStart(3,'0')),zoom,ja);
}
group('public-transport',1,{5:'バイスシティ国際空港',11:'アンブロシア飛行場',13:'ポートゲルホーン飛行場',15:'ワトソン湾空港'});
group('landmark',1,{3:'フリーカ・フィールド',5:'レオニダ湖',6:'レオニダ刑務所',8:'カラガ山国立公園',9:'バイスシティ港',19:'グラスリバーズ',20:'レオニダキーズ'});
group('landmark',2,{1:'アンブロシア・レースウェイ',4:'ゲルホーン・レースウェイ',7:'オーシャンビューホテル',10:'サハラ・アリーナ',13:'エバーグリーン・モール',16:'バイスシティ観覧車',21:'バイスシティ水族館',24:'カタランキー灯台',41:'セブンマイル橋',42:'ワイルドランド動物園',52:'カプリ・コンサートホール',56:'タラロコ湖',59:'バイスシティ裁判所',63:'ホテル＆カジノ・コワチャビー'});
group('public-transport',2,{12:'ケリー郡飛行場',14:'ラモックス郡飛行場',16:'LTF飛行場',17:'レナード郡飛行場',18:'サンダウン飛行場',19:'マリアナ郡飛行場',47:'マイルゼロ航空基地'});
group('public-transport',3,{
  1:'アートセンター駅',2:'ポートゲルホーン駅',3:'フリーカ・フィールド駅',4:'VCIAメトロムーバー駅',6:'アンブロシア駅',7:'ダウンタウン駅',8:'カタラン通り駅',
  9:'バイスシティ国際空港駅',10:'ダウンタウン駅（北）',20:'カプリ駅',21:'ワニングサンズ駅',22:'ミルポート駅',23:'レッドヒル駅',24:'ベルビル駅',
  25:'バイスデール郡駅',26:'ラモックス郡駅',27:'ダウンタウン駅（南）',28:'ピーコックベイ駅',29:'VCIA鉄道駅',30:'VCIA地下鉄駅',
  31:'ソルトン駅',32:'ドレイパー島駅',33:'クロスタウン駅',36:'テケスタ駅',38:'裁判所駅',39:'エアポートビレッジ駅',40:'ドレイパー島駅',41:'グレイソン駅'
});
group('police-station',3,{1:'バイスビーチ警察署',2:'アンブロシア警察署',3:'ポートゲルホーン警察署',4:'テケスタ警察署',5:'ワニングサンズ警察署',6:'キーレント警察署',7:'カプリ警察署',8:'ハムレット警察署',9:'ベルビル警察署',10:'ワトソン湾警察署',11:'バイスデール警察署'});
group('hospital',3,{1:'バイスビーチ病院',2:'サウスサイド病院',3:'ロックリッジ病院',4:'ベルビル病院',5:'アンブロシア病院',6:'ダルトン島医療センター',7:'キーレント診療所',8:'ハミルトン診療所',9:'カプリ医療センター'});
add(places.get('L240'),4,'グランド・マジェスティ');
for (const p of locations.values()) {
  if (p.type==='Gas station' && !p.edition) add(p,5,'給油所','Gas station');
}
writeFileSync('src/data/map/landmarks.json','[\n'+labels.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n]\n');
console.log(labels.length,'orientation labels');
