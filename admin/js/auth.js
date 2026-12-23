import { firebaseConfig, adminEmails } from './firebase-config.js';
export const DEMO = !firebaseConfig.apiKey;
const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
let A = null;
async function load() {
  if (A) return A;
  const app = await import(base + 'firebase-app.js');
  const auth = await import(base + 'firebase-auth.js');
  const a = app.initializeApp(firebaseConfig);
  A = { auth, inst: auth.getAuth(a), app: a };
  return A;
}
export const isAdminUser = (user) => !!user && !!user.email && adminEmails.map((e) => e.toLowerCase()).includes(user.email.toLowerCase());

export async function signIn(email, password) {
  if (DEMO) return { ok: true, demo: true };
  try {
    const { auth, inst } = await load();
    const cred = await auth.signInWithEmailAndPassword(inst, String(email).trim(), password);
    if (!isAdminUser(cred.user)) { await auth.signOut(inst); return { ok: false, error: 'This account is not an admin.' }; }
    return { ok: true };
  } catch { return { ok: false, error: 'Wrong email or password.' }; }
}
export async function signOutNow() { if (!DEMO) { const { auth, inst } = await load(); await auth.signOut(inst); } }
export async function currentAdmin() {
  if (DEMO) return null;
  const { auth, inst } = await load();
  return new Promise((res) => { const un = auth.onAuthStateChanged(inst, (u) => { un(); res(isAdminUser(u) ? u : null); }); });
}
export async function firebaseApp() { return (await load()).app; }
