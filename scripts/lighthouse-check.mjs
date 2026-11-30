// Lighthouse budget for CI: runs a mobile audit against the running preview and fails below the thresholds.
// Usage: node scripts/lighthouse-check.mjs [url]   (start `npm run preview` first)
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const url = process.argv[2] ?? 'http://localhost:4173/';
const BUDGET = { performance: 85, accessibility: 95, 'best-practices': 95 };
const out = 'lighthouse-report.json';
execFileSync(
  'npx',
  ['-y', 'lighthouse@13.6.0', url, '--quiet', '--form-factor=mobile', '--only-categories=performance,accessibility,best-practices', '--chrome-flags=--headless=new --no-sandbox', '--output=json', `--output-path=${out}`],
  { stdio: 'inherit', env: { ...process.env, CHROME_PATH: process.env.CHROME_PATH ?? chromium.executablePath() } },
);
const report = JSON.parse(readFileSync(out, 'utf8'));
let failed = false;
for (const [key, min] of Object.entries(BUDGET)) {
  const score = Math.round((report.categories[key]?.score ?? 0) * 100);
  const ok = score >= min;
  failed ||= !ok;
  console.log(`${ok ? '✓' : '✗'} ${key}: ${score} (budget ${min})`);
}
for (const a of ['first-contentful-paint', 'largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift']) console.log(`  ${a}: ${report.audits[a]?.displayValue}`);
process.exit(failed ? 1 : 0);
