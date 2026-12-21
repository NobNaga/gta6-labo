import { bindChecks, prepareChecklistTable } from './checklist';

export function setupTrophyProgress() {
  const panel = document.querySelector<HTMLElement>('.trophy-progress');
  if (!panel) return;
  const ja = document.documentElement.lang === 'ja';
  const earned = ja ? '取得済み' : 'Earned';
  const checks = new Map<string, HTMLInputElement>();
  const groups = Array.from(panel.querySelectorAll<HTMLElement>('[data-grade]'), el => ({
    grade: el.dataset.grade, count: el.querySelector('b')!, ids: [] as string[],
  }));

  for (const table of document.querySelectorAll<HTMLTableElement>('.prose table')) {
    const rows = table.querySelectorAll<HTMLTableRowElement>('tbody tr[data-trophy]');
    if (!rows.length) continue;
    const header = document.createElement('th');
    header.textContent = '✓';
    header.scope = 'col';
    header.setAttribute('aria-label', earned);
    table.tHead!.rows[0].prepend(header);
    for (const row of rows) {
      const id = row.dataset.trophy!;
      const group = groups.find(g => g.grade === row.dataset.grade)!;
      group.ids.push(id);
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.autocomplete = 'off';
      input.setAttribute('aria-label', earned + ' ' + row.cells[0].textContent!.trim());
      label.append(input);
      row.insertCell(0).append(label);
      checks.set(id, input);
    }
    table.classList.add('trophy-list');
    prepareChecklistTable(table);
  }
  if (!checks.size) return;
  const meter = panel.querySelector<HTMLElement>('.trophy-meter i')!;
  const total = panel.querySelector('.trophy-total b')!;
  const rate = panel.querySelector('.trophy-percent')!;
  bindChecks('trophies:checked', checks, done => {
    let sum = 0;
    for (const group of groups) {
      const count = group.ids.filter(id => done.has(id)).length;
      group.count.textContent = String(count);
      sum += count;
    }
    total.textContent = String(sum);
    const percent = Math.round(sum * 100 / checks.size) + '%';
    rate.textContent = percent;
    meter.style.width = percent;
  });
  panel.hidden = false;
}
