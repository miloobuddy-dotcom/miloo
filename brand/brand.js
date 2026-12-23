// Renders the brand guide from theme.json (edit it in the admin "Theme & Mascot" tab).
(async () => {
  const root = document.getElementById('brand');
  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let t;
  try { t = await (await fetch('theme.json', { cache: 'no-cache' })).json(); }
  catch { root.innerHTML = '<p class="sub">Could not load the brand guide.</p>'; return; }
  document.getElementById('b-name').textContent = t.name + ' brand guide';
  document.getElementById('b-tag').textContent = t.tagline;
  const ink = (h) => { const n = parseInt(h.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#3b2a26' : '#fff'; };
  const sw = (c) => `<div class="sw"><div class="sw-top" style="background:${c.light};color:${ink(c.light)}">${esc(c.name)}<small>${esc(c.light)}</small></div>
<div class="sw-top" style="background:${c.dark};color:${ink(c.dark)}"><small>Dark ${esc(c.dark)}</small></div><p>${esc(c.use)}</p></div>`;
  const f = t.fonts, s = t.shape, m = t.mascot;
  const list = (a) => `<ul>${(a || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  root.innerHTML = `
<h3>Colors</h3><div class="swatches">${t.colors.map(sw).join('')}</div>
<h3>Type</h3><div class="card2"><p style="font:${f.headingWeight} 2rem '${esc(f.heading)}',${esc(f.fallback)};margin:0">${esc(f.heading)} for headings</p>
<p style="font:400 ${f.baseSize}px '${esc(f.body)}',${esc(f.fallback)}">Body text in ${esc(f.body)}, ${f.baseSize}px, with a ${f.scale} step between sizes. Fallback: ${esc(f.fallback)}.</p></div>
<h3>Shape and style</h3><div class="card2"><div class="shape"><span style="border-radius:${s.radius}px">Card ${s.radius}px</span><span style="border-radius:${s.buttonRadius}px;background:${t.colors.find((c) => c.key === 'orange').light};color:#fff">Button</span></div>
<p>${esc(t.product.style)}</p>${list(t.product.principles)}<p><b>Motion:</b> ${esc(t.product.motion)}</p></div>
<h3>The mascot: ${esc(m.name)}</h3><div class="card2"><p><b>${esc(m.role)}.</b> ${esc(m.personality)}</p>
<div class="mood-grid">${m.moods.map((x) => `<figure><img src="assets/miloo/miloo_${esc(x.id)}.webp" width="120" height="120" loading="lazy" alt="${esc(x.id)}"><figcaption><b>${esc(x.id)}</b><br>${esc(x.when)}</figcaption></figure>`).join('')}</div>
<h4>Rules</h4>${list(m.rules)}</div>
<h3>Voice</h3><div class="card2"><p>${esc(t.voice.tone)}</p><div class="two"><div><h4>Do</h4>${list(t.voice.dos)}</div><div><h4>Don't</h4>${list(t.voice.donts)}</div></div></div>`;
})();
