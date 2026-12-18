const prefix = 'gta6labo:';
const fallback = new Map<string, string[]>();
let warned = false;

function warn() {
  if (warned) return;
  warned = true;
  const note = document.createElement('p');
  note.className = 'storage-warning';
  note.setAttribute('role', 'status');
  note.textContent = document.documentElement.lang === 'ja'
    ? 'このブラウザでは保存できません。設定はページを離れると失われます。'
    : 'Storage is unavailable. Changes will be lost when you leave this page.';
  document.querySelector('main')?.prepend(note);
}

export function read(key: string): string[] {
  if (fallback.has(key)) return fallback.get(key)!;
  try {
    const list: unknown = JSON.parse(localStorage.getItem(prefix + key) || '[]');
    if (Array.isArray(list)) return list.filter((s): s is string => typeof s === 'string');
  } catch { warn(); }
  return [];
}
export function write(key: string, list: string[]) {
  try {
    if (list.length) localStorage.setItem(prefix + key, JSON.stringify(list));
    else localStorage.removeItem(prefix + key);
    fallback.delete(key);
  } catch { fallback.set(key, list); warn(); }
}
export function toggleItem(key: string, id: string) {
  const list = read(key);
  write(key, list.includes(id) ? list.filter(s => s !== id) : [id, ...list]);
}
