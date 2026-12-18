import { displayList } from './library';
import { read } from './storage';

export function setupPopularity() {
  const lang = document.documentElement.lang;
  const id = document.querySelector<HTMLElement>('[data-guide-id]')?.dataset.guideId;
  if (id) {
    // Count an actual visible read, not a prefetch or a quick reload in the same tab.
    const key = 'gta6labo:view:' + lang + ':' + id;
    let counted = false;
    let timer: number;
    function schedule() {
      clearTimeout(timer);
      if (document.visibilityState !== 'visible') return;
      timer = window.setTimeout(async () => {
        if (counted || read('historyOff').length) return;
        try {
          const previous = Number(sessionStorage.getItem(key));
          if (Date.now() - previous < 1800000) return;
        } catch { /* Session storage is optional. */ }
        try {
          const result = await fetch('/api/read/' + lang + '/' + encodeURIComponent(id!), {
            method: 'POST', credentials: 'omit', referrerPolicy: 'origin',
            headers: { 'X-Guide-View': '1' },
          });
          if (result.ok) {
            counted = true;
            if (!read('historyOff').length) sessionStorage.setItem(key, String(Date.now()));
          }
        } catch { /* No impact on reading if metrics are blocked. */ }
      }, 2500);
    }
    document.addEventListener('visibilitychange', schedule);
    schedule();
  }
  const section = document.querySelector<HTMLElement>('[data-library=popular]');
  if (!section) return;
  const status = section.querySelector<HTMLElement>('.library-empty')!;
  const buttons = section.querySelectorAll<HTMLButtonElement>('[data-days]');
  async function load() {
    try {
      const response = await fetch('/api/popular/' + lang, { credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (![data[7],data[30]].every(Array.isArray)) throw new Error();
      function show(days: string) {
        buttons.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.days === days)));
        displayList(section!, data[days].slice(0,5));
      }
      buttons.forEach(button => button.addEventListener('click', () => show(button.dataset.days!)));
      show('7');
    } catch {
      section!.hidden = false;
      section!.querySelector<HTMLElement>('.period')!.hidden = true;
      status.textContent = lang === 'ja' ? 'ランキングを一時的に取得できません。' : 'Rankings are temporarily unavailable.';
    }
  }
  load();
}
