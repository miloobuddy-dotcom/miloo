// Pure motion math for Miloo. Mirrored in the Flutter app (lib/ui/miloo_motion.dart)
// and the GIF generator; all three read assets/miloo/motions.json.
export const LOOP = 3; // seconds per seamless loop
const TAU = Math.PI * 2;

/** Wave in [-1,1] (sin/shake) or [0,1] (bounce/pulse) at time t. */
export function wave(shape, cycles, t) {
  const p = (cycles * t) / LOOP;
  if (shape === 'bounce') return Math.abs(Math.sin(Math.PI * p));
  if (shape === 'pulse') { const u = p - Math.floor(p); return u < 0.25 ? Math.sin((Math.PI * u) / 0.25) : 0; }
  return Math.sin(TAU * p);
}

/** Transform at time t. dx/dy are fractions of the mascot size, rot in degrees, sx/sy are scales. */
export function transformAt(s, t) {
  const w = wave(s.shape, s.cycles, t);
  const sn = Math.sin((TAU * s.cycles * t) / LOOP);
  const idle = Math.sin((TAU * t) / LOOP);          // breathing (1 cycle per loop)
  const float = Math.cos((TAU * t) / LOOP);         // gentle float
  return {
    dx: s.dx * sn,
    dy: (s.offY || 0) + s.dy * w - 0.006 * float,
    rot: (s.offRot || 0) + s.rot * sn,
    sx: 1 - 0.5 * s.scale * w - 0.006 * idle,
    sy: 1 + s.scale * w + 0.012 * idle,
  };
}

const f = (n) => (Math.round(n * 100) / 100).toString();
/** WAAPI keyframes for one loop, in px for a mascot of `size` px. */
export function keyframesFor(s, size, steps) {
  const n = steps || Math.max(30, s.cycles * 10);
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * LOOP, v = transformAt(s, i === n ? 0 : t); // last frame == first frame
    out.push({
      offset: i / n,
      transform: `translate(${f(v.dx * size)}px, ${f(v.dy * size)}px) rotate(${f(v.rot)}deg) scale(${v.sx.toFixed(4)}, ${v.sy.toFixed(4)})`,
    });
  }
  return out;
}

const SIZES = { small: 64, medium: 120, large: 200, hero: 320 };
export function sizePx(v) {
  if (v in SIZES) return SIZES[v];
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 800) : SIZES.medium;
}
