/** Builds a room twice at once: solids for the eye and simple shapes for the rules. */
import * as THREE from 'three';
import { place, weld, type Place as Put } from '../kit/game/three/paint';
import type { Loose, P3, Place, Shape, Size, Spot, Stuff, Thing } from '../game/place';
import type { G } from './forms';
import type { Dad } from './dad';
import { GLASS } from './glass';
import { ink, type InkOptions } from './ink';

export interface RoomLight {
  /** the lamp that throws shadows */
  from: P3;
  to: P3;
  /** half of the cone in radians and how soft its edge is */
  cone: number;
  soft?: number;
  color: string;
  power: number;
  /** light from everywhere */
  sky: string;
  ground: string;
  fill: number;
  /** colour of the shadows */
  dark: string;
  rim?: string;
  rimK?: number;
  tint?: number;
  /** what is seen where nothing stands */
  air: string;
  /** the lamp is a torch in the reader's hand and follows the swatter */
  torch?: boolean;
  /** moonlight through a window: way to the moon, colour, window (middle x, y, half w, h), its plane */
  moon?: { to: P3; color: string; win: [number, number, number, number]; at: number; side?: boolean };
}

/** What the room gets to know about the night. */
export interface Mood {
  /** 0 … 1 lungs */
  breath: number;
  /** 0 … 1 strength of the snore right now */
  snore: number;
  /** 0 … 100 */
  awake: number;
  /** −1 … 1 wind */
  wind: number;
  /** beat of the music, 0 … 1 */
  beat: number;
  /** 0 … 1: the special moment of the room (a goal on television, a train, a gust) */
  rush: number;
}

export interface RoomSet extends Place {
  root: THREE.Group;
  dad: Dad;
  light: RoomLight;
  tick: (dt: number, t: number, mood: Mood) => void;
  /** something was hit; returns false when it cannot move any more */
  knock: (id: string, push: number) => boolean;
  /** everything back in place */
  tidy: () => void;
}

const flatten = (gs: readonly (G | G[])[]): G[] => gs.flat();
/** Move a whole prop. */
export const at = (gs: G[], p: Put): G[] => gs.map((g) => place(g, p));
export const box = (x: number, y: number, z: number, w: number, h: number, d: number): Shape => ({ box: [x, y, z], half: [w / 2, h / 2, d / 2] });
export const orb = (x: number, y: number, z: number, r: number): Shape => ({ ball: [x, y, z], r });

interface Mover {
  thing: Thing;
  node: THREE.Group;
  home: THREE.Vector3;
  t: number;
  push: number;
  on: boolean;
}

type Tick = (dt: number, t: number, mood: Mood) => void;

export class Scenery {
  readonly root = new THREE.Group();
  readonly things: Thing[] = [];
  readonly spots: Spot[] = [];
  readonly doors: P3[] = [];
  private cast: G[] = [];
  private far: G[] = [];
  private movers = new Map<string, Mover>();
  private ticks: Tick[] = [];

  constructor(readonly size: Size) {}

  /** Furniture that never moves. */
  put(...g: (G | G[])[]): this {
    this.cast.push(...flatten(g));
    return this;
  }

  /** Walls and other things that throw no shadow. */
  back(...g: (G | G[])[]): this {
    this.far.push(...flatten(g));
    return this;
  }

  solid(id: string, stuff: Stuff, shapes: Shape[], g: G[] = [], bare = false): this {
    this.things.push({ id, stuff, shapes, bare });
    return this.put(g);
  }

  /** Something that swings, falls or rings. The solids are drawn around the point `p` it hangs or stands on. */
  loose(id: string, stuff: Stuff, p: P3, shapes: Shape[], g: G[], loose: Loose): THREE.Group {
    const node = new THREE.Group();
    node.position.set(...p);
    this.mesh(g, {}, node);
    this.root.add(node);
    const thing: Thing = { id, stuff, loose, shapes: shapes.map((s) => ('ball' in s ? { ball: [s.ball[0] + p[0], s.ball[1] + p[1], s.ball[2] + p[2]] as P3, r: s.r } : { box: [s.box[0] + p[0], s.box[1] + p[1], s.box[2] + p[2]] as P3, half: s.half })) };
    this.things.push(thing);
    this.movers.set(id, { thing, node, home: node.position.clone(), t: 0, push: 0, on: false });
    return node;
  }

  /** A mesh of its own, for things with a special material or a life. */
  mesh(g: G | G[], o: InkOptions | THREE.Material = {}, parent: THREE.Object3D = this.root, shadow = true): THREE.Mesh {
    const m = o instanceof THREE.Material ? o : ink(o);
    const x = new THREE.Mesh(Array.isArray(g) ? weld(g) : g, m);
    x.castShadow = shadow;
    x.receiveShadow = true;
    if (m instanceof THREE.ShaderMaterial) {
      x.layers.set(GLASS);
      x.castShadow = false;
    }
    parent.add(x);
    return x;
  }

  group(p: P3 = [0, 0, 0], parent: THREE.Object3D = this.root): THREE.Group {
    const g = new THREE.Group();
    g.position.set(...p);
    parent.add(g);
    return g;
  }

  spot(id: string, name: string, p: P3, out: P3): this {
    const l = Math.hypot(...out) || 1;
    this.spots.push({ id, name, at: p, out: [out[0] / l, out[1] / l, out[2] / l] });
    return this;
  }

  door(...p: P3[]): this {
    this.doors.push(...p);
    return this;
  }

  tick(fn: Tick): this {
    this.ticks.push(fn);
    return this;
  }

  /** Everything loose rattles along with a fridge, a pipe or a train. What already moves has its own worries. */
  tremble(t: number, k: number): void {
    for (const { node, home, on } of this.movers.values()) {
      if (on || !node.visible) continue;
      node.position.set(home.x + Math.sin(t * 63 + home.y) * 0.022 * k, home.y + Math.abs(Math.sin(t * 47 + home.x * 3)) * 0.04 * k, home.z);
      node.rotation.z = Math.sin(t * 55 + home.x * 2) * 0.045 * k;
    }
  }

  done(id: string, dad: Dad, light: RoomLight, ear: P3, o: { echo?: number; wall?: Stuff; ground?: Stuff } = {}): RoomSet {
    if (this.cast.length) this.mesh(this.cast.splice(0));
    if (this.far.length) this.mesh(this.far.splice(0), {}, this.root, false);
    const { movers, ticks, size } = this;
    ticks.push((dt) => {
      for (const m of movers.values()) if (m.on) move(m, dt, size);
    });
    return {
      id,
      size,
      things: this.things,
      spots: this.spots,
      doors: this.doors,
      ear,
      echo: o.echo ?? 1,
      wall: o.wall ?? 'wall',
      ground: o.ground ?? 'wood',
      root: this.root,
      dad,
      light,
      tick: (dt, t, mood) => {
        for (const f of ticks) f(dt, t, mood);
      },
      knock: (what, push) => {
        const m = movers.get(what);
        if (!m) return false;
        m.on = true;
        if (m.thing.loose!.how !== 'fall' || m.t === 0) m.t = m.thing.loose!.how === 'fall' ? 1e-4 : 0;
        m.push = push || 1;
        return true;
      },
      tidy: () => {
        for (const m of movers.values()) {
          m.on = false;
          m.t = 0;
          m.node.position.copy(m.home);
          m.node.rotation.set(0, 0, 0);
          m.node.visible = true;
        }
      },
    };
  }
}

function move(m: Mover, dt: number, size: Size): void {
  m.t += dt;
  const { t, node, home, push } = m;
  switch (m.thing.loose!.how) {
    case 'swing': {
      const k = Math.exp(-t * 0.9);
      node.rotation.z = Math.sin(t * 5.2) * 0.42 * k * push;
      node.rotation.x = Math.sin(t * 4.1) * 0.12 * k;
      if (k < 0.01) m.on = false;
      break;
    }
    case 'wobble': {
      const k = Math.exp(-t * 2.4);
      node.rotation.z = Math.sin(t * 15) * 0.16 * k * push;
      node.position.y = home.y + Math.abs(Math.sin(t * 15)) * 0.03 * k;
      if (k < 0.01) m.on = false;
      break;
    }
    case 'ring': {
      const k = t < 1.6 ? 1 : Math.exp(-(t - 1.6) * 6);
      node.rotation.z = Math.sin(t * 70) * 0.13 * k;
      node.position.set(home.x + Math.sin(t * 61) * 0.02 * k, home.y + Math.abs(Math.sin(t * 37)) * 0.05 * k, home.z);
      if (k < 0.01) m.on = false;
      break;
    }
    case 'fall': {
      // tips forward, then goes down past the edge of the picture
      const f = Math.max(0, t - 0.12);
      node.rotation.x = Math.min(1.5, t * 2.4);
      node.rotation.z = push * f * 2.2;
      node.position.set(home.x + push * f * 0.5, home.y + 0.9 * f - 10 * f * f, home.z + Math.min(1.8, 0.3 + f * 2.6) * Math.min(1, t * 8));
      if (node.position.y < size.bottom - 2.5) {
        node.visible = false;
        m.on = false;
      }
      break;
    }
    case 'off':
      m.on = false;
  }
}
