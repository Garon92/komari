// node lab/obrazky.mjs [which…]   – prints the pictures of lab/obrazky.html into src/ui/obrazky (needs the dev server)
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const url = process.env.LAB ?? 'http://localhost:4793/komari/lab/obrazky.html';
const all = [...['kuchyn', 'obyvak', 'koupelna', 'loznice', 'zahrada', 'tabor'].map((r) => `pokoj-${r}`), ...[1, 2, 3, 4].flatMap((n) => [`zacatek-${n}`, `konec-${n}`])];
const want = process.argv.slice(2);
const b = process.env.WS ? await chromium.connect(readFileSync(process.env.WS, 'utf8').trim()) : await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport: { width: 900, height: 700 } });
const p = await ctx.newPage();
p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log(m.text()));
p.on('pageerror', (e) => console.log(String(e)));
const dir = mkdtempSync(join(tmpdir(), 'komari-obrazky-'));
mkdirSync('src/ui/obrazky', { recursive: true });
for (const id of all.filter((x) => !want.length || want.some((w) => x.startsWith(w)))) {
  await p.goto(`${url}?co=${id}&w=${id.startsWith('pokoj') ? 640 : 560}&h=${id.startsWith('pokoj') ? 480 : 420}&r=2.5`);
  await p.waitForFunction(() => document.title === 'ready', null, { timeout: 60000 });
  const data = await p.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
  const png = join(dir, `${id}.png`);
  writeFileSync(png, Buffer.from(data.split(',')[1], 'base64'));
  execFileSync('cwebp', ['-quiet', '-q', '74', '-m', '6', '-sharp_yuv', '-resize', '800', '600', png, '-o', `src/ui/obrazky/${id}.webp`]);
}
await ctx.close();
await b.close();
rmSync(dir, { recursive: true });
