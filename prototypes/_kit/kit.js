// 양산형 공통 뼈대 — 언어 고르기·저장·서비스워커. 앱마다 다시 쓰지 않는다.
export const LANGS = ['en', 'ko', 'ja', 'zh'];

export function pickLang() {
  const saved = store.get('lang');
  if (saved && LANGS.includes(saved)) return saved;
  const nav = (navigator.languages || [navigator.language || 'en']).map((s) => s.toLowerCase());
  for (const l of nav) {
    if (l.startsWith('ko')) return 'ko';
    if (l.startsWith('ja')) return 'ja';
    if (l.startsWith('zh')) return 'zh';
    if (l.startsWith('en')) return 'en';
  }
  return 'en';
}

// localStorage 는 시크릿 창·차단 설정에서 던진다. 절대 앱을 죽이지 않는다.
export const store = {
  get(k) { try { return localStorage.getItem('kk.' + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('kk.' + k, v); } catch { /* 무시 */ } },
  json(k, fallback) { try { return JSON.parse(localStorage.getItem('kk.' + k)) ?? fallback; } catch { return fallback; } },
  setJson(k, v) { this.set(k, JSON.stringify(v)); },
};

export function langBar(el, cur, onChange) {
  el.innerHTML = '';
  for (const l of LANGS) {
    const b = document.createElement('button');
    b.textContent = { en: 'EN', ko: '한', ja: '日', zh: '中' }[l];
    b.setAttribute('aria-pressed', String(l === cur));
    b.onclick = () => { store.set('lang', l); onChange(l); };
    el.append(b);
  }
}

export function chips(el, items, cur, onChange) {
  el.innerHTML = '';
  for (const [key, label] of items) {
    const b = document.createElement('button');
    b.textContent = label;
    b.setAttribute('aria-pressed', String(key === cur));
    b.onclick = () => onChange(key);
    el.append(b);
  }
}

// 가게 사람에게 내미는 큰 화면
export function showCard(big, sub, closeLabel = 'Close') {
  const box = document.createElement('div');
  box.className = 'show';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  const h = document.createElement('p'); h.className = 'big'; h.textContent = big;
  const p = document.createElement('p'); p.className = 'sub'; p.textContent = sub || '';
  const x = document.createElement('button'); x.className = 'btn close'; x.textContent = closeLabel;
  const off = () => { box.remove(); document.removeEventListener('keydown', esc); };
  const esc = (e) => { if (e.key === 'Escape') off(); };
  x.onclick = off; box.onclick = (e) => { if (e.target === box) off(); };
  document.addEventListener('keydown', esc);
  box.append(h, p, x); document.body.append(box); x.focus();
}

export function registerSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
