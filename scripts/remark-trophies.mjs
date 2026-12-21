import catalog from '../src/data/trophies.json' with { type: 'json' };

// The keys are permanent saves. Titles can be corrected without changing those keys.
const grades = {
  platinum: ['プラチナ','Platinum'], gold: ['ゴールド','Gold'],
  silver: ['シルバー','Silver'], bronze: ['ブロンズ','Bronze'],
};
const normalize = value => value.normalize('NFKC').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
const entries = new Map();
for (const [grade, group] of Object.entries(catalog)) {
  for (const [id, title] of Object.entries(group)) {
    const name = normalize(title);
    if (entries.has(name) || !/^[a-z0-9-]+$/.test(id)) throw Error('Invalid trophy entry: ' + name);
    entries.set(name, {id,grade});
  }
}

function text(node) {
  if (node.data?.hProperties?.['data-badge']) return '';
  return node.value ?? node.children?.map(text).join('') ?? '';
}

function hasWarning(node) {
  return node.data?.hProperties?.['data-badge'] === 'missable' || node.children?.some(hasWarning);
}

export function markTrophies(tree, file) {
  const seen = new Set();
  for (const table of tree.children.filter(node => node.type === 'table')) {
    const [head,...rows] = table.children;
    const fields = head.children.map(cell => normalize(text(cell))).join('|');
    const ja = fields === 'トロフィー|グレード|条件';
    if (!ja && fields !== 'Trophy|Grade|Requirement') continue;
    for (const row of rows) {
      const [title, grade] = row.children;
      const name = normalize(text(title));
      const item = entries.get(name);
      if (!item || seen.has(item.id) || row.children.length !== 3 ||
          grades[item.grade][ja ? 0 : 1] !== normalize(text(grade))) {
        file.fail('トロフィーの名称・重複・グレードを確認してください。' + name + ' / src/data/trophies.json', row);
      }
      seen.add(item.id);
      row.data = {hProperties:{'data-trophy':item.id, 'data-grade':item.grade}};
      // This is a precaution, not a confirmed lockout. Don't double an author's label.
      if (item.id === 'positive-mental-attitude' && !hasWarning(row)) {
        title.children.push({type:'text', value:' '}, {
          type:'emphasis', data:{hName:'span',hProperties:{'data-badge':'missable'}},
          children:[{type:'text',value:ja ? '取り逃し注意' : 'Possibly Missable'}],
        });
      }
    }
  }
  if (seen.size !== entries.size) {
    const missing = [...entries].filter(([,item]) => !seen.has(item.id)).map(([name]) => name);
    file.fail('トロフィー表の見出し・不足項目を確認してください。' + missing.join(', '));
  }
}
