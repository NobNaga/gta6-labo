// Preserve full game names for English search and show the original alongside translations.
const translations = new Map(Object.entries({
  'Fleeca':'フリーカ銀行','Lombank':'ロンバンク','Shorefront':'ショアフロント銀行',
  'Gibson Brothers Bank':'ギブソン・ブラザーズ銀行','Druthers State Bank':'ドラザーズ州立銀行',
  'Towable ATM':'牽引可能なATM','Electric Vehicle Charger':'EV充電器',
  "Pay 'n' Spray":'ペイ＆スプレー',
  'Wrecked Submarine':'沈没した潜水艦', 'Freighter Wreck':'貨物船の残骸', 'Aquatic Bones':'海中の骨',
  'Sailboat Wreck':'ヨットの残骸','Urca de Cinco Torres':'ウルカ・デ・シンコ・トーレス',
  'Wrecked Galleon':'沈没したガレオン船','Nuestra Señora del Ocio':'ヌエストラ・セニョーラ・デル・オシオ',
  'Submerged Fishing Boat':'水没した漁船','Downed Private Jet':'墜落した自家用ジェット',
  'Bobcat Key Carcass':'ボブキャットキーの死骸','Urca de Santa Sierra':'ウルカ・デ・サンタ・シエラ',
  'Leonida Bay Carcass':'レオニダ湾の死骸','Underwater Hotel':'海中ホテル',
  'Nuestra Señora de la Noche':'ヌエストラ・セニョーラ・デ・ラ・ノチェ','Kraken Sculpture':'クラーケン像',
  'Trolley Car Reefs':'路面電車の人工魚礁','Wrecked Sailing Ship':'帆船の残骸',
  'Nuestra Señora Lujuriosa':'ヌエストラ・セニョーラ・ルフリオサ','Capri Sound Carcass':'カプリ湾の死骸',
  'Sunken Helicopter':'海底のヘリコプター','Sunken Fishing Vessel':'沈没した漁船','Selfie Circle':'自撮りサークル',
  'Sunken Fighter Plane':'海底の戦闘機','Old Shipwreck':'古い難破船','Coral Farm':'サンゴ養殖場',
  'Nuestra Señora de la Ética Laxa':'ヌエストラ・セニョーラ・デ・ラ・エティカ・ラクサ',
  'Sunken Yacht':'沈没したヨット','Sunken Passenger Jet':'海底の旅客機',
  'Safe':'金庫','Locked Safe':'施錠された金庫','Cash Box':'現金箱','Mailbox':'郵便受け','Office Safe':'オフィスの金庫',
  'Cocaine Flamingo':'コカイン・フラミンゴ','Cocaine Flamingos':'コカイン・フラミンゴ',
  'Black Loot Box':'黒い戦利品ボックス','Weed':'大麻','Cocaine':'コカイン','Drugs':'薬物','Cash':'現金','Pills':'錠剤',
  'First Aid Box':'救急箱','Purple Drank':'パープルドランク','Weed Stash':'大麻の隠し場所',
  'Molotov Cocktails':'火炎瓶','Sticky Bombs':'粘着爆弾','Hammer':'ハンマー','Wrench':'レンチ',
  'Baseball Bat':'野球バット','Rocket Launcher':'ロケットランチャー','Golf Club':'ゴルフクラブ',
  'Sniper Rifle':'スナイパーライフル','Assassin Pistol':'アサシンピストル','Legendary Shotgun':'レジェンダリーショットガン',
}));
export function japaneseLabel(name:string) {
  const base=name.split(/ \(| - |:/)[0];
  const label=translations.get(base);
  if(label) return label+name.slice(base.length);
  return name.replace(/^Burg Facility /,'BURG施設 ').replace('Stunt Jump','スタントジャンプ');
}
