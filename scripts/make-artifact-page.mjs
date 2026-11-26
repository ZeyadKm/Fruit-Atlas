// Turns the Vite "artifact" build into a claude.ai Artifact page:
// the host wraps the page in its own <html>/<head>, so we emit only body content,
// inline the stylesheet (fonts are already data: URIs), and keep JS chunks as supporting files.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'dist-artifact';
const html = readFileSync(join(dir, 'index.html'), 'utf8');
const css = readdirSync(join(dir, 'assets')).filter((f) => f.endsWith('.css'));
const styles = css.map((f) => readFileSync(join(dir, 'assets', f), 'utf8')).join('\n');
const entry = html.match(/<script type="module"[^>]*src="([^"]+)"/)?.[1];
const preloads = [...html.matchAll(/<link rel="modulepreload"[^>]*href="([^"]+)"/g)].map((m) => m[1]);
if (!entry) throw new Error('entry script not found');

const page = `<title>Fruits Atlas</title>
<meta name="description" content="Collect every fruit you eat. Discover the ones you haven't tried yet.">
<style>${styles.replace(/<\/style/gi, '<\\/style')}</style>
${preloads.map((p) => `<link rel="modulepreload" href="${p}">`).join('\n')}
<div id="root"></div>
<script type="module" src="${entry}"></script>
`;
writeFileSync(join(dir, 'fruits-atlas.html'), page);
const files = Object.fromEntries(readdirSync(join(dir, 'assets')).filter((f) => f.endsWith('.js')).map((f) => [`assets/${f}`, `${dir}/assets/${f}`]));
writeFileSync(join(dir, 'files.json'), JSON.stringify(files, null, 1));
console.log(`page ${(page.length / 1024).toFixed(0)} KB, ${Object.keys(files).length} script files`);
