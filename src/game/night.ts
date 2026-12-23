/**
 * One night: mosquitoes, slaps, noise and dad's sleep. Knows nothing about pictures and sound; what happened is
 * told by events. Coordinates are those of the room (see place.ts).
 */
import { clamp } from '../core/math';
import { Rng } from '../core/rng';
import { GIFT_ORDER, GIFTS, type Falling, type GiftId } from './gifts';
import { KINDS, type Kind, type KindId } from './kinds';
import { perch, rayTo, strike, stuffOf, view, type Hit, type P3, type Place, type Ray, type Spot, type Stuff } from './place';
import { LOUD, PEEK_AT, Sleep, type Depth } from './sleep';
import { SWATTERS, type Swatter } from './swatters';

export type V3 = [number, number, number];
export type Mode = 'dum' | 'rano' | 'minuta' | 'pohoda';
export type BugState = 'enter' | 'fly' | 'land' | 'sit' | 'stalk' | 'dive' | 'suck' | 'flee' | 'dizzy' | 'sing' | 'leave' | 'down';

export interface Bug {
  id: number;
  kind: Kind;
  p: V3;
  v: V3;
  /** where he is going */
  q: V3;
  state: BugState;
  t: number;
  /** what he sits on, or is about to */
  out: V3;
  stuff: Stuff;
  spot: Spot | null;
  /** seconds until he goes for dad */
  hunger: number;
  hp: number;
  helmet: boolean;
  /** 0 … 1 dad's blood in the belly */
  full: number;
  /** 1 = seen, 0 = gone (ninja, count) */
  seen: number;
  /** seconds the swatter has been hanging over him */
  eyed: number;
  seed: number;
  /** cannot be hit again for a moment */
  safe: number;
  special: number;
  stay: number;
  /** who sent him down, for the flight of the paper figure */
  push: number;
}

export type Ev =
  | { t: 'spawn'; bug: Bug }
  | { t: 'slap'; at: P3; out: P3; stuff: Stuff; thing: string | null; hits: number; air: boolean; by: number; loud: number; covered: boolean }
  | { t: 'hit'; bug: Bug; points: number; combo: number; air: boolean; how: 'slap' | 'zap' | 'frog' | 'lamp'; covered: boolean }
  | { t: 'clink'; bug: Bug }
  | { t: 'hurt'; bug: Bug }
  | { t: 'friend'; bug: Bug }
  | { t: 'dodge'; bug: Bug }
  | { t: 'shoo'; bugs: Bug[]; at: P3 }
  | { t: 'knock'; thing: string; push: number; word: string; at: P3 }
  | { t: 'noise'; from: P3; loud: number; heard: number }
  | { t: 'land'; bug: Bug }
  | { t: 'suck'; bug: Bug }
  | { t: 'bite'; bug: Bug }
  | { t: 'dad' }
  | { t: 'sing'; bug: Bug; on: boolean }
  | { t: 'stir' }
  | { t: 'peek' }
  | { t: 'phew' }
  | { t: 'wake'; why: 'noise' | 'caught' }
  | { t: 'drop'; gift: Falling }
  | { t: 'take'; gift: GiftId; at: P3 }
  | { t: 'gone'; gift: GiftId }
  | { t: 'wasted'; gift: Falling }
  | { t: 'rush'; on: boolean }
  | { t: 'wave'; n: number; of: number }
  | { t: 'combo'; n: number }
  | { t: 'broken' }
  | { t: 'multi'; n: number; at: P3 }
  | { t: 'boss'; bug: Bug }
  | { t: 'end'; won: boolean };

export interface Plan {
  mode: Mode;
  depth: Depth;
  /** how lightly he sleeps on this night */
  ear?: number;
  /** share of the breath he snores */
  snore?: number;
  /** groups of mosquitoes */
  waves: KindId[][];
  /** the next group comes when only this many are left */
  keep?: number;
  /** how many may go for dad at once */
  bold?: number;
  /** how long they can do without dad, 1 = as given by their kind */
  patience?: number;
  speed?: number;
  /** special moment of the room: seconds between two and how long it lasts */
  rush?: { every: number; lasts: number; cover: number; gust?: boolean };
  swatter?: Swatter;
  /** fingers are thicker than a cursor */
  reach?: number;
  /** things hidden in golden mosquitoes, in this order; then at random */
  gifts?: GiftId[];
  seed?: number;
  /** seconds, for the minute game */
  time?: number;
}

export interface Score {
  points: number;
  hits: number;
  slaps: number;
  misses: number;
  bites: number;
  best: number;
  multi: number;
  air: number;
  covered: number;
  shoos: number;
  fled: number;
  friends: number;
  hurtFriends: number;
  gifts: GiftId[];
  kinds: Partial<Record<KindId, number>>;
  knocks: string[];
  late: number;
  /** blows that hit something, by hand */
  hands: Record<number, number>;
}

/** What a noise was: a bite, singing … or `:` and what was hit, `#` and the thing that fell. */
export type Cause = 'stipnuti' | 'zpev' | 'trubka' | 'tata' | 'helma' | 'oko' | `:${Stuff}` | `#${string}`;

const near = (a: ArrayLike<number>, b: ArrayLike<number>): number => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
/** Distance of a point from a ray, measured as it looks: things nearer to the eye are bigger. */
function off(r: Ray, p: ArrayLike<number>, depth: number): { d: number; t: number } {
  const x = p[0]! - r.from[0];
  const y = p[1]! - r.from[1];
  const z = p[2]! - r.from[2];
  const t = x * r.dir[0] + y * r.dir[1] + z * r.dir[2];
  const d = Math.sqrt(Math.max(0, x * x + y * y + z * z - t * t));
  return { d: (d * depth) / Math.max(1, t), t };
}

export class Night {
  readonly rng: Rng;
  readonly sleep: Sleep;
  readonly score: Score = { points: 0, hits: 0, slaps: 0, misses: 0, bites: 0, best: 0, multi: 0, air: 0, covered: 0, shoos: 0, fled: 0, friends: 0, hurtFriends: 0, gifts: [], kinds: {}, knocks: [], late: 0, hands: {} };
  bugs: Bug[] = [];
  falling: Falling[] = [];
  /** running gifts and their seconds */
  active = new Map<GiftId, number>();
  /** things that are no longer in their place */
  gone = new Set<string>();
  time = 0;
  /** what is left of the clock in the minute game */
  left: number;
  combo = 0;
  private comboT = 0;
  over: null | 'won' | 'lost' = null;
  /** 0 … 1 special moment of the room */
  rush = 0;
  wind = 0;
  private rushT: number;
  private wave = -1;
  private waveT = 0;
  private ids = 0;
  private ev: Ev[] = [];
  private endT = -1;
  private rest = new Map<number, number>();
  private hands = new Map<number, Ray>();
  private stirred = false;
  private frogT = 0;
  private lampT = 0;
  tv = true;
  /** how much each cause has kept him from sleeping in the last seconds */
  private blame = new Map<Cause, number>();
  /** where the blue lamp hangs */
  readonly lampAt: V3;

  constructor(
    public place: Place,
    readonly plan: Plan,
  ) {
    this.rng = new Rng(plan.seed ?? (Math.random() * 2 ** 32) >>> 0);
    this.sleep = new Sleep(plan.depth, plan.ear ?? 1, plan.snore);
    this.rushT = (plan.rush?.every ?? 1e9) * 0.55;
    this.left = plan.time ?? Infinity;
    const { size } = place;
    this.lampAt = [size.tall ? 0.4 : -size.w * 0.16, size.top * (size.tall ? 0.62 : 0.72), 1.6];
  }

  get swatter(): Swatter {
    return this.plan.swatter ?? SWATTERS[0]!;
  }

  take(): Ev[] {
    const e = this.ev;
    this.ev = [];
    return e;
  }

  /** Another room in the middle of the night (Do rána) or another shape of the window. */
  move(place: Place): void {
    this.place = place;
    for (const b of this.bugs) {
      if (b.state === 'down') continue;
      this.keepIn(b, 1);
      if (b.state === 'sit' || b.state === 'land' || b.state === 'suck' || b.state === 'stalk' || b.state === 'dive') this.fly(b);
    }
  }

  // ---------------------------------------------------------------- clock

  step(dt: number): void {
    if (this.over && this.endT < 0) return this.after(dt);
    const slow = this.active.has('hodinky') ? 0.45 : 1;
    this.time += dt;
    for (const [k, v] of this.rest) this.rest.set(k, v - dt);
    for (const [k, v] of this.blame) this.blame.set(k, v * (1 - dt * 0.22));
    const s = this.sleep.step(dt);
    if (s === 'peek') this.ev.push({ t: 'peek' });
    if (s === 'phew') this.ev.push({ t: 'phew' });
    if (s === 'awake') this.wake('noise');
    if (this.sleep.level > 38 && !this.stirred) {
      this.stirred = true;
      this.ev.push({ t: 'stir' });
    } else if (this.sleep.level < 18) this.stirred = false;

    // everybody holds still while the eye is open
    if (this.sleep.state === 'peek') return;

    this.windAndRush(dt);
    for (const [g, t] of this.active) {
      if (t - dt <= 0) {
        this.active.delete(g);
        this.ev.push({ t: 'gone', gift: g });
      } else this.active.set(g, t - dt);
    }
    if (this.combo > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) this.lose();
    }
    this.helpers(dt);
    for (const b of this.bugs) this.think(b, dt * (b.state === 'down' ? 1 : slow));
    this.sweep();
    this.fall(dt);
    this.schedule(dt);
    if (this.plan.time && !this.over) {
      this.left -= dt;
      if (this.left <= 0) {
        this.left = 0;
        this.over = 'won';
        this.endT = 0.9;
      }
    }
    if (this.endT >= 0) {
      this.endT -= dt;
      if (this.endT < 0) this.ev.push({ t: 'end', won: this.over === 'won' });
    }
  }

  private windAndRush(dt: number): void {
    const r = this.plan.rush;
    if (!r) return;
    this.rushT -= dt;
    if (this.rush === 0 && this.rushT <= 0 && !this.over && (this.tv || this.place.id !== 'obyvak')) {
      this.rush = 1;
      this.rushT = r.lasts;
      this.wind = r.gust ? (this.rng.chance(0.5) ? 1 : -1) : 0;
      this.ev.push({ t: 'rush', on: true });
    } else if (this.rush === 1 && this.rushT <= 0) {
      this.rush = 0;
      this.wind = 0;
      this.rushT = r.every * this.rng.range(0.8, 1.2);
      this.ev.push({ t: 'rush', on: false });
    }
  }

  private wake(why: 'noise' | 'caught'): void {
    if (this.over) return;
    this.over = 'lost';
    this.endT = 1.6;
    if (why === 'caught') this.blame.set('oko', 1e6);
    this.sleep.caught();
    this.ev.push({ t: 'wake', why });
  }

  /** What woke him up most of all. */
  get culprit(): Cause | null {
    let best: Cause | null = null;
    let top = 0;
    for (const [k, v] of this.blame)
      if (v > top) {
        top = v;
        best = k;
      }
    return best;
  }

  /** It is morning: whoever still flies goes home. */
  win(): void {
    if (this.over) return;
    this.over = 'won';
    this.endT = 1.5;
    for (const b of this.bugs) if (b.state !== 'down' && b.state !== 'leave') this.leave(b);
  }

  private lose(): void {
    if (this.combo >= 5) this.ev.push({ t: 'broken' });
    this.combo = 0;
  }

  // ---------------------------------------------------------------- who comes

  get enemies(): number {
    let n = 0;
    for (const b of this.bugs) if (b.state !== 'down' && b.state !== 'leave' && b.kind.id !== 'svetluska') n++;
    return n;
  }

  /** Mosquitoes still to be dealt with, those that have not come yet included. */
  get remaining(): number {
    let n = this.enemies;
    for (let i = this.wave + 1; i < this.plan.waves.length; i++) n += this.plan.waves[i]!.filter((k) => k !== 'svetluska').length;
    return n;
  }

  /** Groups that have not come yet. */
  get coming(): number {
    return this.plan.waves.length - 1 - this.wave;
  }

  private schedule(dt: number): void {
    if (this.over) return;
    this.waveT += dt;
    const n = this.enemies;
    const last = this.wave >= this.plan.waves.length - 1;
    if (last) {
      if (n === 0 && !this.plan.time) {
        this.over = 'won';
        this.endT = 1.5;
        for (const b of this.bugs) if (b.kind.id === 'svetluska' && b.state !== 'down') this.score.friends++;
      }
      return;
    }
    if (n === 0 ? this.waveT > (this.wave < 0 ? 0.6 : 0.7) : n <= (this.plan.keep ?? 2) ? this.waveT > 2.4 : this.waveT > 13) {
      this.wave++;
      this.waveT = 0;
      const group = this.plan.waves[this.wave]!;
      this.ev.push({ t: 'wave', n: this.wave + 1, of: this.plan.waves.length });
      group.forEach((k, i) => this.spawn(k, i * 0.32));
    }
  }

  /** Endless games ask for more. */
  add(waves: KindId[][]): void {
    this.plan.waves.push(...waves);
  }

  spawn(id: KindId, wait = 0, from?: P3): Bug {
    const kind = KINDS[id];
    const d = from ?? this.rng.pick(this.place.doors);
    const b: Bug = {
      id: ++this.ids,
      kind,
      p: [d[0] + this.rng.range(-0.3, 0.3), d[1] + this.rng.range(-0.3, 0.3), d[2]],
      v: [0, 0, 0],
      q: [0, 0, 0],
      state: 'enter',
      t: -wait,
      out: [0, 0, 1],
      stuff: 'wall',
      spot: null,
      hunger: kind.patience * this.patience * this.rng.range(0.35, 1.15) + 1.2,
      hp: kind.hp,
      helmet: id === 'rytir',
      full: 0,
      seen: 1,
      eyed: 0,
      seed: this.rng.range(0, 100),
      safe: 0.3 + wait,
      special: this.rng.range(3, 5),
      stay: 0,
      push: 0,
    };
    this.aim(b);
    this.bugs.push(b);
    this.ev.push({ t: 'spawn', bug: b });
    if (kind.boss) this.ev.push({ t: 'boss', bug: b });
    return b;
  }

  // ---------------------------------------------------------------- how they fly

  /** A new place to fly to, always where it can be seen. */
  private aim(b: Bug, awayFrom?: ArrayLike<number>): void {
    const { size } = this.place;
    let best: V3 = [0, size.top / 2, 2];
    let score = -1;
    for (let i = 0; i < (awayFrom ? 6 : 1); i++) {
      const x = this.rng.range(size.left + 0.8, size.right - 0.8);
      const y = this.rng.range(size.bottom + 1.3, size.top - 0.6);
      const ray = rayTo(size, x, y);
      const h = strike(this.place, ray, this.gone);
      const z = Math.max(h.at[2] + 0.5, this.rng.range(0.7, 3.3));
      const t = (z - ray.from[2]) / ray.dir[2];
      const q: V3 = [ray.from[0] + ray.dir[0] * t, ray.from[1] + ray.dir[1] * t, z];
      const s = awayFrom ? Math.min(4, near(q, awayFrom)) + this.rng.next() : 1;
      if (s > score) {
        score = s;
        best = q;
      }
    }
    b.q = best;
  }

  private fly(b: Bug): void {
    b.state = 'fly';
    b.t = 0;
    b.stay = this.rng.range(1.6, 3.4);
    b.spot = null;
    this.aim(b);
  }

  private flee(b: Bug, from: ArrayLike<number>, boost = 1): void {
    b.state = 'flee';
    b.t = 0;
    b.stay = 0.75;
    b.spot = null;
    this.aim(b, from);
    const d = near(b.p, from) || 1;
    for (let i = 0; i < 3; i++) b.v[i] = ((b.p[i]! - from[i]!) / d) * 5 * boost;
    b.v[2] = Math.abs(b.v[2]) * 0.4;
    b.hunger = Math.max(b.hunger, b.kind.boss ? 2.2 : 2.8);
  }

  private steer(b: Bug, dt: number, speed: number, agile: number): number {
    const dx = b.q[0] - b.p[0];
    const dy = b.q[1] - b.p[1];
    const dz = b.q[2] - b.p[2];
    const d = Math.hypot(dx, dy, dz) || 1e-6;
    const k = 1 - Math.exp(-agile * dt);
    const s = speed * (this.plan.speed ?? 1) * Math.min(1, 0.25 + d * 1.1);
    // the drunken path every mosquito has
    const t = this.time * 2.1 + b.seed;
    const w = b.kind.id === 'tygrik' ? 1.5 : 0.85;
    const jx = (Math.sin(t * 1.9) + Math.sin(t * 3.7 + 1.3) * 0.6) * w;
    const jy = (Math.cos(t * 2.3 + b.seed) + Math.sin(t * 4.1) * 0.6) * w;
    const near1 = Math.min(1, d * 0.8);
    b.v[0] += ((dx / d) * s + jx * near1 + this.wind * 2.6 - b.v[0]) * k;
    b.v[1] += ((dy / d) * s + jy * near1 - b.v[1]) * k;
    b.v[2] += ((dz / d) * s - b.v[2]) * k;
    for (let i = 0; i < 3; i++) b.p[i] = b.p[i]! + b.v[i]! * dt;
    return d;
  }

  /** Nobody hides behind furniture or outside the picture for long. */
  private keepIn(b: Bug, dt: number): void {
    const { size } = this.place;
    const v = view(size, b.p[2]);
    const m = 0.45 * b.kind.size;
    b.p[0] = clamp(b.p[0], -v.x + m, v.x - m);
    b.p[1] = clamp(b.p[1], v.lo + m * 1.3, v.hi - m);
    b.p[2] = clamp(b.p[2], 0.35, 4.2);
    const e = size.eye;
    const l = Math.hypot(b.p[0] - e[0], b.p[1] - e[1], b.p[2] - e[2]);
    const h = strike(this.place, { from: e, dir: [(b.p[0] - e[0]) / l, (b.p[1] - e[1]) / l, (b.p[2] - e[2]) / l] }, this.gone);
    if (h.at[2] + 0.35 > b.p[2]) b.p[2] += (h.at[2] + 0.35 - b.p[2]) * Math.min(1, dt * 8);
  }

  private sweep(): void {
    this.bugs = this.bugs.filter((b) => !(b.state === 'down' && b.t > 2.6) && !(b.state === 'leave' && this.outside(b)));
  }

  /** It is over: he sleeps on, the last ones sway to the ground and whoever is left goes home. */
  private after(dt: number): void {
    const { sleep, score } = this;
    if (sleep.state === 'sleep') sleep.level = Math.min(sleep.level, PEEK_AT - 12);
    sleep.step(dt);
    const { fled } = score;
    for (const b of this.bugs) {
      if (b.state !== 'down' && b.state !== 'leave') this.leave(b);
      this.think(b, dt);
    }
    score.fled = fled;
    this.sweep();
    this.fall(dt);
  }

  private outside(b: Bug): boolean {
    const v = view(this.place.size, b.p[2]);
    return b.t > 3.2 || Math.abs(b.p[0]) > v.x + 0.6 || b.p[1] > v.hi + 0.6;
  }

  private think(b: Bug, dt: number): void {
    b.t += dt;
    b.safe -= dt;
    if (b.t < 0) return;
    const k = b.kind;
    const speed = k.speed;
    b.special -= dt;
    this.vanish(b, dt);
    switch (b.state) {
      case 'enter':
        this.steer(b, dt, speed * 1.5, 5);
        if (b.p[2] > 0.45 && b.t > 0.5) this.fly(b);
        return;
      case 'fly': {
        b.hunger -= dt;
        const d = this.steer(b, dt, speed, k.id === 'rychlik' ? 2.6 : 3.6);
        this.keepIn(b, dt);
        if (this.wary(b, dt)) return;
        if (this.tempted(b)) return;
        if (k.id === 'zlatak' && b.t > 0 && this.age(b) > 11) return this.leave(b);
        if (k.id === 'svetluska' && this.age(b) > 26) return this.leave(b);
        if (this.powers(b)) return;
        if (!k.tame && b.hunger <= 0 && this.goForDad(b)) return;
        if (d < 0.45 || b.t > b.stay) {
          if (this.rng.chance(k.boss ? 0.45 : 0.62)) return this.land(b);
          b.t = 0;
          b.stay = this.rng.range(1.2, 2.8);
          this.aim(b);
        }
        return;
      }
      case 'land': {
        const d = this.steer(b, dt, Math.max(1.6, speed * 0.9), 7);
        if (this.wary(b, dt)) return;
        if (d < 0.1 || b.t > 2.6) {
          b.p = [...b.q];
          b.v = [0, 0, 0];
          b.state = 'sit';
          b.t = 0;
          b.stay = k.sit * this.rng.range(0.7, 1.4);
          this.ev.push({ t: 'land', bug: b });
        }
        return;
      }
      case 'sit':
        b.hunger -= dt;
        if (this.wary(b, dt)) return;
        if (this.wind && this.rng.chance(dt * 2.5)) return this.fly(b);
        if (b.t > b.stay) this.fly(b);
        return;
      case 'stalk': {
        const s = b.spot!;
        if (this.active.has('sit')) return this.flee(b, s.at, 0.6);
        // a spiral around the spot that gets smaller
        const r = Math.max(0.35, 1.7 - b.t * 0.62 * this.pace) * (k.boss ? 1.25 : 1);
        const a = b.t * 2.9 + b.seed;
        b.q = [s.at[0] + Math.cos(a) * r + s.out[0] * 0.5, s.at[1] + Math.sin(a) * r * 0.6 + 0.45 + s.out[1] * 0.4, s.at[2] + s.out[2] * 0.7 + 0.45 + Math.sin(a) * 0.3];
        this.steer(b, dt, speed * 1.35, 6);
        this.keepIn(b, dt);
        if (k.id === 'trubac') this.toot(b, dt);
        if (b.t > (k.id === 'trubac' ? 4.2 : 2.1) / this.pace) {
          b.state = 'dive';
          b.t = 0;
          b.out = [...s.out];
          b.stuff = 'skin';
        }
        return;
      }
      case 'dive': {
        const s = b.spot!;
        const g = 0.15 * k.size;
        b.q = [s.at[0] + s.out[0] * g, s.at[1] + s.out[1] * g, s.at[2] + s.out[2] * g];
        const d = this.steer(b, dt, Math.max(2, speed * (k.id === 'kapitan' ? 1.6 : 1)), 9);
        if (d < 0.1 || b.t > 1.6) {
          b.p = [...b.q];
          b.v = [0, 0, 0];
          b.state = 'suck';
          b.t = 0;
          this.ev.push({ t: 'suck', bug: b });
        }
        return;
      }
      case 'suck':
        if (this.active.has('sit')) return this.flee(b, b.spot!.at, 0.6);
        b.full = this.drunk(b) * 0.6;
        if (b.full >= 0.6) this.bite(b);
        return;
      case 'flee': {
        this.steer(b, dt, speed * 2.1, 3.4);
        this.keepIn(b, dt);
        if (b.t > b.stay) this.fly(b);
        return;
      }
      case 'dizzy': {
        b.v[0] *= 1 - dt * 3;
        b.v[2] *= 1 - dt * 3;
        b.v[1] = Math.sin(b.t * 9) * 0.5 - 0.35;
        for (let i = 0; i < 3; i++) b.p[i] = b.p[i]! + b.v[i]! * dt;
        this.keepIn(b, dt);
        if (b.t > b.stay) this.flee(b, [b.p[0], b.p[1] - 1, b.p[2] - 0.4], 0.8);
        return;
      }
      case 'sing':
        b.q[1] += Math.sin(this.time * 5) * dt * 0.4;
        this.steer(b, dt, speed * 0.3, 4);
        this.keepIn(b, dt);
        this.loud('zpev', k.id === 'kralovna' ? 8 * dt : 9 * dt, b.p, true);
        if (b.t > 2.7) {
          this.ev.push({ t: 'sing', bug: b, on: false });
          this.fly(b);
        }
        return;
      case 'leave':
        this.steer(b, dt, Math.max(2.4, speed * 1.4), 3);
        return;
      case 'down':
        // a paper figure: a jump, then sways to the ground
        b.v[1] = Math.max(b.v[1] - 9 * dt, -1.7);
        b.v[0] = b.push * 0.8 * Math.exp(-b.t * 2) + Math.cos(b.t * 5 + b.seed) * 1.3 * Math.min(1, b.t * 2);
        b.p[0] += b.v[0] * dt;
        b.p[1] += b.v[1] * dt;
        b.p[2] += (3.4 - b.p[2]) * dt * 0.8;
    }
  }

  private get patience(): number {
    return this.plan.patience ?? 1;
  }

  /** Everything about dad goes faster on harder nights. */
  private get pace(): number {
    return (this.plan.speed ?? 1) ** 1.6;
  }

  /** 0 … 1 how far the sucking has got */
  drunk(b: Bug): number {
    return b.state === 'suck' ? clamp((b.t * this.pace) / b.kind.suck, 0, 1) : 0;
  }

  private ages = new WeakMap<Bug, number>();
  private age(b: Bug): number {
    const born = this.ages.get(b) ?? (this.ages.set(b, this.time), this.time);
    return this.time - born;
  }

  /** Ninjas and the count come and go. */
  private vanish(b: Bug, dt: number): void {
    if (b.kind.id !== 'nindza' && b.kind.id !== 'hrabe') return;
    const hide = (b.state === 'fly' || b.state === 'flee' || b.state === 'stalk') && (this.time * 0.36 + b.seed) % 1 < (b.kind.id === 'hrabe' ? 0.36 : 0.44);
    b.seen = clamp(b.seen + (hide ? -dt : dt) * 3.6, 0, 1);
    if (b.kind.id === 'hrabe' && b.seen === 0 && b.special < 0 && b.state === 'fly') {
      // somewhere else entirely
      this.aim(b, b.p);
      b.p = [...b.q];
      this.aim(b);
      b.special = 5;
    }
  }

  /** A swatter hanging over a tiger for too long makes him jump aside. */
  private wary(b: Bug, dt: number): boolean {
    if (b.kind.id !== 'tygrik') return false;
    let close = false;
    for (const r of this.hands.values()) if (off(r, b.p, this.place.size.eye[2]).d < 0.85) close = true;
    b.eyed = close ? b.eyed + dt : Math.max(0, b.eyed - dt * 2);
    if (b.eyed < 0.42) return false;
    b.eyed = 0;
    this.ev.push({ t: 'dodge', bug: b });
    this.flee(b, [b.p[0] + this.rng.range(-0.5, 0.5), b.p[1] - 0.4, b.p[2] - 0.3], 1.1);
    b.stay = 0.45;
    return true;
  }

  /** The blue lamp calls. */
  private tempted(b: Bug): boolean {
    if (!this.active.has('lampa') || b.kind.boss || b.kind.id === 'svetluska') return false;
    b.q = [this.lampAt[0], this.lampAt[1] - 0.3, this.lampAt[2] + 0.2];
    return near(b.p, b.q) > 0.5;
  }

  private powers(b: Bug): boolean {
    const id = b.kind.id;
    if ((id === 'primadona' || (id === 'kralovna' && b.hp <= 11)) && b.special < 0 && b.t > 0.4) {
      b.special = id === 'kralovna' ? 9 : 7;
      b.state = 'sing';
      b.t = 0;
      b.q = [...b.p];
      this.ev.push({ t: 'sing', bug: b, on: true });
      return true;
    }
    return false;
  }

  private toot(b: Bug, dt: number): void {
    if (near(b.p, this.place.ear) < 2.6) this.loud('trubka', 6.5 * dt, b.p, true);
  }

  private land(b: Bug): void {
    const h = perch(this.place, this.rng, 0.8, (x) => near(x.at, b.p) < 5 && !this.gone.has(x.thing?.id ?? ''));
    const g = 0.15 * b.kind.size;
    b.q = [h.at[0] + h.out[0] * g, h.at[1] + h.out[1] * g, h.at[2] + h.out[2] * g];
    b.out = [...h.out];
    b.stuff = stuffOf(this.place, h);
    b.state = 'land';
    b.t = 0;
  }

  private goForDad(b: Bug): boolean {
    if (this.active.has('sit') || this.over) return false;
    let busy = 0;
    const taken = new Set<string>();
    for (const o of this.bugs)
      if (o.spot) {
        busy++;
        taken.add(o.spot.id);
      }
    if (busy >= (this.plan.bold ?? 1)) {
      b.hunger = this.rng.range(0.6, 1.6);
      return false;
    }
    const free = this.place.spots.filter((s) => !taken.has(s.id));
    if (!free.length) return false;
    b.spot = this.rng.pick(free);
    b.state = b.kind.id === 'kapitan' || (b.kind.id === 'kralovna' && b.hp <= 5) ? 'dive' : 'stalk';
    if (b.state === 'dive') {
      b.out = [...b.spot.out];
      b.stuff = 'skin';
    }
    b.t = 0;
    b.hunger = b.kind.patience * this.patience * this.rng.range(0.8, 1.3);
    return true;
  }

  private bite(b: Bug): void {
    this.score.bites++;
    this.sleep.bitten();
    b.full = 1;
    this.ev.push({ t: 'bite', bug: b });
    this.loud('stipnuti', this.plan.mode === 'pohoda' ? 0 : 17, b.p, true, true);
    if (b.kind.boss) {
      this.flee(b, b.spot!.at, 0.7);
      b.hunger = b.kind.patience;
    } else this.leave(b);
  }

  private leave(b: Bug): void {
    b.state = 'leave';
    b.t = 0;
    b.spot = null;
    this.score.fled++;
    const { size } = this.place;
    b.q = [b.p[0] < 0 ? size.left - 2 : size.right + 2, size.top + 0.5, Math.max(1.5, b.p[2])];
  }

  // ---------------------------------------------------------------- noise

  /** Something is heard. `hum` = goes on and on, no ring of its own. */
  private loud(what: Cause, amount: number, from: ArrayLike<number>, hum = false, touch = false): number {
    if (this.active.has('spunty') || this.over) return 0;
    const r = this.plan.rush;
    const extra = (hum ? 1 : this.place.echo) * (this.rush && r ? r.cover : 1);
    const heard = this.sleep.hear(amount, extra, touch);
    if (heard) this.blame.set(what, (this.blame.get(what) ?? 0) + heard);
    if (!hum) this.ev.push({ t: 'noise', from: [from[0]!, from[1]!, from[2]!], loud: amount, heard });
    return heard;
  }

  // ---------------------------------------------------------------- the reader's hand

  /** The swatter is over a place (or away). Tigers see it. */
  hover(by: number, ray: Ray | null): void {
    if (ray) this.hands.set(by, ray);
    else this.hands.delete(by);
  }

  /** Reach of a blow in units of the back wall. */
  get reach(): number {
    return this.swatter.reach * (this.plan.reach ?? 1) * (this.active.has('velka') ? 1.75 : 1);
  }

  /** Who would be hit by a blow at this place, nearest to the reader last. */
  under(ray: Ray): Bug[] {
    const depth = this.place.size.eye[2];
    const { reach } = this;
    return this.bugs.filter((b) => b.state !== 'down' && b.t >= 0 && b.safe <= 0 && off(ray, b.p, depth).d < reach + (b.state === 'sit' || b.state === 'suck' ? 0.24 : 0.16) * b.kind.size);
  }

  slap(by: number, ray: Ray): boolean {
    if (this.over) return false;
    if ((this.rest.get(by) ?? 0) > 0) return false;
    this.rest.set(by, this.swatter.rest);
    if (this.sleep.state === 'peek') {
      if (this.sleep.watching) this.wake('caught');
      return false;
    }
    const depth = this.place.size.eye[2];
    const wall = strike(this.place, ray, this.gone);
    // a gift first: it is caught, not slapped
    for (const f of this.falling)
      if (off(ray, [f.x, f.y, f.z], depth).d < 0.62 + this.reach * 0.4) {
        this.falling.splice(this.falling.indexOf(f), 1);
        this.open(f.gift, [f.x, f.y, f.z]);
        return true;
      }
    this.score.slaps++;
    const got = this.under(ray);
    const covered = this.sleep.snoring || (this.rush === 1 && (this.plan.rush?.cover ?? 1) < 0.5);
    const foes = got.filter((b) => b.kind.id !== 'svetluska');
    const sitting = foes.filter((b) => b.state === 'sit' || b.state === 'suck');
    const air = foes.length > 0 && sitting.length === 0;
    let at: P3 = wall.at;
    let out: P3 = wall.out;
    let stuff: Stuff = stuffOf(this.place, wall);
    let thing = wall.thing?.id ?? null;
    if (air) {
      // stopped in the air
      const b = foes[0]!;
      at = [b.p[0], b.p[1], b.p[2]];
      out = [0, 0, 1];
      stuff = 'air';
      thing = null;
    } else if (sitting.length) {
      const b = sitting[0]!;
      stuff = b.stuff;
      out = [...b.out];
      if (b.state === 'suck') thing = 'tata';
    }
    const loud = LOUD[stuff] * this.swatter.noise * (sitting.length && stuff !== 'skin' ? 0.8 : 1);
    this.ev.push({ t: 'slap', at, out, stuff, thing, hits: got.length, air, by, loud, covered });
    if (stuff === 'skin') this.ev.push({ t: 'dad' });
    this.loud(stuff === 'skin' ? 'tata' : thing && wall.thing?.loose ? `#${thing}` : `:${stuff}`, stuff === 'skin' ? LOUD.skin * Math.min(1.1, this.swatter.noise) : loud, at, false, stuff === 'skin');
    if (thing) this.bump(wall, ray);

    let n = 0;
    if (foes.length) this.score.hands[by] = (this.score.hands[by] ?? 0) + 1;
    for (const b of got) if (this.strikeBug(b, ray, air, covered)) n++;
    if (n > 1) {
      this.score.multi = Math.max(this.score.multi, n);
      this.score.points += n * n * 5;
      this.ev.push({ t: 'multi', n, at });
    }
    if (this.swatter.trait === 'zap' && n) this.spark(foes[0]!);
    if (!got.length) {
      this.score.misses++;
      this.lose();
      // those nearby take off
      for (const b of this.bugs)
        if (['sit', 'fly', 'land', 'stalk', 'suck'].includes(b.state) && off(ray, b.p, depth).d < 1.25) {
          if (this.swatter.trait === 'scare' && !b.kind.boss) this.daze(b, 1.3);
          else this.flee(b, [at[0], at[1], at[2]], 0.9);
        }
    }
    return true;
  }

  /** Waving: silent and hurts nobody, but no mosquito likes it. */
  shoo(by: number, ray: Ray): boolean {
    if (this.over || this.sleep.state === 'peek') return false;
    if ((this.rest.get(100 + by) ?? 0) > 0) return false;
    const depth = this.place.size.eye[2];
    const hit = this.bugs.filter((b) => ['sit', 'land', 'stalk', 'dive', 'suck', 'sing'].includes(b.state) && b.t >= 0 && b.kind.id !== 'svetluska' && off(ray, b.p, depth).d < 1.05 + 0.2 * b.kind.size);
    if (!hit.length) return false;
    this.rest.set(100 + by, 0.3);
    for (const b of hit) {
      if (b.state === 'sing') this.ev.push({ t: 'sing', bug: b, on: false });
      if (b.state === 'suck' || b.state === 'dive' || b.state === 'stalk') {
        this.score.shoos++;
        if (this.drunk(b) > 0.75) this.score.late++;
      }
      b.full = Math.min(b.full, 0.3);
      this.flee(b, [b.p[0], b.p[1] - 0.6, b.p[2] - 0.8], 0.8);
    }
    this.ev.push({ t: 'shoo', bugs: hit, at: [...hit[0]!.p] });
    return true;
  }

  private bump(h: Hit, ray: Ray): void {
    const th = h.thing;
    if (!th?.loose) return;
    const push = Math.sign(ray.dir[0] || this.rng.range(-1, 1)) || 1;
    if (th.loose.how === 'off') {
      if (!this.tv) return;
      this.tv = false;
    }
    if (th.loose.how === 'fall') this.gone.add(th.id);
    if (!this.score.knocks.includes(th.id)) this.score.knocks.push(th.id);
    this.ev.push({ t: 'knock', thing: th.id, push, word: th.loose.word ?? '', at: h.at });
    this.loud(`#${th.id}`, th.loose.noise, h.at);
  }

  /** Returns true when he is done for. */
  private strikeBug(b: Bug, ray: Ray, air: boolean, covered: boolean): boolean {
    if (b.kind.id === 'svetluska') {
      this.score.hurtFriends++;
      this.lose();
      this.score.points = Math.max(0, this.score.points - 20);
      this.daze(b, 1.6);
      this.ev.push({ t: 'friend', bug: b });
      return false;
    }
    if (b.state === 'sing') this.ev.push({ t: 'sing', bug: b, on: false });
    if (b.helmet && this.swatter.trait !== 'crush') {
      b.helmet = false;
      b.hp--;
      this.hitCombo();
      this.daze(b, 0.9);
      this.ev.push({ t: 'clink', bug: b });
      this.loud('helma', 9, b.p);
      return false;
    }
    if (this.drunk(b) > 0.75) this.score.late++;
    b.hp -= this.swatter.trait === 'crush' ? 2 : 1;
    b.helmet = false;
    this.hitCombo();
    if (b.hp > 0) {
      this.daze(b, 1.0);
      this.score.points += 10 * this.times;
      this.ev.push({ t: 'hurt', bug: b });
      if (b.kind.boss) this.callHelp(b);
      return false;
    }
    this.finish(b, 'slap', air, covered, ray.dir[0]);
    return true;
  }

  private callHelp(b: Bug): void {
    const id = b.kind.id;
    const more: KindId[] = id === 'baron' ? ['komar'] : id === 'primadona' ? (b.hp % 2 ? ['trubac'] : ['komar']) : id === 'kapitan' ? ['rychlik'] : id === 'hrabe' ? (b.hp % 2 ? ['nindza'] : []) : id === 'dvojce' ? [] : b.hp > 10 ? ['komar', 'komar'] : b.hp > 5 ? ['tygrik'] : ['rychlik'];
    if (this.enemies < 6) more.forEach((k, i) => this.spawn(k, 0.5 + i * 0.3));
  }

  private daze(b: Bug, s: number): void {
    b.state = 'dizzy';
    b.t = 0;
    b.stay = s;
    b.spot = null;
    b.safe = Math.min(0.45, s);
    b.v = [this.rng.range(-1, 1), 0, 0.6];
  }

  get times(): number {
    return 1 + Math.min(4, Math.floor(this.combo / 5));
  }

  private hitCombo(): void {
    this.combo++;
    this.comboT = this.swatter.trait === 'combo' ? 6.5 : 4.2;
    this.score.best = Math.max(this.score.best, this.combo);
    if (this.combo % 5 === 0) this.ev.push({ t: 'combo', n: this.combo });
  }

  private finish(b: Bug, how: 'slap' | 'zap' | 'frog' | 'lamp', air: boolean, covered: boolean, push = 0): void {
    b.state = 'down';
    b.t = 0;
    b.spot = null;
    b.push = push >= 0 ? 1 : -1;
    b.v = [0, 2.6, 0];
    b.seen = 1;
    const pts = (b.kind.points + (air ? 5 : 0) + (covered && how === 'slap' ? 5 : 0)) * this.times;
    const s = this.score;
    s.points += pts;
    s.hits++;
    if (air) s.air++;
    if (covered && how === 'slap') s.covered++;
    s.kinds[b.kind.id] = (s.kinds[b.kind.id] ?? 0) + 1;
    this.ev.push({ t: 'hit', bug: b, points: pts, combo: this.combo, air, how, covered });
    if (b.kind.id === 'zlatak') this.drop(b.p);
    if (b.kind.boss && !this.bugs.some((o) => o !== b && o.kind.boss && o.state !== 'down')) {
      // without a leader the rest goes home
      for (const o of this.bugs) if (o !== b && o.state !== 'down' && o.kind.id !== 'svetluska') this.leave(o);
      this.score.fled = Math.max(0, this.score.fled - 1);
      this.plan.waves.length = this.wave + 1;
    }
  }

  /** The charge jumps to the nearest one. */
  private spark(from: Bug): void {
    let best: Bug | null = null;
    let d = 1.7;
    for (const b of this.bugs) {
      if (b === from || b.state === 'down' || b.t < 0 || b.kind.boss || b.kind.id === 'svetluska') continue;
      const n = near(b.p, from.p);
      if (n < d) {
        d = n;
        best = b;
      }
    }
    if (best) this.finish(best, 'zap', true, false);
  }

  // ---------------------------------------------------------------- gifts

  private dropped = 0;
  private drop(p: ArrayLike<number>): void {
    const plan = this.plan.gifts ?? [];
    const gift = plan[this.dropped] ?? this.rng.pick(GIFT_ORDER.filter((g) => !this.active.has(g)));
    this.dropped++;
    const f: Falling = { id: ++this.ids, gift, x: p[0]!, y: p[1]!, z: Math.max(2.6, p[2]!), t: 0 };
    this.falling.push(f);
    this.ev.push({ t: 'drop', gift: f });
  }

  private fall(dt: number): void {
    const { size } = this.place;
    for (const f of [...this.falling]) {
      f.t += dt;
      const v = view(size, f.z);
      f.y += (f.t < 0.35 ? 1.4 : -0.62) * dt;
      f.x = clamp(f.x + Math.cos(f.t * 2.2) * 0.75 * dt, -v.x + 0.5, v.x - 0.5);
      if (f.y < v.lo - 0.4) {
        this.falling.splice(this.falling.indexOf(f), 1);
        if (!this.over) this.ev.push({ t: 'wasted', gift: f });
      }
    }
  }

  open(g: GiftId, at: P3): void {
    this.score.gifts.push(g);
    this.score.points += 25;
    this.ev.push({ t: 'take', gift: g, at });
    if (GIFTS[g].time) this.active.set(g, GIFTS[g].time);
    if (g === 'sprej') for (const b of this.bugs) if (b.state !== 'down' && b.t >= 0 && b.kind.id !== 'svetluska') this.daze(b, b.kind.boss ? 2 : GIFTS.sprej.time);
    if (g === 'zaba') this.frogT = 1.1;
    if (g === 'lampa') this.lampT = 0.6;
  }

  /** Where the borrowed frog sits. */
  get frogAt(): V3 {
    const { size } = this.place;
    const v = view(size, 3.6);
    return [size.tall ? -v.x + 0.75 : -v.x + 1.3, v.lo + 0.42, 3.6];
  }

  private helpers(dt: number): void {
    if (this.active.has('zaba')) {
      this.frogT -= dt;
      if (this.frogT <= 0) {
        const at = this.frogAt;
        let best: Bug | null = null;
        let d = 7.5;
        for (const b of this.bugs) {
          if (b.state === 'down' || b.t < 0 || b.kind.boss || b.kind.id === 'svetluska' || b.kind.id === 'zlatak') continue;
          const n = near(b.p, at);
          if (n < d) {
            d = n;
            best = b;
          }
        }
        if (best) {
          this.finish(best, 'frog', true, false);
          this.frogT = 1.25;
        } else this.frogT = 0.25;
      }
    }
    if (this.active.has('lampa')) {
      this.lampT -= dt;
      for (const b of this.bugs)
        if (this.lampT <= 0 && b.state === 'fly' && !b.kind.boss && b.kind.id !== 'svetluska' && near(b.p, [this.lampAt[0], this.lampAt[1] - 0.3, this.lampAt[2] + 0.2]) < 0.62) {
          this.finish(b, 'lamp', true, false);
          this.lampT = 0.35;
        }
    }
  }
}
