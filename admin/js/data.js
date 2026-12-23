import { firebaseConfig } from './firebase-config.js';
import { DEMO, firebaseApp } from './auth.js';
import { demoEvents, demoIssues } from './demo.js';
const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
let F = null;
async function fs() { if (!F) { const m = await import(base + 'firebase-firestore.js'); F = { m, db: m.getFirestore(await firebaseApp()) }; } return F; }
const LS = 'milo_admin_demo';
const demoState = () => JSON.parse(localStorage.getItem(LS) || '{}');
const saveDemo = (o) => localStorage.setItem(LS, JSON.stringify({ ...demoState(), ...o }));

export async function loadEvents(days = 90) {
  const now = Date.now();
  if (DEMO) return demoEvents(now);
  const { m, db } = await fs();
  const q = m.query(m.collection(db, 'events'), m.where('ts', '>=', now - days * 86400000), m.orderBy('ts'), m.limit(20000));
  return (await m.getDocs(q)).docs.map((d) => d.data());
}
export async function loadIssues() {
  if (DEMO) { const st = demoState().issues || {}; return demoIssues().map((i) => ({ ...i, status: st[i.id] || i.status })); }
  const { m, db } = await fs();
  const snap = await m.getDocs(m.query(m.collection(db, 'issues'), m.orderBy('createdAt', 'desc'), m.limit(200)));
  return snap.docs.map((d) => { const x = d.data(); return { id: d.id, ...x, ts: x.createdAt?.toMillis?.() || 0 }; });
}
export async function setIssueStatus(id, status) {
  if (!['open', 'in progress', 'resolved'].includes(status)) throw new Error('bad status');
  if (DEMO) { const st = demoState().issues || {}; st[id] = status; return saveDemo({ issues: st }); }
  const { m, db } = await fs(); await m.updateDoc(m.doc(db, 'issues', id), { status });
}
export async function getRelease() {
  if (DEMO) return demoState().release || { version: '1.0.0', apkUrl: '', notes: [] };
  const { m, db } = await fs(); const s = await m.getDoc(m.doc(db, 'releases', 'latest')); return s.exists() ? s.data() : { version: '', apkUrl: '', notes: [] };
}
export async function publishRelease({ version, apkUrl, notes }) {
  const v = String(version || '').trim(), u = String(apkUrl || '').trim();
  if (!/^\d+\.\d+\.\d+$/.test(v)) return { ok: false, error: 'Version must look like 1.2.3' };
  if (!/^https:\/\//.test(u)) return { ok: false, error: 'APK link must start with https://' };
  const doc = { version: v, apkUrl: u, notes: String(notes || '').split('\n').map((s) => s.trim()).filter(Boolean), date: new Date().toISOString().slice(0, 10) };
  if (DEMO) { saveDemo({ release: doc }); return { ok: true }; }
  const { m, db } = await fs(); await m.setDoc(m.doc(db, 'releases', 'latest'), doc); return { ok: true };
}

// Brand theme: default comes from assets/theme.json (generated from web/public/tools/brand.json).
export async function getTheme() {
  const def = await (await fetch(new URL('../assets/theme.json', import.meta.url), { cache: 'no-cache' })).json();
  if (DEMO) return demoState().theme || def;
  const { m, db } = await fs(); const s = await m.getDoc(m.doc(db, 'brand', 'theme')); return s.exists() ? s.data() : def;
}
export async function saveTheme(t) {
  if (DEMO) { saveDemo({ theme: t }); return; }
  const { m, db } = await fs(); await m.setDoc(m.doc(db, 'brand', 'theme'), t);
}
export async function resetTheme() {
  if (DEMO) { const o = demoState(); delete o.theme; localStorage.setItem(LS, JSON.stringify(o)); return; }
  const { m, db } = await fs(); await m.deleteDoc(m.doc(db, 'brand', 'theme'));
}
