// Local stand-in for GitHub Pages: serves dist/ under VITE_BASE (default /Fruit-Atlas/) and falls back to 404.html.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const PREFIX = process.env.VITE_BASE ?? '/Fruit-Atlas/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const port = Number(process.argv[2] ?? 4321);
createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  if (url.pathname === PREFIX.slice(0, -1)) { res.writeHead(301, { location: PREFIX }).end(); return; }
  if (!url.pathname.startsWith(PREFIX)) { res.writeHead(404).end(); return; }
  let rel = normalize(url.pathname.slice(PREFIX.length)).replace(/^(\.\.[/\\])+/, '');
  if (!rel || rel.endsWith('/')) rel += 'index.html';
  try {
    const body = await readFile(join('dist', rel));
    res.writeHead(200, { 'content-type': TYPES[extname(rel)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/html' }).end(await readFile('dist/404.html'));
  }
}).listen(port, () => console.log(`pages preview on http://localhost:${port}${PREFIX}`));
