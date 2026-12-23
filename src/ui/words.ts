/** Words printed over the picture: slaps, crashes, snoring and what dad mumbles. Each letter stands on its own. */
import { h } from '../kit/dom';

export type WordKind = 'hit' | 'air' | 'miss' | 'crash' | 'snore' | 'hush' | 'buzz' | 'big' | 'good' | 'rush';

export interface WordOptions {
  kind: WordKind;
  /** share of the page from its top left corner */
  x: number;
  y: number;
  /** size against the usual one */
  size?: number;
  /** degrees */
  tilt?: number;
  ms?: number;
  /** star behind the word */
  burst?: boolean;
  /** small line under the word */
  sub?: string;
}

const MS: Record<WordKind, number> = { hit: 620, air: 620, miss: 480, crash: 900, snore: 2000, hush: 1500, buzz: 800, big: 1500, good: 1200, rush: 2600 };
const R = (a: number, b: number): number => a + Math.random() * (b - a);

/** Ragged star, corners as percentages. */
function star(n: number, inner: number): string {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const r = i % 2 ? inner * R(0.9, 1.08) : R(0.84, 1);
    pts.push(`${(50 + Math.sin(a) * 50 * r).toFixed(1)}% ${(50 - Math.cos(a) * 50 * r).toFixed(1)}%`);
  }
  return `polygon(${pts.join(',')})`;
}
const STARS = [star(11, 0.62), star(13, 0.66), star(9, 0.58)];

export class Words {
  readonly el = h('div', { class: 'words', 'aria-hidden': 'true' });
  /** calm mode: words stay, they only stop jumping */
  calm = false;

  say(text: string, o: WordOptions): HTMLElement {
    const letters = [...text];
    const n = letters.length;
    const rise = o.kind === 'snore' ? 1 : 0;
    const row = (cls: string) =>
      h('span', { class: cls }, ...letters.map((c, i) => {
        const u = n > 1 ? i / (n - 1) - 0.5 : 0;
        // first letters are bigger in a slap, last ones in a snore
        const s = rise ? 0.7 + 0.55 * (i / n) : 1.14 - 0.24 * Math.abs(u + 0.18);
        const y = rise ? -0.42 * (i / n) * n * 0.16 : -0.16 * (1 - 4 * u * u);
        return h('i', { style: `--ls:${s.toFixed(3)};--ly:${y.toFixed(3)}em;--lr:${(u * 13 + ((i * 7) % 5) - 2).toFixed(1)}deg;--i:${i}` }, c === ' ' ? '\u00a0' : c);
      }));
    const w = h('div', { class: `word word--${o.kind}${o.burst ? ' has-burst' : ''}` });
    const inner = h('div', { class: 'word__in' });
    if (o.burst) {
      const shape = STARS[Math.floor(Math.random() * STARS.length)]!;
      inner.append(h('span', { class: 'word__star', style: `clip-path:${shape}` }), h('span', { class: 'word__star word__star--in', style: `clip-path:${shape}` }));
    }
    inner.append(row('word__ink'), row('word__fill'));
    if (o.sub) inner.append(h('span', { class: 'word__sub' }, o.sub));
    w.append(inner);
    // keep it inside the page
    const x = Math.min(0.9, Math.max(0.1, o.x));
    const y = Math.min(0.92, Math.max(0.09, o.y));
    const ms = o.ms ?? MS[o.kind];
    w.style.cssText = `left:${(x * 100).toFixed(2)}%;top:${(y * 100).toFixed(2)}%;--size:${o.size ?? 1};--tilt:${(o.tilt ?? R(-11, 11)).toFixed(1)}deg;--ms:${ms}ms`;
    this.el.append(w);
    // a wide word near the edge would run out of the page
    const half = (w.offsetWidth / 2 + 8) / Math.max(1, this.el.offsetWidth);
    if (half < 0.5) w.style.left = `${(Math.min(1 - half, Math.max(half, x)) * 100).toFixed(2)}%`;
    while (this.el.childElementCount > 14) this.el.firstElementChild!.remove();
    setTimeout(() => w.remove(), ms);
    return w;
  }

  /** Points flying up from a place. */
  points(text: string, x: number, y: number, cls = ''): void {
    const p = h('div', { class: `pts ${cls}`, style: `left:${(x * 100).toFixed(2)}%;top:${(y * 100).toFixed(2)}%` }, text);
    this.el.append(p);
    setTimeout(() => p.remove(), 850);
  }

  /** A balloon over somebody's head; `side` = which way the tail leans. */
  speak(text: string, x: number, y: number, o: { ms?: number; loud?: boolean; below?: boolean } = {}): HTMLElement {
    for (const b of this.el.querySelectorAll('.balloon')) b.remove();
    const b = h('div', { class: `balloon${o.loud ? ' balloon--loud' : ''}${o.below ? ' balloon--below' : ''}` }, h('span', null, text), h('i'));
    this.el.append(b);
    const w = Math.max(1, this.el.offsetWidth);
    const half = (b.offsetWidth / 2 + 10) / w;
    const at = Math.min(1 - half, Math.max(half, x));
    b.style.left = `${(at * 100).toFixed(2)}%`;
    b.style.top = `${(y * 100).toFixed(2)}%`;
    b.style.setProperty('--tail', `${(((x - at) * w) / Math.max(1, b.offsetWidth)) * 100}%`);
    const ms = o.ms ?? 2200;
    b.style.setProperty('--ms', `${ms}ms`);
    setTimeout(() => b.remove(), ms);
    return b;
  }

  clear(): void {
    this.el.replaceChildren();
  }
}
