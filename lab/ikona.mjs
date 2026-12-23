// node lab/ikona.mjs   – prints the icon of the app into public/ (needs the dev server and ImageMagick)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const url = process.env.LAB ?? 'http://localhost:4793/komari/lab/obrazky.html';
const b = process.env.WS ? await chromium.connect(readFileSync(process.env.WS, 'utf8').trim()) : await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport: { width: 600, height: 600 } });
const p = await ctx.newPage();
const dir = mkdtempSync(join(tmpdir(), 'komari-ikona-'));
for (const id of ['ikona', 'ikona-maska']) {
  // drawn at half the size: thick lines and big dots survive being small
  await p.goto(`${url}?co=${id}&w=256&h=256&r=4`);
  await p.waitForFunction(() => document.title === 'ready', null, { timeout: 60000 });
  writeFileSync(join(dir, `${id}.png`), Buffer.from((await p.evaluate(() => document.querySelector('canvas').toDataURL('image/png'))).split(',')[1], 'base64'));
}
await ctx.close();
await b.close();
const save = (from, size, to, round) =>
  execFileSync('magick', [
    join(dir, `${from}.png`),
    ...(round ? ['(', '-size', '1024x1024', 'xc:none', '-fill', 'white', '-draw', 'roundrectangle 0,0 1023,1023 232,232', ')', '-compose', 'DstIn', '-composite'] : []),
    '-filter', 'Lanczos', '-resize', `${size}x${size}`, '+dither', '-colors', '200', '-strip', '-define', 'png:compression-level=9', '-define', 'png:compression-filter=5', `public/${to}`,
  ]);
save('ikona', 192, 'pwa-192.png', true);
save('ikona', 512, 'pwa-512.png', true);
save('ikona-maska', 512, 'pwa-maskable-512.png');
save('ikona', 180, 'apple-touch-icon.png');
rmSync(dir, { recursive: true });
