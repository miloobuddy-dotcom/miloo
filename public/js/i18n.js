// Language picker. Pages carry data-i18n="key"; text comes from i18n/<code>.json,
// or i18n/<code>-en.json when "mix with English" is on. Missing keys fall back to English.
const LANGS = [
  ['en', 'English', false], ['hi', 'हिन्दी', true], ['hinglish', 'Hinglish', false], ['ta', 'தமிழ்', true], ['te', 'తెలుగు', true],
  ['bn', 'বাংলা', true], ['mr', 'मराठी', true], ['kn', 'ಕನ್ನಡ', true], ['ml', 'മലയാളം', true], ['gu', 'ગુજરાતી', true],
];
const BASE = new URL('../i18n/', import.meta.url);
const KEY = 'miloo.site.lang', MIX = 'miloo.site.mix';
const cache = {};
const load = async (name) => {
  if (cache[name]) return cache[name];
  try { const r = await fetch(new URL(name + '.json', BASE)); return (cache[name] = r.ok ? await r.json() : {}); } catch { return (cache[name] = {}); }
};
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

function detect() {
  const saved = store.get(KEY);
  if (saved && LANGS.some((l) => l[0] === saved)) return saved;
  for (const l of navigator.languages || [navigator.language || 'en']) {
    const c = String(l).toLowerCase().split('-')[0];
    if (LANGS.some((x) => x[0] === c)) return c;
  }
  return 'en';
}

async function apply(code, mixed) {
  const canMix = LANGS.find((l) => l[0] === code)?.[2];
  const en = await load('en');
  const dict = code === 'en' ? en : await load(mixed && canMix ? code + '-en' : code);
  document.documentElement.lang = code === 'hinglish' ? 'hi-Latn' : code;
  document.querySelectorAll('[data-i18n]').forEach((el) => { const v = dict[el.dataset.i18n] ?? en[el.dataset.i18n]; if (v != null) el.textContent = v; });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => { const v = dict[el.dataset.i18nPh] ?? en[el.dataset.i18nPh]; if (v != null) el.placeholder = v; });
}

const GLOBE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 3.9 5.7 3.9 9s-1.3 6.3-3.9 9c-2.6-2.7-3.9-5.7-3.9-9S9.4 5.7 12 3z"/></svg>';
const CHEV = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

function build(box, code, mixed) {
  const cur = LANGS.find((l) => l[0] === code) || LANGS[0];
  box.innerHTML =
    `<button type="button" class="lang-btn" aria-haspopup="true" aria-expanded="false" aria-label="Language">${GLOBE}<span>${cur[1]}</span>${CHEV}</button>` +
    `<div class="lang-menu" role="menu" hidden>` +
      LANGS.map(([c, n]) => `<button type="button" role="menuitemradio" aria-checked="${c === code}" data-lang="${c}" class="lang-opt${c === code ? ' on' : ''}"><span>${n}</span>${c === code ? CHECK : ''}</button>`).join('') +
    `</div>`;
  const btn = box.querySelector('.lang-btn'), menu = box.querySelector('.lang-menu');
  const close = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  btn.onclick = (e) => { e.stopPropagation(); const open = menu.hidden; menu.hidden = !open; btn.setAttribute('aria-expanded', String(open)); if (open && e.detail === 0) (menu.querySelector('.on') || menu.firstElementChild).focus(); }; // mouse clicks keep no focus ring
  menu.onclick = (e) => {
    const o = e.target.closest('[data-lang]');
    if (o) { store.set(KEY, o.dataset.lang); close(); run(); }
  };
  document.addEventListener('click', (e) => { if (!box.contains(e.target)) close(); });
  box.onkeydown = (e) => {
    if (e.key === 'Escape') { close(); btn.focus(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const items = [...menu.querySelectorAll('button')]; if (menu.hidden) return; e.preventDefault();
      const i = items.indexOf(document.activeElement); items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    }
  };
}

async function run() {
  const code = detect(), mixed = false; // the site shows one everyday version per language
  const box = document.getElementById('langbox');
  if (box) build(box, code, mixed);
  if (code !== 'en') await apply(code, mixed); else await apply('en', false);
}
run();
