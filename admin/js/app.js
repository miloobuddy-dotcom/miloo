import { DEMO, signIn, signOutNow, currentAdmin } from './auth.js';
import { loadEvents, loadIssues, setIssueStatus, getRelease, publishRelease } from './data.js';
import * as S from './stats.js';
import { ThemeTab } from './theme.js';
import { barChart, lineChart, heatmap, esc } from './charts.js';

const $ = (s) => document.querySelector(s);
const TABS = ['Overview', 'Users', 'Patterns', 'Careers', 'Issues', 'Releases', 'Theme & Mascot', 'Reuse insights'];
const pct = (v) => Math.round(v * 100) + '%';
const day = (ts) => new Date(ts).toISOString().slice(0, 10);
let events = [], sums = [], tab = 'Overview', picked = null;
const now = () => Date.now();

async function start() {
  $('#demo-note').hidden = !DEMO; $('#demo-badge').hidden = !DEMO;
  if (DEMO) { $('#login-label').textContent = 'Enter demo dashboard'; $('#login-form').email.closest('label').hidden = true; $('#login-form').password.closest('label').hidden = true; }
  const u = await currentAdmin();
  u ? enter() : ($('#login').hidden = false);
}
$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target, err = $('#login-err'); err.textContent = '';
  const r = await signIn(f.email.value, f.password.value);
  f.password.value = '';
  r.ok ? enter() : (err.textContent = r.error);
});
$('#logout').addEventListener('click', async () => { await signOutNow(); location.reload(); });

async function enter() {
  $('#login').hidden = true; $('#app').hidden = false;
  $('#tabs').innerHTML = TABS.map((t) => `<button data-t="${t}">${t}</button>`).join('');
  $('#tabs').onclick = (e) => { if (e.target.dataset.t) { tab = e.target.dataset.t; picked = null; render(); } };
  try { events = (await loadEvents()).filter((e) => e && Number.isFinite(e.ts) && e.ts > 0 && e.ts < now() + 86400000); } catch { events = []; $('#view').innerHTML = '<p class="err">Could not load data. Check Firestore rules and your login.</p>'; return; }
  sums = S.userSummaries(events, now());
  render();
}

let renderId = 0;
function render() {
  renderId++;
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
  const v = $('#view');
  const id = renderId;
  Promise.resolve(({ Overview, Users, Patterns, Careers, Issues, Releases, 'Theme & Mascot': (vv, i) => ThemeTab(vv, () => i === renderId), 'Reuse insights': Reuse })[tab](v, id))
    .catch(() => { if (id === renderId) v.innerHTML = '<p class="err">Could not load this section. Check your connection and login, then try again.</p>'; });
}

function Overview(v) {
  const a = S.activeUsers(events, now()), r = S.retention(events, now());
  const risk = sums.filter((s) => s.churnRisk).length;
  const daily = []; for (let i = 29; i >= 0; i--) { const d = day(now() - i * 86400000); daily.push({ label: d.slice(5), value: new Set(events.filter((e) => day(e.ts) === d).map((e) => e.uid)).size }); }
  v.innerHTML = `<h2>Overview</h2><div class="kpis">
${[['Users', sums.length], ['Active today', a.dau], ['Active this week', a.wau], ['Day-1 retention', pct(r.d1)], ['Day-7 retention', pct(r.d7)], ['At risk of leaving', risk]].map(([l, n]) => `<div class="card kpi"><b>${n}</b><span>${l}</span></div>`).join('')}</div>
<div class="card"><h3>Daily active users, last 30 days</h3>${lineChart(daily)}</div>${sums.length ? '' : '<p class="empty">No users yet. Data appears once the app sends consented events.</p>'}`;
}

function Users(v) {
  if (picked) return Timeline(v);
  v.innerHTML = `<h2>Users <small style="font-weight:400;color:#7a625b">(anonymous IDs)</small></h2>
<div class="row"><button class="btn small" id="csv">Export CSV</button><span class="empty">Click a user for their timeline.</span></div>
<div class="card tablewrap"><table><thead><tr><th>User ID</th><th>Goal</th><th>Streak</th><th>Completion</th><th>Tasks</th><th>Best hour</th><th>Last active</th><th>Status</th></tr></thead><tbody>
${sums.map((s) => `<tr class="click" data-u="${esc(s.uid)}"><td>${esc(s.uid)}</td><td>${esc(s.goal)}</td><td>${s.streak}</td><td>${pct(s.completionRate)}</td><td>${s.tasks}</td><td>${s.bestHour === null ? '-' : s.bestHour + ':00'}</td><td>${day(s.lastActive)}</td><td><span class="pill ${s.churnRisk ? 'risk' : ''}">${s.churnRisk ? 'at risk' : 'ok'}</span></td></tr>`).join('') || '<tr><td colspan="8" class="empty">No users yet.</td></tr>'}</tbody></table></div>`;
  v.querySelector('tbody').onclick = (e) => { const tr = e.target.closest('tr[data-u]'); if (tr) { picked = tr.dataset.u; render(); } };
  $('#csv').onclick = () => {
    const cell = (x) => { let t = String(x); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
    const rows = [['user_id', 'goal', 'streak', 'completion_rate', 'tasks', 'best_hour', 'last_active', 'at_risk'], ...sums.map((s) => [s.uid, s.goal, s.streak, s.completionRate.toFixed(2), s.tasks, s.bestHour ?? '', day(s.lastActive), s.churnRisk])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv' })); a.download = 'milo-users.csv'; a.click();
  };
}
function Timeline(v) {
  const list = events.filter((e) => e.uid === picked).sort((a, b) => b.ts - a.ts).slice(0, 200);
  v.innerHTML = `<h2>${esc(picked)}</h2><p><button class="btn small ghost" id="back">← All users</button></p>
<div class="card tablewrap"><table><thead><tr><th>When (UTC)</th><th>Event</th><th>Goal</th><th>Detail</th></tr></thead><tbody>
${list.map((e) => `<tr><td>${new Date(e.ts).toISOString().slice(0, 16).replace('T', ' ')}</td><td>${esc(e.name)}</td><td>${esc(e.goal || '')}</td><td>${esc(e.career || (e.minutes ? e.minutes + ' min' : ''))}</td></tr>`).join('')}</tbody></table></div>`;
  $('#back').onclick = () => { picked = null; render(); };
}

function Patterns(v) {
  const dist = S.streakDistribution(sums), gc = S.goalCompletion(events);
  const drop = []; for (let d = 0; d < 14; d++) { const n = sums.filter((s) => (now() - s.lastActive) / 86400000 >= d).length; drop.push({ label: 'quiet ' + d + 'd', value: n }); }
  v.innerHTML = `<h2>Patterns and consistency</h2>
<div class="card"><h3>When tasks get done (user's local time)</h3>${heatmap(S.hourHeatmap(events))}</div><br>
<div class="grid2"><div class="card"><h3>Streak distribution</h3>${barChart(Object.entries(dist).map(([label, value]) => ({ label, value })))}</div>
<div class="card"><h3>Completion rate by goal</h3>${barChart(gc.map((g) => ({ label: g.goal, value: Math.round(g.rate * 100) })), { fmt: (x) => x + '%' })}</div></div>
<div class="card"><h3>Users silent for at least N days (drop-off)</h3>${lineChart(drop)}</div>`;
}
function Careers(v) {
  const c = S.careerCounts(events).slice(0, 12);
  v.innerHTML = `<h2>Careers and goals</h2><div class="card"><h3>Most chosen careers</h3>${barChart(c.map((x) => ({ label: x.career, value: x.count })))}</div>`;
}

async function Issues(v, id) {
  const list = await loadIssues();
  if (id !== renderId) return;
  v.innerHTML = `<h2>Issues inbox</h2><div class="card tablewrap"><table><thead><tr><th>When</th><th>Type</th><th>Message</th><th>Version</th><th>Contact</th><th>Status</th></tr></thead><tbody>
${list.map((i) => `<tr><td>${i.ts ? day(i.ts) : '-'}</td><td>${esc(i.type)}</td><td class="msgtext">${esc(i.message)}</td><td>${esc(i.version || '')}</td><td>${esc(i.contact || '')}</td>
<td><select data-id="${esc(i.id)}">${['open', 'in progress', 'resolved'].map((s) => `<option${s === i.status ? ' selected' : ''}>${s}</option>`).join('')}</select></td></tr>`).join('') || '<tr><td colspan="6" class="empty">No reports yet.</td></tr>'}</tbody></table></div>`;
  v.querySelectorAll('select[data-id]').forEach((s) => (s.onchange = () => setIssueStatus(s.dataset.id, s.value)));
}

async function Releases(v, id) {
  const r = await getRelease();
  if (id !== renderId) return;
  v.innerHTML = `<h2>Releases</h2><form class="card" id="rel" style="display:grid;gap:12px;width:100%">
<p class="empty">Publishing updates the Download page and the version button on the public site.</p>
<label>Version<input name="version" value="${esc(r.version || '')}" placeholder="1.0.1"></label>
<label>APK link (https)<input name="apkUrl" value="${esc(r.apkUrl || '')}" placeholder="https://..."></label>
<label>What's new (one per line)<textarea name="notes" rows="4">${esc((r.notes || []).join('\n'))}</textarea></label>
<button class="btn">Publish</button><p id="relmsg" class="err"></p></form>`;
  $('#rel').onsubmit = async (e) => { e.preventDefault(); const f = e.target; const res = await publishRelease({ version: f.version.value, apkUrl: f.apkUrl.value, notes: f.notes.value });
    const m = $('#relmsg'); m.style.color = res.ok ? '#2e8b57' : ''; m.textContent = res.ok ? 'Published.' : res.error; };
}

function Reuse(v) {
  v.innerHTML = `<h2>What to reuse in your other apps</h2>${S.reuseInsights(events, now()).map((t) => `<div class="insight">${esc(t)}</div>`).join('')}
<p class="empty">Insights are computed from the events above. They are guidance, not proof: check sample sizes before acting.</p>`;
}
start();
