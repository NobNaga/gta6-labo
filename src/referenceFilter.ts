import { normalize } from './search';

export function setupReference() {
  const ja = document.documentElement.lang === 'ja';
  const root = document.querySelector<HTMLElement>('.reference')!;
  const filters = root.querySelector<HTMLElement>('.ref-filter')!;
  const input = filters.querySelector('input')!;
  const select = filters.querySelector('select')!;
  const reset = root.querySelector<HTMLButtonElement>('.ref-status button')!;
  const count = root.querySelector<HTMLElement>('.ref-status span')!;
  const empty = root.querySelector<HTMLElement>('.ref-empty')!;
  const groups = Array.from(root.querySelectorAll<HTMLElement>('.ref-group'), group => ({
    group,
    blocks: Array.from(group.querySelectorAll<HTMLElement>('.ref-block'), block => ({
      block,
      label: normalize(group.querySelector('h2')!.textContent + ' ' + block.querySelector('h3')!.textContent),
      rows: Array.from(block.querySelectorAll<HTMLTableRowElement>('tbody tr')),
    })),
  }));
  function render() {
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
          row.hidden = !terms.every(term => text.includes(term));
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
    reset.hidden = !input.value && !select.value;
  }
  const params = new URLSearchParams(location.search);
  input.value = params.get('q') ?? '';
  select.value = params.get('group') ?? '';
  if (!select.value) select.value = '';
  function update() {
    render();
    const url = new URL(location.href);
    for (const [key,value] of [['q',input.value],['group',select.value]]) {
      if (value) url.searchParams.set(key,value);
      else url.searchParams.delete(key);
    }
    history.replaceState(null,'',url);
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' });
  }
  reset.addEventListener('click', () => {
    input.value = select.value = '';
    update();
    input.focus();
  });
  input.addEventListener('input', update);
  select.addEventListener('change', update);
  document.addEventListener('platformchange', render);
  filters.hidden = false;
  render();
}
