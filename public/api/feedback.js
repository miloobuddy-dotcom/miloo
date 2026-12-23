// Support-form endpoint: receives a report from the website and emails it through Resend.
// Deployed on Vercel (web/public/api). Set these in Vercel > Project > Settings > Environment Variables:
//   RESEND_API_KEY   (required)  your Resend API key. Never put it in the website files.
//   FEEDBACK_TO      (optional)  where reports go. Default: miloobuddy@gmail.com
//   FEEDBACK_FROM    (optional)  sender. Default: onboarding@resend.dev (only delivers to your Resend account email)
//   ALLOWED_ORIGIN   (optional)  comma-separated site addresses allowed to post.
//                                    Default: https://miloobuddy.in,https://www.miloobuddy.in

const TYPES = ['issue', 'doubt'];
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

export async function handle(request, env = {}) {
  const origins = (env.ALLOWED_ORIGIN || 'https://miloobuddy.in,https://www.miloobuddy.in').split(',').map((o) => o.trim()).filter(Boolean);
  const reqOrigin = request.headers.get('Origin');
  const allowed = origins.includes(reqOrigin) || (env.ALLOWED_ORIGIN === undefined && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(reqOrigin || ''));
  const allow = allowed ? reqOrigin : origins[0];

  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS(allow) });
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405, allow);
  if (!allowed) return json({ ok: false, error: 'Origin not allowed' }, 403, allow);
  if (!env.RESEND_API_KEY) return json({ ok: false, error: 'Email is not configured' }, 500, allow);

  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: 'Bad request' }, 400, allow); }
  if (b && b.website) return json({ ok: true }, 200, allow); // honeypot: bots fill this hidden field

  const type = TYPES.includes(b?.type) ? b.type : 'issue';
  const message = String(b?.message || '').trim();
  const version = String(b?.version || '').slice(0, 20);
  const contact = String(b?.contact || '').trim().slice(0, 120);
  if (!message) return json({ ok: false, error: 'Please write a few words so we can help.' }, 400, allow);
  if (message.length > 2000) return json({ ok: false, error: 'Please keep it under 2000 characters.' }, 400, allow);

  const kind = type === 'doubt' ? 'Doubt' : 'Issue';
  const payload = {
    from: env.FEEDBACK_FROM || 'Miloo AI <onboarding@resend.dev>',
    to: [env.FEEDBACK_TO || 'miloobuddy@gmail.com'],
    subject: `[Miloo AI] ${kind} from the website`,
    text: `Type: ${kind}\nApp version: ${version || '-'}\nContact: ${contact || '-'}\n\n${message}\n`,
    html: `<p><strong>Type:</strong> ${esc(kind)}<br><strong>App version:</strong> ${esc(version || '-')}<br><strong>Contact:</strong> ${esc(contact || '-')}</p><p style="white-space:pre-wrap">${esc(message)}</p>`,
    ...(looksLikeEmail(contact) ? { reply_to: contact } : {}),
  };

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      // Shows in Vercel > Logs. Resend's reason (e.g. unverified sender, or recipient not allowed) is not sent to the visitor.
      console.error('Resend rejected feedback email:', res.status, await res.text().catch(() => ''));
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
