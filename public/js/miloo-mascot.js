// <miloo-mascot emotion="happy" size="medium" animated loop></miloo-mascot>
// Reusable Miloo component + programmatic controller (Miloo.set / Miloo.react).
import { keyframesFor, sizePx, LOOP } from './miloo-motion.js';

const BASE = new URL('../assets/miloo/', import.meta.url).href;
const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
let SPEC = null;
const specReady = fetch(BASE + 'motions.json').then((r) => r.json()).then((j) => (SPEC = j.emotions)).catch(() => (SPEC = {}));
export const EMOTIONS = ['happy', 'sad', 'depressed', 'broken', 'excited', 'love', 'angry', 'crying', 'sleepy', 'thinking', 'confused', 'surprised', 'shy', 'winking', 'neutral'];

const PRELOADED = new Map();
export function preload(names = EMOTIONS) {
  names.forEach((n) => { if (!PRELOADED.has(n)) { const i = new Image(); i.decoding = 'async'; i.src = `${BASE}miloo_${n}.webp`; PRELOADED.set(n, i); } });
}

const SVG = {
  heart: '<svg viewBox="0 0 24 22"><path d="M12 21C5 15 1 11.5 1 7a5.5 5.5 0 0 1 11-1.5A5.5 5.5 0 0 1 23 7c0 4.500-4 8-11 14z" fill="#ff6b81"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24"><path d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z" fill="#ffd44d"/></svg>',
  tear: '<svg viewBox="0 0 16 22"><path d="M8 0C8 0 0 9 0 14a8 8 0 0 0 16 0C16 9 8 0 8 0z" fill="#7cc7f2"/><ellipse cx="5.200" cy="14" rx="1.800" ry="3" fill="#fff" opacity=".6"/></svg>',
  crack: '<svg viewBox="0 0 30 28"><g fill="#e85d75"><path d="M14 27C6 20 1 15 1 9a7 7 0 0 1 12-4l-3 6 4 4-2 5z"/><path d="M16 27C24 20 29 15 29 9a7 7 0 0 0-14-3l3 6-4 3 3 4z" transform="translate(1.500 1)"/></g></svg>',
};
const TXT = { zzz: ['Z', '#5a86d6'], question: ['?', '#3b2a26'] };

const CSS = `
:host{display:inline-block;line-height:0;--s:120px;width:var(--s);height:var(--s);contain:layout style}
.stage{position:relative;width:100%;height:100%;outline:none}
:host([interactive]) .stage{cursor:pointer}
.stage:focus-visible{outline:3px solid #f58f6d;outline-offset:4px;border-radius:24px}
.react,.body{position:absolute;inset:0;transform-origin:50% 92%}
.body img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0;transition:opacity .28s ease;filter:drop-shadow(0 8px 10px rgba(245,143,109,.28));user-select:none;-webkit-user-drag:none;pointer-events:none}
.body img.on{opacity:1}
.fx{position:absolute;inset:0;pointer-events:none;overflow:visible}
.fx>*{position:absolute;transform-origin:50% 50%;will-change:transform,opacity;line-height:1}
.fx .t{font:900 calc(var(--s)*.2) "Nunito","Segoe UI",system-ui,sans-serif}
`;

class MilooMascot extends HTMLElement {
  static observedAttributes = ['emotion', 'size', 'animated', 'loop', 'interactive'];
  #root; #a; #b; #which = 0; #anim = null; #timers = new Set(); #visible = true; #io; #emotion = 'neutral'; #token = 0; #done = null;

  constructor() {
    super();
    this.#root = this.attachShadow({ mode: 'open' });
    this.#root.innerHTML = `<style>${CSS}</style><div class="stage"><div class="react"><div class="body"><img alt="" class="on"><img alt=""></div></div><div class="fx"></div></div>`;
    [this.#a, this.#b] = this.#root.querySelectorAll('img');
    this.stage = this.#root.querySelector('.stage'); this.body = this.#root.querySelector('.body');
    this.react = this.#root.querySelector('.react'); this.fx = this.#root.querySelector('.fx');
  }

  // ---- public API ----
  get emotion() { return this.#emotion; }
  set emotion(v) { this.setAttribute('emotion', v); }
  get animated() { return this.getAttribute('animated') !== 'false' && !reduceMQ.matches; }
  set animated(v) { this.setAttribute('animated', v ? '' : 'false'); }
  get loop() { return this.getAttribute('loop') !== 'false'; }
  set loop(v) { this.setAttribute('loop', v ? '' : 'false'); }
  get size() { return this.getAttribute('size') || 'medium'; }
  set size(v) { this.setAttribute('size', v); }
  set onAnimationComplete(fn) { this.#done = fn; }
  set onPress(fn) { this.addEventListener('press', fn); this.setAttribute('interactive', ''); }

  connectedCallback() {
    this.#applySize(); this.#interactive();
    if ('IntersectionObserver' in window) {
      this.#io = new IntersectionObserver(([e]) => { this.#visible = e.isIntersecting; this.#visible ? this.#start() : this.#stop(); }, { threshold: 0.01 });
      this.#io.observe(this);
    }
    reduceMQ.addEventListener?.('change', this.#onReduce);
    specReady.then(() => this.#show(this.getAttribute('emotion') || 'neutral', true));
  }
  disconnectedCallback() { this.#stop(); this.#io?.disconnect(); reduceMQ.removeEventListener?.('change', this.#onReduce); controller._unregister(this); }
  attributeChangedCallback(name, old, val) {
    if (old === val || !this.isConnected) return;
    if (name === 'emotion') SPEC && this.#show(val, false);
    else if (name === 'size') this.#applySize();
    else if (name === 'interactive') this.#interactive();
    else this.#restart();
  }
  #onReduce = () => this.#restart();

  // ---- internals ----
  #applySize() { this.style.setProperty('--s', sizePx(this.size) + 'px'); }
  #interactive() {
    const on = this.hasAttribute('interactive');
    this.stage.tabIndex = on ? 0 : -1;
    this.stage.setAttribute('role', on ? 'button' : 'img');
    this.stage.setAttribute('aria-label', `Miloo, feeling ${this.#emotion}${on ? '. Press to react' : ''}`);
    if (!this._wired) {
      this._wired = true;
      const tap = () => { if (this.hasAttribute('interactive')) this.#tap(); };
      this.stage.addEventListener('click', tap);
      this.stage.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } });
      this.stage.addEventListener('pointerenter', () => { if (this.hasAttribute('interactive') && this.animated) this.#hop(0.05, 220); });
    }
  }
  #hop(h, ms) { this.react.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-h * sizePx(this.size)}px) scale(1.03,.97)` }, { transform: 'translateY(0)' }], { duration: ms, easing: 'ease-out' }); }
  #tap() {
    if (this.animated) {
      this.react.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.1,.86)', offset: 0.2 }, { transform: 'translateY(-14%) scale(.95,1.08)', offset: 0.55 }, { transform: 'scale(1.06,.94)', offset: 0.85 }, { transform: 'scale(1,1)' }], { duration: 520, easing: 'ease-out' });
      const k = { love: 'heart', happy: 'sparkle', excited: 'sparkle', winking: 'sparkle', sad: 'tear', crying: 'tear' }[this.#emotion] || 'sparkle';
      for (let i = 0; i < 4; i++) this.#spawn({ kind: k, eyes: null }, true);
    }
    this.dispatchEvent(new CustomEvent('press', { bubbles: true, detail: { emotion: this.#emotion } }));
  }

  async #show(name, first) {
    if (!SPEC[name]) name = 'neutral';
    const spec = SPEC[name]; if (!spec) return;
    const token = ++this.#token, prev = this.#emotion;
    this.#emotion = name;
    this.stage.setAttribute('aria-label', `Miloo, feeling ${name}${this.hasAttribute('interactive') ? '. Press to react' : ''}`);
    // crossfade: load into the hidden image, then swap opacity (no abrupt replacement)
    const next = first ? this.#a : (this.#which === 0 ? this.#b : this.#a), cur = next === this.#a ? this.#b : this.#a;
    next.src = `${BASE}miloo_${name}.webp`;
    try { await next.decode(); } catch { /* still show it */ }
    if (token !== this.#token) return;
    next.classList.add('on'); if (!first) cur.classList.remove('on');
    this.#which = next === this.#a ? 0 : 1;
    this.#clearFx();
    this.#restart(prev !== name && !first);
  }

  #restart(settle) {
    this.#stop();
    if (!this.isConnected || !SPEC) return;
    this.#start(settle);
  }
  #start(settle) {
    const spec = SPEC && SPEC[this.#emotion];
    if (!spec || !this.#visible || this.#anim) return;
    if (!this.animated) { this.body.style.transform = ''; this.#persistentFx(spec); return; }
    const size = sizePx(this.size), token = this.#token;
    const run = () => {
      if (token !== this.#token) return;
      this.#anim = this.body.animate(keyframesFor(spec, size), { duration: LOOP * 1000, iterations: this.loop ? Infinity : 1, easing: 'linear', fill: 'forwards' });
      this.#anim.onfinish = () => { this.dispatchEvent(new CustomEvent('animationcomplete', { detail: { emotion: this.#emotion } })); this.#done?.({ emotion: this.#emotion }); };
    };
    if (settle) { // ease from the current pose into the new loop instead of snapping
      const from = getComputedStyle(this.body).transform;
      const s = this.body.animate([{ transform: from === 'none' ? 'none' : from }, keyframesFor(spec, size)[0]], { duration: 260, easing: 'ease-out' });
      s.onfinish = run; s.oncancel = run; this.#anim = s;
    } else run();
    this.#startFx(spec);
  }
  #stop() {
    this.#anim?.cancel(); this.#anim = null;
    this.#timers.forEach(clearTimeout); this.#timers.clear();
  }
  #clearFx() { this.fx.replaceChildren(); }

  #startFx(spec) {
    this.#persistentFx(spec);
    for (const e of spec.effects || []) {
      if (!e.rate) continue;
      const tick = () => {
        if (!this.isConnected || !this.#visible || document.hidden) { this.#timers.add(setTimeout(tick, 1000)); return; }
        if (this.fx.childElementCount < 9) this.#spawn(e);
        const t = setTimeout(tick, (1000 / e.rate) * (0.7 + Math.random() * 0.6)); this.#timers.add(t);
      };
      this.#timers.add(setTimeout(tick, 250 + Math.random() * 500));
    }
  }
  #persistentFx(spec) {
    if (this.fx.querySelector('[data-p]')) return;
    for (const e of spec.effects || []) if (!e.rate && e.at) {
      const size = sizePx(this.size), el = document.createElement('span'); el.dataset.p = '1';
      if (e.kind === 'crack') el.innerHTML = SVG.crack; else { el.className = 't'; el.textContent = TXT[e.kind][0]; el.style.color = TXT[e.kind][1]; }
      Object.assign(el.style, { left: e.at[0] * 100 + '%', top: e.at[1] * 100 + '%', width: e.kind === 'crack' ? size * 0.2 + 'px' : 'auto' });
      this.fx.append(el);
      if (this.animated) el.animate(e.kind === 'crack'
        ? [{ transform: 'scale(1) rotate(-4deg)' }, { transform: 'scale(1.1) rotate(4deg)' }, { transform: 'scale(1) rotate(-4deg)' }]
        : [{ transform: 'translateY(0) rotate(-8deg)' }, { transform: `translateY(${-size * 0.04}px) rotate(8deg)` }, { transform: 'translateY(0) rotate(-8deg)' }], { duration: 1500, iterations: Infinity, easing: 'ease-in-out' });
    }
  }
  #spawn(e, burst) {
    if (!this.animated) return;
    const size = sizePx(this.size), el = document.createElement('span'), r = Math.random;
    let x, y, dx = 0, dy = 0, dur = 1800, w = size * 0.13, rot = (r() - 0.5) * 30;
    if (e.kind === 'tear') {
      const eye = (e.eyes || [[0.4, 0.5], [0.6, 0.5]])[Math.floor(r() * 2)]; x = eye[0]; y = eye[1]; w = size * 0.07; dy = size * 0.26; dur = 1100; rot = 0;
    } else if (e.kind === 'zzz') {
      x = e.at[0] + r() * 0.04; y = e.at[1]; dy = -size * 0.22; dx = size * 0.05; dur = 2600; w = size * 0.1;
    } else if (e.kind === 'heart') {
      x = 0.2 + r() * 0.6; y = 0.35 + r() * 0.1; dy = -size * (0.25 + r() * 0.15); dx = (r() - 0.5) * size * 0.2; dur = 2200;
    } else { x = 0.1 + r() * 0.8; y = 0.1 + r() * 0.6; dur = burst ? 700 : 900; w = size * (0.08 + r() * 0.06); }
    if (burst) { dx = (r() - 0.5) * size * 0.5; dy = -size * (0.1 + r() * 0.3); }
    if (TXT[e.kind]) { el.className = 't'; el.textContent = TXT[e.kind][0]; el.style.color = TXT[e.kind][1]; } else { el.innerHTML = SVG[e.kind]; el.style.width = w + 'px'; }
    el.style.left = x * 100 + '%'; el.style.top = y * 100 + '%'; el.style.opacity = '0';
    this.fx.append(el);
    const A = el.animate(e.kind === 'sparkle' && !burst
      ? [{ transform: 'scale(0) rotate(0)', opacity: 0 }, { transform: 'scale(1) rotate(45deg)', opacity: 1, offset: 0.4 }, { transform: 'scale(0) rotate(90deg)', opacity: 0 }]
      : [{ transform: `translate(0,0) scale(.5) rotate(${rot}deg)`, opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translate(${dx}px,${dy}px) scale(${e.kind === 'zzz' ? 1.4 : 1}) rotate(${-rot}deg)`, opacity: 0 }],
      { duration: dur, easing: e.kind === 'tear' ? 'ease-in' : 'ease-out' });
    A.onfinish = () => el.remove();
  }
}
if (!customElements.get('miloo-mascot')) customElements.define('miloo-mascot', MilooMascot);

// ---------- programmatic controller ----------
const EVENTS = {
  welcome: ['happy', 3000], task_done: ['excited', 2600], goal_complete: ['cheer', 3200], task_skipped: ['sad', 3500],
  streak_kept: ['happy', 2600], streak_lost: ['broken', 4000], focus_start: ['thinking', 0], focus_done: ['excited', 3000],
  idle_long: ['sleepy', 0], error: ['confused', 3000], new_message: ['surprised', 2200], download_hover: ['love', 1800],
  report_sent: ['love', 3000], need_help: ['thinking', 0], missed_days: ['depressed', 4000], scolded: ['angry', 2500],
  comfort: ['crying', 3000], peek: ['shy', 2500], joke: ['winking', 2000],
};
class MilooController {
  current = 'neutral'; emotions = EMOTIONS; events = Object.keys(EVENTS);
  #t = 0; #els = new Set(); #subs = new Set();
  /** Make every <miloo-mascot controlled> show `emotion`; after `hold` ms return to `then`. */
  set(emotion, { hold = 0, then = 'neutral' } = {}) {
    if (!EMOTIONS.includes(emotion) && emotion !== 'cheer') return;
    clearTimeout(this.#t); this.current = emotion;
    this.#els.forEach((el) => { el.emotion = emotion; }); this.#subs.forEach((f) => f(emotion));
    if (hold > 0) this.#t = setTimeout(() => this.set(then), hold);
  }
  /** Map an application event (task_done, streak_lost, ...) to an emotion. */
  react(event) { const m = EVENTS[event]; if (m) this.set(m[0], { hold: m[1] }); return !!m; }
  onChange(fn) { this.#subs.add(fn); return () => this.#subs.delete(fn); }
  bind(el) { this.#els.add(el); el.emotion = this.current; }
  _unregister(el) { this.#els.delete(el); }
}
const controller = new MilooController();
export const Miloo = controller;
// elements marked `controlled` follow the controller automatically
new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) [n, ...n.querySelectorAll?.('miloo-mascot[controlled]') || []].forEach((e) => e.matches?.('miloo-mascot[controlled]') && controller.bind(e)); }))).observe(document.documentElement, { childList: true, subtree: true });
document.querySelectorAll('miloo-mascot[controlled]').forEach((e) => controller.bind(e));
window.Miloo = Miloo;
