import { articleData, type ArticleTable } from './articleData';
import { guideUrl, hasSpoilers, type Guide, type Lang } from './guides';

const groups = [
  { id: 'foot', ja: '徒歩・基本', en: 'On foot', guides: ['controls-and-settings','first-person','character-switch'] },
  { id: 'road', ja: '車・バイク', en: 'Vehicles', guides: ['driving-controls','bicycles-and-bikes','fast-travel'] },
  { id: 'flight', ja: '飛行機・ヘリ', en: 'Aircraft', guides: ['aircraft-controls'] },
  { id: 'combat', ja: '射撃・戦闘', en: 'Combat', guides: ['shooting-controls','cover-and-stealth','focus-ability','health-and-armor'] },
  { id: 'melee', ja: '素手格闘', en: 'Melee', guides: ['melee-combat'] },
  { id: 'water', ja: '水泳・ボート', en: 'Water', guides: ['swimming-and-boats'] },
  { id: 'outdoors', ja: '釣り・狩り', en: 'Fishing & hunting', guides: ['fishing','hunting'] },
  { id: 'other', ja: 'その他', en: 'More', guides: ['phone-apps','photo-mode','safehouses'] },
];

// The original basic controls guide uses a list rather than a platform table.
export function onFoot(post: Guide): ArticleTable | undefined {
  if (post.id !== 'controls-and-settings') return;
  const ja = post.collection === 'ja';
  const first = articleData(post).sections.find(s => s.id);
  if (!first) return;
  const rows: string[][] = [];
  for (const line of first.lines) {
    const match = line.match(/^(.+?): (.+)$/);
    if (!match) continue;
    const [, action, input] = match;
    const pair = input.match(ja ? /^(.+?)（Xboxは(.+)）$/ : /^(.+?) \((.+) on Xbox\)$/);
    rows.push([action, pair?.[1] ?? input, pair?.[2] ?? input]);
  }
  if (!rows.length) return;
  return { id: first.id, heading: ja ? '徒歩の基本操作' : 'Basic on-foot controls', headers: [ja ? '操作' : 'Action','PS5','Xbox'], rows };
}

export function reference(posts: Guide[], lang: Lang) {
  const assigned = new Set(groups.flatMap(g => g.guides));
  const byId = new Map(posts.map(post => [post.id, post]));
  return groups.map(group => {
    const slugs = [...group.guides];
    if (group.id === 'other') slugs.push(...posts.map(p => p.id).filter(id => !assigned.has(id)));
    const tables = slugs.flatMap(slug => {
      const post = byId.get(slug);
      if (!post || hasSpoilers(post)) return [];
      let entries = articleData(post).tables.filter(table =>
        (table.headers.includes('PS5') && table.headers.includes('Xbox')) ||
        (slug === 'melee-combat' && ['Input','入力'].includes(table.headers[1]))
      );
      const foot = !entries.length && onFoot(post);
      if (foot) {
        // The guide describes running in its opening paragraph, before the list.
        if (post.body?.includes('L3') && post.body.includes('LS') && /全力疾走|full sprint/.test(post.body)) {
          foot.rows.splice(1, 0, ...(lang === 'ja'
            ? [['走る（ダッシュ）','L3','LS'],['全力疾走','走りながら再度L3','走りながら再度LS']]
            : [['Run','Click L3','Click LS'],['Full sprint','Click L3 again while running','Click LS again while running']]));
        }
        entries = [foot];
      }
      return entries.filter(table => table.rows.length).map(table => {
        const single = !table.headers.includes('Xbox');
        const headers = single ? [table.headers[0], 'PS5'] : table.headers;
        return { ...table, single, headers, href: guideUrl(post) + (table.id ? '#' + table.id : ''), title: post.data.title };
      });
    });
    return { id: group.id, label: group[lang], tables };
  }).filter(group => group.tables.length);
}
