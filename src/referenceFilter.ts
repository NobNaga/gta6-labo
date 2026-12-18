import { normalize } from './search';
import { zeroResults } from './searchMetrics';
import { read, toggleItem } from './storage';

export function setupReference() {
  const ja = document.documentElement.lang === 'ja';
  const root = document.querySelector<HTMLElement>('.reference')!;
  const filters = root.querySelector<HTMLElement>('.ref-filter')!;
  const input = filters.querySelector('input')!;
  const track = zeroResults(input, 'controls');
  const select = filters.querySelector('select')!;
  const reset = root.querySelector<HTMLButtonElement>('.ref-reset')!;
  const only = root.querySelector<HTMLButtonElement>('.saved-only')!;
  const storageKey = 'actions:' + document.documentElement.lang;
  const count = root.querySelector<HTMLElement>('.ref-status span')!;
  const empty = root.querySelector<HTMLElement>('.ref-empty')!;
  const noMatch = empty.textContent;
  let onlySaved = false;
  const groups = Array.from(root.querySelectorAll<HTMLElement>('.ref-group'), group => ({
    group,
    blocks: Array.from(group.querySelectorAll<HTMLElement>('.ref-block'), block => ({
      block,
      label: normalize(group.querySelector('h2')!.textContent + ' ' + block.querySelector('h3')!.textContent),
      rows: Array.from(block.querySelectorAll<HTMLTableRowElement>('tbody tr')),
    })),
  }));
  function render() {
    const saved = new Set(read(storageKey).filter(id => known.has(id)));
    only.setAttribute('aria-pressed', String(onlySaved));
    only.querySelector('.saved-count')!.textContent = String(saved.size);
    const device = document.documentElement.dataset.platform ?? 'both';
    const terms = normalize(input.value).split(/\s+/).filter(Boolean);
    let total = 0;
    let notice = false;
    for (const { group, blocks } of groups) {
      group.hidden = !!select.value && select.value !== group.id;
      if (group.hidden) continue;
      let visible = false;
      for (const { block, label, rows } of blocks) {
        const unavailable = device === 'xbox' && block.dataset.single === 'ps5';
        let matches = 0;
        for (const row of rows) {
          const fields = Array.from(row.cells).filter(cell =>
            device === 'both' || !cell.dataset.device || cell.dataset.device === device);
          const text = label + ' ' + fields.map(cell => normalize(cell.textContent ?? '')).join(' ');
          const on = saved.has(row.dataset.action!);
          row.querySelector('button')!.setAttribute('aria-pressed', String(on));
          row.hidden = (onlySaved && !on) || !terms.every(term => text.includes(term));
          if (!row.hidden) matches++;
        }
        block.hidden = matches === 0;
        if (!block.hidden) {
          visible = true;
          if (unavailable) notice = true;
          else total += matches;
        }
      }
      group.hidden = !visible;
    }
    count.textContent = ja ? `${total}件の操作` : `${total} ${total === 1 ? 'action' : 'actions'}`;
    empty.hidden = total > 0 || notice;
    track(total === 0 && !notice && !onlySaved && !select.value);
    empty.textContent = onlySaved && !saved.size
      ? (ja ? '保存した操作はまだありません。「マイ操作早見表」をもう一度押して、一覧の☆から追加してください。' : 'Nothing saved yet. Turn off My controls and select a star to save an action.')
      : noMatch;
    reset.hidden = !input.value && !select.value && !onlySaved;
    root.dispatchEvent(new Event('rowschange'));
  }
  const params = new URLSearchParams(location.search);
  onlySaved = params.get('saved') === '1';
  input.value = params.get('q') ?? '';
  select.value = params.get('group') ?? '';
  if (!select.value) select.value = '';
  function update() {
    render();
    const url = new URL(location.href);
    for (const [key,value] of [['q',input.value],['group',select.value],['saved',onlySaved ? '1' : '']]) {
      if (value) url.searchParams.set(key,value);
      else url.searchParams.delete(key);
    }
    history.replaceState(null,'',url);
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' });
  }
  reset.addEventListener('click', () => {
    onlySaved = false;
    input.value = select.value = '';
    update();
    input.focus();
  });
  input.addEventListener('input', update);
  only.hidden = false;
  only.addEventListener('click', () => { onlySaved = !onlySaved; update(); });
  const known = new Set<string>();
  for (const button of root.querySelectorAll<HTMLButtonElement>('.action-star')) {
    const id = button.closest('tr')!.dataset.action!;
    known.add(id);
    button.hidden = false;
    button.addEventListener('click', () => {
      toggleItem(storageKey, id);
      render();
      if (onlySaved) only.focus({ preventScroll: true });
    });
  }
  window.addEventListener('storage', render);
  window.addEventListener('pageshow', e => { if (e.persisted) render(); });
  select.addEventListener('change', update);
  document.addEventListener('platformchange', render);
  filters.hidden = false;
  render();
}
