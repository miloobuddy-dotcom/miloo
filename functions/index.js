// Emails every new help/issue report from the website to the team.
// The Resend API key lives in a Firebase secret, never in the website code.
// Set it once:  firebase functions:secrets:set RESEND_API_KEY
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { defineSecret } = require('firebase-functions/params');
const { Resend } = require('resend');

const RESEND_API_KEY = defineSecret('RESEND_API_KEY');
// Where reports land. Change to support@miloobuddy.in once that domain is verified in Resend.
const TO = 'miloobuddy@gmail.com';
// onboarding@resend.dev only delivers to the Resend account's own email. Use your verified domain later.
const FROM = 'Miloo AI <onboarding@resend.dev>';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const looksLikeEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s || '');

exports.emailIssue = onDocumentCreated(
  { document: 'issues/{id}', secrets: [RESEND_API_KEY], region: 'asia-south1' },
  async (event) => {
    const d = event.data?.data();
    if (!d) return;
    const kind = d.type === 'doubt' ? 'Doubt' : 'Issue';
    const contact = String(d.contact || '').trim();
    const resend = new Resend(RESEND_API_KEY.value());

    const { error } = await resend.emails.send({
      from: FROM,
      to: TO,
      // Reply goes to the visitor only when they typed an email address.
      ...(looksLikeEmail(contact) ? { replyTo: contact } : {}),
      subject: `[Miloo AI] ${kind} from the website (${event.params.id})`,
      text: [
        `Type: ${kind}`,
        `App version: ${d.version || '-'}`,
        `Contact: ${contact || '-'}`,
        '',
        d.message || '',
        '',
        `Doc id: ${event.params.id}`,
      ].join('\n'),
      html: `<p><strong>Type:</strong> ${esc(kind)}<br><strong>App version:</strong> ${esc(d.version || '-')}<br><strong>Contact:</strong> ${esc(contact || '-')}</p>
<p style="white-space:pre-wrap">${esc(d.message || '')}</p><p style="color:#888;font-size:12px">Doc id: ${esc(event.params.id)}</p>`,
    });
    // Throwing makes Cloud Functions retry the email later.
    if (error) throw new Error(`Resend: ${error.message || error.name}`);
  },
);
