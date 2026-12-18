import { read, write, toggleItem } from './storage';

export function displayList(section: HTMLElement, ids: string[]) {
  const list = section.querySelector('ol')!;
  const items = new Map(Array.from(list.querySelectorAll('li'), li => {
    li.hidden = true;
    return [li.dataset.id!, li] as const;
  }));
  let n = 0;
  for (const id of ids) {
    const item = items.get(id);
    if (!item) continue;
    n++;
    item.hidden = false;
    list.append(item);
    const rank = item.querySelector('.rank');
    if (rank) rank.textContent = String(n);
  }
  section.hidden = section.hasAttribute('data-compact') && !n;
  section.querySelector<HTMLElement>('.library-empty')!.hidden = !!n;
  list.hidden = !n;
  const clear = section.querySelector<HTMLButtonElement>('.clear-recent');
  if (clear) clear.hidden = !n;
}

export function setupLibrary() {
  const ja = document.documentElement.lang === 'ja';
  const id = document.querySelector<HTMLElement>('[data-guide-id]')?.dataset.guideId;
  const save = document.querySelector<HTMLButtonElement>('.save-guide');
  const recent = document.querySelector<HTMLElement>('[data-library=recent]');
  const saved = document.querySelector<HTMLElement>('[data-library=saved]');
  const historySetting = document.querySelector<HTMLInputElement>('.history-setting input');
  if (!save && !recent && !saved) return;

  function sync() {
    if (save && id) {
      const on = read('saved').includes(id);
      save.setAttribute('aria-pressed', String(on));
      save.querySelector('span')!.textContent = ja ? (on ? '保存済み' : '保存') : (on ? 'Saved' : 'Save');
      save.hidden = false;
    }
    if (historySetting) historySetting.checked = !read('historyOff').length;
    if (recent) displayList(recent, read('recent'));
    if (saved) displayList(saved, read('saved'));
  }
  function visit() {
    if (id && !read('historyOff').length) {
      write('recent', [id, ...read('recent').filter(s => s !== id)].slice(0, 5));
    }
    sync();
  }
  visit();
  window.addEventListener('pageshow', e => { if (e.persisted) visit(); });
  window.addEventListener('storage', sync);
  save?.addEventListener('click', () => {
    if (id) toggleItem('saved', id);
    sync();
  });
  saved?.querySelectorAll('button.unsave').forEach(button => button.addEventListener('click', () => {
    const item = button.closest('li')!;
    write('saved', read('saved').filter(s => s !== item.dataset.id));
    sync();
    (saved.querySelector<HTMLElement>('li:not([hidden]) .unsave') || document.querySelector<HTMLElement>('.my-controls-link'))?.focus();
  }));
  recent?.querySelector('.clear-recent')?.addEventListener('click', () => {
    if (confirm(ja ? 'このブラウザの閲覧履歴を消去しますか？' : 'Clear reading history on this browser?')) {
      write('recent', []);
      try {
        for (const key of Object.keys(sessionStorage)) {
          if (key.startsWith('gta6labo:view:')) sessionStorage.removeItem(key);
        }
      } catch { /* Storage may be disabled. */ }
      sync();
    }
  });
  historySetting?.addEventListener('change', () => {
    write('historyOff', historySetting.checked ? [] : ['off']);
    sync();
  });
}
