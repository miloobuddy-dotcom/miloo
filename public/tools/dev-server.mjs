// Local preview: serves web/public and runs the support-form endpoint the same way Vercel does.
// Run from web/public:  node --env-file=../functions/.env tools/dev-server.mjs
// Then open http://127.0.0.1:8080 (the port can be changed with PORT=...).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 8080);
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.apk': 'application/vnd.android.package-archive' };
const { handle } = await import(pathToFileURL(join(ROOT, 'api', 'feedback.js')).href);

if (!process.env.RESEND_API_KEY) console.warn('! RESEND_API_KEY is not set: reports will show an error instead of sending.');

createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  if (url.pathname === '/api/feedback') {
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks);
    const request = new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : body });
    const out = await handle(request, process.env);
    res.writeHead(out.status, Object.fromEntries(out.headers));
    return res.end(Buffer.from(await out.arrayBuffer()));
  }
  // Static files: keep tools/ and api/ private, and never serve dotfiles.
  let p = normalize(decodeURIComponent(url.pathname)).replace(/^[/\\]+/, '');
  if (p === '' || p.endsWith('/')) p += 'index.html';
  if (p.split(/[/\\]/).some((seg) => seg.startsWith('.') || seg === 'tools' || seg === 'api')) { res.writeHead(404); return res.end('Not found'); }
  const file = join(ROOT, p);
  try {
    const s = await stat(file); if (!s.isFile()) throw new Error('not a file');
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(await readFile(file));
  } catch { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); }
}).listen(PORT, '127.0.0.1', () => console.log(`Miloo site on http://127.0.0.1:${PORT}`));
