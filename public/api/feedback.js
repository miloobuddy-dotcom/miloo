// Support-form endpoint: receives a report from the website and emails it through Resend.
// Deployed on Vercel (web/public/api). Set these in Vercel > Project > Settings > Environment Variables:
//   BREVO_API_KEY    (preferred) Brevo API key (xkeysib-...). When set, mail goes through Brevo.
//   RESEND_API_KEY   (fallback)  your Resend API key, used only when BREVO_API_KEY is not set. Never put it in the website files.
//   FEEDBACK_TO      (optional)  where reports go. Default: miloobuddy@gmail.com
//   FEEDBACK_FROM    (optional)  sender. Default: onboarding@resend.dev (only delivers to your Resend account email)
//   SHEET_WEBHOOK_URL (optional) Google Apps Script web app URL (ends /exec). Every signup and report is also added to the sheet.
//   SHEET_SECRET     (optional)  shared password the Apps Script checks, so only this function can write rows.
//   ALLOWED_ORIGIN   (optional)  comma-separated site addresses allowed to post.
//                                    Default: https://miloobuddy.in,https://www.miloobuddy.in

const TYPES = ['issue', 'doubt', 'waitlist'];
const CORS = (origin) => ({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Vary': 'Origin',
});
const json = (body, status, origin) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json', ...CORS(origin) },
});
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const looksLikeEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

// The email a person gets after joining the waitlist. Exported so a test can check it.
export function confirmationEmail(site = 'https://www.miloobuddy.in') {
  const headline = 'Big goals, one small step a day';
  const tagline = 'Your free AI goal coach. Talk to Miloo in Hindi, Hinglish, Tamil or 7 more languages, and your voice stays on your phone.';
  const lead = 'You are on the list. We will email you the day Miloo is live.';
  const foot = 'You are getting this one email because you asked to be told when Miloo launches. This is an automated no-reply email. To be removed, write to support@miloobuddy.in.';
  return {
    subject: 'You are on the Miloo list 🧸',
    text: `${headline}\n\n${tagline}\n\nFree on Android\n\n${lead}\n\n${foot}\n`,
    html: `<div style="margin:0;padding:24px;background:#fff6ef;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#3b2a26">
<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:24px;padding:32px 28px;text-align:center">
<img src="${site}/assets/miloo/miloo_happy.png" width="120" height="120" alt="Miloo" style="display:block;margin:0 auto 8px">
<h1 style="margin:8px 0 10px;font-size:26px;line-height:1.25">${esc(headline)}</h1>
<p style="margin:0 0 18px;font-size:16px;line-height:1.55;color:#7a625b">${esc(tagline)}</p>
<p style="display:inline-block;margin:0 0 20px;padding:6px 16px;border-radius:999px;background:#ffe9dd;color:#f58f6d;font-weight:700;font-size:14px">Free on Android</p>
<p style="margin:0;font-size:16px;font-weight:700">${esc(lead)}</p>
</div>
<p style="max-width:520px;margin:14px auto 0;font-size:12px;line-height:1.5;color:#7a625b;text-align:center">${esc(foot)}</p>
</div>`,
  };
}


// Sends one email. Uses Brevo (HTTPS API) when BREVO_API_KEY is set, otherwise Resend.
// Returns { ok, status, detail } and never throws on an HTTP error, so callers decide what to do.
async function sendMail(env, { from, to, subject, text, html, reply_to }) {
  const fromAddr = from || env.FEEDBACK_FROM || 'Miloo AI <onboarding@resend.dev>';
  let res;
  if (env.BREVO_API_KEY) {
    const m = /^(.*?)\s*<([^>]+)>$/.exec(fromAddr);
    const sender = m ? { name: m[1].replace(/^"|"$/g, ''), email: m[2] } : { email: fromAddr };
    res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ sender, to: to.map((email) => ({ email })), subject, textContent: text, htmlContent: html, ...(reply_to ? { replyTo: { email: reply_to } } : {}) }),
    });
  } else {
    res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: fromAddr, to, subject, text, html, ...(reply_to ? { reply_to } : {}) }),
    });
  }
  return { ok: res.ok, status: res.status, detail: res.ok ? '' : await res.text().catch(() => '') };
}

// Adds one row to the Google Sheet through the Apps Script web app. Returns true only when the row was saved.
async function saveRow(env, tab, row) {
  if (!env.SHEET_WEBHOOK_URL) { console.error('SHEET_WEBHOOK_URL is not set; row not saved'); return false; }
  try {
    const res = await fetch(env.SHEET_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // text/plain avoids a CORS preflight that Apps Script cannot answer
      body: JSON.stringify({ secret: env.SHEET_SECRET || '', tab, row }),
      redirect: 'follow',
    });
    const out = await res.text().catch(() => '');
    if (res.ok && /"ok"\s*:\s*true/.test(out)) return true;
    console.error('Sheet rejected the row:', res.status, out.slice(0, 200));
  } catch (err) { console.error('Sheet request failed:', err?.message || err); }
  return false;
}

// Waitlist signup: the name (optional), email and language go to the Waitlist tab of the sheet. No email to the team.
// The signup is saved first, because it is the only record. If it cannot be saved, the visitor is told and no thank-you is sent.
async function waitlist(b, env, allow) {
  const email = String(b?.contact || '').trim().slice(0, 120);
  if (!looksLikeEmail(email)) return json({ ok: false, error: 'Please enter a valid email.' }, 400, allow);
  const name = String(b?.name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const lang = String(b?.lang || '').replace(/[^a-z-]/gi, '').slice(0, 12);
  const saved = await saveRow(env, 'Waitlist', [new Date().toISOString(), name, email, lang]);
  if (!saved) return json({ ok: false, error: 'Could not save that right now.' }, 502, allow);
  // Thank the person. Best effort: a failure here must not fail the signup, which is already saved.
  try {
    const sent = await sendMail(env, { to: [email], ...confirmationEmail() });
    if (!sent.ok) console.error('Mail provider rejected the confirmation email:', sent.status, sent.detail);
  } catch (err) { console.error('Confirmation email failed:', err?.message || err); }
  return json({ ok: true }, 200, allow);
}

export async function handle(request, env = {}) {
  const origins = (env.ALLOWED_ORIGIN || 'https://miloobuddy.in,https://www.miloobuddy.in').split(',').map((o) => o.trim()).filter(Boolean);
  const reqOrigin = request.headers.get('Origin');
  const allowed = origins.includes(reqOrigin) || (env.ALLOWED_ORIGIN === undefined && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(reqOrigin || ''));
  const allow = allowed ? reqOrigin : origins[0];

  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS(allow) });
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405, allow);
  if (!allowed) return json({ ok: false, error: 'Origin not allowed' }, 403, allow);
  if (!env.BREVO_API_KEY && !env.RESEND_API_KEY) return json({ ok: false, error: 'Email is not configured' }, 500, allow);

  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: 'Bad request' }, 400, allow); }
  if (b && b.website) return json({ ok: true }, 200, allow); // honeypot: bots fill this hidden field

  const type = TYPES.includes(b?.type) ? b.type : 'issue';
  if (type === 'waitlist') return waitlist(b, env, allow);
  const message = String(b?.message || '').trim();
  const version = String(b?.version || '').slice(0, 20);
  const contact = String(b?.contact || '').trim().slice(0, 120);
  if (!message) return json({ ok: false, error: 'Please write a few words so we can help.' }, 400, allow);
  if (message.length > 2000) return json({ ok: false, error: 'Please keep it under 2000 characters.' }, 400, allow);

  const kind = type === 'doubt' ? 'Doubt' : 'Issue';
  await saveRow(env, 'Support', [new Date().toISOString(), kind, version, contact, message]);
  const payload = {
    to: [env.FEEDBACK_TO || 'miloobuddy@gmail.com'],
    subject: `[Miloo AI] ${kind} from the website`,
    text: `Type: ${kind}\nApp version: ${version || '-'}\nContact: ${contact || '-'}\n\n${message}\n`,
    html: `<p><strong>Type:</strong> ${esc(kind)}<br><strong>App version:</strong> ${esc(version || '-')}<br><strong>Contact:</strong> ${esc(contact || '-')}</p><p style="white-space:pre-wrap">${esc(message)}</p>`,
    ...(looksLikeEmail(contact) ? { reply_to: contact } : {}),
  };

  try {
    const res = await sendMail(env, payload);
    if (!res.ok) {
      // Shows in Vercel > Logs. Resend's reason (e.g. unverified sender, or recipient not allowed) is not sent to the visitor.
      console.error('Mail provider rejected feedback email:', res.status, res.detail);
      return json({ ok: false, error: 'Could not send right now.' }, 502, allow);
    }
    return json({ ok: true }, 200, allow);
  } catch (err) {
    console.error('Feedback email request failed:', err?.message || err);
    return json({ ok: false, error: 'Could not send right now.' }, 502, allow);
  }
}

// Vercel Edge Function: served at /api/feedback on the same domain as the site.
export const config = { runtime: 'edge' };
export default function handler(request) {
  return handle(request, process.env);
}
