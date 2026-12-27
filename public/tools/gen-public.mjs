// Generates the static public pages. Run: node web/public/tools/gen-public.mjs
import { writeFileSync, mkdirSync, copyFileSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..'); // this is web/public
const SITE = 'https://www.miloobuddy.in'; // canonical address: the bare miloobuddy.in redirects here (see ../vercel.json)
const EMAIL = 'support@miloobuddy.in';
const INSTA = 'https://www.instagram.com/miloobuddy/';
const TODAY = new Date().toISOString().slice(0, 10);
const NAME = 'Miloo AI – Your Daily Goal Coach';

// ---------------------------------------------------------------------------
// The words on the pages. English lives here; public/i18n/en.json is written from it.
// Every other language is a file public/i18n/<code>.json (the language itself) and
// <code>-en.json (the language mixed with everyday English words), with the same keys.
// Pages carry data-i18n="<key>" and js/i18n.js swaps the text in the visitor's language.
const T = {
  'nav.home': 'Home', 'nav.features': 'Features', 'nav.miloo': 'Meet Miloo', 'nav.help': 'Support', 'nav.download': 'Download',
  'btn.download': 'Download for Android', 'btn.soon': 'Coming soon',
  'dl.soon.title': 'Coming soon', 'dl.soon.sub': 'Miloo AI for Android is almost ready. The download will appear on this page as soon as it is live.',

  'foot.tag': 'Small daily tasks, a friendly coach, and a mascot who cheers you on.',
  'home.def.t': 'What is Miloo AI?', 'home.def.d': 'Miloo AI is a free goal coach for Android. You tell it your goal, such as an exam, a career move or a new skill, and your target date. It builds a roadmap, cuts it into 15–30 minute daily tasks, fits them around your day, and coaches you by chat or voice in ten languages.',
  'foot.waitlist': 'Join the waitlist', 'foot.privacy': 'Privacy Policy',
  'foot.explore': 'Explore', 'foot.follow': 'Follow', 'foot.getapp': 'Get the app', 'foot.help': 'Support & FAQ', 'foot.report': 'Report an issue',
  'foot.guides': 'Guides', 'foot.g1': 'Build a daily streak', 'foot.g2': 'Any goal in 30 minutes a day', 'foot.g3': 'Focus without your phone',
  'foot.free': 'Free to use.',

  'home.h1': 'Big goals, one tiny step a day ✨',
  'home.lead': 'Miloo cuts your goal into 15–30 minute tasks, fits them around your real day, and cheers you on. Talk to Miloo by voice in your own language. Meet the little coach who never gives up on you.',
  'home.seeHow': 'See how it helps',
  'home.steps.title': 'How it helps, in 3 steps', 'home.steps.sub': 'No big setup. You can be planning in about a minute.',
  'home.s1.t': 'Pick your goal', 'home.s1.d': 'Choose any goal (an exam, a career, a skill or a habit) and a target date. Not sure? Take the career quiz.',
  'home.s2.t': 'Get small daily tasks', 'home.s2.d': 'Miloo schedules 15–30 minute tasks in the free gaps around your commitments.',
  'home.s3.t': 'Keep going with Miloo', 'home.s3.d': 'Win and Miloo cheers. Slip and it nudges you back, with a rescue plan for rough days.',
  'home.all.title': 'Understand the whole app in one minute', 'home.all.sub': 'Everything Miloo does, in plain words.', 'home.all.btn': 'All features',
  'home.q.title': 'Question or problem?', 'home.q.sub': 'We read every message.', 'home.q.btn': 'Ask or report',

  'feat.title': 'Everything Miloo does', 'feat.sub': 'Built for people with a big goal and a busy life.',
  'feat.cta.title': 'Ready to plan your day?', 'feat.cta.sub': 'Free for Android. Pick a goal, or just plan today, and let Miloo cheer you on.',
  'f01.t': 'Roadmap for your goal', 'f01.d': 'Pick an exam, a skill, a fitness target or any personal goal. Miloo lays out the road from today to your target date.',
  'f02.t': '15–30 minute tasks', 'f02.d': 'Big goals are cut into small daily tasks that fit around school, work and family.',
  'f03.t': 'Plans around your day', 'f03.d': 'Add fixed commitments once. Tasks are scheduled in the free gaps, never on top of them.',
  'f04.t': 'Focus sessions', 'f04.d': 'Start a timer, put the phone down. Miloo counts the session and celebrates it.',
  'f05.t': 'Miloo reacts to you', 'f05.d': 'Cheers when you win, misses you when you skip a day, and waits for you if you are away for a while.',
  'f06.t': 'Rescue for bad days', 'f06.d': 'Missed a day? Tasks are converted into smaller ones instead of piling up guilt.',
  'f07.t': 'Talk to Miloo', 'f07.d': 'Speak or type. Miloo listens, answers out loud and keeps the talk going, in your own language.',
  'f08.t': 'Update tasks by chat', 'f08.d': 'Say "done", "missed" or "move this to tomorrow" and Miloo changes the plan. Every change can be undone.',
  'f09.t': 'Works without internet', 'f09.d': 'Miloo’s brain runs on your phone. Download it once, then chat and talk with no signal and no account.',
  'f10.t': 'Ten languages, whole app', 'f10.d': 'Hindi, Hinglish, English, Tamil, Telugu, Bengali, Marathi, Gujarati, Kannada and Malayalam. Pick one and the whole app speaks it, and Miloo replies in it. Turn on "+ English" to mix in everyday English words.',
  'f11.t': 'Miloo or Miloo Pro, free on both', 'f11.d': 'Miloo runs on most phones. Miloo Pro is smarter and more natural on phones with 4 GB of RAM or more. Both are free, and the app picks the best one for your phone.',
  'f12.t': 'Learns your style', 'f12.d': 'Miloo picks up how you like to talk and when you usually get things done, and uses it quietly. It stays on your phone.',
  'f13.t': 'A day planner too', 'f13.d': 'No big goal needed. Just list what you must do today and Miloo fits it around your schedule.',

  'm.t1': 'Talk to Miloo by voice', 'm.t2': '15 moods and moves', 'm.t3': 'Ten languages and Hinglish', 'm.t4': 'Works without internet', 'm.t5': 'No account needed', 'm.t6': 'Private by design',
  'm.eyebrow': 'Your focus buddy', 'm.title': 'Meet Miloo 🧸', 'm.sub': 'A little coach with 15 moods. Tap one, or let Miloo show you around.',

  'help.title': 'Support', 'help.sub': 'Quick answers first. Still stuck? Tell us below.',
  'q01.q': 'Is Miloo free?', 'q01.a': 'Yes. The app is free. A single small banner appears on the Progress screen only, never on your Today screen.',
  'q02.q': 'Does it need an account?', 'q02.a': 'No. There is no account and no sign-in, so you can start straight away. Your plan is stored on your phone only. It is not backed up or synced anywhere, so use Settings → Export backup to keep a copy.',
  'q03.q': 'What data do you collect?', 'q03.a': 'In the app, your plan, chats and voice stay on your phone. If you opt in to usage analytics, we get anonymous counts such as tasks done and your goal category, tied to a random ID and never your name, email or anything you type, so we can see which features are used. On this website, the support form and the waitlist send us the message or email you type, only so we can reply or tell you when Miloo is live. To delete anything, email support@miloobuddy.in, or use Settings → Delete all my data in the app. Details are in the Privacy Policy.',
  'q04.q': 'What goals does it support?', 'q04.a': 'Almost anything you want to get done: exams like SSC, GATE or JEE, a career move, a new skill, a habit, or just planning your day. A built-in quiz can suggest a career from 25 options.',
  'q05.q': 'I missed several days. Now what?', 'q05.a': 'Use the rescue plan. Miloo shrinks your backlog into small tasks so you can restart without feeling buried.',
  'q06.q': 'Does Miloo need internet?', 'q06.a': 'No. After a one-time download of Miloo’s brain, chatting and talking with Miloo works without internet. Downloading the app and brain needs a connection.',
  'q07.q': 'Is my voice sent anywhere?', 'q07.a': 'No. Speech is recognised and answered on your phone. Nothing you say is uploaded to a server of ours.',
  'q08.q': 'Which phone do I need for Miloo Pro?', 'q08.a': 'A phone with about 4 GB of RAM or more and roughly 2.5 GB of free storage. On smaller phones the app uses Miloo instead. Both are free.',
  'q09.q': 'When will Miloo be available?', 'q09.a': 'Soon. Miloo is not released yet. Add your email to the waitlist on the home page or the Download page and we will email you the day it goes live.',
  'q10.q': 'Something is broken or I have a doubt.', 'q10.a': 'Use the form on the Support page. Tell us what happened and your app version and we will look into it.',
  'help.ask.title': 'Ask a doubt or report an issue', 'help.ask.sub': 'Tell us what happened. We never ask for passwords.',
  'help.f.note': 'We use your message only to reply and fix the problem.',
  'help.f.type': 'What is this about?', 'help.f.issue': 'Something is not working', 'help.f.doubt': 'I have a doubt or question',
  'help.f.msg': 'Your message', 'help.f.ph': 'What happened? What did you expect?',
  'help.f.ver': 'App version (optional)', 'help.f.contact': 'Email or phone, only if you want a reply (optional)', 'help.f.send': 'Send to Miloo’s team',

  'cs.h1': 'Big goals, one small step a day',
  'cs.sub': 'Your free AI goal coach. Talk to Miloo in Hindi, Hinglish, Tamil or 7 more languages, and your voice stays on your phone.',
  'cs.free': 'Free on Android',
  'wl.title': 'Tell me when it’s live', 'wl.ph': 'Your email', 'wl.name': 'Your name (optional)',
  'wl.note': 'One email when Miloo launches, nothing else.',
  'wl.ok': 'Thanks! We will email you the day Miloo is live.', 'wl.bad': 'Please enter a valid email.',
  'wl.err': 'Could not save that right now. Please try again, or email support@miloobuddy.in.',

  'dl.title': 'Download Miloo', 'dl.latest': 'Latest version', 'dl.new': 'What’s new', 'dl.how': 'How to install',
  'dl.s1': 'Tap the download button on your Android phone.', 'dl.s2': 'Open the downloaded file. If asked, allow installs from your browser.',
  'dl.s3': 'Tap Install, then open Miloo and pick your first goal.', 'dl.update': 'Updating? Install over the old version. Your data stays.',
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** An element whose text can be translated: data-i18n names its key. */
const el = (tag, key, attrs = '') => `<${tag}${attrs ? ' ' + attrs : ''} data-i18n="${key}">${esc(T[key])}</${tag}>`;
const sp = (key) => el('span', key);

const NAV = [['index.html', 'nav.home'], ['features.html', 'nav.features'], ['miloo.html', 'nav.miloo'], ['support.html', 'nav.help'], ['download.html', 'nav.download']];

// Structured data shared by every page: who we are (Organization) and the site itself (WebSite).
const SITE_LD = [
  { '@context': 'https://schema.org', '@type': 'Organization', '@id': `${SITE}/#org`, name: 'Miloo AI', alternateName: ['Miloo', 'Miloo Buddy'], url: `${SITE}/`,
    logo: `${SITE}/assets/miloo/miloo_happy.png`, email: EMAIL, sameAs: [INSTA],
    contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: EMAIL, availableLanguage: ['English', 'Hindi', 'Hinglish'] } },
  { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE}/#site`, url: `${SITE}/`, name: 'Miloo AI', inLanguage: 'en', publisher: { '@id': `${SITE}/#org` } },
];

const urlOf = (f) => (f === 'index.html' ? `${SITE}/` : `${SITE}/${f}`);

// Flip to false when the APK is ready to be shared: buttons then link to the latest release,
// and the waitlist forms disappear.
const COMING_SOON = true;

const h = (t) => String(t).replace(/&(?!amp;)/g, '&amp;');
const page = ({ file, title, desc, body, root = '', ld = '', on = '', script = true }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${h(title)}</title>
<meta name="description" content="${h(desc)}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
<meta name="author" content="Miloo AI">
<meta name="application-name" content="Miloo AI">
<link rel="canonical" href="${urlOf(file)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Miloo AI">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="${h(title)}">
<meta property="og:description" content="${h(desc)}">
<meta property="og:url" content="${urlOf(file)}">
<meta property="og:image" content="${SITE}/assets/miloo/miloo_happy.png">
<meta property="og:image:width" content="512">
<meta property="og:image:height" content="512">
<meta property="og:image:alt" content="Miloo, the friendly mascot of Miloo AI">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${h(title)}">
<meta name="twitter:description" content="${h(desc)}">
<meta name="twitter:image" content="${SITE}/assets/miloo/miloo_happy.png">
<meta name="twitter:image:alt" content="Miloo, the friendly mascot of Miloo AI">
<meta name="theme-color" content="#ffb9a0">
<link rel="icon" href="${root}assets/miloo/miloo_happy.png">
<link rel="apple-touch-icon" href="${root}assets/miloo/miloo_happy.png">
<link rel="me" href="${INSTA}">
<link rel="alternate" type="text/plain" href="${SITE}/llms.txt" title="Summary for AI assistants">
<link rel="stylesheet" href="${root}css/site.css">
${[...SITE_LD, ...(ld ? [].concat(ld) : [])].map((o) => `<script type="application/ld+json">${typeof o === 'string' ? o : JSON.stringify(o)}</script>`).join('\n')}
</head>
<body>
<header class="nav"><div class="wrap"><a class="brand" href="${root}index.html"><img src="${root}assets/miloo/miloo_happy_s.webp" width="36" height="36" alt="Miloo"><span>Miloo AI</span></a>
<nav aria-label="Main">${NAV.map(([h, k]) => el('a', k, `href="${root}${h}"${h === on ? ' class="on"' : ''}`)).join('')}</nav><div class="langbox" id="langbox"></div></div></header>
<main>${body}</main>
<footer><div class="wrap foot">
<div class="foot-brand"><a class="brand" href="${root}index.html"><img src="${root}assets/miloo/miloo_happy_s.webp" width="36" height="36" alt=""><span>Miloo AI</span></a>
<p>${NAME}. ${sp('foot.tag')}</p><p class="foot-follow">${sp('foot.follow')} · <a href="${INSTA}" target="_blank" rel="me noopener">@miloobuddy</a></p>
<p class="foot-follow"><a href="mailto:${EMAIL}">${EMAIL}</a></p></div>
<div>${el('h4', 'foot.explore')}<ul>${NAV.slice(0, 3).map(([h, k]) => `<li>${el('a', k, `href="${root}${h}"`)}</li>`).join('')}</ul></div>
<div>${el('h4', 'foot.getapp')}<ul><li>${COMING_SOON ? el('a', 'foot.waitlist', `href="${root}download.html"`) : el('a', 'btn.download', `href="${root}download.html"`)}</li><li>${el('a', 'foot.help', `href="${root}support.html"`)}</li><li>${el('a', 'foot.report', `href="${root}support.html#report"`)}</li></ul></div>
<div>${el('h4', 'foot.guides')}<ul><li>${el('a', 'foot.g1', `href="${root}guides/build-study-streak.html"`)}</li><li>${el('a', 'foot.g2', `href="${root}guides/goal-30-minutes.html"`)}</li><li>${el('a', 'foot.g3', `href="${root}guides/focus-without-phone.html"`)}</li></ul></div>
<div class="foot-base"><span>© ${new Date().getFullYear()} ${NAME}. ${sp('foot.free')}</span> ${el('a', 'foot.privacy', `href="${root}privacy.html"`)}</div>
</div></footer>
${script ? `<script type="module" src="${root}js/site.js"></script>` : ''}
</body></html>`;

const dlBtn = (cls = '') => COMING_SOON
  ? `<a class="btn ${cls}" href="download.html">${sp('wl.title')}</a>`
  : `<a class="btn ${cls}" data-apk href="download.html">⬇ ${sp('btn.download')} <small data-ver>v1.0.0</small></a>`;
// "Tell me when it's live": one email field. js/site.js posts it to /api/feedback (type "waitlist").
// The three hidden spans carry the translated messages for the script.
const waitlist = (id = 'waitlist') => COMING_SOON ? `<form class="waitlist" id="${id}" action="javascript:void(0)" novalidate>
<label class="sr" for="${id}-email">${sp('wl.title')}</label>
<div class="wl-row"><input id="${id}-name" name="name" type="text" autocomplete="given-name" maxlength="60" placeholder="${esc(T['wl.name'])}" data-i18n-ph="wl.name" aria-label="${esc(T['wl.name'])}">
<input id="${id}-email" name="email" type="email" inputmode="email" autocomplete="email" maxlength="120" placeholder="${esc(T['wl.ph'])}" data-i18n-ph="wl.ph" required>
<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
${el('button', 'wl.title', 'class="btn" type="submit"')}</div>
<p class="wl-note">${sp('wl.note')} <a href="privacy.html" data-i18n="foot.privacy">${esc(T['foot.privacy'])}</a></p>
<div class="wl-msg" role="status" aria-live="polite"></div>
<span hidden data-msg="ok" data-i18n="wl.ok">${esc(T['wl.ok'])}</span><span hidden data-msg="bad" data-i18n="wl.bad">${esc(T['wl.bad'])}</span><span hidden data-msg="err" data-i18n="wl.err">${esc(T['wl.err'])}</span>
</form>` : '';
const FEATURE_ICONS = ['🗺️', '⏱️', '📅', '🎯', '🧸', '🛟', '🎙️', '✅', '🧠', '🌐', '⚡', '🪞', '📋'];
const fcard = (i) => { const id = 'f' + String(i + 1).padStart(2, '0'); return `<div class="fcard" data-f><span class="ic3d">${FEATURE_ICONS[i]}</span>${el('h3', id + '.t')}${el('p', id + '.d')}</div>`; };
const FEATURE_COUNT = FEATURE_ICONS.length;
const faq = Array.from({ length: 10 }, (_, i) => { const id = 'q' + String(i + 1).padStart(2, '0'); return [id, T[id + '.q'], T[id + '.a']]; });

// Coming-soon layout: marquee, hero with the animated mascot and the waitlist, and four teaser cards.
// `badge` shows the pulsing "Coming soon" tag (the Download page already says it in its headline).
const soonBody = ({ h1, sub, form, badge = true }) => `<div class="ticker" aria-label="Highlights"><marquee scrollamount="6" onmouseover="this.stop()" onmouseout="this.start()">${[1, 2, 3, 4, 5, 6].map((n) => sp('m.t' + n)).join('')}</marquee></div>
<section class="hero soon"><div class="soon-bg" aria-hidden="true"><i></i><i></i><i></i></div><div class="wrap"><div class="soon-copy">
${badge ? `<p class="badge-soon"><span class="dot"></span>${sp('btn.soon')}</p>` : ''}
${el('h1', h1)}${el('p', sub, 'class="lead"')}
${waitlist(form)}
<p class="soon-free">${sp('cs.free')}</p></div>
<div class="mascot-stage" data-tilt><span class="star" style="top:6%;left:12%">⭐</span><span class="star" style="top:20%;right:6%;animation-delay:.8s">✨</span><span class="star" style="bottom:14%;left:4%;animation-delay:1.5s">💛</span><miloo-mascot id="hero-miloo" emotion="happy" size="320" interactive></miloo-mascot></div></div></section>
<section class="band"><div class="wrap"><div class="fgrid">${[6, 9, 8, 11].map(fcard).join('')}</div></div></section>`;

const pages = {};
pages['index.html'] = page({
  file: 'index.html', on: 'index.html',
  title: 'Miloo AI: Free Goal Coach for Android',
  desc: 'Miloo AI is a free goal coach for Android. It turns your exam, career or skill goal into 15–30 minute daily tasks around your day, and coaches you by voice.',
  ld: [{ '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${SITE}/#page`, url: `${SITE}/`, name: 'Miloo AI: Free Goal Coach for Android', isPartOf: { '@id': `${SITE}/#site` }, about: { '@id': `${SITE}/#app` },
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '#what-is'] } },
  { '@context': 'https://schema.org', '@type': 'HowTo', name: 'How to reach a goal with Miloo AI', description: T['home.steps.sub'],
    step: [1, 2, 3].map((n) => ({ '@type': 'HowToStep', position: n, name: T[`home.s${n}.t`], text: T[`home.s${n}.d`] })) },
  { '@context': 'https://schema.org', '@type': 'SoftwareApplication', '@id': `${SITE}/#app`, name: 'Miloo AI', alternateName: NAME, url: `${SITE}/`, image: `${SITE}/assets/miloo/miloo_happy.png`,
    description: 'Miloo AI is a free goal coach for Android. It turns a goal such as an exam, a career move or a new skill into 15–30 minute daily tasks, plans them around your day, and coaches you by chat or voice in ten languages.',
    operatingSystem: 'Android', applicationCategory: 'EducationalApplication', applicationSubCategory: 'Goal coach, daily planner and focus timer', inLanguage: ['en', 'hi', 'ta', 'te', 'bn', 'mr', 'gu', 'kn', 'ml'],
    featureList: ['Roadmap from today to your target date', '15–30 minute daily tasks', 'Plans around your fixed commitments', 'Focus timer', 'Talk to the coach by voice', 'Update tasks by chat', 'Career quiz with 25 careers', 'Rescue plan for missed days', 'Ten languages'],
    author: { '@id': `${SITE}/#org` }, publisher: { '@id': `${SITE}/#org` }, offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR', availability: COMING_SOON ? 'https://schema.org/PreOrder' : 'https://schema.org/InStock' } }],
  body: `<section class="hero"><div class="wrap"><div>
${COMING_SOON ? `<p class="badge-soon"><span class="dot"></span>${sp('btn.soon')}</p>` : ''}
${el('h1', 'home.h1')}
${el('p', 'home.lead', 'class="lead"')}
${waitlist('waitlist-hero')}
<div class="cta">${COMING_SOON ? '' : dlBtn()}${el('a', 'home.seeHow', COMING_SOON ? 'class="see-how" href="features.html"' : 'class="btn alt" href="features.html"')}</div></div>
<div class="mascot-stage" data-tilt><span class="star" style="top:6%;left:12%">⭐</span><span class="star" style="top:20%;right:6%;animation-delay:.8s">✨</span><miloo-mascot id="hero-miloo" emotion="happy" size="320" interactive></miloo-mascot></div></div></section>
<section class="def"><div class="wrap">${el('h2', 'home.def.t')}${el('p', 'home.def.d', 'id="what-is"')}</div></section>
<section><div class="wrap">${el('h2', 'home.steps.title')}${el('p', 'home.steps.sub', 'class="sub"')}
<div class="grid steps"><div class="card">${el('h3', 'home.s1.t')}${el('p', 'home.s1.d')}</div>
<div class="card">${el('h3', 'home.s2.t')}${el('p', 'home.s2.d')}</div>
<div class="card">${el('h3', 'home.s3.t')}${el('p', 'home.s3.d')}</div></div></div></section>
<section class="band"><div class="wrap">${el('h2', 'home.all.title')}${el('p', 'home.all.sub', 'class="sub"')}
<div class="fgrid">${[0, 1, 2, 3, 4, 5].map(fcard).join('')}</div>
<p style="text-align:center;margin-top:24px">${el('a', 'home.all.btn', 'class="btn alt" href="features.html"')}</p></div></section>
<section><div class="wrap" style="text-align:center">${el('h2', 'home.q.title')}${el('p', 'home.q.sub', 'class="sub"')}${el('a', 'home.q.btn', 'class="btn alt" href="support.html"')}</div></section>`,
});

pages['features.html'] = page({
  file: 'features.html', on: 'features.html',
  title: 'Features: A Goal Coach That Plans Your Day | Miloo AI', desc: 'Miloo AI is a free goal coach: talk to it by voice, get a roadmap, 15–30 minute tasks, focus sessions and a rescue plan for missed days.',
  body: `<section><div class="wrap">${el('h1', 'feat.title')}${el('p', 'feat.sub', 'class="sub"')}
<div class="fgrid">${Array.from({ length: FEATURE_COUNT }, (_, i) => fcard(i)).join('')}</div></div></section>
<section class="band"><div class="wrap">${el('h2', 'feat.cta.title')}${el('p', 'feat.cta.sub', 'class="sub"')}<p style="text-align:center">${dlBtn()}</p></div></section>`,
});

const EMOS = ['happy', 'sad', 'depressed', 'broken', 'excited', 'love', 'angry', 'crying', 'sleepy', 'thinking', 'confused', 'surprised', 'shy', 'winking', 'neutral'];
pages['miloo.html'] = page({
  file: 'miloo.html', on: 'miloo.html',
  title: 'Meet Miloo: Your Goal Coach with 15 Moods', desc: 'Meet Miloo, the friendly mascot and goal coach of Miloo AI. She has 15 moods and moves: bouncing, crying, sleeping, blushing and more.',
  body: `<div class="ticker" aria-label="Highlights"><marquee scrollamount="6" onmouseover="this.stop()" onmouseout="this.start()">${[1, 2, 3, 4, 5, 6].map((n) => sp('m.t' + n)).join('')}</marquee></div>
<section class="meet"><div class="wrap">${el('p', 'm.eyebrow', 'class="eyebrow"')}${el('h1', 'm.title')}${el('p', 'm.sub', 'class="sub"')}
<div class="moods">${EMOS.map((m) => `<button data-m="${m}" aria-pressed="false">${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}<button id="tour" class="tour">▶ Auto tour</button></div>
<div class="mood-box" id="mood-box"><div class="mood-img"><miloo-mascot id="stage" emotion="happy" size="320" interactive></miloo-mascot></div><div><h3></h3><p></p></div></div></div></section>`,
});

pages['support.html'] = page({
  file: 'support.html', on: 'support.html',
  title: 'Miloo AI Support & FAQ: Ask a Doubt or Report an Issue', desc: `Answers to common questions about Miloo AI, plus a form to ask a doubt or report an issue. You can also email ${EMAIL}.`,
  ld: ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([, q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }),
  body: `<section class="support-hero"><div class="wrap support-head"><img src="assets/miloo/miloo_happy.webp" width="120" height="120" alt=""><div>${el('h1', 'help.title')}${el('p', 'help.sub', 'class="sub"')}<a class="btn alt" href="#ask" data-i18n="help.f.send">${esc(T['help.f.send'])}</a></div></div></section>
<section class="faq-sec"><div class="wrap"><div class="faq">${faq.map(([id]) => `<details>${el('summary', id + '.q')}${el('p', id + '.a')}</details>`).join('')}</div>
<p class="faq-more">${el('a', 'foot.privacy', 'href="privacy.html"')}</p></div></section>
<section class="band" id="ask"><div class="wrap">${el('h2', 'help.ask.title')}${el('p', 'help.ask.sub', 'class="sub"')}
<div class="report-wrap"><form class="report" id="report" action="javascript:void(0)" novalidate>
<label>${sp('help.f.type')}<select name="type"><option value="issue" data-i18n="help.f.issue">${esc(T['help.f.issue'])}</option><option value="doubt" data-i18n="help.f.doubt">${esc(T['help.f.doubt'])}</option></select></label>
<label>${sp('help.f.msg')}<textarea name="message" rows="5" maxlength="2000" placeholder="${esc(T['help.f.ph'])}" data-i18n-ph="help.f.ph" required></textarea></label>
<label>${sp('help.f.ver')}<input name="version" maxlength="20" placeholder="e.g. 1.0.0"></label>
<label>${sp('help.f.contact')}<input name="contact" maxlength="120"></label>
<p class="fine">${sp('help.f.note')} <a href="privacy.html" data-i18n="foot.privacy">${esc(T['foot.privacy'])}</a></p>
${el('button', 'help.f.send', 'class="btn send" type="submit"')}<div id="report-msg" role="status" aria-live="polite"></div></form></div></div></section>`,
});

// A single-purpose landing page: headline, one line, the email field, nothing else to click.
pages['coming-soon.html'] = page({
  file: 'coming-soon.html',
  title: 'Miloo AI is Coming Soon: Free Goal Coach for Android', desc: 'Miloo AI, a free goal coach for Android, is almost here. Talk to it in ten languages. Add your email and we will tell you the day it goes live.',
  body: soonBody({ h1: 'cs.h1', sub: 'cs.sub', form: 'waitlist-cs' }),
});

pages['download.html'] = page({
  file: 'download.html', on: 'download.html',
  title: 'Download Miloo AI for Android (Coming Soon)', desc: `Miloo AI for Android is coming soon. Follow @miloobuddy on Instagram for the launch, or email ${EMAIL} with any question.`,
  body: COMING_SOON
    ? soonBody({ h1: 'dl.soon.title', sub: 'dl.soon.sub', form: 'waitlist', badge: false })
    : `<section><div class="wrap dl">${el('h1', 'dl.title')}<p class="sub">${sp('dl.latest')} <span class="ver" data-ver>v1.0.0</span> <span id="reldate"></span></p>
<p>${dlBtn()}</p>
<div class="card" style="text-align:left;margin-top:28px">${el('h3', 'dl.new')}<ul class="notes" id="notes"><li>Loading…</li></ul></div>
<div class="card" style="text-align:left;margin-top:18px">${el('h3', 'dl.how')}<ol class="install">${el('li', 'dl.s1')}${el('li', 'dl.s2')}${el('li', 'dl.s3')}</ol>${el('p', 'dl.update')}</div></div></section>`,

});

// Privacy Policy. Part A covers this website, Part B is the app's own policy
// (exported by tool/export_privacy.py from lib/ui/privacy_policy.dart, so the two never disagree).
const POLICY_DATE = '27 December 2026';
const APP_POLICY = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'privacy-app.json'), 'utf8'));
const mail = `<a href="mailto:${EMAIL}">${EMAIL}</a>`;
const PRIV_WEB = [
  ['A1. Who we are', [`This policy covers the Miloo AI website at www.miloobuddy.in and the Miloo AI Android app. The service is run by Miloo AI (Miloo Buddy). Contact: {contact}.`,
    'The app is built to work on your phone. We do not run a server that holds your plans, chats or voice.']],
  ['A2. What this website collects', [], [
    'Support form: the message you type, and, only if you add them, your app version and an email address or phone number. We use it to read your message, reply and fix the problem.',
    'Waitlist: the email address you type, used to send you one email when Miloo goes live.',
    'Language choice: saved in your own browser so the site remembers it. It is not sent to us.',
    'No accounts, no cookies, no advertising trackers and no analytics scripts run on this website.']],
  ['A3. Who handles it', [
    'Support messages, and the name (optional) and email you give for the waitlist, are sent to our mailbox through Brevo (an email delivery service) and saved in a private Google Sheet that only the Miloo AI team can open. The site is hosted on Vercel, which, like any web host, receives standard connection data such as your IP address and browser type to deliver the pages. We do not sell your data or use it for advertising.']],
  ['A4. How long we keep it and how to delete it', [
    `We keep a support message until the problem is solved, and a waitlist name and email until Miloo has launched or you ask us to remove it. To have anything deleted, email {contact} from the address you used, or tell us what to delete. We will confirm once it is done.`]],
  ['A5. Children', ['This website is not directed at children under 13. Please do not send us personal details of a child.']],
];
const paraHtml = (t) => esc(t).replace('{contact}', mail);
const secHtml = ({ title, paras = [], points = [] }) => `<h2>${esc(title)}</h2>${paras.map((x) => `<p>${paraHtml(x)}</p>`).join('')}${points.length ? `<ul>${points.map((x) => `<li>${paraHtml(x)}</li>`).join('')}</ul>` : ''}`;
pages['privacy.html'] = page({
  file: 'privacy.html',
  title: 'Privacy Policy: How Miloo AI Handles Your Data',
  desc: 'How Miloo AI handles your information: the website, the support form, the waitlist and the Android app. Your plans, chats and voice stay on your phone.',
  ld: [{ '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${urlOf('privacy.html')}#page`, url: urlOf('privacy.html'), name: 'Miloo AI Privacy Policy', isPartOf: { '@id': `${SITE}/#site` } }],
  body: `<article class="guide policy"><h1>Privacy Policy</h1><p class="byline">Effective ${POLICY_DATE} · Questions: ${mail}</p>
<p>This page is in English. Miloo AI works on your phone, and this policy explains what little leaves it.</p>
<h2 class="part">Part A. This website</h2>
${PRIV_WEB.map(([title, paras, points]) => secHtml({ title, paras, points })).join('')}
<h2 class="part">Part B. The Miloo AI app</h2>
${APP_POLICY.map(secHtml).join('')}</article>`,
});

const guide = (file, title, desc, html) => pages['guides/' + file] = page({
  file: 'guides/' + file, root: '../',
  title: `${title} | Miloo AI`.length <= 60 ? `${title} | Miloo AI` : title,
  desc: desc.length < 120 ? `${desc} A practical guide from the Miloo AI team.` : desc,
  ld: [
    { '@context': 'https://schema.org', '@type': 'Article', headline: title, description: desc, inLanguage: 'en', mainEntityOfPage: urlOf('guides/' + file),
      image: `${SITE}/assets/miloo/miloo_happy.png`, datePublished: '2026-12-14', dateModified: TODAY, author: { '@id': `${SITE}/#org` }, publisher: { '@id': `${SITE}/#org` } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: title, item: urlOf('guides/' + file) } ] },
  ],
  body: `<article class="guide"><h1>${title}</h1><p class="byline">By the Miloo AI team · Updated <time datetime="${TODAY}">${new Date(TODAY).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })}</time></p>${html}<p style="margin-top:32px">${dlBtn().replace('href="download.html', 'href="../download.html')}</p></article>`,
});

guide('goal-30-minutes.html', 'How to reach any goal with 30 minutes a day', 'A realistic way to make steady progress on any goal, an exam, a skill, fitness or a side project, with only 30 minutes a day and a planned day.',
`<p>Most people think a big goal needs big free time. Five open hours, a quiet house, a fresh start on Monday. That belief stops many of them before they begin. The truth is simpler: steady, small sessions beat rare marathons, whether you are preparing for an exam, learning to code, getting fit or building something of your own.</p>
<h2>Why 30 minutes can work</h2><p>Progress sticks when you return to something often. Thirty focused minutes every day gives you seven touches a week. Compare that with one long Sunday session followed by six empty days. A daily habit also removes the hardest part of any goal, which is deciding whether to begin.</p>
<h2>Cut the goal into tasks you can finish</h2><p>"Learn Spanish" is a wish. "Learn ten new words and say them out loud" is a task. Break the big goal into pieces that fit in 15 to 30 minutes, so every day ends with something you can tick off.</p>
<h2>Plan around the day you actually have</h2><p>A plan that ignores your commitments fails the first busy afternoon. List your fixed things first: classes, work shifts, travel, family time. Then place your goal tasks in the gaps that really exist. If the only quiet slot is late evening, plan for late evening and protect it.</p>
<h2>Give each day a job</h2><p>Rotate what you work on so you never wonder where to start. A language learner might do vocabulary on Monday, listening on Tuesday and speaking on Wednesday. A student might alternate subjects. Someone training might alternate strength and cardio. You only open the task and begin.</p>
<h2>Keep a short log of what slipped</h2><p>Note what you skipped or found hard, in a few words. After two weeks the same two or three patterns appear. Those patterns tell you what to change in your plan, far better than guilt does.</p>
<h2>When you miss a day</h2><p>You will. The mistake is trying to repay the whole backlog at once. Shrink it. Turn the missed hour into three small tasks across the next days, and carry on. One missed day costs one day. A guilty week costs a week.</p>
<h2>Check progress weekly, not hourly</h2><p>Once a week, ask three questions. What did I finish? What kept slipping? What is one change for next week? Change one thing only, so you can tell what helped.</p>
<h2>Where Miloo fits</h2><p>Miloo is a goal coach that plans your day too. You pick a goal and a target date, add your fixed commitments, and it hands you 15 to 30 minute tasks in your free gaps. If you slip, the rescue plan shrinks the backlog. Miloo, the mascot, reacts to what you did today so the habit feels lighter. It is free to try.</p>
<p>Start tiny today. Thirty minutes is enough to begin, and beginning is the hard part.</p>`);

guide('build-study-streak.html', 'How to build a daily streak that survives bad days', 'Practical ways to start a daily streak, keep it through busy days, and recover when it breaks.',
`<p>A streak is just a count of days in a row. It is powerful because it turns a vague wish into something you can see. It is also fragile. One missed day and the number resets, which can feel like failing. The goal is to build a streak that bends without breaking.</p>
<h2>Make the daily minimum embarrassingly small</h2><p>Decide the smallest thing that still counts. Ten minutes. One page. Five practice questions. On a good day you will do more. On a terrible day you can still do the minimum, and the streak lives. The minimum should be so small that skipping it feels silly.</p>
<h2>Attach it to something you already do</h2><p>Habits stick when they follow an existing anchor. After breakfast. After the bus ride home. After you brush your teeth. The anchor does the remembering for you, so you do not rely on willpower at the moment you are tired.</p>
<h2>Plan for the bad day in advance</h2><p>Write down your bad-day version now, while you feel calm. What will you do when you are sick, travelling or exhausted? Maybe it is five minutes of revision on your phone. Having the answer ready removes the argument you would otherwise have with yourself.</p>
<h2>Never miss twice</h2><p>Missing once is an accident. Missing twice starts a new habit, the habit of stopping. If the streak breaks, the only rule is to do the minimum the very next day. Restart size does not matter. Restart speed does.</p>
<h2>Make progress visible</h2><p>Mark each day on a calendar, a wall chart or an app. Seeing a row of completed days is motivating because nobody wants to be the one who breaks the chain. It also gives you proof, on days you doubt yourself, that you are someone who shows up.</p>
<h2>Celebrate on purpose</h2><p>Small rewards after small wins teach your brain that studying is good. Tell a friend, share your streak, or simply say well done out loud. Celebration is not childish. It is how habits get glued in place.</p>
<h2>Use a friendly coach</h2><p>Miloo keeps count for you. Miloo cheers when you finish a task or hit your daily goal and misses you when you skip, which is surprisingly motivating, and it is always gentle about it. When a streak breaks, the rescue plan helps you restart with smaller tasks instead of a mountain of guilt.</p>
<p>Today, pick your minimum, pick your anchor and do it once. Tomorrow you will have a streak of one, and that is how every long streak began.</p>`);

guide('focus-without-phone.html', 'How to focus when your phone keeps pulling you away', 'Simple, honest steps to cut phone distraction during study, without deleting everything or relying on willpower.',
`<p>You sit down to study and ten minutes later you are watching short videos. This is not a character flaw. Apps are designed by large teams to be hard to put down. The fix is to make distraction slightly harder and focus slightly easier, not to rely on willpower.</p>
<h2>First, see the real numbers</h2><p>Most people guess their phone time wrong. Check your screen time for a normal week. Notice which apps take the most minutes and at what hours the scrolling peaks. You cannot change a pattern you have not looked at.</p>
<h2>Add friction to the biggest drain</h2><p>Pick the one app that eats the most time. Log out of it after each use, move it off your home screen, or set a daily limit. Small friction works because the urge to scroll is often a five-second impulse. If it takes effort, the impulse passes.</p>
<h2>Use a timer, not a feeling</h2><p>Study in short, fixed sessions, 25 minutes works for many people, then a five-minute break. A timer gives you a finish line, so the session feels doable. During the session the phone is face down, in another room if you can manage it.</p>
<h2>Protect your sleep</h2><p>Late-night scrolling steals tomorrow's focus. Charge the phone away from your bed. Even a simple rule like no videos after eleven can improve how sharp you feel the next morning.</p>
<h2>Put hard study before your weak hour</h2><p>Many people have a time of day when they get distracted most. Schedule your hardest topic just before that window while your attention is fresh. Use the weak hour for light tasks such as revision or tidying notes.</p>
<h2>Be kind to yourself</h2><p>You will slip. Shame makes people scroll more, not less. When it happens, notice it, put the phone down and start a fresh session. The skill you are building is returning, not never leaving.</p>
<h2>How Miloo helps</h2><p>Miloo has focus sessions that Miloo counts and celebrates. Start a session, put the phone face down, and let Miloo cheer when you finish.</p>
<p>Try one change this week: put the phone face down for your next 25 minutes. That is enough to feel the difference.</p>`);

const PRIORITY = { 'index.html': '1.0', 'features.html': '0.9', 'miloo.html': '0.7', 'support.html': '0.7', 'download.html': '0.8', 'privacy.html': '0.4', 'coming-soon.html': '0.5' };
pages['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.keys(pages).filter((f) => f.endsWith('.html')).map((f) => `  <url>
    <loc>${urlOf(f)}</loc>
    <lastmod>${TODAY}</lastmod>
    <priority>${PRIORITY[f] || '0.6'}</priority>
  </url>`).join('\n')}
</urlset>
`;
// Search and AI crawlers are welcome. The admin site is a separate host and is marked noindex.
const BOTS = ['Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Applebot', 'Applebot-Extended', 'DuckDuckBot', 'CCBot'];
pages['robots.txt'] = `User-agent: *\nAllow: /\n\n${BOTS.map((b) => `User-agent: ${b}\nAllow: /\n`).join('\n')}\nSitemap: ${SITE}/sitemap.xml\n`;
// llms.txt: a short, factual summary that AI assistants can read and quote.
pages['llms.txt'] = `# Miloo AI

> Miloo AI is a free goal coach for Android. It turns a goal, such as a government exam, a career move or a new skill, into 15–30 minute daily tasks, plans them around your day, and coaches you by chat or voice in ten languages. Miloo is also the name of its friendly mascot.

Status: Android app coming soon. Contact: ${EMAIL}. Instagram: ${INSTA}

## What it does
- Builds a roadmap from today to your target date and fits tasks into your free time.
- Cuts big goals into 15–30 minute tasks, with a focus timer and a rescue plan for missed days.
- Lets you talk to the coach by voice or chat, and update tasks by saying "done" or "move to tomorrow".
- Includes a career quiz covering 25 careers and works with ten languages: English, Hindi, Hinglish, Tamil, Telugu, Bengali, Marathi, Gujarati, Kannada and Malayalam.
- Free to use. No account is needed to start.

## Pages
- [Home](${SITE}/): what Miloo AI is and how it helps
- [Features](${SITE}/features.html): everything the app can do
- [Meet Miloo](${SITE}/miloo.html): the mascot and her 15 moods
- [Support and FAQ](${SITE}/support.html): common questions and how to report an issue
- [Download](${SITE}/download.html): release status and waitlist
- [Privacy Policy](${SITE}/privacy.html): what the website and the app collect
- [Build a daily streak](${SITE}/guides/build-study-streak.html)
- [Reach any goal in 30 minutes a day](${SITE}/guides/goal-30-minutes.html)
- [Focus when your phone pulls you away](${SITE}/guides/focus-without-phone.html)
`;

// ---------------------------------------------------------------------------
// Make the generated HTML readable. Only whitespace *between block-level tags* is added,
// so inline text and inline elements are never touched and the page renders the same.
// ---------------------------------------------------------------------------
const BLOCK = new Set(['html', 'head', 'body', 'header', 'footer', 'main', 'nav', 'section', 'article', 'aside', 'div', 'ul', 'ol', 'li', 'p', 'h1', 'h2', 'h3', 'h4', 'details', 'summary', 'form', 'table']);
const HEAD_ITEMS = new Set(['meta', 'link', 'title', 'script', 'style']);
const RAW = new Set(['script', 'style', 'textarea', 'pre']);
function prettyHtml(src) {
  const re = /<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|<\/?([a-zA-Z][\w-]*)(?:"[^"]*"|'[^']*'|[^'">])*>/gi;
  const nodes = []; let last = 0, m;
  while ((m = re.exec(src))) {
    if (m.index > last) nodes.push({ t: 'text', v: src.slice(last, m.index) });
    const raw = m[0], name = (m[1] || '').toLowerCase();
    if (!name) nodes.push({ t: 'text', v: raw });
    else if (raw.startsWith('</')) nodes.push({ t: 'close', name, v: raw });
    else {
      nodes.push({ t: /\/>$/.test(raw) || /^(meta|link|img|input|br|hr|source)$/.test(name) ? 'void' : 'open', name, v: raw });
      if (RAW.has(name) && !/\/>$/.test(raw)) { const end = src.toLowerCase().indexOf(`</${name}>`, re.lastIndex); if (end > -1) { nodes.push({ t: 'text', v: src.slice(re.lastIndex, end) }); re.lastIndex = end; } }
    }
    last = re.lastIndex;
  }
  if (last < src.length) nodes.push({ t: 'text', v: src.slice(last) });
  // Build a tree.
  const root = { kids: [] }, stack = [root];
  for (const n of nodes) {
    const top = stack[stack.length - 1];
    if (n.t === 'open') { const e = { name: n.name, open: n.v, kids: [] }; top.kids.push(e); stack.push(e); }
    else if (n.t === 'close') { if (stack.length > 1 && stack[stack.length - 1].name === n.name) { stack[stack.length - 1].close = n.v; stack.pop(); } else top.kids.push({ text: n.v }); }
    else top.kids.push(n.t === 'void' ? { name: n.name, open: n.v, kids: [], void: true } : { text: n.v });
  }
  const flat = (e) => (e.text !== undefined ? e.text : e.void ? e.open : e.open + e.kids.map(flat).join('') + (e.close || ''));
  const isBlock = (e) => e.name && (BLOCK.has(e.name) || HEAD_ITEMS.has(e.name)) ;
  const hasBlockKid = (e) => e.kids.some((k) => isBlock(k) || (k.kids && !k.void && hasBlockKid(k)));
  const out = [];
  const walk = (list, depth, indent) => {
    let inline = '';
    const flush = () => { if (inline.trim()) out.push(indent + inline.trim()); inline = ''; };
    for (const e of list) {
      if (e.text !== undefined || !isBlock(e)) { inline += flat(e); continue; }
      flush();
      if (e.void || RAW.has(e.name) || !hasBlockKid(e)) out.push(indent + flat(e).trim());
      else { out.push(indent + e.open); walk(e.kids, depth + 1, indent + '  '); out.push(indent + (e.close || '')); }
    }
    flush();
  };
  walk(root.kids, 0, '');
  return out.join('\n') + '\n';
}

// Brand theme: web/public/tools/brand.json is the single source. Public, admin and brand all get a copy.
const BRAND = join(dirname(fileURLToPath(import.meta.url)), 'brand.json');
const ADMIN = join(OUT, '..', 'admin', 'assets');
// The brand guide is a separate site in web/brand (not part of the public site or its sitemap).
const GUIDE = join(OUT, '..', 'brand');
mkdirSync(join(GUIDE, 'assets', 'miloo'), { recursive: true }); mkdirSync(join(ADMIN, 'miloo'), { recursive: true });
copyFileSync(BRAND, join(GUIDE, 'theme.json')); copyFileSync(BRAND, join(ADMIN, 'theme.json'));
for (const f of readdirSync(join(OUT, 'assets', 'miloo'))) if (f.endsWith('.webp')) { copyFileSync(join(OUT, 'assets', 'miloo', f), join(ADMIN, 'miloo', f)); copyFileSync(join(OUT, 'assets', 'miloo', f), join(GUIDE, 'assets', 'miloo', f)); }

mkdirSync(join(OUT, 'i18n'), { recursive: true });
writeFileSync(join(OUT, 'i18n', 'en.json'), JSON.stringify(T, null, 1));

for (const [f, c] of Object.entries(pages)) { const p = join(OUT, f); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, f.endsWith('.html') && !process.env.NOFORMAT ? prettyHtml(c) : c); }
console.log('wrote', Object.keys(pages).length, 'files');
