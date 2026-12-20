import { read, write, toggleItem } from './storage';
import { setupTables } from './tables';
import { trackTool } from './toolMetrics';

export function setupCatalog() {
  const ja = document.documentElement.lang === 'ja';
  const root = document.querySelector<HTMLElement>('.catalog')!;
  const key = 'catalog:' + root.dataset.kind;
  const list = root.querySelector('ul')!;
  const table = root.querySelector<HTMLElement>('.cat-table')!;
  const wrap = table.querySelector<HTMLElement>('.table-wrap')!;
  const body = table.querySelector('tbody')!;
  const gridSort = root.querySelector<HTMLElement>('.cat-sort')!;
  const query = root.querySelector('input')!;
  const sortButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-sort]'));
  const headings = sortButtons.map(button => button.closest('th')!);
  const resetSort = root.querySelector<HTMLButtonElement>('.cat-reset')!;
  const saved = root.querySelector<HTMLButtonElement>('.cat-saved')!;
  const free = root.querySelector<HTMLButtonElement>('.cat-free');
  const jump = root.querySelector<HTMLButtonElement>('.cat-jump');
  const fees = table.querySelector<HTMLTableCellElement>('[data-field=registration]');
  const sale = table.querySelector<HTMLTableCellElement>('[data-field=sale]');
  const empty = root.querySelector<HTMLElement>('.catalog-empty')!;
  const output = root.querySelector('output')!;
  const groups = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-group]'));
  const modes = root.querySelectorAll<HTMLButtonElement>('[data-mode]');
  const tray = root.querySelector<HTMLElement>('.cat-tray')!;
  const compare = tray.querySelector<HTMLButtonElement>('.cat-compare')!;
  const dialog = root.querySelector('dialog')!;
  const chosen = new Set<string>();
  const fold = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/[\s.・−ー-]/g,'');
  const rows = Array.from(list.querySelectorAll('li'), (li, i) => {
    const tr = body.rows[i];
    const actions = tr.querySelector<HTMLElement>('.cat-actions')!;
    const statsCells = tr.querySelectorAll('td.cat-stat');
    const name = li.querySelector('h2')!.textContent!;
    const text = fold([name,li.dataset.alias,li.querySelector('small')!.textContent,li.dataset.category].join(' '));
    const stats: (number|null)[] = JSON.parse(li.dataset.stats!);
    const star = li.querySelector<HTMLButtonElement>('.cat-star')!;
    const pick = li.querySelector<HTMLButtonElement>('.cat-pick')!;
    const open = li.querySelector<HTMLButtonElement>('.cat-open')!;
    const id = li.dataset.id!;
    const buttons = li.querySelector<HTMLElement>('.cat-buttons')!;
    buttons.hidden = false;
    open.hidden = false;
    open.addEventListener('click', () => show([li]));
    tr.querySelector('button')!.addEventListener('click', () => show([li]));
    star.addEventListener('click', () => { toggleItem(key,id); render(); });
    pick.addEventListener('click', () => {
      if (chosen.has(id)) chosen.delete(id);
      else if (chosen.size < 2) chosen.add(id);
      updateTray();
    });
    return { id, li, tr, buttons, actions, statsCells, name, text, stats, star, pick };
  });
  const tool = root.dataset.kind === 'vehicles' ? 'vehicles' : 'weapons';
  const language = document.querySelector<HTMLAnchorElement>('a.language');
  const share = dialog.querySelector<HTMLButtonElement>('.cat-share')!;
  const copyLabel = share.textContent;
  const link = new URL(location.pathname, location.origin);
  function syncDialog(items: HTMLElement[]) {
    link.search = '';
    url.searchParams.delete('item');
    url.searchParams.delete('compare');
    if (items.length) {
      const key = items.length === 2 ? 'compare' : 'item';
      const value = items.map(li=>li.dataset.id).join(',');
      link.searchParams.set(key, value);
      url.searchParams.set(key, value);
    }
    if (language) language.search = link.search;
    if (url.href !== location.href) history.replaceState(history.state,'',url);
  }
  share.onclick = async () => {
    const href = link.href;
    trackTool(tool, 'share');
    try {
      await navigator.clipboard.writeText(href);
      if (link.href === href) share.textContent = ja ? 'コピー済み' : 'Copied';
    } catch {
      window.prompt(ja ? 'リンクをコピーしてください' : 'Copy this link', href);
    }
  };
  function show(items: HTMLElement[], linked = false) {
    const two = items.length > 1;
    if (!linked) trackTool(tool, two ? 'compare' : 'detail');
    syncDialog(items);
    share.textContent = copyLabel;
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
  dialog.addEventListener('close', () => { if (!dialog.open) syncDialog([]); });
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
  let freeOnly = !!free && url.searchParams.get('free') === '1';
  let group = groups.find(b=>b.dataset.group===url.searchParams.get('group'))?.dataset.group || '';
  let mode = read('catalogView')[0] === 'grid' ? 'grid' : 'list';
  query.value = url.searchParams.get('q') ?? '';
  const defaultAsc = (field: string) => ['price','registration','name'].includes(field);
  let sort = sortButtons.find(b => b.dataset.sort === url.searchParams.get('sort'))?.dataset.sort || '';
  const initialDir = url.searchParams.get('dir');
  let asc = initialDir === 'asc' || (initialDir !== 'desc' && defaultAsc(sort));
  const moneySort = () => sort === 'registration' || sort === 'sale';
  const pricesFit = () => sale && sale.getBoundingClientRect().right + wrap.scrollLeft <= wrap.getBoundingClientRect().right + 1;
  function showPrices(show: boolean) {
    if (!fees || table.hidden) return;
    // Align fees with the right edge of the pinned name.
    wrap.scrollLeft = show && !pricesFit() ? fees.getBoundingClientRect().left - wrap.getBoundingClientRect().left
      + wrap.scrollLeft - wrap.clientLeft - headings[0].offsetWidth : 0;
  }
  if (jump && sale && fees) {
    const inView = () => sale.getBoundingClientRect().right <= wrap.getBoundingClientRect().right + 1;
    const updateJump = () => {
      jump.hidden = table.hidden || !!pricesFit();
      const back = inView();
      const label = back ? (ja ? '← 性能に戻る' : '← Performance') : (ja ? '登録費・売却額を見る →' : 'Fees and sale prices →');
      if (jump.textContent !== label) jump.textContent = label;
    };
    jump.addEventListener('click', () => showPrices(!inView()));
    wrap.addEventListener('scroll', updateJump, {passive:true});
    new ResizeObserver(updateJump).observe(table.querySelector('table')!);
    window.addEventListener('resize', updateJump);
  }
  // Keep a single set of interactive controls, including their focus and selection state.
  function switchView() {
    const grid = mode === 'grid';
    root.dataset.view = mode;
    list.hidden = !grid;
    gridSort.hidden = !grid;
    sortButtons.forEach((button, i) => (grid ? gridSort : headings[i]).append(button));
    for (const {li, actions, buttons} of rows) {
      if (grid) li.querySelector('.cat-main')!.after(buttons);
      else actions.append(buttons);
    }
  }
  function render() {
    const favorites = new Set(read(key));
    free?.setAttribute('aria-pressed', String(freeOnly));
    saved.setAttribute('aria-pressed', String(only));
    const totalSaved = rows.filter(r=>favorites.has(r.id)).length;
    saved.querySelector('span')!.textContent = String(totalSaved);
    saved.setAttribute('aria-label', saved.title + ' ' + totalSaved);
    groups.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.group === group)));
    modes.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode === mode)));
    const terms = query.value.trim().split(/\s+/).map(fold);
    let metric = -1;
    const direction = asc ? (ja ? '昇順' : 'ascending') : (ja ? '降順' : 'descending');
    sortButtons.forEach((button, i) => {
      const { sort: field, index } = button.dataset;
      const label = button.textContent!.trim();
      const active = field === sort;
      if (active && index !== undefined) metric = Number(index);
      if (active) headings[i].setAttribute('aria-sort', asc ? 'ascending' : 'descending');
      else headings[i].removeAttribute('aria-sort');
      button.dataset.dir = active ? (asc ? 'asc' : 'desc') : '';
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', active
        ? (ja ? label + '・' + direction + '、押すと逆順' : label + ', ' + direction + ', press to reverse')
        : (ja ? label + 'で並べ替え' : 'Sort by ' + label));
    });
    resetSort.hidden = !sort;
    const order = [...rows];
    if (metric >= 0) order.sort((a,b) => {
      const x = a.stats[metric], y = b.stats[metric];
      if (x == null || y == null) return Number(x == null) - Number(y == null);
      return asc ? x-y : y-x;
    });
    if (sort === 'name') order.sort((a,b)=>(asc ? 1 : -1) * a.name.localeCompare(b.name,'en'));
    let count = 0;
    for (const {id,li,tr,text,star,statsCells} of order) {
      const on = favorites.has(id);
      star.setAttribute('aria-pressed',String(on));
      tr.hidden = li.hidden = (only && !on) || (freeOnly && !li.dataset.free) ||
        (!!group && group !== li.dataset.category) || !terms.every(t=>text.includes(t));
      if (!li.hidden) count++;
      statsCells.forEach((cell,i) => cell.classList.toggle('sorted', i === metric));
      li.querySelectorAll('.cat-quick span').forEach((span,i) => span.classList.toggle('sorted', i === metric));
    }
    const orderKey = sort + (asc ? ':asc' : ':desc');
    if (list.dataset.order !== orderKey) {
      list.replaceChildren(...order.map(row=>row.li));
      body.replaceChildren(...order.map(row=>row.tr));
      list.dataset.order = orderKey;
      wrap.scrollTop = 0;
    }
    table.hidden = mode === 'grid' || !count;
    output.textContent = ja ? count + '件' : count + (count === 1 ? ' item' : ' items');
    empty.hidden = !!count;
    empty.querySelector('p')!.textContent = only && !favorites.size
      ? (ja ? '一覧の☆からお気に入りに追加できます。' : 'Use a star to save an item.')
      : (ja ? '条件に合う項目がありません。' : 'No matches. Try different filters.');
    const dir = sort && asc !== defaultAsc(sort) ? (asc ? 'asc' : 'desc') : '';
    for (const [k,v] of Object.entries({saved:only?'1':'',free:freeOnly?'1':'',q:query.value,group,sort,dir})) {
      if (v) url.searchParams.set(k,v);
      else url.searchParams.delete(k);
    }
    if (url.href !== location.href) history.replaceState(null,'',url);
  }
  function refreshFilters() {
    wrap.scrollTo(0,0);
    render();
    if (moneySort()) showPrices(true);
  }
  query.addEventListener('input', refreshFilters);
  sortButtons.forEach(button => button.addEventListener('click', () => {
    const field = button.dataset.sort!;
    asc = sort === field ? !asc : defaultAsc(field);
    sort = field;
    render();
  }));
  resetSort.addEventListener('click', () => {
    sortButtons.find(b => b.dataset.sort === sort)?.focus({preventScroll:true});
    sort = '';
    asc = false;
    render();
    showPrices(false);
  });
  free?.addEventListener('click', () => { freeOnly = !freeOnly; refreshFilters(); });
  saved.addEventListener('click', () => { only = !only; refreshFilters(); });
  groups.forEach(button=>button.addEventListener('click', () => {
    group = group === button.dataset.group ? '' : button.dataset.group!;
    refreshFilters();
    button.scrollIntoView({block:'nearest',inline:'nearest'});
  }));
  modes.forEach(button=>button.addEventListener('click', () => {
    if (mode === button.dataset.mode) return;
    mode = button.dataset.mode!;
    write('catalogView',[mode]);
    switchView();
    render();
    showPrices(moneySort());
  }));
  empty.querySelector('button')!.addEventListener('click', () => {
    only = false;
    freeOnly = false;
    query.value = group = '';
    refreshFilters();
    groups[0].focus();
  });
  window.addEventListener('storage',render);
  window.addEventListener('pageshow',e=>{if(e.persisted)render();});
  root.classList.add('interactive');
  root.querySelector<HTMLElement>('.catalog-filters')!.hidden = false;
  switchView();
  updateTray();
  render();
  setupTables('.cat-table table');
  const linked = rows.find(row=>row.id===url.searchParams.get('item'));
  const ids = url.searchParams.get('compare')?.split(',') ?? [];
  const pair = ids.length === 2 && ids[0] !== ids[1] ? ids.map(id=>rows.find(row=>row.id===id)) : [];
  if (pair[0] && pair[1]) {
    ids.forEach(id=>chosen.add(id));
    updateTray();
    show([pair[0].li, pair[1].li], true);
  } else if (linked) show([linked.li], true);
  else if (url.searchParams.has('item') || url.searchParams.has('compare')) syncDialog([]);
  if (moneySort()) showPrices(true);
  if (group) groups.find(b=>b.dataset.group===group)?.scrollIntoView({block:'nearest',inline:'nearest'});
}
