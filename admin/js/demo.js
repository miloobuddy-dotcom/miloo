// Deterministic sample data so the dashboard is usable before Firebase is connected.
const DAY = 86400000;
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const GOALS = ['ssc', 'rrb', 'gate', 'jee', 'skills'];
const CAREERS = ['ssc-cgl', 'rrb-ntpc', 'gate-cs', 'jee-main', 'web-dev', 'data-analyst', 'upsc'];

export function demoEvents(now = Date.now(), nUsers = 60, days = 90) {
  const r = rng(42), out = [];
  const today = Math.floor(now / DAY);
  for (let u = 0; u < nUsers; u++) {
    const uid = 'u_' + (1000 + u * 7919 % 9000).toString(36) + u;
    const start = today - Math.floor(r() * days);
    const goal = GOALS[Math.floor(r() * GOALS.length)];
    const pref = [7, 13, 16, 20, 22][Math.floor(r() * 5)];
    const p = 0.25 + r() * 0.65;
    const quitAfter = r() < 0.35 ? 3 + Math.floor(r() * 25) : 9999;
    out.push({ uid, name: 'career_chosen', career: CAREERS[Math.floor(r() * CAREERS.length)], goal, ts: start * DAY + 9 * 3600000 });
    for (let d = start; d <= today; d++) {
      if (d - start > quitAfter) break;
      if (r() > p) { if (r() < 0.25) out.push({ uid, name: 'task_rescued', goal, ts: d * DAY + 21 * 3600000 }); continue; }
      const n = 1 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) {
        const hour = Math.min(23, Math.max(0, pref + Math.round((r() - 0.5) * 4)));
        const ts = d * DAY + hour * 3600000 + Math.floor(r() * 3600000);
        if (ts > now) continue;
        out.push({ uid, name: 'task_done', goal, minutes: [15, 20, 25, 30][Math.floor(r() * 4)], hour, ts });
      }
      if (r() < 0.4) out.push({ uid, name: 'session', goal, minutes: 25, hour: pref, ts: d * DAY + pref * 3600000 + 1800000 });
    }
  }
  return out.filter((e) => e.ts <= now).sort((a, b) => a.ts - b.ts);
}

export function demoIssues(now = Date.now()) {
  return [
    { id: 'd1', type: 'issue', message: 'Reminder did not ring on my phone this morning.', version: '1.0.0', contact: '', status: 'open', ts: now - 3600000 * 5 },
    { id: 'd2', type: 'doubt', message: 'Can I change my exam date later?', version: '1.0.0', contact: '', status: 'in progress', ts: now - DAY },
    { id: 'd3', type: 'issue', message: 'Miloo stayed grumpy after I finished a task.', version: '0.9.2', contact: '', status: 'resolved', ts: now - 4 * DAY },
  ];
}
