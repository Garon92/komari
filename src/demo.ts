/** Somebody plays behind the cover: calm, not too good, and he lets the reader slap as well. */
import type { Rng } from './core/rng';
import type { Bug } from './game/night';
import type { Play } from './play';
import type { Theatre } from './scene/theatre';

/** which hand it is */
const BY = 1;

export class Demo {
  private at: [number, number] = [0.3, -0.2];
  private aim: Bug | null = null;
  private t = 0;
  private wait = 1.2;

  constructor(private th: Theatre, private play: Play, private rng: Rng) {}

  /** Page coordinates −1 … 1. */
  private seen(b: Bug): [number, number] {
    const [x, y] = this.th.onPage(b.p);
    return [x * 2 - 1, 1 - y * 2];
  }

  step(dt: number): void {
    const { night } = this.play;
    this.wait -= dt;
    if (!this.aim) {
      if (this.wait > 0) return;
      const list = night.bugs.filter((b) => ['fly', 'sit', 'stalk', 'suck'].includes(b.state) && !b.kind.tame && Math.abs(this.seen(b)[0]) < 0.9 && Math.abs(this.seen(b)[1]) < 0.86);
      if (!list.length) return;
      // whoever annoys dad goes first
      this.aim = list.find((b) => b.state === 'suck') ?? this.rng.pick(list);
      this.t = 0;
    }
    const b = this.aim;
    if (b.state === 'down' || b.state === 'leave' || this.t > 4) {
      this.aim = null;
      this.wait = this.rng.range(0.5, 1.4);
      return;
    }
    this.t += dt;
    const to = this.seen(b);
    const k = 1 - Math.exp(-dt * (2.4 + this.t * 3));
    this.at[0] += (to[0] - this.at[0]) * k;
    this.at[1] += (to[1] - this.at[1]) * k;
    this.play.hover(BY, this.at[0], this.at[1], 'keys');
    if (this.t < 0.75 || Math.hypot(to[0] - this.at[0], to[1] - this.at[1]) > 0.075) return;
    if (b.state === 'suck') this.play.wave(BY, this.at[0], this.at[1], 'keys');
    else this.play.slap(BY, this.at[0], this.at[1], 'keys');
    this.aim = null;
    this.wait = this.rng.range(1.1, 2.6);
  }
}
