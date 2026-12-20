function infer(headers:string[]) {
  const [first,second,third]=headers;
  if(headers.includes('PS5') && headers.includes('Xbox')) return 'controls';
  if(first==='順位' || first==='Rank') return 'ranking';
  if(headers.length===3 && /^(逃すとどうなるか|What you lose|理由|補足|Why|Notes)$/i.test(third)) return 'quick';
  if(headers.length<=3 && /コード|パスワード|code|password/i.test(second)) return 'codes';
  if(headers.length===2) return 'facts';
  if(headers.length>3) return 'compare';
  return 'normal';
}

function disclosure(table:HTMLTableElement, headers:string[]) {
  const rows=Array.from(table.tBodies).flatMap(body=>Array.from(body.rows));
  if(headers.length!==3 || !rows.length || rows.some(row=>row.cells.length!==3 ||
    row.cells[1].querySelector('a,button,input') || !row.cells[1].textContent?.trim())) return false;
  const head=table.tHead!.rows[0];
  const stacked=rows.some(row=>Array.from(row.cells[0].textContent??'').length>11) &&
    rows.every(row=>!row.cells[0].querySelector('a,button,input'));
  head.deleteCell(2);
  if(stacked) {
    head.cells[0].textContent=headers[0]+' / '+headers[1];
    head.deleteCell(1);
    table.classList.add('stacked-quick');
  }
  for(const row of rows) {
    const cell=row.cells[1],extra=row.cells[2];
    const details=document.createElement('details');
    details.className='row-detail';
    const summary=document.createElement('summary');
    const label=document.createElement('span');
    if(stacked) {
      const primary=document.createElement('b');
      primary.append(...row.cells[0].childNodes);
      row.deleteCell(0);
      label.append(primary);
    }
    label.append(...cell.childNodes);
    summary.append(label);
    const text=document.createElement('div');
    const title=document.createElement('strong');
    title.textContent=headers[2];
    text.append(title,...extra.childNodes);
    details.append(summary,text);
    cell.append(details);
    extra.remove();
  }
  return true;
}

export function prepareArticleTables() {
  for(const table of document.querySelectorAll<HTMLTableElement>('.prose table')) {
    const head=table.tHead?.rows[0];
    if(!head) continue;
    const headers=Array.from(head.cells,c=>c.textContent?.trim()??'');
    for(const th of head.cells) th.scope='col';
    let style=table.dataset.tableStyle || infer(headers);
    if(style==='quick' && !disclosure(table,headers)) style='normal';
    table.dataset.tableStyle=style;
    if(style==='ranking' || style==='compare') {
      for(let i=0;i<headers.length;i++) {
        const cells=Array.from(table.rows,row=>row.cells[i]).filter(Boolean);
        if(cells.length>1 && cells.slice(1).every(c=>/^[$¥\d,.% +–—-]+$/.test(c.textContent?.trim()??''))) {
          for(const c of cells) c.classList.add('amount');
        }
      }
    }
  }
}
