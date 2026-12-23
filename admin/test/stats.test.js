import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/stats.js';

const DAY = 86400000;
const NOW = Date.UTC(2026, 11, 14, 12);
const ev = (uid, daysAgo, o = {}) => ({ uid, name: 'task_done', goal: 'ssc', minutes: 20, hour: 20, ts: NOW - daysAgo * DAY, ...o });

test('empty events give zeros and no NaN', () => {
  assert.deepEqual(S.activeUsers([], NOW), { dau: 0, wau: 0 });
  assert.deepEqual(S.retention([], NOW), { d1: 0, d7: 0 });
  assert.deepEqual(S.userSummaries([], NOW), []);
  assert.equal(S.hourHeatmap([]).length, 7);
  assert.deepEqual(S.careerCounts([]), []);
  assert.ok(Array.isArray(S.reuseInsights([], NOW)));
});

test('activeUsers counts distinct users', () => {
  const e = [ev('a', 0), ev('a', 0), ev('b', 3), ev('c', 10)];
  assert.deepEqual(S.activeUsers(e, NOW), { dau: 1, wau: 2 });
});

test('streak counts consecutive days ending today or yesterday', () => {
  const e = [ev('a', 0), ev('a', 1), ev('a', 2), ev('a', 4)];
  assert.equal(S.userSummaries(e, NOW)[0].streak, 3);
  const y = [ev('b', 1), ev('b', 2)];
  assert.equal(S.userSummaries(y, NOW)[0].streak, 2);
  const old = [ev('c', 5)];
  assert.equal(S.userSummaries(old, NOW)[0].streak, 0);
});

test('churnRisk: quiet 3+ days after prior activity', () => {
  const e = [ev('a', 4), ev('a', 5), ev('a', 6), ev('b', 0)];
  const m = Object.fromEntries(S.userSummaries(e, NOW).map(s => [s.uid, s]));
  assert.equal(m.a.churnRisk, true);
  assert.equal(m.b.churnRisk, false);
});

test('bestHour is the modal hour; completionRate uses rescued as misses', () => {
  const e = [ev('a', 0, { hour: 7 }), ev('a', 1, { hour: 21 }), ev('a', 2, { hour: 21 }), ev('a', 2, { name: 'task_rescued' })];
  const s = S.userSummaries(e, NOW)[0];
  assert.equal(s.bestHour, 21);
  assert.equal(s.completionRate, 0.75);
});

test('careerCounts sorted descending', () => {
  const e = [{ uid: 'a', name: 'career_chosen', career: 'ssc-cgl', ts: NOW }, { uid: 'b', name: 'career_chosen', career: 'ssc-cgl', ts: NOW }, { uid: 'c', name: 'career_chosen', career: 'gate', ts: NOW }];
  assert.deepEqual(S.careerCounts(e), [{ career: 'ssc-cgl', count: 2 }, { career: 'gate', count: 1 }]);
});

test('reuseInsights names the best time bucket', () => {
  const e = [ev('a', 0, { hour: 20 }), ev('a', 1, { hour: 21 }), ev('b', 1, { hour: 8 })];
  assert.ok(S.reuseInsights(e, NOW).some(t => /evening/i.test(t)));
});

test('hostile goal/career names cannot pollute Object.prototype', () => {
  const e = [{ uid: 'a', name: 'task_done', goal: '__proto__', hour: 1, ts: NOW }, { uid: 'a', name: 'career_chosen', career: '__proto__', ts: NOW }];
  S.goalCompletion(e); S.careerCounts(e);
  assert.equal({}.done, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(Object.prototype, 'done'), false);
});

test('hourHeatmap prefers the sender local weekday (dow) over UTC day', () => {
  // NOW is a Monday 12:00 UTC; dow 3 (Wednesday) must win
  const g = S.hourHeatmap([ev('a', 0, { hour: 23, dow: 3 })]);
  assert.equal(g[3][23], 1);
  assert.equal(g[1][23], 0);
});
