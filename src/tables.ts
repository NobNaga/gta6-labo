const limit = 8;

export function setupTables(selector: string) {
  const ja = document.documentElement.lang === 'ja';
  const updates: (() => void)[] = [];
  for (const [index, table] of document.querySelectorAll<HTMLTableElement>(selector).entries()) {
    const parent = table.parentElement!;
    const wrap = parent.classList.contains('table-wrap') ? parent : document.createElement('div');
    if (wrap !== parent) {
      wrap.className = 'table-wrap';
      table.before(wrap);
      wrap.append(table);
    }
    const heading = wrap.previousElementSibling;
    const name = table.getAttribute('aria-label') || (heading?.matches('h2,h3,h4') && heading.textContent)
      || (ja ? '表' : 'Table');
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', name);
    wrap.id ||= 'guide-table-' + index;
    if (table.tHead?.rows[0]?.cells[0]?.textContent?.trim() === '#') {
      table.classList.add('numbered');
    }

    const rows = () => Array.from(table.tBodies).flatMap(body => Array.from(body.rows));
    const bar = document.createElement('div');
    bar.className = 'table-tools';
    const note = document.createElement('span');
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-controls', wrap.id);
    bar.append(note, button);
    bar.hidden = true;
    const scrollHint = table.dataset.scrollHint;
    const article = !!table.closest('.prose');
    if (article || rows().length > limit || scrollHint) wrap.before(bar);
    let expanded = false;

    function update() {
      // Sorting can change which row falls just beyond the visible limit.
      const visible = rows().filter(row => !row.hidden);
      const long = visible.length > limit;
      if (!long) expanded = false;
      const horizontal = wrap.scrollWidth > wrap.clientWidth + 1;
      bar.hidden = !(long || (horizontal && (article || scrollHint))) || !table.offsetWidth;
      button.hidden = !long;
      const compact = long && !expanded;
      wrap.classList.toggle('compact-table', compact);
      if (compact && table.offsetWidth) {
        const height = visible[limit].getBoundingClientRect().top - table.getBoundingClientRect().top;
        wrap.style.setProperty('--table-limit', (height + 2) + 'px');
      }
      if (long) {
        const count = visible.length;
        const label = ja ? '全' + count + '件' : count + ' rows';
        note.textContent = label + (expanded ? '' : ja ? ' · 上下にスクロール' : ' · Scroll for more');
        button.textContent = expanded ? (ja ? '折りたたむ' : 'Collapse') : (ja ? 'すべて表示' : 'Show all');
        button.setAttribute('aria-expanded', String(expanded));
      }
      if(article && horizontal) {
        const hint = ja ? '横にスクロール →' : 'Scroll sideways →';
        note.textContent = long ? (ja?'全'+visible.length+'件 · ':visible.length+' rows · ') + hint : hint;
      }
      if (scrollHint) note.textContent = horizontal ? scrollHint : expanded ? '' : ja ? '上下にスクロール' : 'Scroll for more';
      if (horizontal || wrap.scrollHeight > wrap.clientHeight) wrap.tabIndex = 0;
      else wrap.removeAttribute('tabindex');
    }
    button.addEventListener('click', () => {
      expanded = !expanded;
      update();
    });
    // Reflowing button combinations can change both the table and its scroll
    // limit. Write the new limit outside the observer's delivery cycle.
    let pending = false;
    const observer=new ResizeObserver(() => {
      if (pending) return;
      pending=true;
      requestAnimationFrame(() => {
        pending=false;
        update();
      });
    });
    observer.observe(table);
    if(article) observer.observe(wrap);
    if (scrollHint) window.addEventListener('resize', update);
    updates.push(update);
    update();
  }
  document.querySelector('.reference')?.addEventListener('rowschange', () => {
    for (const update of updates) update();
  });
}
