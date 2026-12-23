/**
 * What is a slap and what is only waving. A mouse slaps at once and waves by shaking; a finger slaps by a tap and
 * waves by a swipe. Times in milliseconds, places in CSS pixels.
 */
interface Finger {
  x0: number;
  y0: number;
  t0: number;
  x: number;
  y: number;
  state: 'waits' | 'slapped' | 'waves';
  last: number;
}

/** a finger that has moved this far is waving */
const FAR = 13;
/** a finger that has not moved for this long is slapping */
const PATIENCE = 85;
const EVERY = 45;
/** shaking the mouse: way between two turns, how many turns, within what time */
const TURN = 24;
const TURNS = 2;
const WITHIN = 620;

export class Gestures {
  onSlap: (id: number, x: number, y: number) => void = () => {};
  onWave: (id: number, x: number, y: number) => void = () => {};
  /** Is there somebody under the finger who is surely meant to be slapped? Then there is nothing to wait for. */
  sure: (x: number, y: number) => boolean = () => false;
  private fingers = new Map<number, Finger>();
  private ax = 0;
  private ay = 0;
  private dx = 0;
  private dy = 0;
  private turns: number[] = [];

  down(id: number, x: number, y: number, t: number, touch: boolean): void {
    if (!touch) return this.onSlap(id, x, y);
    const f: Finger = { x0: x, y0: y, t0: t, x, y, state: 'waits', last: -1e9 };
    this.fingers.set(id, f);
    if (this.sure(x, y)) {
      f.state = 'slapped';
      this.onSlap(id, x, y);
    }
  }

  move(id: number, x: number, y: number, t: number, touch: boolean): void {
    if (!touch) return this.shake(id, x, y, t);
    const f = this.fingers.get(id);
    if (!f) return;
    f.x = x;
    f.y = y;
    if (f.state === 'waits' && Math.hypot(x - f.x0, y - f.y0) > FAR) f.state = 'waves';
    // a slap that turns into a swipe can still wave afterwards
    else if (f.state === 'slapped' && Math.hypot(x - f.x0, y - f.y0) > FAR * 3.5) f.state = 'waves';
    if (f.state === 'waves' && t - f.last > EVERY) {
      f.last = t;
      this.onWave(id, x, y);
    }
  }

  up(id: number): void {
    const f = this.fingers.get(id);
    if (!f) return;
    this.fingers.delete(id);
    if (f.state === 'waits') this.onSlap(id, f.x0, f.y0);
  }

  cancel(id?: number): void {
    if (id === undefined) this.fingers.clear();
    else this.fingers.delete(id);
  }

  tick(t: number): void {
    for (const [id, f] of this.fingers)
      if (f.state === 'waits' && t - f.t0 > PATIENCE) {
        f.state = 'slapped';
        this.onSlap(id, f.x0, f.y0);
      }
  }

  private shake(id: number, x: number, y: number, t: number): void {
    const mx = x - this.ax;
    const my = y - this.ay;
    const way = Math.hypot(mx, my);
    const was = Math.hypot(this.dx, this.dy);
    if (was < 1) {
      this.dx = mx;
      this.dy = my;
      if (way < 1) return;
    }
    // still going the same way: push the turning point along
    if (mx * this.dx + my * this.dy >= 0) {
      this.dx += mx;
      this.dy += my;
      this.ax = x;
      this.ay = y;
      return;
    }
    if (was >= TURN && way > 5) {
      this.turns.push(t);
      this.turns = this.turns.filter((k) => t - k < WITHIN);
      if (this.turns.length >= TURNS) this.onWave(id, x, y);
    } else if (way <= 5) return;
    this.dx = mx;
    this.dy = my;
    this.ax = x;
    this.ay = y;
  }
}
