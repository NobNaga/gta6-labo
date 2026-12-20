import type {pins} from './mapData';
type Pin=typeof pins[number];

// Pin IDs stay stable across languages. Route order represents suggested stops only.
const evergreen=[
  ['easter-egg-022','BURGのPCでメールを撮影','Photograph the BURG email'],
  ['convenience-store-021','ポッパーズの奥でメールを撮影','Photograph the email at Poppers'],
  ['safe-079','第2章クリア後、2階の扉に7304を入力','After Chapter 2, enter 7304 upstairs'],
  ['hidden-package-272','部屋の箱から宝石を回収','Collect the jewelry from the box'],
  ['fence-013','ヤスマニで宝石を売却','Sell the jewelry to Yasmani'],
];
export function routes(points:Pin[],ja:boolean) {
  const byId=new Map(points.map(p=>[p.id,p]));
  function stop(id:string) {
    const p=byId.get(id);
    if(!p)throw Error('Missing route stop '+id);
    return p;
  }
  const dive=points.filter(p=>p.group==='underwater');
  // Start in the north, then take the closest remaining dive site in map space.
  const circuit:Pin[]=[];
  while(dive.length) {
    const last=circuit.at(-1);
    const dist=(p:Pin)=>last?Math.hypot(p.x-last.x,p.y-last.y):p.y;
    dive.sort((a,b)=>dist(a)-dist(b));
    circuit.push(dive.shift()!);
  }
  return [
    {id:'evergreen',title:ja?'小屋の宝石':'Evergreen Cabin',pins:evergreen.map(([id])=>stop(id)),
      labels:new Map(evergreen.map(([id,j,e])=>[id,ja?j:e]))},
    {id:'cash',title:ja?'高額金庫巡り':'Cash run',pins:['009','313','112','113','042','136','120'].map(n=>stop('safe-'+n))},
    {id:'dive',title:ja?'水中の発見物':'Dive sites',pins:circuit},
  ];
}
