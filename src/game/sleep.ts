/**
 * Dad's sleep. Noise makes it lighter, quiet makes it deeper, and while he snores he hears almost nothing.
 * When it gets too light he opens one eye: whoever moves then, loses.
 */
import type { Stuff } from './place';

export type Depth = 'drevo' | 'normal' | 'oko' | 'spunty';
export const DEPTHS: Record<Depth, { name: string; line: string; k: number }> = {
  drevo: { name: 'Jako dřevo', line: 'Jen tak něco ho nevzbudí. Pro začátek.', k: 0.55 },
  normal: { name: 'Tvrdě', line: 'Tak akorát.', k: 1 },
  oko: { name: 'Na půl oka', line: 'Slyší trávu růst. Pro zkušené.', k: 1.4 },
  spunty: { name: 'Má špunty', line: 'Nic ho nevzbudí.', k: 0 },
};

/** Noise of a slap that lands on something. */
export const LOUD: Record<Stuff, number> = { air: 5.5, wall: 13, tile: 14, wood: 14, metal: 24, glass: 17, china: 18, soft: 6, paper: 6, plant: 8, water: 8, skin: 40 };

export const PEEK_AT = 70;
export const GRACE = 0.55;
export const WATCH = 2.1;
/** usual share of the breath that is a snore */
export const SNORE = 0.46;

export type SleepState = 'sleep' | 'peek' | 'awake';

export class Sleep {
  /** 0 … 100, what the face in the corner shows */
  level = 0;
  /** never gets below this: every bite and every opened eye leaves a trace */
  floor = 0;
  peak = 0;
  state: SleepState = 'sleep';
  peeks = 0;
  /** seconds into the open eye */
  eye = 0;
  /** position in the breath, 0 … 1; the first part is the snore */
  phase = 0;
  /** seconds of one breath in and out */
  period = 4.8;
  private quiet = 9;

  constructor(
    public depth: Depth = 'normal',
    /** how sensitive he is on this night */
    public ear = 1,
    /** share of the breath that is a snore */
    public share = SNORE,
  ) {}

  /** Too light a sleep has no snore to hide in. */
  get snoring(): boolean {
    return this.state === 'sleep' && this.level < 52 && this.phase < this.share;
  }

  /** 0 … 1 loudness of the snore, rises and falls within its part of the breath */
  get snore(): number {
    return this.snoring ? Math.max(0, Math.sin((this.phase / this.share) * Math.PI)) ** 0.6 : 0;
  }

  /** 0 … 1 lungs: full at the end of the snore, empty at the end of the whistle */
  get breath(): number {
    const { phase: p, share: s } = this;
    return p < s ? 0.5 - 0.5 * Math.cos((p / s) * Math.PI) : 0.5 + 0.5 * Math.cos(((p - s) / (1 - s)) * Math.PI);
  }

  /** How much of a noise gets through right now. */
  cover(touch = false): number {
    if (!this.snoring) return 1;
    return touch ? 0.5 : 0.12;
  }

  /** Something made a noise; returns how much of it he heard. */
  hear(amount: number, extra = 1, touch = false): number {
    if (this.state !== 'sleep' || amount <= 0) return 0;
    const a = amount * DEPTHS[this.depth].k * this.ear * this.cover(touch) * extra;
    if (a <= 0) return 0;
    this.level = Math.min(100, this.level + a);
    this.peak = Math.max(this.peak, this.level);
    if (a > 0.4) this.quiet = 0;
    return a;
  }

  /** `restless` = something keeps him from sinking deeper */
  step(dt: number): 'peek' | 'phew' | 'awake' | null {
    if (this.state === 'awake') return null;
    if (this.state === 'peek') {
      this.eye += dt;
      if (this.eye < GRACE + WATCH) return null;
      this.state = 'sleep';
      this.level = Math.max(this.floor, 34);
      this.quiet = 0;
      this.phase = 0.99;
      return 'phew';
    }
    this.phase = (this.phase + dt / this.period) % 1;
    this.quiet += dt;
    if (this.quiet > 0.7) this.level = Math.max(this.floor, this.level - dt * (this.level > 45 ? 6 : 8.5));
    if (this.level >= 100) {
      this.state = 'awake';
      return 'awake';
    }
    if (this.level >= PEEK_AT) {
      this.state = 'peek';
      this.eye = 0;
      this.peeks++;
      this.floor = Math.min(48, this.floor + 9);
      return 'peek';
    }
    return null;
  }

  /** Is he looking around right now? */
  get watching(): boolean {
    return this.state === 'peek' && this.eye > GRACE;
  }

  caught(): void {
    this.state = 'awake';
    this.level = this.peak = 100;
  }

  bitten(): void {
    this.floor = Math.min(48, this.floor + 3);
  }
}
