export function setupPicks(root:HTMLElement) {
  const ja=document.documentElement.lang==='ja';
  let playing:HTMLAnchorElement|undefined;
  function stop() {
    if(!playing) return;
    const player=playing.parentElement!.querySelector<HTMLElement>('.pick-player')!;
    player.querySelector('iframe')?.remove();
    player.hidden=true;
    playing.setAttribute('aria-expanded','false');
    playing=undefined;
  }
  for(const link of root.querySelectorAll<HTMLAnchorElement>('a[data-video]')) {
    const player=link.parentElement!.querySelector<HTMLElement>('.pick-player')!;
    const close=player.querySelector('button')!;
    const img=link.querySelector('img')!;
    img.addEventListener('error',()=>img.hidden=true);
    if(img.complete && !img.naturalWidth) img.hidden=true;
    link.setAttribute('aria-expanded','false');
    link.addEventListener('click',e=>{
      if(e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      const active=playing===link;
      stop();
      if(active) return;
      const frame=document.createElement('iframe');
      frame.src='https://www.youtube-nocookie.com/embed/'+link.dataset.video+'?autoplay=1&playsinline=1';
      frame.title=link.querySelector('strong')!.textContent??'YouTube';
      frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen=true;
      frame.referrerPolicy='strict-origin-when-cross-origin';
      player.append(frame);
      player.hidden=false;
      link.setAttribute('aria-expanded','true');
      playing=link;
      player.scrollIntoView({block:'nearest'});
    });
    close.addEventListener('click',()=>{stop();link.focus()});
    const notice=link.closest('details');
    notice?.addEventListener('toggle',()=>{if(!notice.open && playing===link) stop()});
  }
  window.addEventListener('pagehide',stop);
  const filters=root.querySelector<HTMLElement>('.picks-filter');
  if(!filters) return;
  const items=Array.from(root.querySelectorAll<HTMLElement>('li[data-kind]'));
  const more=root.querySelector<HTMLButtonElement>('.more-picks');
  const buttons=filters.querySelectorAll<HTMLButtonElement>('button');
  let selected='all',limit=12;
  function render() {
    let count=0;
    for(const item of items) {
      const matches=selected==='all' || selected===item.dataset.kind;
      if(matches) count++;
      item.hidden=!matches || count>limit;
      if(item.hidden) item.querySelector('details')?.removeAttribute('open');
    }
    for(const btn of buttons) {
      btn.hidden=btn.dataset.filter!=='all' && !items.some(i=>i.dataset.kind===btn.dataset.filter);
      btn.setAttribute('aria-pressed',String(btn.dataset.filter===selected));
    }
    filters!.querySelector('output')!.textContent=ja?count+'件':count+' picks';
    if(more) more.hidden=count<=limit;
  }
  for(const btn of buttons) btn.addEventListener('click',()=>{
    if(btn.dataset.filter===selected) return;
    stop();
    selected=btn.dataset.filter!;
    limit=12;
    render();
  });
  more?.addEventListener('click',()=>{
    const before=items.filter(item=>!item.hidden).length;
    limit+=12;
    render();
    items.filter(item=>!item.hidden)[before]?.querySelector<HTMLElement>('summary,a')?.focus();
  });
  filters.hidden=false;
  render();
}
