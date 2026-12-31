/** A player for tests: sees with delay, aims with an error, knows when to wave and when to wait. */
import { Rng } from '../src/core/rng';
import { rayTo, sizeFor, strike, type Place, type Ray } from '../src/game/place';
import { Night, type Bug, type Plan } from '../src/game/night';
import { LOUD } from '../src/game/sleep';

export interface Skill {
  /** seconds between two decisions */
  pace: number;
  /** error of the aim in units */
  slip: number;
  /** 0 … 1: how often he thinks about noise */
  care: number;
  /** 0 … 1: how often he notices a mosquito on dad */
  watch: number;
}
export const GOOD: Skill = { pace: 0.55, slip: 0.2, care: 0.9, watch: 0.95 };
export const USUAL: Skill = { pace: 0.75, slip: 0.34, care: 0.6, watch: 0.85 };
export const SMALL: Skill = { pace: 0.95, slip: 0.52, care: 0.25, watch: 0.6 };

function look(place: Place, p: ArrayLike<number>, dx = 0, dy = 0): Ray {
  const e = place.size.eye;
  const k = e[2] / (e[2] - p[2]!);
  return rayTo(place.size, e[0] + (p[0]! - e[0]) * k + dx, e[1] + (p[1]! - e[1]) * k + dy);
}

export function play(place: Place, plan: Plan, skill: Skill, seed: number, limit = 400, each?: (n: Night) => void): Night {
  const n = new Night(place, Object.assign(plan, { seed }));
  const hand = player(n, skill, seed);
  let ended = false;
  while (!ended && n.time < limit) {
    each?.(n);
    n.step(STEP);
    for (const e of n.take()) if (e.t === 'end') ended = true;
    hand();
  }
  return n;
}

export const STEP = 1 / 30;

/** His hands over a night somebody else keeps going; to be called after every step. */
export function player(n: Night, skill: Skill, seed: number): () => void {
  const rng = new Rng(seed + 77);
  const dt = STEP;
  // what he sees is a fifth of a second old
  const past = new Map<number, [number, number, number, number, number, number][]>();
  let think = 1;
  return () => {
    const { place } = n;
    for (const b of n.bugs) {
      const h = past.get(b.id) ?? (past.set(b.id, []), past.get(b.id)!);
      h.push([...b.p, ...b.v]);
      if (h.length > 7) h.shift();
    }
    think -= dt;
    if (think > 0 || n.over || n.sleep.state === 'peek') return;
    think = skill.pace * rng.range(0.75, 1.3);
    const alive = n.bugs.filter((b) => b.state !== 'down' && b.t >= 0 && b.kind.id !== 'svetluska' && b.state !== 'leave' && b.seen > 0.4);
    const f = n.falling[0];
    if (f) {
      n.slap(0, look(place, [f.x, f.y, f.z]));
      return;
    }
    if (!alive.length) return;
    const onDad = alive.find((b) => b.state === 'suck' || b.state === 'dive' || (b.state === 'stalk' && b.t > 1.4) || b.state === 'sing');
    if (onDad && rng.chance(skill.watch)) {
      n.shoo(0, look(place, onDad.p));
      return;
    }
    const cost = (b: Bug): number => (b.state === 'sit' ? LOUD[b.stuff] * 0.8 : LOUD.air);
    const careful = rng.chance(skill.care);
    const covered = n.sleep.snoring || n.rush === 1 || n.active.has('spunty');
    let list = alive.filter((b) => b.state !== 'suck').sort((a, b) => cost(a) - cost(b));
    if (careful && !covered) {
      // quiet: only what makes no noise, and only while dad sleeps well
      list = list.filter((b) => cost(b) <= 8);
      if (n.sleep.level > 30) return;
    }
    const b = careful ? list[0] : list.length ? rng.pick(list) : undefined;
    if (!b) return;
    const [x, y, z, vx, vy] = past.get(b.id)![0]!;
    const s = skill.slip * (b.state === 'sit' ? 0.6 : 1);
    const ray = look(place, [x + vx * 0.2, y + vy * 0.2, z], rng.gauss() * s, rng.gauss() * s);
    if (careful && !covered && strike(place, ray).thing?.loose) return;
    n.slap(0, ray);
  };
}

export const WIDE = sizeFor(16 / 9);
export const TALL = sizeFor(390 / 844);
