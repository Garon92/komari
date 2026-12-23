/** Turning the page: ink dots grow over the picture and shrink again from the next one. */
import { h } from '../kit/dom';
import { prefersReducedMotion } from '../kit/settings';

const CELL = 30;

export class Veil {
  readonly el = h('div', { class: 'veil', 'aria-hidden': 'true' });
  private canvas = h('canvas');
  private say = h('p', { class: 'cap veil__say' });
  private run = 0;
  /** 0 = nothing, 1 = all ink */
  private at = 0;

  constructor() {
    this.el.append(this.canvas, this.say);
  }

  get covered(): boolean {
    return this.at > 0;
  }

  /** Dots grow until the page is black; `text` = what the narrator says meanwhile. */
  async cover(text = '', ms = 300): Promise<void> {
    this.say.textContent = text;
    this.say.classList.toggle('is-on', !!text);
    this.el.classList.add('is-on');
    await this.play(1, ms, false);
    // let the browser show it before anybody starts building a room
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }

  async open(ms = 360): Promise<void> {
    this.say.classList.remove('is-on');
    if (await this.play(0, ms, true)) this.el.classList.remove('is-on');
  }

  /** Black at once, for the very first picture. */
  shut(): void {
    this.el.classList.add('is-on');
    this.at = 1;
    this.draw(1, false);
  }

  private play(to: number, ms: number, back: boolean): Promise<boolean> {
    const job = ++this.run;
    const from = this.at;
    if (prefersReducedMotion() || from === to) ms = from === to ? 0 : 120;
    return new Promise((done) => {
      let t0 = 0;
      const step = (now: number) => {
        if (job !== this.run) return done(false);
        t0 ||= now;
        const k = ms ? Math.min(1, (now - t0) / ms) : 1;
        this.at = from + (to - from) * k;
        this.draw(this.at, back);
        if (k < 1) requestAnimationFrame(step);
        else done(true);
      };
      step(performance.now());
    });
  }

  private draw(k: number, back: boolean): void {
    const c = this.canvas;
    const w = innerWidth;
    const hgt = innerHeight;
    const q = Math.min(1.5, devicePixelRatio || 1);
    if (c.width !== Math.round(w * q) || c.height !== Math.round(hgt * q)) {
      c.width = Math.round(w * q);
      c.height = Math.round(hgt * q);
    }
    const g = c.getContext('2d')!;
    g.setTransform(q, 0, 0, q, 0, 0);
    g.clearRect(0, 0, w, hgt);
    g.fillStyle = '#160f2a';
    if (k >= 1) return g.fillRect(0, 0, w, hgt);
    if (k <= 0) return;
    if (prefersReducedMotion()) {
      g.globalAlpha = k;
      g.fillRect(0, 0, w, hgt);
      g.globalAlpha = 1;
      return;
    }
    const spread = 0.7;
    const most = CELL * 0.76;
    g.beginPath();
    for (let j = -1; j * CELL * 0.5 < hgt + CELL; j++) {
      const y = j * CELL * 0.5;
      for (let i = -1; i * CELL < w + CELL; i++) {
        const x = i * CELL + (j & 1 ? CELL / 2 : 0);
        // from the top left corner to the bottom right one, both ways
        const d = (x / w + (y / hgt) * 0.6) / 1.6;
        const u = Math.max(0, Math.min(1, ((back ? 1 - k : k) * (1 + spread) - d) / spread));
        const r = most * (back ? 1 - u : u);
        if (r < 0.6) continue;
        g.moveTo(x + r, y);
        g.arc(x, y, r, 0, 6.2832);
      }
    }
    g.fill();
  }
}
