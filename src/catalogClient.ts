import { read, write, toggleItem } from './storage';

export function setupCatalog() {
  const ja = document.documentElement.lang === 'ja';
  const root = document.querySelector<HTMLElement>('.catalog')!;
  const key = 'catalog:' + root.dataset.kind;
  const list = root.querySelector('ul')!;
  const query = root.querySelector('input')!;
  const sort = root.querySelector('select')!;
  const saved = root.querySelector<HTMLButtonElement>('.cat-saved')!;
  const empty = root.querySelector<HTMLElement>('.catalog-empty')!;
  const output = root.querySelector('output')!;
  const groups = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-group]'));
  const modes = root.querySelectorAll<HTMLButtonElement>('[data-mode]');
  const tray = root.querySelector<HTMLElement>('.cat-tray')!;
  const compare = tray.querySelector<HTMLButtonElement>('.cat-compare')!;
  const dialog = root.querySelector('dialog')!;
  const chosen = new Set<string>();
  const fold = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/[\s.・−ー-]/g,'');
  const rows = Array.from(list.querySelectorAll('li'), li => {
    const name = li.querySelector('h2')!.textContent!;
    const text = fold([name,li.dataset.alias,li.querySelector('small')!.textContent,li.dataset.category].join(' '));
    const stats: (number|null)[] = JSON.parse(li.dataset.stats!);
    const star = li.querySelector<HTMLButtonElement>('.cat-star')!;
    const pick = li.querySelector<HTMLButtonElement>('.cat-pick')!;
    const open = li.querySelector<HTMLButtonElement>('.cat-open')!;
    const id = li.dataset.id!;
    li.querySelector<HTMLElement>('.cat-buttons')!.hidden = false;
    open.hidden = false;
    open.addEventListener('click', () => show([li]));
    star.addEventListener('click', () => { toggleItem(key,id); render(); });
    pick.addEventListener('click', () => {
      if (chosen.has(id)) chosen.delete(id);
      else if (chosen.size < 2) chosen.add(id);
      updateTray();
    });
    return { id, li, name, text, stats, star, pick };
  });
  function show(items: HTMLElement[]) {
    const two = items.length > 1;
    const columns = dialog.querySelector<HTMLElement>('.cat-columns')!;
    columns.replaceChildren();
    for (const li of items) {
      const col = document.createElement('div');
      for (const selector of ['.catalog-img','.cat-name','.cat-info']) {
        col.append(li.querySelector(selector)!.cloneNode(true));
      }
      columns.append(col);
    }
    dialog.querySelector('h2')!.textContent = two ? (ja ? '性能比較' : 'Comparison') : (ja ? '詳細' : 'Details');
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  dialog.querySelector('button')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    const bounds = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < bounds.left || e.clientX > bounds.right ||
      e.clientY < bounds.top || e.clientY > bounds.bottom)) dialog.close();
  });
  function updateTray() {
    tray.hidden = !chosen.size;
    const pair = chosen.size === 2;
    compare.disabled = !pair;
    tray.querySelector('span')!.textContent = pair ? (ja ? '2件選択中' : '2 selected') : (ja ? 'あと1件選択' : 'Select one more');
    for (const row of rows) {
      const on = chosen.has(row.id);
      row.pick.setAttribute('aria-pressed', String(on));
      row.pick.disabled = pair && !on;
    }
  }
  compare.addEventListener('click', () => show(Array.from(chosen, id=>rows.find(r=>r.id === id)!.li)));
  tray.querySelector('.cat-clear')!.addEventListener('click', () => { chosen.clear(); updateTray(); });

  const url = new URL(location.href);
  let only = url.searchParams.get('saved') === '1';
  let group = groups.find(b=>b.dataset.group===url.searchParams.get('group'))?.dataset.group || '';
  let mode = read('catalogView')[0] === 'grid' ? 'grid' : 'list';
  query.value = url.searchParams.get('q') ?? '';
  sort.value = url.searchParams.get('sort') || '';
  if (sort.selectedIndex < 0) sort.selectedIndex = 0;
  function render() {
    const favorites = new Set(read(key));
    saved.setAttribute('aria-pressed', String(only));
    const totalSaved = rows.filter(r=>favorites.has(r.id)).length;
    saved.querySelector('span')!.textContent = String(totalSaved);
    saved.setAttribute('aria-label', saved.title + ' ' + totalSaved);
    groups.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.group === group)));
    modes.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode === mode)));
    root.dataset.view = mode;
    const terms = query.value.trim().split(/\s+/).map(fold);
    const metric = sort.selectedIndex - 1;
    const byStat = metric >= 0 && sort.value !== 'name';
    const order = [...rows];
    if (byStat) order.sort((a,b) => {
      const x = a.stats[metric], y = b.stats[metric];
      if (x == null || y == null) return Number(x == null) - Number(y == null);
      return sort.value === 'price' ? x-y : y-x;
    });
    if (sort.value === 'name') order.sort((a,b)=>a.name.localeCompare(b.name,'en'));
    let count = 0;
    for (const {id,li,text,star,stats} of order) {
      const on = favorites.has(id);
      star.setAttribute('aria-pressed',String(on));
      li.hidden = (only && !on) || (!!group && group !== li.dataset.category) || !terms.every(t=>text.includes(t));
      if (!li.hidden) count++;
      const primary = byStat ? metric : Math.max(0,stats.findIndex(s=>s!==null));
      li.querySelectorAll<HTMLElement>('.cat-quick span').forEach((span,i)=>{span.hidden = i !== primary;});
    }
    if (list.dataset.order !== sort.value) {
      list.replaceChildren(...order.map(row=>row.li));
      list.dataset.order = sort.value;
    }
    output.textContent = ja ? count + '件' : count + (count === 1 ? ' item' : ' items');
    empty.hidden = !!count;
    empty.querySelector('p')!.textContent = only && !favorites.size
      ? (ja ? '一覧の☆からお気に入りに追加できます。' : 'Use a star to save an item.')
      : (ja ? '条件に合う項目がありません。' : 'No matches. Try different filters.');
    for (const [k,v] of Object.entries({saved:only?'1':'',q:query.value,group,sort:sort.value})) {
      if (v) url.searchParams.set(k,v);
      else url.searchParams.delete(k);
    }
    if (url.href !== location.href) history.replaceState(null,'',url);
  }
  query.addEventListener('input', render);
  sort.addEventListener('change', render);
  saved.addEventListener('click', () => { only = !only; render(); });
  groups.forEach(button=>button.addEventListener('click', () => {
    group = group === button.dataset.group ? '' : button.dataset.group!;
    render();
    button.scrollIntoView({block:'nearest',inline:'nearest'});
  }));
  modes.forEach(button=>button.addEventListener('click', () => {
    mode = button.dataset.mode!;
    write('catalogView',[mode]);
    render();
  }));
  empty.querySelector('button')!.addEventListener('click', () => {
    only = false;
    query.value = group = '';
    render();
    groups[0].focus();
  });
  window.addEventListener('storage',render);
  window.addEventListener('pageshow',e=>{if(e.persisted)render();});
  root.classList.add('interactive');
  root.querySelector<HTMLElement>('.catalog-filters')!.hidden = false;
  updateTray();
  render();
  if (group) groups.find(b=>b.dataset.group===group)?.scrollIntoView({block:'nearest',inline:'nearest'});
}
