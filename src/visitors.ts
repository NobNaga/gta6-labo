import { read } from './storage';

const key = 'gta6labo:visitDay';
const offset = 9 * 3600000;
const day = () => Math.floor((Date.now() + offset) / 86400000);

// Reserve the day before sending, so a quick navigation doesn't count twice.
function claim() {
  try {
    const today = String(day());
    if (localStorage.getItem(key) === today || read('historyOff').length) return false;
    localStorage.setItem(key, today);
    return true;
  } catch { return false; }
}

export function setupVisitors() {
  const label = document.getElementById('today-visitors')!;
  const ja = document.documentElement.lang === 'ja';
  let activeDay = -1;
  let timer: number;
  let observer: IntersectionObserver | undefined;

  async function display(post: boolean) {
    try {
      const response = await fetch('/api/visitors', {
        credentials: 'omit', referrerPolicy: 'origin',
        ...(post ? {method: 'POST', headers: {'X-Site-Visit': '1'}, keepalive: true} : {}),
      });
      if (!response.ok) return;
      const data = await response.json();
      if (data.day !== day() || !Number.isSafeInteger(data.count) || data.count < 1) return;
      const n = data.count.toLocaleString(ja ? 'ja-JP' : 'en-US');
      label.textContent = ja ? '本日の来場者数：' + n + '人' : 'Visitors today: ' + n;
      label.hidden = false;
    } catch { /* No counter when offline. */ }
  }

  async function start() {
    const today = day();
    if (document.visibilityState !== 'visible' || today === activeDay) return;
    activeDay = today;
    label.hidden = true;
    observer?.disconnect();
    clearTimeout(timer);
    timer = window.setTimeout(start, (today + 1) * 86400000 - offset - Date.now() + 100);
    if (!navigator.onLine) return;
    const post = navigator.locks ? await navigator.locks.request(key, claim) : claim();
    if (post) return display(true);
    observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer?.disconnect();
        void display(false);
      }
    }, {rootMargin: '400px'});
    observer.observe(label.closest('footer')!);
  }

  document.addEventListener('visibilitychange', start);
  window.addEventListener('pageshow', start);
  window.addEventListener('online', () => { activeDay = -1; void start(); });
  void start();
}
