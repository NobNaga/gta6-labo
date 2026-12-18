import type { Guide } from './guides';

// Topics can span categories. Each row is ordered by relevance, not by publication date.
const clusters = [
  ['controls-and-settings','settings-recommended','first-person','beginner-tips'],
  ['driving-controls','bicycles-and-bikes','vehicle-customization','fast-travel','wanted-escape'],
  ['fishing','hunting','swimming-and-boats','collectibles-intro'],
  ['melee-combat','cover-and-stealth','shooting-controls','health-and-armor'],
  ['shooting-controls','focus-ability','cover-and-stealth','first-person'],
  ['mission-gone-fishing','mission-chapter1-list','swimming-and-boats','aircraft-controls'],
  ['mission-island-dreams','swimming-and-boats','collectibles-intro','mission-gone-fishing'],
  ['beginner-tips','safehouses','money-making','mission-chapter1-list'],
  ['photo-mode','phone-apps','first-person','settings-recommended'],
  ['character-switch','focus-ability','mission-chapter1-list','beginner-tips'],
  ['wanted-escape','cover-and-stealth','driving-controls','safehouses'],
  ['basics-overview','beginner-tips','controls-and-settings','mission-chapter1-list'],
  ['news-update-2026-12-08','news-update-2026-11-30','wanted-escape','mission-chapter1-list'],
  ['news-game-awards-2026','news-sales-record','basics-overview','beginner-tips'],
];

export function relatedGuides(post: Guide, posts: Guide[]) {
  const topics = clusters.filter(group => group.includes(post.id))
    .sort((a,b) => a.indexOf(post.id) - b.indexOf(post.id));
  const preferred = [...(post.data.related ?? []), ...topics.flat()];
  const others = posts.filter(p => p.id !== post.id);
  const byId = new Map(others.map(p => [p.id, p]));
  const ordered = [...new Set(preferred)].flatMap(id => byId.has(id) ? [byId.get(id)!] : []);
  const same = others.filter(p => p.data.category === post.data.category);
  return [...new Set([...ordered, ...same])].slice(0, 3);
}
