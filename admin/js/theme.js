import { getTheme, saveTheme, resetTheme } from './data.js';
import { esc } from './charts.js';

const HEX = /^#[0-9a-fA-F]{6}$/;
const lines = (a) => (a || []).join('\n');
const split = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);

// Theme & Mascot: define the colors, type, shape, mascot and voice. Shows a live preview.
export async function ThemeTab(v, isCurrent) {
  const t = await getTheme();
  if (!isCurrent()) return;
  let dark = false;
  const moodIds = t.mascot.moods.map((m) => m.id);
  v.innerHTML = `<h2>Theme &amp; Mascot</h2>
<p class="empty">Define the look of the product. ${'Saved changes are kept in this browser until Firebase is configured; use Download to put them on the public site.'}</p>
<div class="theme-grid"><form id="th" class="card" style="display:grid;gap:14px">
<h3>Identity</h3>
<label>Product name<input name="name" value="${esc(t.name)}"></label>
<label>Tagline<input name="tagline" value="${esc(t.tagline)}"></label>
<h3>Colors <small class="empty">light / dark</small></h3>
<div class="colors">${t.colors.map((c, i) => `<div class="crow"><b>${esc(c.name)}</b><input type="color" data-c="${i}" data-m="light" value="${esc(c.light)}"><input type="color" data-c="${i}" data-m="dark" value="${esc(c.dark)}"><input data-c="${i}" data-m="use" value="${esc(c.use)}" aria-label="${esc(c.name)} use"></div>`).join('')}</div>
<h3>Type</h3>
<div class="row"><label>Heading font<input name="heading" value="${esc(t.fonts.heading)}"></label><label>Body font<input name="body" value="${esc(t.fonts.body)}"></label>
<label>Base size (px)<input name="baseSize" type="number" min="12" max="22" value="${t.fonts.baseSize}"></label><label>Heading weight<select name="headingWeight">${[600, 700, 800, 900].map((w) => `<option${w === t.fonts.headingWeight ? ' selected' : ''}>${w}</option>`).join('')}</select></label></div>
<h3>Shape and product style</h3>
<div class="row"><label>Card radius (px)<input name="radius" type="range" min="0" max="40" value="${t.shape.radius}"></label>
<label>Button radius (px)<input name="buttonRadius" type="range" min="0" max="999" value="${t.shape.buttonRadius}"></label></div>
<label>Product style<textarea name="style" rows="2">${esc(t.product.style)}</textarea></label>
<label>Principles (one per line)<textarea name="principles" rows="4">${esc(lines(t.product.principles))}</textarea></label>
<label>Motion<input name="motion" value="${esc(t.product.motion)}"></label>
<h3>Mascot</h3>
<div class="row"><label>Name<input name="mname" value="${esc(t.mascot.name)}"></label><label>Role<input name="role" value="${esc(t.mascot.role)}"></label>
<label>Default mood<select name="defaultMood">${moodIds.map((m) => `<option${m === t.mascot.defaultMood ? ' selected' : ''}>${m}</option>`).join('')}</select></label>
<label>Size (px)<input name="size" type="number" min="64" max="320" value="${t.mascot.size}"></label></div>
<label>Personality<textarea name="personality" rows="2">${esc(t.mascot.personality)}</textarea></label>
<div class="colors">${t.mascot.moods.map((m, i) => `<div class="crow"><img src="assets/miloo/miloo_${esc(m.id)}.webp" width="40" height="40" alt="${esc(m.id)}"><b>${esc(m.id)}</b><input data-mood="${i}" value="${esc(m.when)}" aria-label="When ${esc(m.id)} shows"></div>`).join('')}</div>
<label>Mascot rules (one per line)<textarea name="rules" rows="4">${esc(lines(t.mascot.rules))}</textarea></label>
<h3>Voice</h3>
<label>Tone<input name="tone" value="${esc(t.voice.tone)}"></label>
<div class="row"><label>Do (one per line)<textarea name="dos" rows="3">${esc(lines(t.voice.dos))}</textarea></label><label>Don't (one per line)<textarea name="donts" rows="3">${esc(lines(t.voice.donts))}</textarea></label></div>
<div class="row"><button class="btn" type="submit">Save</button><button class="btn" type="button" id="dl" style="background:#3b2a26">Download theme.json</button><button class="btn" type="button" id="rs" style="background:#9a8a80">Reset to default</button></div>
<p id="thmsg" class="err"></p></form>
<aside class="card pv-wrap"><div class="row"><b>Live preview</b><button type="button" class="btn" id="mode" style="padding:6px 14px">Light</button></div><div id="pv"></div></aside></div>`;

  const form = v.querySelector('#th');
  const read = () => {
    const f = form.elements, o = JSON.parse(JSON.stringify(t));
    o.name = f.name.value.trim() || t.name; o.tagline = f.tagline.value.trim();
    form.querySelectorAll('[data-c]').forEach((el) => { o.colors[+el.dataset.c][el.dataset.m] = el.value; });
    o.fonts = { ...t.fonts, heading: f.heading.value.trim(), body: f.body.value.trim(), baseSize: +f.baseSize.value, headingWeight: +f.headingWeight.value };
    o.shape = { ...t.shape, radius: +f.radius.value, buttonRadius: +f.buttonRadius.value };
    o.product = { style: f.style.value.trim(), principles: split(f.principles.value), motion: f.motion.value.trim() };
    form.querySelectorAll('[data-mood]').forEach((el) => { o.mascot.moods[+el.dataset.mood].when = el.value.trim(); });
    o.mascot = { ...o.mascot, name: f.mname.value.trim(), role: f.role.value.trim(), defaultMood: f.defaultMood.value, size: +f.size.value, personality: f.personality.value.trim(), rules: split(f.rules.value) };
    o.voice = { tone: f.tone.value.trim(), dos: split(f.dos.value), donts: split(f.donts.value) };
    return o;
  };
  const preview = () => {
    const o = read(), pick = (k) => { const c = o.colors.find((x) => x.key === k); return dark ? c.dark : c.light; };
    const font = `'${o.fonts.heading}',${o.fonts.fallback || 'system-ui,sans-serif'}`;
    v.querySelector('#pv').innerHTML = `<div style="background:${pick('bg')};color:${pick('text')};border-radius:${o.shape.radius}px;padding:18px;font-family:'${esc(o.fonts.body)}',sans-serif;font-size:${o.fonts.baseSize}px;border:1px solid ${pick('line')}">
<h3 style="font:${o.fonts.headingWeight} 1.4em ${esc(font)};margin:0 0 4px">${esc(o.name)}</h3><p style="margin:0 0 12px;color:${pick('muted')}">${esc(o.tagline)}</p>
<div style="background:${pick('card')};border:1px solid ${pick('line')};border-radius:${o.shape.radius}px;padding:14px;display:flex;gap:12px;align-items:center">
<img src="assets/miloo/miloo_${esc(o.mascot.defaultMood)}.webp" width="${Math.min(o.mascot.size, 120)}" alt="${esc(o.mascot.name)}"><div><b>${esc(o.mascot.name)}</b><p style="margin:2px 0 0;color:${pick('muted')}">${esc(o.mascot.role)}</p></div></div>
<p style="margin:14px 0 8px"><span style="background:${pick('sageSoft')};color:${pick('text')};padding:4px 10px;border-radius:99px">Done</span> <span style="background:${pick('lavenderSoft')};padding:4px 10px;border-radius:99px;color:${pick('text')}">Focus</span> <span style="background:${pick('peachSoft')};padding:4px 10px;border-radius:99px;color:${pick('text')}">Today</span></p>
<button type="button" style="background:${pick('orange')};color:#fff;border:0;padding:12px 22px;border-radius:${Math.min(o.shape.buttonRadius, 999)}px;font:800 1em inherit">Start 15 minutes</button></div>`;
  };
  form.addEventListener('input', preview);
  v.querySelector('#mode').onclick = (e) => { dark = !dark; e.target.textContent = dark ? 'Dark' : 'Light'; preview(); };
  const msg = (text, ok) => { const m = v.querySelector('#thmsg'); m.style.color = ok ? '#2e8b57' : ''; m.textContent = text; };
  form.onsubmit = async (e) => {
    e.preventDefault(); const o = read();
    const bad = o.colors.find((c) => !HEX.test(c.light) || !HEX.test(c.dark));
    if (bad) return msg(`${bad.name} needs a color like #F58F63`);
    try { await saveTheme(o); msg('Saved.', true); } catch { msg('Could not save. Check your login and connection.'); }
  };
  v.querySelector('#dl').onclick = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(read(), null, 2)], { type: 'application/json' })); a.download = 'theme.json'; a.click(); URL.revokeObjectURL(a.href);
    msg('Downloaded. Replace web/public/tools/brand.json with it, then run node web/public/tools/gen-public.mjs.', true);
  };
  v.querySelector('#rs').onclick = async () => { if (confirm('Reset the theme to the default?')) { await resetTheme(); ThemeTab(v, isCurrent); } };
  preview();
}
