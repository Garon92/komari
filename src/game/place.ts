/**
 * What the rules know about a room: how big it is, what stands in it and what each thing is made of.
 * The back wall is z = 0, the floor y = 0, the reader sits at `eye` and looks at the wall.
 */
import type { Rng } from '../core/rng';

export type P3 = readonly [number, number, number];

/** What a slap sounds like and how loud it is. */
export type Stuff = 'wall' | 'wood' | 'metal' | 'glass' | 'china' | 'soft' | 'paper' | 'plant' | 'water' | 'tile' | 'skin' | 'air';

export interface Size {
  /** visible part of the back wall */
  w: number;
  h: number;
  /** how much of the height belongs to the floor under the wall */
  floor: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** portrait: things stand above each other instead of next to each other */
  tall: boolean;
  eye: P3;
}

export type Shape = { box: P3; half: P3 } | { ball: P3; r: number };

export interface Loose {
  /** what it does when hit */
  how: 'fall' | 'swing' | 'ring' | 'wobble' | 'off';
  /** noise on top of the slap */
  noise: number;
  /** word printed over it */
  word?: string;
}

export interface Thing {
  id: string;
  stuff: Stuff;
  shapes: Shape[];
  loose?: Loose;
  /** mosquitoes do not land here */
  bare?: boolean;
}

/** A place where a mosquito can bite. */
export interface Spot {
  id: string;
  at: P3;
  out: P3;
  /** how he sits there is up to the rules, this is only the name for texts */
  name: string;
}

export interface Place {
  id: string;
  size: Size;
  things: Thing[];
  spots: Spot[];
  /** where mosquitoes come from */
  doors: P3[];
  /** where the noise is heard */
  ear: P3;
  /** noise of slaps is multiplied by this (echo in the bathroom, a television that drowns it) */
  echo: number;
  /** what is behind everything and what is under it */
  wall: Stuff;
  ground: Stuff;
}

export const stuffOf = (p: Place, h: Hit): Stuff => h.thing?.stuff ?? (h.out[1] > 0.5 ? p.ground : p.wall);

export interface Hit {
  at: P3;
  out: P3;
  thing: Thing | null;
  dist: number;
}

export interface Ray {
  from: P3;
  /** unit vector */
  dir: P3;
}

export const DIST = 13;

/** The picture of a room for a given shape of the window. */
export function sizeFor(aspect: number): Size {
  const a = Math.max(0.4, Math.min(2.6, aspect));
  const tall = a < 1;
  // wide windows keep the height, narrow ones trade width for height
  const w = a >= 1.72 ? 5.9 * a : 10.15 * (a / 1.72) ** 0.52;
  const h = w / a;
  const floor = tall ? 1.75 : 1.02;
  return { w, h, floor, left: -w / 2, right: w / 2, top: h - floor, bottom: -floor, tall, eye: [0, tall ? h * 0.44 : 3.5, DIST] };
}

export function rayTo(size: Size, x: number, y: number, eye: P3 = size.eye): Ray {
  const d = [x - eye[0], y - eye[1], -eye[2]] as const;
  const l = Math.hypot(...d);
  return { from: eye, dir: [d[0] / l, d[1] / l, d[2] / l] };
}

export const along = (r: Ray, t: number): P3 => [r.from[0] + r.dir[0] * t, r.from[1] + r.dir[1] * t, r.from[2] + r.dir[2] * t];

function hitShape(r: Ray, s: Shape): { t: number; out: P3 } | null {
  if ('ball' in s) {
    const [cx, cy, cz] = s.ball;
    const ox = r.from[0] - cx;
    const oy = r.from[1] - cy;
    const oz = r.from[2] - cz;
    const b = ox * r.dir[0] + oy * r.dir[1] + oz * r.dir[2];
    const c = ox * ox + oy * oy + oz * oz - s.r * s.r;
    const d = b * b - c;
    if (d < 0) return null;
    const t = -b - Math.sqrt(d);
    if (t <= 0) return null;
    const p = along(r, t);
    return { t, out: [(p[0] - cx) / s.r, (p[1] - cy) / s.r, (p[2] - cz) / s.r] };
  }
  let near = 0;
  let far = Infinity;
  let axis = -1;
  for (let i = 0; i < 3; i++) {
    const o = r.from[i]! - s.box[i]!;
    const d = r.dir[i]!;
    const h = s.half[i]!;
    if (Math.abs(d) < 1e-9) {
      if (Math.abs(o) > h) return null;
      continue;
    }
    const a = (-h - o) / d;
    const b = (h - o) / d;
    const lo = Math.min(a, b);
    if (lo > near) {
      near = lo;
      axis = i;
    }
    far = Math.min(far, Math.max(a, b));
  }
  if (axis < 0 || near > far) return null;
  const out: [number, number, number] = [0, 0, 0];
  out[axis] = r.dir[axis]! > 0 ? -1 : 1;
  return { t: near, out };
}

/** First thing in the way of a slap; behind all of them is the wall or the floor. */
export function strike(p: Place, r: Ray, gone?: ReadonlySet<string>): Hit {
  let best: Hit | null = null;
  for (const thing of p.things) {
    if (gone?.has(thing.id)) continue;
    for (const s of thing.shapes) {
      const h = hitShape(r, s);
      if (h && (!best || h.t < best.dist)) best = { at: along(r, h.t), out: h.out, thing, dist: h.t };
    }
  }
  const wall = -r.from[2] / r.dir[2];
  const floor = r.dir[1] < -1e-6 ? -r.from[1] / r.dir[1] : Infinity;
  const t = Math.min(wall, floor);
  if (!best || t < best.dist) best = { at: along(r, t), out: wall <= floor ? [0, 0, 1] : [0, 1, 0], thing: null, dist: t };
  return best;
}

/** Half of the visible width and the visible band of heights at a depth. */
export function view(size: Size, z: number): { x: number; lo: number; hi: number } {
  const k = 1 - z / size.eye[2];
  return { x: (size.w / 2) * k, lo: size.eye[1] + (size.bottom - size.eye[1]) * k, hi: size.eye[1] + (size.top - size.eye[1]) * k };
}

/** Somewhere to sit that the reader can see: a random place of the picture and whatever is there. */
export function perch(p: Place, rng: Rng, edge = 0.75, wanted?: (h: Hit) => boolean): Hit {
  const { size } = p;
  let last: Hit | null = null;
  for (let i = 0; i < 24; i++) {
    const x = rng.range(size.left + edge, size.right - edge);
    const y = rng.range(size.bottom + edge * 1.6, size.top - edge);
    const h = strike(p, rayTo(size, x, y));
    if (h.thing?.bare || h.thing?.stuff === 'skin' || h.thing?.stuff === 'water') continue;
    // the underside of a shelf and the floor far in front are bad places to be seen
    if (h.out[1] < -0.3 || h.at[2] > 4) continue;
    // nobody can sit on the sky
    if (!h.thing && h.out[2] > 0.5 && p.wall === 'air') continue;
    last = h;
    if (!wanted || wanted(h)) return h;
  }
  return last ?? { at: [0, size.top * 0.7, 0], out: [0, 0, 1], thing: null, dist: size.eye[2] };
}
