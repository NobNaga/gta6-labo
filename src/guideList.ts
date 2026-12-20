import { normalize, searchIndex, showExcerpt, type Section } from './search';
import { zeroResults } from './searchMetrics';
import { setupQuickSearch } from './quickSearch';

const PAGE_SIZE = 12;
const HOME_SIZE = 6;
const IMAGE_KEY = 'gta6labo:showImages';

export function setupGuideList(root: HTMLElement) {
  const ja = document.documentElement.lang === 'ja';
  const home = root.dataset.mode === 'home';
  const input = document.querySelector<HTMLInputElement>('.search-field input[name=q]');
  const search = root.dataset.mode === 'search' ? input : null;
  const track = search ? zeroResults(search, 'articles') : null;
  let quick:ReturnType<typeof setupQuickSearch> | undefined;
  const status = document.querySelector<HTMLElement>('#search-status');
  let loading = false;
  let failed = false;
  const category = root.querySelector('select');
  const toggle = root.querySelector<HTMLButtonElement>('.image-toggle');
  const count = root.querySelector<HTMLElement>('.list-count')!;
  const empty = root.querySelector<HTMLElement>('.empty');
  const more = root.querySelector<HTMLButtonElement>('.more');
  const pager = root.querySelector<HTMLElement>('.pager');
  const list = root.querySelector<HTMLElement>('.guide-rows')!;
  const rows = Array.from(list.querySelectorAll<HTMLElement>(':scope > li'), row => ({
    row, lookup: search ? searchIndex(row) : null, score: 0,
  }));
  let page = 1;
  let images = false;
  async function loadIndex() {
    if (!status || quick || loading) return;
    loading=true;
    failed=false;
    status.hidden=false;
    status.textContent=ja?'本文と図鑑・地図を読み込み中…':'Loading guides, catalogs and map…';
    try {
      const res=await fetch(status.dataset.index!);
      if (!res.ok) throw new Error('Search data unavailable');
      const data:{sections:Record<string,Section[]>; directory:string[][]}=await res.json();
      for(const item of rows) item.lookup=searchIndex(item.row,data.sections[item.row.dataset.guide!]);
      quick=setupQuickSearch(ja,data.directory);
      status.hidden=true;
    } catch {
      failed=true;
      status.textContent=ja?'本文を読み込めないため、記事名と概要のみ検索しています。':'Only titles and summaries are available. Reconnect to search full text.';
    } finally {
      loading=false;
      render();
    }
  }
  if (search) {
    search.addEventListener('focus', loadIndex);
    window.addEventListener('online',()=>{if(failed) void loadIndex();});
  }
  try { images = localStorage.getItem(IMAGE_KEY) === '1'; } catch { /* Storage is optional. */ }

  function render() {
    const terms = normalize(search?.value ?? '').split(/\s+/).filter(Boolean);
    if (terms.length && !failed && !quick && !loading) void loadIndex();
    // Keep requested pagination until the complete set of matches is known.
    if (terms.length && loading) {
      count.textContent='';
      if (empty) empty.hidden=true;
      if (pager) pager.hidden=true;
      for (const {row} of rows) row.hidden=true;
      return;
    }
    const selected = category?.value;
    const matches = rows.filter(item => {
      if (!item.lookup) return !selected || item.row.dataset.category === selected;
      const hit = item.lookup(terms);
      if (!hit) return false;
      item.score = hit.score;
      const excerpt = item.row.querySelector<HTMLElement>('.excerpt')!;
      const protectedGuide = item.row.hasAttribute('data-spoiler');
      showExcerpt(excerpt, protectedGuide && terms.length
        ? (ja ? 'ネタバレを含むため本文は非表示です' : 'Preview hidden to avoid spoilers')
        : hit.excerpt, terms);
      item.row.querySelector('a')!.hash = protectedGuide ? '' : hit.id;
      return true;
    });
    if (search) {
      matches.sort((a, b) => b.score - a.score);
      for (const { row } of matches) list.append(row);
    }
    const total = matches.length;
    const tools=quick?.(search!.value)??0;
    track?.(!!quick && total === 0 && tools===0);
    const pages = Math.max(1, Math.ceil((total - (home ? HOME_SIZE : 0)) / PAGE_SIZE) + (home ? 1 : 0));
    page = Math.min(Math.max(1, page), pages);
    const start = home ? 0 : (page - 1) * PAGE_SIZE;
    const end = Math.min(total, home ? HOME_SIZE + (page - 1) * PAGE_SIZE : start + PAGE_SIZE);
    const visible = new Set(matches.slice(start, end));
    toggle?.setAttribute('aria-checked', String(images));
    root.classList.toggle('with-images', images);
    for (const item of rows) {
      const row = item.row;
      row.hidden = !visible.has(item);
      if (!row.hidden && images && !row.querySelector('img')) {
        const template = row.querySelector('template');
        if (template) template.after(template.content.cloneNode(true));
      }
    }
    const range = total > 0 && end - start < total ? `${start + 1}–${end} / ` : '';
    count.textContent = ja ? `${range}${total}件` : `${range}${total} ${total === 1 ? 'guide' : 'guides'}`;
    if (empty) {
      empty.hidden = total !== 0 || loading;
      empty.textContent=tools ? (ja?'このキーワードに一致する記事はありません。':'No matching articles.')
        : (ja?'一致する情報がありません。別のキーワードをお試しください。':'No matches. Try another keyword.');
    }
    if (more) {
      more.hidden = end >= total;
      more.querySelector('span')!.textContent = ja ? `（残り${total - end}件）` : `(${total - end} left)`;
    }
    if (pager) {
      pager.hidden = pages < 2;
      pager.querySelector('span')!.textContent = `${page} / ${pages}`;
      const [prev, next] = pager.querySelectorAll('button');
      prev.disabled = page === 1;
      next.disabled = page === pages;
    }
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    if (search) search.value = params.get('q') ?? '';
    if (category) {
      category.value = params.get('category') ?? '';
      if (!category.value) category.value = '';
    }
    const value = Number(params.get('page'));
    page = Number.isSafeInteger(value) && value > 0 ? value : 1;
    render();
  }

  function update(push = false) {
    render();
    const url = new URL(location.href);
    for (const [key, value] of Object.entries({ page: page > 1 ? String(page) : '', category: category?.value, q: search?.value })) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (push) history.pushState(null, '', url);
    else history.replaceState(null, '', url);
  }

  for (const control of [category, search]) {
    control?.addEventListener('input', () => { page = 1; update(); });
  }
  toggle?.addEventListener('click', () => {
    images = !images;
    try { localStorage.setItem(IMAGE_KEY, images ? '1' : '0'); } catch { /* Keep the in-page setting. */ }
    render();
  });
  more?.addEventListener('click', () => {
    const last = rows.filter(({ row }) => !row.hidden).at(-1)?.row;
    page++;
    update();
    // Continue reading at the first newly shown link even with a category filter.
    let next = last?.nextElementSibling;
    while (next?.hasAttribute('hidden')) next = next.nextElementSibling;
    next?.querySelector('a')?.focus({ preventScroll: true });
  });
  pager?.querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
    page += Number(button.value);
    update(true);
    root.focus({ preventScroll: true });
    root.scrollIntoView({ block: 'start' });
  }));
  window.addEventListener('popstate', restore);
  root.querySelector<HTMLElement>('.list-actions')!.hidden = false;
  restore();
}
