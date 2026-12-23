// Pure analytics functions. event = {uid, name, goal?, career?, minutes?, hour?, ts}
const DAY = 86400000;
const dayIdx = (ts) => Math.floor(ts / DAY);
const bucketOf = (h) => (h < 6 ? 'night' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening');

function byUser(events) {
  const m = new Map();
  for (const e of events) {
    if (!e || !e.uid) continue;
    if (!m.has(e.uid)) m.set(e.uid, []);
    m.get(e.uid).push(e);
  }
  return m;
}

export function activeUsers(events, now) {
  const d = new Set(), w = new Set();
  for (const e of events) {
    const age = dayIdx(now) - dayIdx(e.ts);
    if (age === 0) d.add(e.uid);
    if (age >= 0 && age < 7) w.add(e.uid);
  }
  return { dau: d.size, wau: w.size };
}

export function retention(events, now) {
  let cohort1 = 0, kept1 = 0, cohort7 = 0, kept7 = 0;
  for (const list of byUser(events).values()) {
    const days = new Set(list.map((e) => dayIdx(e.ts)));
    const first = Math.min(...days);
    const today = dayIdx(now);
    if (today - first >= 1) { cohort1++; if (days.has(first + 1)) kept1++; }
    if (today - first >= 7) { cohort7++; if ([...days].some((d) => d >= first + 7)) kept7++; }
  }
  return { d1: cohort1 ? kept1 / cohort1 : 0, d7: cohort7 ? kept7 / cohort7 : 0 };
}

export function userSummaries(events, now) {
  const today = dayIdx(now);
  const out = [];
  for (const [uid, list] of byUser(events)) {
    const days = new Set(list.map((e) => dayIdx(e.ts)));
    let cur = days.has(today) ? today : days.has(today - 1) ? today - 1 : null;
    let streak = 0;
    while (cur !== null && days.has(cur)) { streak++; cur--; }
    const done = list.filter((e) => e.name === 'task_done');
    const missed = list.filter((e) => e.name === 'task_rescued').length;
    const hours = {};
    for (const e of done) if (typeof e.hour === 'number') hours[e.hour] = (hours[e.hour] || 0) + 1;
    const best = Object.entries(hours).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
    const last = Math.max(...list.map((e) => e.ts));
    const quiet = today - dayIdx(last);
    const prior = list.filter((e) => today - dayIdx(e.ts) > quiet && today - dayIdx(e.ts) <= quiet + 7).length;
    const goalEv = list.find((e) => e.goal);
    out.push({
      uid, goal: goalEv ? goalEv.goal : '-', streak,
      completionRate: done.length + missed ? done.length / (done.length + missed) : 0,
      bestHour: best ? Number(best[0]) : null,
      lastActive: last, tasks: done.length,
      churnRisk: quiet >= 3 && prior > 0,
    });
  }
  return out.sort((a, b) => b.lastActive - a.lastActive);
}

export function hourHeatmap(events) {
  const g = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (const e of events) {
    if (e.name !== 'task_done' || typeof e.hour !== 'number') continue;
    const d = Number.isInteger(e.dow) && e.dow >= 0 && e.dow <= 6 ? e.dow : new Date(e.ts).getUTCDay();
    if (e.hour >= 0 && e.hour < 24) g[d][e.hour]++;
  }
  return g;
}

export function streakDistribution(summaries) {
  const d = { '0': 0, '1-2': 0, '3-6': 0, '7-13': 0, '14+': 0 };
  for (const s of summaries) {
    const k = s.streak === 0 ? '0' : s.streak < 3 ? '1-2' : s.streak < 7 ? '3-6' : s.streak < 14 ? '7-13' : '14+';
    d[k]++;
  }
  return d;
}

export function careerCounts(events) {
  const m = new Map();
  for (const e of events) if (e.name === 'career_chosen' && e.career) m.set(e.career, (m.get(e.career) || 0) + 1);
  return [...m].map(([career, count]) => ({ career, count })).sort((a, b) => b.count - a.count);
}

export function goalCompletion(events) {
  const m = new Map();
  for (const e of events) {
    if (!e.goal) continue;
    if (!m.has(e.goal)) m.set(e.goal, { done: 0, missed: 0 });
    const v = m.get(e.goal);
    if (e.name === 'task_done') v.done++;
    if (e.name === 'task_rescued') v.missed++;
  }
  return [...m].map(([goal, v]) => ({ goal, rate: v.done + v.missed ? v.done / (v.done + v.missed) : 0, total: v.done + v.missed }))
    .sort((a, b) => b.total - a.total);
}

export function reuseInsights(events, now) {
  const out = [];
  const done = events.filter((e) => e.name === 'task_done' && typeof e.hour === 'number');
  if (!done.length) return ['Not enough data yet. Insights appear once users complete tasks.'];
  const b = {};
  for (const e of done) b[bucketOf(e.hour)] = (b[bucketOf(e.hour)] || 0) + 1;
  const [top, n] = Object.entries(b).sort((x, y) => y[1] - x[1])[0];
  out.push(`${Math.round((n / done.length) * 100)}% of completed tasks happen in the ${top}. Time reminders and nudges in your other apps for the ${top}.`);
  const s = userSummaries(events, now);
  const risk = s.filter((x) => x.churnRisk).length;
  if (s.length) out.push(`${risk} of ${s.length} users (${Math.round((risk / s.length) * 100)}%) are at risk of leaving. Add a win-back message around day 3 of silence.`);
  const long = s.filter((x) => x.streak >= 7).length;
  if (long) out.push(`${long} users hold a 7+ day streak. Streak visuals work; reuse them in other apps.`);
  const g = goalCompletion(events).filter((x) => x.total >= 5).sort((a, c) => c.rate - a.rate)[0];
  if (g) out.push(`Goal "${g.goal}" has the best completion (${Math.round(g.rate * 100)}%). Study what its tasks look like and copy that shape.`);
  return out;
}
