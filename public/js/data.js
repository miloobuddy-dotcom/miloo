// Public site data. No Firebase here: the release comes from apks/versions.json and
// help reports go to the feedback endpoint (see web/public/api/feedback.js), which holds the email key.
export const FALLBACK_RELEASE = {
  version: '1.0.0',
  apkUrl: 'download.html',
  notes: ['First public release of Miloo.'],
  date: '2026-12-14',
};
const MAX = 2000;
// Set to the full URL of your feedback endpoint if it is hosted elsewhere, e.g. 'https://example.com/api/feedback'.
export const FEEDBACK_URL = '/api/feedback';
// With no endpoint set, reports are kept in this browser only (useful while previewing locally).
export const DEMO = !FEEDBACK_URL;

// web/public/apks/versions.json is the single file you edit to publish a release.
// It works on any host, with or without Firebase. Paths in it are relative to the site root.
const VERSIONS = new URL('../apks/versions.json', import.meta.url);

export async function getLatestRelease() {
  try {
    const res = await fetch(VERSIONS, { cache: 'no-cache' });
    if (res.ok) {
      const all = await res.json();
      const list = Array.isArray(all.versions) ? all.versions : [];
      const cur = list.find((v) => v.version === all.latest) || list[0];
      if (cur && cur.version && cur.apk) {
        return {
          version: String(cur.version),
          apkUrl: new URL(cur.apk, VERSIONS).href,
          notes: Array.isArray(cur.notes) ? cur.notes : [],
          date: cur.date || '',
        };
      }
    }
  } catch { /* fall through to the fallback below */ }
  return { ...FALLBACK_RELEASE };
}

export async function submitIssue({ type, message, version, contact }) {
  const text = String(message || '').trim();
  if (!text) return { ok: false, error: 'Please write a few words so we can help.' };
  if (text.length > MAX) return { ok: false, error: `Please keep it under ${MAX} characters.` };
  const doc = {
    type: type === 'doubt' ? 'doubt' : 'issue',
    message: text,
    version: String(version || '').slice(0, 20),
    contact: String(contact || '').trim().slice(0, 120),
  };
  if (DEMO) {
    const list = JSON.parse(localStorage.getItem('milo_demo_issues') || '[]');
    list.push({ ...doc, ts: Date.now() });
    localStorage.setItem('milo_demo_issues', JSON.stringify(list));
    return { ok: true };
  }
  try {
    const res = await fetch(FEEDBACK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(doc) });
    if (res.ok) return { ok: true };
  } catch { /* network error: handled below */ }
  return { ok: false, error: 'Could not send right now. Please try again, or email support@miloobuddy.in.' };
}

/** Waitlist signup: only an email address. `website` is a hidden honeypot field that bots fill in. */
export async function joinWaitlist({ email, name = '', lang = '', website = '' }) {
  const address = String(email || '').trim().slice(0, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return { ok: false, error: 'Please enter a valid email.' };
  if (DEMO) return { ok: true };
  try {
    const res = await fetch(FEEDBACK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'waitlist', contact: address, name: String(name || '').trim().slice(0, 60), lang, website }) });
    if (res.ok) return { ok: true };
  } catch { /* network error: handled below */ }
  return { ok: false, error: 'Could not save that right now.' };
}
