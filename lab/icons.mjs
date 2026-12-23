// node lab/icons.mjs   – photographs lab/icons.html (needs the dev server), writes src/ui/icons.webp and src/ui/karty.webp
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const url = process.env.LAB ?? 'http://localhost:4793/komari/lab/icons.html';
const b = process.env.WS ? await chromium.connect(readFileSync(process.env.WS, 'utf8').trim()) : await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext();
const p = await ctx.newPage();
p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log(m.text()));
p.on('pageerror', (e) => console.log(String(e)));
const dir = mkdtempSync(join(tmpdir(), 'komari-icons-'));
for (const [set, cell, quality] of [['icons', 160, 84], ['karty', 300, 80]]) {
  await p.goto(`${url}?cell=${cell}&set=${set}`);
  await p.waitForFunction(() => document.title === 'ready', null, { timeout: 120000 });
  const data = await p.evaluate(() => document.querySelector('#sheet').toDataURL('image/png'));
  const png = join(dir, `${set}.png`);
  writeFileSync(png, Buffer.from(data.split(',')[1], 'base64'));
  execFileSync('cwebp', ['-quiet', '-q', String(quality), '-alpha_q', '92', '-m', '6', png, '-o', `src/ui/${set}.webp`]);
  if (process.env.KEEP) writeFileSync(`${process.env.KEEP}-${set}.png`, readFileSync(png));
}
await ctx.close();
await b.close();
rmSync(dir, { recursive: true });
