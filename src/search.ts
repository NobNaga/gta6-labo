// Keep the same spelling rules in global search and the controls reference.
export function normalize(text: string) {
  return text.normalize('NFKC').toLowerCase().trim()
    .replace(/エバーグリーン(?:・?キャビン)?/g, s=>s.endsWith('キャビン')?'evergreen cabin':'evergreen')
    .replace(/ロンバンク/g,'lombank').replace(/ロケラン/g,'ロケットランチャー')
    .replace(/ヴィテッロ/g,'vitello').replace(/(?:第|チャプター)\s*(\d+)章?/g,'第$1章')
    .replace(/近くの|近所の|最寄りの|\bnear me\b/g,'').replace(/高額金庫/g,'金庫')
    .replaceAll('ウィンカー', 'ウインカー')
    .replace(/しゃが[みん]/g, 'しゃがむ')
    .replace(/オートドライヴ|自動運転/g, 'オートドライブ')
    .replace(/オートセーヴ/g, 'オートセーブ')
    .replace(/ドリフト走行/g, 'ドリフト')
    .replace(/\bgta\s*(vi|6)\b/g, 'gta6');
}

type Section = { id: string; heading: string; lines: string[] };
type Hit = { score: number; id: string; excerpt: string };

// Render the excerpt as text even when a user searches for HTML or special characters.
export function showExcerpt(target: HTMLElement, text: string, terms: string[]) {
  target.hidden = !text;
  target.textContent = text;
  const folded = text.normalize('NFKC').toLowerCase();
  const start = Math.min(...terms.map(t => folded.indexOf(t)).filter(n => n >= 0));
  if (!Number.isFinite(start) || folded.length !== text.length) return;
  const term = terms.find(t => folded.startsWith(t, start))!;
  const mark = document.createElement('mark');
  mark.textContent = text.slice(start, start + term.length);
  target.replaceChildren(text.slice(0, start), mark, text.slice(start + term.length));
}

export function searchIndex(row: HTMLElement) {
  const meta = normalize(row.dataset.search ?? '');
  const title = normalize(row.querySelector('a')?.title ?? '');
  const sections: Section[] = JSON.parse(row.dataset.sections ?? '[]');
  const lines = sections.flatMap(({ id, heading, lines }) =>
    [heading, ...lines].filter(Boolean).map((line, i) => ({
      id, line, text: normalize(line), heading: i === 0 && !!heading,
    })));
  const all = [meta, ...lines.map(l => l.text)].join(' ');
  return (terms: string[]): Hit | undefined => {
    if (!terms.every(term => all.includes(term))) return;
    const hit: Hit = { score: 0, id: '', excerpt: '' };
    if (!terms.length) return hit;
    for (const line of lines) {
      const found = terms.filter(t => line.text.includes(t));
      if (!found.length) continue;
      const table = line.text.includes(' ｜ ');
      const action = table && found.some(t => line.text.split(' ｜ ')[0].includes(t));
      const score = found.length * 20 + (action ? 12 : line.heading ? 8 : table ? 1 : 3)
        + (line.id ? 1 : 0) + (found.some(t => line.text.startsWith(t)) ? 2 : 0);
      if (score <= hit.score) continue;
      const offset = Math.max(0, Math.min(...found.map(t => line.text.indexOf(t))) - 22);
      hit.score = score;
      hit.id = line.id;
      hit.excerpt = (offset ? '…' : '') + line.line.slice(offset, offset + 100)
        + (line.line.length > offset + 100 ? '…' : '');
    }
    hit.score += terms.filter(t => title.includes(t)).length * 30 + terms.filter(t => meta.includes(t)).length * 5;
    return hit;
  };
}
