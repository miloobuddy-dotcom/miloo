import test from 'node:test';
import assert from 'node:assert/strict';
import { handle, confirmationEmail } from '../../api/feedback.js';

const post = (body, env) => handle(new Request('http://x', { method: 'POST', headers: { Origin: 'https://www.miloobuddy.in', 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), env);
const ENV = { RESEND_API_KEY: 're_test', FEEDBACK_TO: 'team@example.com', FEEDBACK_FROM: 'Miloo AI <noreply@miloobuddy.in>' };
const realFetch = globalThis.fetch;
const stub = (responses) => { const calls = []; globalThis.fetch = async (url, init) => { calls.push(JSON.parse(init.body)); return new Response('{}', { status: responses[calls.length - 1] ?? 200 }); }; return calls; };
test.afterEach(() => { globalThis.fetch = realFetch; });

test('the confirmation email carries the landing-page copy', () => {
  const m = confirmationEmail();
  for (const part of ['Big goals, one small step a day', 'Hindi, Hinglish, Tamil or 7 more languages', 'your voice stays on your phone', 'Free on Android']) {
    assert.ok(m.html.includes(part) && m.text.includes(part), part);
  }
});

const SHEET = { SHEET_WEBHOOK_URL: 'https://script.google.com/x/exec', SHEET_SECRET: 's3' };
// Route fetch by destination: sheet calls get sheetReply, mail calls get the mail status in order.
const route = (mailStatuses = [], sheetReply = '{"ok":true}', sheetThrows = false) => {
  const mails = [], sheet = [];
  globalThis.fetch = async (url, init) => {
    if (String(url).includes('script.google')) { if (sheetThrows) throw new Error('down'); sheet.push(JSON.parse(init.body)); return new Response(sheetReply, { status: 200 }); }
    mails.push(JSON.parse(init.body));
    return new Response('{}', { status: mailStatuses[mails.length - 1] ?? 200 });
  };
  return { mails, sheet };
};

test('a signup goes to the sheet and thanks the person, with no email to the team', async () => {
  const { mails, sheet } = route();
  const r = await post({ type: 'waitlist', contact: 'asha@example.com' }, { ...ENV, ...SHEET });
  assert.equal(r.status, 200);
  assert.equal(sheet.length, 1);
  assert.deepEqual(mails.map((m) => m.to), [['asha@example.com']]);
  assert.ok(mails.every((m) => !m.to.includes('team@example.com')));
  assert.equal(mails[0].reply_to, undefined); // no-reply: the thank-you has no reply-to
  assert.equal(mails[0].from, 'Miloo AI <noreply@miloobuddy.in>');
});

test('if the thank-you cannot be sent the signup still succeeds', async () => {
  const { mails, sheet } = route([403]);
  const r = await post({ type: 'waitlist', contact: 'asha@example.com' }, { ...ENV, ...SHEET });
  assert.equal(r.status, 200);
  assert.equal(sheet.length, 1);
  assert.equal(mails.length, 1);
});

test('if the sheet cannot save the signup, the visitor is told and no thank-you is sent', async () => {
  const { mails } = route([], '{"ok":false}');
  const r = await post({ type: 'waitlist', contact: 'asha@example.com' }, { ...ENV, ...SHEET });
  assert.equal(r.status, 502);
  assert.equal(mails.length, 0);
});

test('with no sheet configured the signup is refused, not silently dropped', async () => {
  const { mails } = route();
  const r = await post({ type: 'waitlist', contact: 'asha@example.com' }, ENV);
  assert.equal(r.status, 502);
  assert.equal(mails.length, 0);
});

test('a bad email or a bot sends nothing', async () => {
  const calls = stub([]);
  assert.equal((await post({ type: 'waitlist', contact: 'nope' }, ENV)).status, 400);
  assert.equal((await post({ type: 'waitlist', contact: 'a@b.co', website: 'spam' }, ENV)).status, 200);
  assert.equal(calls.length, 0);
});

test('a signup is also written to the sheet with name, email and language', async () => {
  const urls = [], bodies = [];
  globalThis.fetch = async (url, init) => { urls.push(String(url)); bodies.push(JSON.parse(init.body)); return new Response(String(url).includes('script.google') ? '{"ok":true}' : '{}', { status: 200 }); };
  const r = await post({ type: 'waitlist', contact: 'asha@example.com', name: '  Asha   Rao ', lang: 'hi' }, { ...ENV, SHEET_WEBHOOK_URL: 'https://script.google.com/x/exec', SHEET_SECRET: 's3' });
  assert.equal(r.status, 200);
  const sheet = bodies[urls.findIndex((u) => u.includes('script.google'))];
  assert.equal(sheet.secret, 's3');
  assert.equal(sheet.tab, 'Waitlist');
  assert.deepEqual(sheet.row.slice(1), ['Asha Rao', 'asha@example.com', 'hi']);
});

test('a sheet outage refuses the signup and sends nothing', async () => {
  const { mails } = route([], '', true);
  const r = await post({ type: 'waitlist', contact: 'asha@example.com' }, { ...ENV, ...SHEET });
  assert.equal(r.status, 502);
  assert.equal(mails.length, 0);
});
