import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LOOP, wave, transformAt, keyframesFor, sizePx } from '../public/js/miloo-motion.js';

const spec = JSON.parse(readFileSync(new URL('../public/assets/miloo/motions.json', import.meta.url)));
const names = Object.keys(spec.emotions);

test('the spec defines the 15 required emotions', () => {
  for (const n of ['happy','sad','depressed','broken','excited','love','angry','crying','sleepy','thinking','confused','surprised','shy','winking','neutral'])
    assert.ok(spec.emotions[n], n);
});

test('every emotion loops seamlessly (frame at 0 equals frame at LOOP)', () => {
  for (const n of names) {
    const a = transformAt(spec.emotions[n], 0), b = transformAt(spec.emotions[n], LOOP);
    for (const k of Object.keys(a)) assert.ok(Math.abs(a[k] - b[k]) < 1e-9, `${n}.${k}`);
  }
});

test('motion stays gentle: never distorts or flies off (spec: no stretching, no excessive movement)', () => {
  for (const n of names) for (let i = 0; i <= 300; i++) {
    const t = (i / 300) * LOOP, f = transformAt(spec.emotions[n], t);
    assert.ok(Math.abs(f.dy) <= 0.2 && Math.abs(f.dx) <= 0.05, n);
    assert.ok(f.sx > 0.9 && f.sx < 1.1 && f.sy > 0.9 && f.sy < 1.12, `${n} scale ${f.sx} ${f.sy}`);
    assert.ok(Math.abs(f.rot) <= 12, n);
  }
});

test('wave shapes', () => {
  assert.ok(wave('bounce', 2, 0.3) >= 0);
  assert.equal(wave('pulse', 1, 1.5), 0);          // outside the pop window
  assert.ok(wave('pulse', 1, 0.3) > 0.5);          // inside the pop window
  assert.ok(Math.abs(wave('sin', 1, LOOP / 4) - 1) < 1e-9);
});

test('keyframesFor returns closed, evenly sampled keyframes with CSS transforms', () => {
  const k = keyframesFor(spec.emotions.excited, 120);
  assert.ok(k.length >= 61);
  assert.equal(k[0].transform, k[k.length - 1].transform);
  assert.match(k[1].transform, /translate\(.*px, .*px\) rotate\(.*deg\) scale\(/);
  assert.equal(k[0].offset, 0); assert.equal(k[k.length - 1].offset, 1);
});

test('sizePx accepts names and numbers and clamps junk', () => {
  assert.equal(sizePx('small'), 64); assert.equal(sizePx('medium'), 120);
  assert.equal(sizePx('large'), 200); assert.equal(sizePx('hero'), 320);
  assert.equal(sizePx('150'), 150); assert.equal(sizePx('abc'), 120); assert.equal(sizePx('-5'), 120);
});
