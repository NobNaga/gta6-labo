import { read, write } from './storage';

// Keep the table relationships explicit when the narrow layout stacks the cells.
export function prepareChecklistTable(table: HTMLTableElement) {
  table.classList.add('check-list');
  table.setAttribute('role', 'table');
  for (const group of table.querySelectorAll('thead,tbody')) group.setAttribute('role', 'rowgroup');
  for (const row of table.rows) {
    row.setAttribute('role', 'row');
    for (const cell of row.cells) cell.setAttribute('role', cell.tagName === 'TH' ? 'columnheader' : 'cell');
  }
}

export function bindChecks(key: string, checks: Map<string, HTMLInputElement>, paint: (done: Set<string>) => void) {
  function sync() {
    const done = new Set(read(key));
    for (const [id, input] of checks) input.checked = done.has(id);
    paint(done);
  }
  for (const [id, input] of checks) {
    input.addEventListener('change', () => {
      const next = new Set(read(key));
      if (input.checked) next.add(id);
      else next.delete(id);
      write(key, [...next]);
      sync();
    });
  }
  sync();
  window.addEventListener('pageshow', sync);
  window.addEventListener('storage', event => {
    if (!event.key || event.key === 'gta6labo:' + key) sync();
  });
}
