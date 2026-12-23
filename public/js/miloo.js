// Miloo companion: one state machine, one owner per animated property.
//   #miloo        -> position (scroll-driven translate)   [JS, rAF]
//   .m-body       -> pointer tilt (3D rotate)              [JS, CSS vars]
//   .m-body img   -> action animation (CSS keyframes by state class)
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
import './miloo-mascot.js';
const EMO = { idle: 'neutral', walk: 'happy', jump: 'excited', cheer: 'excited', wave: 'winking', happy: 'happy', spin: 'surprised', sleep: 'sleepy' };
const POKE = ['excited', 'love', 'winking', 'surprised', 'happy', 'shy', 'thinking'];
const EMO_ALL = ['happy','sad','depressed','broken','excited','love','angry','crying','sleepy','thinking','confused','surprised','shy','winking','neutral'];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const KEY = 'milo_hide';

const LINES = {
  tap: ['Hehe, that tickles!', 'Boop! 💛', 'You found me!', "I'm cheering for you!", 'One tiny step today?', 'Star power! ⭐'],
  sleep: 'Zzz… tap me to wake me up',
};
// heading text (substring) -> [state, message]
const SECTIONS = [
  ['How it helps', ['thinking', 'Three tiny steps. That is all!']],
  ['Understand the whole', ['winking', 'Everything I do, in one minute.']],
  ['Share your streak', ['excited', 'Show off that streak! 🔥']],
  ['Question or problem', ['confused', 'Stuck? The team reads every message.']],
  ['Everything Miloo does', ['happy', 'Pick a goal, I plan the rest.']],
  ['Private by design', ['shy', 'Your data stays yours. Promise.']],
  ['Meet Miloo', ['excited', 'Hi, I am Miloo!']],
  ['Support', ['happy', 'Quick answers first, then ask away.']],
  ['Ask a doubt', ['thinking', 'Tell us what happened. No passwords!']],
  ['Download Miloo', ['love', 'Yay! Take me with you!']],
];
const GENERIC = [['happy', 'Nice, keep reading!'], ['winking', 'Still with me?'], ['love', 'You are doing great.']];

if (!document.getElementById('miloo')) boot();

function boot() {
  const root = document.createElement('div');
  root.id = 'miloo';
  root.innerHTML = `<div class="m-bubble" hidden></div><div class="m-body"><div class="m-act"><miloo-mascot size="120" emotion="neutral"></miloo-mascot></div></div><button class="m-hide" type="button" aria-label="Hide Miloo">×</button>`;
  const back = document.createElement('button');
  back.className = 'm-back'; back.type = 'button'; back.hidden = true; back.textContent = '⭐ Miloo';
  back.setAttribute('aria-label', 'Bring Miloo back');
  document.body.append(root, back);
  const body = root.querySelector('.m-body'), act = body.querySelector('.m-act'), mascot = body.querySelector('miloo-mascot'), bubble = root.querySelector('.m-bubble');

  // ---- state machine (single source of truth) ----
  const st = { state: 'idle', hidden: localStorage.getItem(KEY) === '1', heroVisible: false, lastAct: Date.now(), bubbleT: 0, walkT: 0, clicks: 0, endShown: false, gen: 0 };
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };

  function setState(s, ms = 0, emo) {
    st.state = s;
    act.className = 'm-act st-' + (EMO[s] || emo ? s : 'idle');
    mascot.emotion = emo || EMO[s] || (EMO_ALL.includes(s) ? s : 'neutral');
    if (ms) later(() => { if (st.state === s) setState('idle'); }, ms);
  }
  function say(text, ms = 3200) {
    bubble.textContent = text; bubble.hidden = false; clampBubble();
    clearTimeout(st.bubbleT); st.bubbleT = setTimeout(() => (bubble.hidden = true), ms);
  }
  function sparkle(host) {
    if (reduce) return;
    const r = host.getBoundingClientRect();
    for (let i = 0; i < 7; i++) {
      const s = document.createElement('span');
      s.className = 'm-spark'; s.textContent = ['⭐', '✨', '💛'][i % 3];
      s.style.left = r.left + r.width / 2 + 'px'; s.style.top = r.top + r.height * 0.35 + 'px';
      document.body.append(s);
      const a = (Math.PI * 2 * i) / 7, d = 60 + Math.random() * 50;
      s.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d - 30}px)) scale(1.2)`, opacity: 0 }], { duration: 800, easing: 'ease-out' }).onfinish = () => s.remove();
    }
  }
  function wake() { st.lastAct = Date.now(); if (st.state === 'sleep') setState('idle'); }
  function poke(host) {
    wake(); st.clicks++;
    if (st.clicks % 10 === 0) { setState('spin', 900); say('Whoa, I am dizzy! 😵'); }
    else { setState('react', 2200, POKE[Math.floor(Math.random() * POKE.length)]); say(LINES.tap[Math.floor(Math.random() * LINES.tap.length)]); }
    sparkle(host);
  }

  // ---- position: owned by scroll progress ----
  let cur = 0, target = 0, raf = 0;
  const size = () => (innerWidth < 600 ? 76 : 120);
  function progress() { const h = document.documentElement.scrollHeight - innerHeight; return h > 0 ? clamp(scrollY / h, 0, 1) : 0; }
  function place() {
    mascot.setAttribute('size', size());
    const max = Math.max(0, innerWidth - size() - 24);
    target = reduce ? max : (1 - progress()) * max; // starts at right, walks left as you read
    if (!raf) raf = requestAnimationFrame(tick);
  }
  // Keep the speech bubble fully on screen: shift it sideways when Miloo is near an edge.
  function clampBubble() {
    if (bubble.hidden) return;
    const w = bubble.offsetWidth, half = root.offsetWidth / 2, m = 10;
    const left = cur + half - w / 2;
    const fixed = Math.min(Math.max(left, m), Math.max(m, innerWidth - m - w));
    bubble.style.setProperty('--bx', (fixed - left) + 'px');
  }
  function tick() {
    raf = 0;
    cur += (target - cur) * 0.12;
    if (Math.abs(target - cur) < 0.5) cur = target; else raf = requestAnimationFrame(tick);
    root.style.transform = `translate3d(${cur}px,0,0)`;
    clampBubble();
  }
  function onScroll() {
    wake(); place();
    if (!reduce && st.state !== 'jump' && st.state !== 'spin') { setState('walk'); clearTimeout(st.walkT); st.walkT = setTimeout(() => { if (st.state === 'walk') setState('idle'); }, 220); }
    if (!st.endShown && progress() > 0.97 && document.documentElement.scrollHeight > innerHeight * 1.6) {
      st.endShown = true; setState('love', 2200); say('You made it to the end! 🎉 Want to download me?', 4500); sparkle(root);
    }
  }

  // ---- pointer tilt: owned by .m-body (and [data-tilt] hosts) ----
  let px = 0, py = 0, tiltRaf = 0;
  function tilt() {
    tiltRaf = 0;
    document.querySelectorAll('[data-tilt], .m-body').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const dx = (px - (r.left + r.width / 2)) / 18, dy = (py - (r.top + r.height / 2)) / 18;
      el.style.setProperty('--ry', clamp(dx, -14, 14) + 'deg');
      el.style.setProperty('--rx', clamp(-dy, -10, 10) + 'deg');
    });
  }
  if (!reduce && matchMedia('(pointer:fine)').matches) {
    addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; wake(); if (!tiltRaf) tiltRaf = requestAnimationFrame(tilt); }, { passive: true });
  }

  // ---- reactions to sections and hero ----
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      const h2 = en.target.querySelector('h2');
      if (!h2) continue;
      const hit = SECTIONS.find(([k]) => h2.textContent.includes(k));
      const [s, m] = hit ? hit[1] : GENERIC[st.gen++ % GENERIC.length];
      if (st.state === 'walk' || st.state === 'idle') setState(s, 2600);
      say(m); io.unobserve(en.target);
    }
  }, { threshold: 0.55 });
  document.querySelectorAll('main section').forEach((s) => io.observe(s));
  // guide pages are one article: react to every second heading
  const gio = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      gio.unobserve(en.target);
      const g = GENERIC[st.gen++ % GENERIC.length];
      if (st.gen % 2 === 0) { setState(g[0], 2200); say(g[1], 2500); }
    }
  }, { threshold: 1 });
  document.querySelectorAll('article.guide h2').forEach((h) => gio.observe(h));

  const hero = document.querySelector('.mascot-stage, #mood-box');
  const hio = hero && new IntersectionObserver(([e]) => { st.heroVisible = e.isIntersecting; apply(); }, { threshold: 0.3 });
  hio && hio.observe(hero);

  function apply() { root.hidden = st.hidden || st.heroVisible; back.hidden = !st.hidden; }

  // ---- input ----
  body.addEventListener('click', () => poke(root));
  body.tabIndex = 0; body.setAttribute('role', 'button'); body.setAttribute('aria-label', 'Miloo. Press to make Miloo jump');
  body.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poke(root); } });
  document.querySelectorAll('.btn[data-apk], a.btn').forEach((b) => b.addEventListener('pointerenter', () => { if (!st.hidden && !st.heroVisible) { setState('love', 1800); say('Ooh, download me! 💛', 2000); } }));
  root.querySelector('.m-hide').addEventListener('click', () => { st.hidden = true; localStorage.setItem(KEY, '1'); apply(); });
  back.addEventListener('click', () => { st.hidden = false; localStorage.removeItem(KEY); apply(); setState('winking', 1800); say('I am back! 👋'); });
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', place);

  // ---- sleepy when idle ----
  const sleepCheck = setInterval(() => { if (!st.hidden && !st.heroVisible && st.state === 'idle' && Date.now() - st.lastAct > 25000) { setState('sleep'); say(LINES.sleep, 5000); } }, 3000);

  // ---- cleanup ----
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
  addEventListener('pagehide', () => { clearInterval(sleepCheck); timers.forEach(clearTimeout); clearTimeout(st.bubbleT); clearTimeout(st.walkT); cancelAnimationFrame(raf); cancelAnimationFrame(tiltRaf); io.disconnect(); gio.disconnect(); hio && hio.disconnect(); });

  place(); cur = target; root.style.transform = `translate3d(${cur}px,0,0)`;
  setState('idle'); apply();
  if (!st.hidden && !st.heroVisible) later(() => say('Hi! I am Miloo. Tap me! 👋', 3500), 1200);
}
