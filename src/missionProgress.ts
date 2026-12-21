import { read, write } from './storage';

const key = 'missions:checked';

export function setupMissionProgress() {
  const panel = document.querySelector<HTMLElement>('.mission-progress');
  if (!panel) return;
  const ja = document.documentElement.lang === 'ja';
  const chapters = Array.from(panel.querySelectorAll<HTMLElement>('[data-missions]'), el => ({
    el, ids: el.dataset.missions!.split(','),
  }));
  const checks = new Map<string, HTMLInputElement>();

  if (!chapters.length) {
    const table = Array.from(document.querySelectorAll<HTMLTableElement>('.prose table')).find(t => {
      if (t.closest('.story-detail')) return false;
      const head = t.tHead?.rows[0]?.cells;
      return head?.[0]?.textContent?.trim() === '#' && ['ミッション','Mission'].includes(head[1]?.textContent?.trim() ?? '');
    });
    if (!table) return;
    table.before(panel);
    table.classList.add('mission-list');
    // Keep the table relationships explicit when the narrow layout stacks the cells.
    table.setAttribute('role', 'table');
    for (const group of table.querySelectorAll('thead,tbody')) group.setAttribute('role', 'rowgroup');
    for (const row of table.rows) {
      row.setAttribute('role', 'row');
      for (const cell of row.cells) cell.setAttribute('role', cell.tagName === 'TH' ? 'columnheader' : 'cell');
    }
    for (const body of table.tBodies) for (const row of body.rows) {
      const cell = row.cells[0];
      const id = cell.textContent!.trim();
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.autocomplete = 'off';
      input.setAttribute('aria-label', '#' + id + ' ' + row.cells[1].textContent!.trim() + (ja ? ' クリア済み' : ' completed'));
      label.append(id, input);
      cell.replaceChildren(label);
      checks.set(id, input);
      input.addEventListener('change', () => {
        const next = new Set(read(key));
        if (input.checked) next.add(id);
        else next.delete(id);
        write(key, [...next]);
        sync();
      });
    }
  }

  const ids = chapters.length ? chapters.flatMap(chapter => chapter.ids) : [...checks.keys()];
  function sync() {
    const done = new Set(read(key));
    function update(el: HTMLElement, group: string[]) {
      const count = group.filter(id => done.has(id)).length;
      const percent = Math.round(100 * count / group.length);
      el.querySelector('b')!.textContent = String(count);
      el.querySelector<HTMLElement>('.mission-meter i')!.style.width = percent + '%';
      const label = el.querySelector('.mission-percent');
      if (label) label.textContent = percent + '%';
    }
    for (const [id, input] of checks) input.checked = done.has(id);
    for (const chapter of chapters) update(chapter.el, chapter.ids);
    update(panel!, ids);
  }
  sync();
  panel.hidden = false;
  window.addEventListener('pageshow', sync);
  window.addEventListener('storage', event => {
    if (!event.key || event.key === 'gta6labo:' + key) sync();
  });
}
