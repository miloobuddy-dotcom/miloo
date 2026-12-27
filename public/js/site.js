import { getLatestRelease, submitIssue, joinWaitlist } from './data.js';
import './miloo-mascot.js';
import './miloo.js';
import './i18n.js';

// Download buttons + version labels
// Not awaited: the page (and the report form) must work even if this is slow.
getLatestRelease().then((rel) => {
  document.querySelectorAll('[data-ver]').forEach((el) => (el.textContent = 'v' + rel.version));
  document.querySelectorAll('[data-apk]').forEach((el) => (el.href = rel.apkUrl));
  const notes = document.getElementById('notes');
  if (notes) notes.innerHTML = (rel.notes.length ? rel.notes : ['Bug fixes and improvements.']).map((n) => `<li>${String(n).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))}</li>`).join('');
  const rd = document.getElementById('reldate');
  if (rd && rel.date) rd.textContent = rel.date;
});

// Miloo emotion showcase (Meet Miloo page)
const EMO = {
  happy: ['Happy', 'Gentle bounces and a big smile. Miloo shows this when you did something today.'],
  sad: ['Sad', 'Slow, lowered head and a tear now and then. Miloo misses you when a task is skipped.'],
  depressed: ['Depressed', 'Sluggish and droopy after several slow days. Miloo hopes you come back.'],
  broken: ['Broken', 'Trembling with a cracked heart. This is what ignoring Miloo for a few days looks like.'],
  excited: ['Excited', 'Fast bouncing and sparkles. Goal reached, task finished or a focus session done!'],
  love: ['Love', 'Heart eyes and floating hearts for a great streak.'],
  angry: ['Angry', 'Small shakes and steam. Cute, never scary, and it fades the moment you start.'],
  crying: ['Crying', 'Tears rolling down on a really rough day. Miloo cries with you, then helps you restart.'],
  sleepy: ['Sleepy', 'Nodding off with floating Zzz when it is very late.'],
  thinking: ['Thinking', 'Looking around with a question mark while it plans your next task.'],
  confused: ['Confused', 'Head tilting left and right when something does not add up.'],
  surprised: ['Surprised', 'A quick pop and wide eyes for a new message or achievement.'],
  shy: ['Shy', 'Peeking out from behind the pillar after a compliment.'],
  winking: ['Winking', 'A playful wink and a bounce for tips and little jokes.'],
  neutral: ['Neutral', 'Calm breathing and gentle floating while you plan your day.'],
};
const box = document.getElementById('mood-box');
if (box) {
  const stage = document.getElementById('stage'), h = box.querySelector('h3'), p = box.querySelector('p'), btns = [...document.querySelectorAll('.moods button[data-m]')];
  let tour = 0;
  const set = (m) => { stage.emotion = m; h.textContent = EMO[m][0]; p.textContent = EMO[m][1]; btns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === m)); };
  btns.forEach((b) => b.addEventListener('click', () => { clearInterval(tour); tour = 0; set(b.dataset.m); }));
  document.getElementById('tour').addEventListener('click', (e) => {
    if (tour) { clearInterval(tour); tour = 0; e.target.textContent = '▶ Auto tour'; return; }
    let i = 0; e.target.textContent = '■ Stop tour'; set(btns[0].dataset.m);
    tour = setInterval(() => set(btns[++i % btns.length].dataset.m), 3500);
  });
  stage.addEventListener('press', () => { const i = btns.findIndex((b) => b.dataset.m === stage.emotion); set(btns[(i + 1) % btns.length].dataset.m); });
  addEventListener('pagehide', () => clearInterval(tour));
  set('happy');
}

// Hero Miloo performs a little show: it cycles through emotions
const hero = document.getElementById('hero-miloo');
if (hero) {
  const show = ['happy', 'winking', 'excited', 'love', 'thinking', 'surprised', 'shy', 'sleepy', 'neutral'];
  let i = 0;
  const next = () => { if (!document.hidden && hero.animated) hero.emotion = show[++i % show.length]; };
  const t = setInterval(next, 3800);
  hero.addEventListener('press', next);
  addEventListener('pagehide', () => clearInterval(t));
}

// Report form
const form = document.getElementById('report');
if (form) {
  const out = document.getElementById('report-msg');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const btn = form.querySelector('button'); btn.disabled = true;
    const r = await submitIssue({ type: f.get('type'), message: f.get('message'), version: f.get('version'), contact: f.get('contact') });
    btn.disabled = false;
    out.className = 'msg ' + (r.ok ? 'ok' : 'err');
    out.textContent = r.ok ? 'Thank you! Miloo passed it to the team.' : r.error;
    if (r.ok) form.reset();
  });
}

// Waitlist ("Tell me when it's live"): messages come from the hidden translated spans in the form.
document.querySelectorAll('form.waitlist').forEach((wl) => {
  const out = wl.querySelector('.wl-msg'), btn = wl.querySelector('button');
  const say = (kind, key) => { out.className = 'wl-msg ' + kind; out.textContent = wl.querySelector(`[data-msg="${key}"]`)?.textContent || ''; };
  wl.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(wl), email = String(f.get('email') || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return say('err', 'bad');
    btn.disabled = true;
    const r = await joinWaitlist({ email, name: f.get('name'), lang: localStorage.getItem('miloo.site.lang') || 'en', website: f.get('website') });
    btn.disabled = false;
    if (r.ok) { wl.querySelector('input[type=email]').value = ''; say('ok', 'ok'); } else say('err', 'err');
  });
});

// 3D tilt on feature cards (pointer position inside each card)
document.querySelectorAll('[data-f]').forEach((el) => {
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--ty', (x * 12).toFixed(1) + 'deg'); el.style.setProperty('--tx', (-y * 12).toFixed(1) + 'deg');
  });
  el.addEventListener('pointerleave', () => { el.style.setProperty('--tx', '0deg'); el.style.setProperty('--ty', '0deg'); });
});

// Mobile header: a menu button opens the links as a vertical column under the header.
// Tapping outside the menu or a link closes it.
const headerEl = document.querySelector('header.nav');
const navLinks = headerEl?.querySelector('nav');
if (headerEl && navLinks) {
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'nav-toggle';
  toggle.setAttribute('aria-label', 'Menu');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.innerHTML = '<span></span><span></span><span></span>';
  navLinks.before(toggle);
  const setOpen = (open) => { headerEl.classList.toggle('nav-open', open); toggle.setAttribute('aria-expanded', String(open)); };
  toggle.onclick = () => setOpen(!headerEl.classList.contains('nav-open'));
  document.addEventListener('click', (e) => { if (!headerEl.contains(e.target)) setOpen(false); });
  navLinks.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });

  // On phones the language picker lives inside the menu; on wider screens it sits beside the links.
  const langBox = document.getElementById('langbox');
  if (langBox) {
    const phone = matchMedia('(max-width:600px)');
    const placeLang = () => (phone.matches ? navLinks.appendChild(langBox) : navLinks.after(langBox));
    placeLang();
    phone.addEventListener('change', placeLang);
  }
}
