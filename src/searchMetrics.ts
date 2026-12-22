// Classify unsuccessful searches on-device. Never send arbitrary input as the event label.
const topics = [
  'オンライン', 'マルチプレイ', 'チート', '裏技', 'バグ', 'エラー', 'クロスプレイ',
  '金策', '稼ぎ', '強盗', 'トロフィー', 'カジノ', '不動産', '衣装', '武器', 'ガレージ',
  'マップ', '宝探し', 'ミッション', 'アイテム', '収集', '車両', '自動運転', 'バイク',
  'ヘリ', '飛行機', 'ボート', '操作', '設定', '釣り', '格闘', 'セーブ', 'アプデ',
  'multiplayer', 'online', 'cheats', 'glitch', 'error', 'crossplay', 'trophy', 'heist',
  'casino', 'weapons', 'garage', 'controls', 'mission', 'collectibles', 'fishing',
  'driving', 'vehicle', 'money', 'settings', 'update', 'dlc', 'ps5', 'xbox',
];

export function zeroResults(input: HTMLInputElement, area: 'articles' | 'controls') {
  let timer: number;
  let last = '';
  let composing = false;
  let isEmpty = false;
  function measure() {
    clearTimeout(timer);
    const term = input.value.normalize('NFKC').toLowerCase().trim();
    if (!term || !isEmpty || composing || document.hidden || term === last) return;
    last = term;
    const topic = topics.find(t => term.includes(t)) ?? 'other';
    const analytics = window as Window & { gtag?: (...args: unknown[]) => void };
    analytics.gtag?.('event', 'search_zero_results', {
      send_to: 'G-JHHY98BYVG',
      search_term: topic,
      search_area: area,
      search_language: document.documentElement.lang,
      page_location: location.origin + location.pathname,
    });
  }
  function update(empty: boolean) {
    clearTimeout(timer);
    isEmpty = empty;
    if (!empty || !input.value.trim()) { last = ''; return; }
    if (!composing) timer = window.setTimeout(measure, 1800);
  }
  input.addEventListener('compositionstart', () => { composing = true; clearTimeout(timer); });
  input.addEventListener('compositionend', () => { composing = false; update(isEmpty); });
  if (input.form) input.form.addEventListener('submit', e => { e.preventDefault(); measure(); });
  else input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) measure(); });
  return update;
}
