import { read, write } from './storage';

export function setupReader() {
  const ja = document.documentElement.lang === 'ja';
  const theme = document.querySelector<HTMLButtonElement>('.article-theme')!;
  const key = 'gta6labo:articleTheme';
  const applyTheme = (dark:boolean) => {
    document.documentElement.dataset.article = dark ? 'dark' : 'light';
    theme.setAttribute('aria-pressed',String(dark));
  };
  applyTheme(document.documentElement.dataset.article==='dark');
  theme.hidden = false;
  theme.onclick = () => {
    applyTheme(document.documentElement.dataset.article!=='dark');
    try { localStorage.setItem(key,document.documentElement.dataset.article!); } catch { /* In-page only. */ }
  };
  window.addEventListener('storage', e=>{ if(e.key===key || e.key===null) applyTheme(e.newValue==='dark'); });
  window.addEventListener('pageshow', e=>{
    if(e.persisted) try { applyTheme(localStorage.getItem(key)==='dark'); } catch {}
  });
  const tabs = document.querySelector<HTMLElement>('.reader-tabs')!;
  const prose = document.querySelector<HTMLElement>('.prose')!;
  const toc = prose.querySelector<HTMLDetailsElement>('.mobile-toc');
  if (toc) tabs.prepend(toc);
  tabs.hidden = false;
  const panels = tabs.querySelectorAll('details');
  const find = tabs.querySelector<HTMLDetailsElement>('.find-in')!;
  const field = find.querySelector('input')!;
  const counter = find.querySelector('output')!;
  const sizes = tabs.querySelectorAll<HTMLButtonElement>('.size-panel button');
  function setSize(key: string) {
    const value = key === 'large' || key === 'small' ? key : 'normal';
    prose.dataset.size = value;
    sizes.forEach(button => button.setAttribute('aria-pressed', String(button.value === value)));
  }
  setSize(read('readerSize')[0]);
  sizes.forEach(button => button.addEventListener('click', () => {
    setSize(button.value);
    write('readerSize', [button.value]);
    closePanels(true);
  }));
  window.addEventListener('pageshow', () => setSize(read('readerSize')[0]));

  let matches: HTMLElement[] = [];
  // Search one continuous string even when a run contains several button icons.
  const matchedInputs = new Map<Element,Node[]>();
  let current = 0;
  function clear() {
    const parents = new Set(matches.map(mark => mark.parentNode));
    for (const mark of matches) mark.replaceWith(...mark.childNodes);
    parents.forEach(parent => parent?.normalize());
    for (const [run,icons] of matchedInputs) run.replaceChildren(...icons);
    matchedInputs.clear();
    matches = [];
    current = 0;
    counter.textContent = '';
  }
  function move(delta: number) {
    if (!matches.length) return;
    matches[current].classList.remove('active');
    current = (current + delta + matches.length) % matches.length;
    const mark = matches[current];
    const row = mark.closest<HTMLDetailsElement>('details.row-detail');
    if(row) row.open=true;
    mark.classList.add('active');
    counter.textContent = (current + 1) + '/' + matches.length;
    mark.scrollIntoView({ block: 'center', inline: 'nearest' });
  }
  function search() {
    clear();
    const term = field.value.trim();
    if (!term || !find.open) return;
    for (const run of prose.querySelectorAll('.pad-run')) {
      if (run.closest('.story-detail:not([open])')) continue;
      const text=run.textContent??'';
      if (!text.toLowerCase().includes(term.toLowerCase())) continue;
      matchedInputs.set(run, Array.from(run.childNodes));
      run.textContent=text;
    }
    const walker = document.createTreeWalker(prose, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      const parent = node.parentElement;
      if (!node.data.trim() || !parent || (!parent.getClientRects().length && !parent.closest('.row-detail')) ||
          parent.closest('button,script,style,.table-tools,.mission-progress,.trophy-progress,.platform,.sources,.mini-atlas,.story-detail:not([open]) > div')) continue;
      nodes.push(node);
    }
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'giu');
    for (const node of nodes) {
      const output = document.createDocumentFragment();
      let start = 0;
      for (const hit of node.data.matchAll(regex)) {
        const mark = document.createElement('mark');
        mark.className = 'found-text';
        mark.textContent = hit[0];
        output.append(node.data.slice(start, hit.index), mark);
        matches.push(mark);
        start = hit.index + hit[0].length;
      }
      if (start) {
        output.append(node.data.slice(start));
        node.replaceWith(output);
      }
    }
    if (matches.length) move(0);
    else counter.textContent = ja ? '0件' : '0';
  }
  field.addEventListener('input', e => { if (!(e as InputEvent).isComposing) search(); });
  field.addEventListener('compositionend', search);
  field.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); move(e.shiftKey ? -1 : 1); }
  });
  for (const button of find.querySelectorAll('button')) {
    button.addEventListener('click', () => button.value === 'close' ? closePanels(true) : move(Number(button.value)));
  }
  function closePanels(focus = false) {
    for (const panel of panels) {
      if (panel.open && focus) panel.querySelector('summary')?.focus({ preventScroll: true });
      panel.open = false;
    }
  }
  for (const panel of panels) panel.addEventListener('toggle', () => {
    if (panel.open) {
      for (const other of panels) if (other !== panel) other.open = false;
      if (panel === find) {
        field.focus({ preventScroll: true });
        field.select();
        search();
      }
    } else if (panel === find) clear();
  });
  document.addEventListener('click', e => {
    if (!(e.target instanceof Element)) return;
    if (!tabs.contains(e.target) || e.target.closest('a')) closePanels();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closePanels(true); });
  document.querySelector('.spoiler')?.addEventListener('toggle', () => closePanels());

  const share = document.querySelector<HTMLElement>('.share')!;
  const url = share.dataset.url!;
  const status = document.querySelector<HTMLElement>('.share-status')!;
  const send = share.querySelector<HTMLButtonElement>('.native-share')!;
  if (typeof navigator.share === 'function') {
    send.hidden = false;
    send.addEventListener('click', async () => {
      try { await navigator.share({ title: share.dataset.title, url }); }
      catch (e) {
        if ((e as Error).name !== 'AbortError') status.textContent = ja ? 'URLのコピーをお試しください。' : 'Try copying the link.';
      }
    });
  }
  for (const button of document.querySelectorAll<HTMLButtonElement>('.copy-url')) {
    button.hidden = false;
    const message = button.closest('.report')?.querySelector<HTMLElement>('.share-status') ?? status;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(url);
        message.textContent = ja ? 'URLをコピーしました' : 'Link copied';
      } catch {
        const input = document.createElement('input');
        input.readOnly = true;
        input.value = url;
        input.setAttribute('aria-label', ja ? 'コピーするURL' : 'Link to copy');
        message.replaceChildren(input);
        input.select();
      }
    });
  }
}
