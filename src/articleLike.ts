export function setupLike(root:HTMLElement) {
  const button=root.querySelector('button')!;
  const badge=root.querySelector<HTMLElement>('.like-count')!;
  const status=root.querySelector<HTMLElement>('[role=status]')!;
  const ja=document.documentElement.lang==='ja';
  const slug=root.dataset.like!;
  const key='gta6labo:like:'+slug;
  let busy=false;
  let version=0;
  let seen=false;

  function paint(pressed:boolean) {
    button.setAttribute('aria-pressed',String(pressed));
    button.title=pressed?(ja?'いいねを取り消す':'Remove like'):(ja?'いいね':'Like');
  }
  function blocked() {
    button.disabled=true;
    status.textContent=ja?'いいねにはブラウザの保存機能が必要です。':'Enable browser storage to like this guide.';
  }
  function restore() {
    try { paint(localStorage.getItem(key)==='1'); }
    catch { blocked(); }
  }
  async function request(method:'GET'|'POST'|'DELETE') {
    const mine=++version;
    const response=await fetch('/api/likes/'+encodeURIComponent(slug),{
      method, credentials:'omit', referrerPolicy:'origin', cache:'no-store',
      headers:method==='GET'?{}:{'X-Guide-Like':'1'},
      signal:AbortSignal.timeout(10000),
    });
    if(!response.ok) throw Error();
    const {count}=await response.json();
    if(count!==null && !(Number.isSafeInteger(count) && count>0)) throw Error();
    if(mine===version) {
      badge.hidden=count===null;
      badge.textContent=count===null?'':count.toLocaleString(ja?'ja-JP':'en-US');
    }
  }
  function refresh() {
    if(seen && !busy && navigator.onLine) void request('GET').catch(()=>{ /* Likes still work if the preview fails. */ });
  }
  restore();
  root.hidden=false;
  // Do not fetch a total on every short visit or behind a closed spoiler.
  if('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.isIntersecting)) return;
      observer.disconnect();
      seen=true;
      refresh();
    },{rootMargin:'240px'});
    observer.observe(root);
  } else { seen=true; refresh(); }

  button.addEventListener('click',async()=>{
    if(busy) return;
    busy=true;
    button.setAttribute('aria-busy','true');
    status.textContent='';
    const next=button.getAttribute('aria-pressed')!=='true';
    async function apply() {
      let current;
      try {
        // A second tab may already have committed this action while we waited.
        current=localStorage.getItem(key)==='1';
        if(next && !current) {
          // Verify storage is writable before changing the shared total.
          localStorage.setItem(key+':test','1');
          localStorage.removeItem(key+':test');
        }
      } catch { blocked(); return; }
      if(current===next) {
        paint(current);
        await request('GET');
        return;
      }
      await request(next?'POST':'DELETE');
      paint(next);
      try {
        if(next) localStorage.setItem(key,'1');
        else localStorage.removeItem(key);
      } catch { blocked(); }
    }
    try {
      if(navigator.locks) await navigator.locks.request(key,apply);
      else await apply();
    } catch {
      status.textContent=ja?'送信できませんでした。通信を確認してください。':'Could not send. Check your connection.';
    } finally {
      busy=false;
      button.removeAttribute('aria-busy');
    }
  });
  window.addEventListener('storage',event=>{
    if(event.key!==null && event.key!==key) return;
    restore();
    refresh();
  });
  window.addEventListener('pageshow',event=>{ if(event.persisted){restore();refresh();} });
  window.addEventListener('online',refresh);
}
