import type {pins} from './mapData';

type Pin=typeof pins[number];
// A single saved location, visible in both the original package set and the code guide.
export const shedId='hidden-package-331';
export const labId='safe-070';
export const inSafeGuide=(p:Pin)=>p.group==='safe'||p.id===shedId;
export const shedTerms='0212 ペリカンバレー 桟橋小屋 ボート小屋 金庫 暗証番号 Pelican Valley boathouse boat shed door code Crabshack';
const cash=(n:number)=>'$'+n.toLocaleString('en-US');

export function matchesSafe(p:Pin,filter:string) {
  if(!filter) return true;
  if(p.id===shedId)return filter==='fixed';
  if(filter==='cash') return !!p.safe?.cash;
  if(filter==='high') return (p.safe?.cash??0)>=1000;
  if(filter==='variable') return ['variable','onsite','clue'].includes(p.safe?.mode??'');
  return p.safe?.mode===filter;
}

const names:Record<string,string>={
    'safe-001':'カーター採掘ボートハウス','safe-004':'ブルックス・ボートワークス倉庫',
    'safe-006':'ブルックス・ボートワークス事務所','safe-009':'ラ・カスカラ・モーテル',
    'safe-012':'ファームフィックスの研究室','safe-015':'キングピン・ボウリング',
    'safe-022':'ジャンジャックのガレージ','safe-023':'レオニダ・キャリア倉庫',
    'safe-042':'オーシャンビーチの酒屋','safe-043':'サウスウィンドの給油所',
    'safe-070':'廃研究所の金庫','safe-075':'ハックス・ポンプ＆ゴー','safe-079':'エバーグリーン・キャビン周辺の金庫',
    'safe-120':'ポーンシティ','safe-133':'モーテル103号室',
    'safe-136':'バイスシティ・ナルコス事務所','safe-141':'ラモンズ・グロサリーズ',
    'safe-142':'グローブオイル・フードセンター','safe-143':'ライトー・キャッシュ＆キャリー',
    'safe-312':'警備室の金庫','safe-313':'アンブロシアの酒屋','safe-319':'ゼロ・フードマート（南ケリー郡）',
};

export function safeName(p:Pin,ja:boolean,label:string) {
  if(p.id===shedId)return ja?'ペリカンバレーの桟橋小屋（扉）':'Pelican Valley boathouse door';
  if(p.id===labId)return ja?'ペリカンバレーの廃研究所（金庫）':'Pelican Valley lab safe';
  // Some upstream labels include a code or payout without its level of certainty.
  const clean=label.replace(/\s*\((?:code \d+|no code|unlocked|\$[\d,]+)\)$/i,'');
  const title=(ja && names[p.id])||clean;
  return /^(safe|金庫)$/i.test(title)?title+' #'+p.id.slice(5):title;
}

export function safeTag(p:Pin,ja:boolean,filter:string) {
  if(p.id===shedId)return ja?'扉 0212':'Door 0212';
  const s=p.safe;
  if(s?.cash && filter!=='fixed') return cash(s.cash)+(s.cashMax?'+':'');
  if(s?.mode==='fixed') return s.codes![0];
  if(s?.mode==='reported') return ja?'報告':'Tips';
  if(s?.mode==='clue'||p.id==='safe-079') return ja?'ヒント':'Hint';
  return '';
}

export function safeReadout(p:Pin,ja:boolean,compact=false) {
  const s=p.safe,mode=s?.mode??'unknown';
  const t=(j:string,e:string)=>ja?j:e;
  const box=document.createElement(compact?'span':'div');
  box.className=compact?'safe-summary':'safe-info';
  function part(cls:string,text:string) {
    const el=document.createElement('span');
    el.className=cls;
    el.textContent=text;
    box.append(el);
  }
  if(p.id===shedId) {
    part('safe-code',t('小屋の扉 0212','Boathouse door 0212'));
    if(!compact)part('safe-hint',t('研究所の金庫（0072）の中に扉の番号のメモがあります。小屋の中にはバッグがあります。','The note inside the lab safe (0072) gives the door code. Look for a bag inside the shed.'));
    return box;
  }
  if(p.bank) {
    const {min,max,vault}=p.bank;
    part('safe-money',t('強盗全体の見込み ','Estimated total take ')+cash(min)+'–'+cash(max));
    if(!compact) part('safe-hint',vault
      ?t('大型金庫室。第4章終盤に解放。警備員が扉を開けるのを待つ。','Vault unlocked late in Chapter 4. Wait for a guard to open it.')
      :t('銀行の金庫の番号は毎回変わります。現地のPCやメモで確認。','Safe codes change each time. Check computers and notes on site.'));
    return box;
  }
  if(p.id==='safe-079') {
    part('safe-door',t('小屋2階の扉 7304（事前に撮影が必要）','Upstairs door 7304 · photos required'));
    if(!compact) {
      part('safe-hint',t('第2章クリア後、海底のBURG施設とワトソン湾のポッパーズでメールを各1通撮影。','After Chapter 2, photograph the emails at the underwater BURG facility and Poppers in Watson Bay.'));
      part('safe-hint',t('扉の奥の箱に約$60,000〜$67,200相当の宝石。','Jewelry in a separate box behind the door is reportedly worth $60,000–$67,200.'));
    }
  }
  if(s?.cash) part('safe-money',t('現金の報告 ','Reported cash ')+cash(s.cash)+(s.cashMax?'–'+cash(s.cashMax):''));
  if(mode==='fixed') {
    part('safe-code',t('固定番号 ','Fixed code ')+s!.codes![0]);
  } else if(mode==='reported') {
    part('safe-example',t('報告例 ','Reported ')+s!.codes!.join(' / '));
    if(!compact && !s?.note) part('safe-hint',t('固定かは未確認。現地の情報を優先。','May vary. Check the current code on site.'));
  } else if(mode==='variable') {
    part('safe-variable',t('変動・現地で確認','Variable · check on site'));
    if(!compact) {
      if(!s?.note) part('safe-hint',t('近くのメモやPC、店員から今回の番号を確認。','Check nearby notes, computers or staff for the current code.'));
    }
  } else if(mode==='free') part('safe-free',t('番号不要','No code needed'));
  else if(mode==='onsite') part('safe-variable',t('番号が必要なら毎回現地で確認','If locked, check for a code each visit'));
  else if(mode==='clue') part('safe-clue',t('番号の手がかり','Code clue'));
  else if(mode==='required') part('safe-clue',t('番号が必要・番号未確認','Code needed · unknown'));
  else if(p.id!=='safe-079' && (!compact || !s?.cash)) part('safe-unknown',t('暗証番号の情報なし','No code information'));
  if(!compact) {
    if(s?.alsoFree) part('safe-hint',t('同じ地点のもう1台は番号不要。','A second safe here needs no code.'));
    if(s?.note) part('safe-hint',s.note[ja?0:1]);
    if(mode==='variable' && s?.codes) {
      const past=document.createElement('details');
      past.className='safe-past';
      const summary=document.createElement('summary');
      summary.textContent=t('過去の番号例','Past code examples');
      past.append(summary,s.codes.join(' / '));
      box.append(past);
    }
  }
  return box;
}
