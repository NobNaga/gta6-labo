export function setupImageViewer() {
  const viewer=document.querySelector<HTMLDialogElement>('#article-viewer');
  if(!viewer?.showModal) return;
  const template=document.querySelector<HTMLTemplateElement>('#zoom-trigger')!;
  const stage=viewer.querySelector<HTMLElement>('.viewer-stage')!;
  const size=viewer.querySelector<HTMLButtonElement>('.viewer-size')!;
  const close=viewer.querySelector<HTMLButtonElement>('.viewer-close')!;
  const ja=document.documentElement.lang==='ja';
  const image=new Image();
  stage.append(image);

  function fit(actual=false) {
    const canZoom=image.naturalWidth>stage.clientWidth || image.naturalHeight>stage.clientHeight;
    size.hidden=!canZoom;
    const full=canZoom && actual;
    size.textContent=full?(ja?'全体表示':'Fit to screen'):(ja?'原寸表示':'Actual size');
    stage.classList.toggle('actual',full);
    stage.scrollTo(0,0);
  }
  size.onclick=()=>fit(!stage.classList.contains('actual'));
  close.onclick=()=>viewer.close();
  viewer.addEventListener('click',event=>{
    if(event.target===viewer || event.target===stage || event.target===image) viewer.close();
  });
  viewer.addEventListener('close',()=>{
    stage.classList.remove('actual');
    image.removeAttribute('src');
    image.alt='';
    size.hidden=true;
  });
  image.onload=()=>fit();
  window.addEventListener('resize',()=>{
    if(viewer.open) fit(stage.classList.contains('actual'));
  });

  for(const original of document.querySelectorAll<HTMLImageElement>('.reading aside .article-hero, .column-cover img, .prose img')) {
    if(original.closest('a,button,summary,.guide-map,.mini-atlas,[role=button]')) continue;
    const target=original.closest('picture')??original;
    const trigger=template.content.firstElementChild!.cloneNode(true) as HTMLButtonElement;
    const desc=original.alt || (ja?'記事のトップ画像':'Article cover');
    trigger.setAttribute('aria-label',(ja?'拡大表示　':'Enlarge image — ')+desc);
    trigger.title=ja?'クリックで拡大':'Click to enlarge';
    target.before(trigger);
    trigger.prepend(target);
    trigger.onclick=()=>{
      image.alt=desc;
      image.src=original.currentSrc || original.src;
      viewer.showModal();
      fit();
    };
  }
}
