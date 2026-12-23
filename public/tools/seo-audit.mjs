// Local SEO / GEO / AEO checks on the generated pages. Run: node web/public/tools/seo-audit.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const PUB = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = [...readdirSync(PUB).filter((f) => f.endsWith('.html')), ...readdirSync(join(PUB, 'guides')).map((f) => 'guides/' + f)];
const strip = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
let bad = 0;
const row = (f, ok, msg) => { if (!ok) { bad++; console.log(`  ✗ ${f}: ${msg}`); } };
for (const f of files) {
  const s = readFileSync(join(PUB, f), 'utf8');
  const title = (s.match(/<title>(.*?)<\/title>/) || [])[1] || '';
  const desc = (s.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  const h1 = (s.match(/<h1[\s>]/g) || []).length;
  const ld = [...s.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => { try { return JSON.parse(m[1])['@type']; } catch { return 'INVALID'; } });
  const words = strip((s.match(/<main>([\s\S]*?)<\/main>/) || [, ''])[1]).split(' ').filter(Boolean).length;
  const noAlt = (s.match(/<img(?![^>]*\balt=)[^>]*>/g) || []).length;
  console.log(`${f}\n  title ${title.length} | desc ${desc.length} | h1 ${h1} | words ${words} | ld ${ld.join(',')}`);
  row(f, title.length >= 30 && title.length <= 60, `title is ${title.length} chars (aim 30-60)`);
  row(f, desc.length >= 120 && desc.length <= 160, `description is ${desc.length} chars (aim 120-160)`);
  row(f, h1 === 1, `${h1} h1 tags (need exactly 1)`);
  row(f, /rel="canonical"/.test(s) && /og:image/.test(s) && /twitter:card/.test(s), 'missing canonical/og/twitter');
  row(f, noAlt === 0, `${noAlt} images without alt`);
  row(f, !ld.includes('INVALID'), 'invalid JSON-LD');
}
console.log(bad ? `\n${bad} issue(s)` : '\nAll checks pass');
process.exitCode = bad ? 1 : 0;
