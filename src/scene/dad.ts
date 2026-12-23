/**
 * Dad. He falls asleep anywhere, so the head, the hands and the feet are the same everywhere and every room only
 * lays the rest of him differently. The face looks to +z and up is +y; the head is about one unit tall.
 */
import * as THREE from 'three';
import { ball, disc, place, rbox, ring, tube, weld } from '../kit/game/three/paint';
import { bands, mould, pair, pill, worm, type G, type P3 } from './forms';
import { GLASS, glass } from './glass';
import { ink, tone } from './ink';

export const SKIN = '#f6b88c';
const SKIN2 = '#e8956e';
const HAIR = '#5b3a2e';
const LINE = '#241a3d';

export type Cap = 'none' | 'nightcap' | 'nightcapL' | 'towel' | 'straw' | 'paper' | 'lamp';

/** 0 = fast asleep, 1 = wide awake */
export interface Face {
  /** 0 … 1, how far the eyes are open; one eye can peep on its own */
  left: number;
  right: number;
  /** where he looks, −1 … 1 */
  look: number;
  /** −1 angry … 1 worried */
  brow: number;
  /** 0 closed … 1 wide open */
  mouth: number;
  /** 0 … 1 lips trembling while breathing out */
  flutter: number;
  /** bubble at the nose, 0 … 1 */
  bubble: number;
}

const BUMPS: { at: P3; r: number }[] = [
  { at: [0.05, -0.0, 0.69], r: 0.075 },
  { at: [-0.18, 0.38, 0.33], r: 0.08 },
  { at: [0.38, -0.06, 0.32], r: 0.075 },
  { at: [0.12, 0.49, 0.13], r: 0.07 },
  { at: [-0.4, -0.12, 0.28], r: 0.07 },
  { at: [0.27, 0.36, 0.28], r: 0.065 },
  { at: [-0.05, 0.43, 0.27], r: 0.06 },
  { at: [-0.32, 0.27, 0.31], r: 0.06 },
];

const keep = (g: G): G => {
  g.userData.shared = true;
  return g;
};

const STUBBLE = `float chin = smoothstep(-0.06, -0.13, vAt.y - abs(vAt.x) * 0.12) * smoothstep(0.02, 0.12, vAt.z);
if (vFinish.y < 0.06 && vFinish.y > 0.04 && chin > 0.0) { vec2 q = vec2(atan(vAt.x, vAt.z) * 21.0, vAt.y * 40.0); q.x += 0.5 * mod(floor(q.y), 2.0); q = fract(q) - 0.5; if (length(q) < 0.24 * chin) diffuseColor.rgb = vec3(0.42, 0.2, 0.17); }`;

export class Dad {
  readonly head = new THREE.Group();
  private lids: THREE.Mesh[] = [];
  private pupils: THREE.Mesh[] = [];
  private brows: THREE.Mesh[] = [];
  private mouth = new THREE.Group();
  private lip: THREE.Mesh;
  private stache: THREE.Mesh;
  private lows: THREE.Mesh[] = [];
  private bubble: THREE.Mesh;
  private bumps: THREE.Mesh[] = [];
  private grown: number[] = [];
  readonly face: Face = { left: 0, right: 0, look: 0, brow: 0, mouth: 0.2, flutter: 0, bubble: 0 };
  /** how many bites he already has */
  bites = 0;
  /** earplugs: with them he hears nothing */
  readonly plugs: THREE.Mesh;
  private t = 0;

  constructor(cap: Cap = 'none') {
    const m = ink({ coat: STUBBLE });
    const add = (g: G, parent: THREE.Object3D = this.head): THREE.Mesh => {
      const x = new THREE.Mesh(g, m);
      x.castShadow = x.receiveShadow = true;
      parent.add(x);
      return x;
    };
    add((HEAD ??= keep(skull())));
    if (cap === 'none' || cap === 'paper' || cap === 'lamp') add((TOP ??= keep(hair(true))));
    else add((SIDES ??= keep(hair(false))));
    for (const s of [1, -1] as const) {
      const at: P3 = [s * 0.175, 0.105, 0.395];
      const eye = new THREE.Group();
      eye.position.set(...at);
      this.head.add(eye);
      add((EYE ??= keep(tone(ball(0.112, 3), '#ffffff', { glow: 0.3 }))), eye).castShadow = false;
      const p = add((PUPIL ??= keep(weld([tone(place(ball(0.044, 2), { z: 0.092, sz: 0.5 }), LINE), tone(place(ball(0.014, 1), { x: 0.016, y: 0.018, z: 0.116 }), '#ffffff', { glow: 1 })]))), eye);
      this.pupils.push(p);
      const low = add((LOW ??= keep(tone(half(0.119), SKIN, { part: 'low' }))), eye);
      this.lows.push(low);
      const lid = add((LID ??= keep(weld([tone(half(0.121), SKIN2, { part: 'lid' }), tone(place(ring(0.121, 0.012, 20, 6, Math.PI), { rx: Math.PI / 2 }), LINE)]))), eye);
      this.lids.push(lid);
      const b = add(s > 0 ? (BROW ??= keep(brow(1))) : (BROW2 ??= keep(brow(-1))));
      b.position.set(s * 0.175, 0.275, 0.42);
      this.brows.push(b);
    }
    this.mouth.position.set(0, -0.31, 0.44);
    this.head.add(this.mouth);
    add((MOUTH ??= keep(weld([
      tone(place(ball(0.14, 3), { sz: 0.34, sx: 1.08 }), '#4a0f2c', { part: 'throat' }),
      tone(place(ball(0.085, 2), { y: -0.06, z: 0.03, sz: 0.4, sy: 0.6 }), '#f0647c', { part: 'tongue', shine: 0.3 }),
      tone(place(rbox(0.15, 0.045, 0.02, 0.01), { y: 0.085, z: 0.048 }), '#ffffff', { glow: 0.4 }),
    ]))), this.mouth);
    this.lip = add((LIP ??= keep(tone(worm([[-0.15, 0.02, 0.0], [-0.09, -0.1, 0.02], [0, -0.135, 0.03], [0.09, -0.1, 0.02], [0.15, 0.02, 0.0]], [0.025, 0.042, 0.048, 0.042, 0.025], 14, 8), SKIN2, { part: 'lip' }))), this.head);
    this.lip.position.copy(this.mouth.position);
    this.stache = add((STACHE ??= keep(moustache())));
    this.bubble = new THREE.Mesh((BUBBLE ??= keep(tone(place(ball(0.2, 3), { x: 0.14, y: -0.14 }), '#bfeaff'))), glass({ alpha: 0.4, round: true }));
    this.bubble.layers.set(GLASS);
    this.bubble.position.set(0.06, -0.07, 0.62);
    this.head.add(this.bubble);
    this.plugs = add((PLUGS ??= keep(weld([1, -1].flatMap((s) => [tone(place(tube(0.05, 0.07, 0.16, 16), { x: s * 0.6, y: 0.02, z: 0.05, rz: s * -1.35 }), '#ff9a3c', { part: `plug${s}` }), tone(place(ball(0.068, 2), { x: s * 0.68, y: 0.04, z: 0.05 }), '#ffd23e', { part: `plug2${s}`, shine: 0.4 })])))));
    this.plugs.visible = false;
    const hat = capOf(cap);
    if (hat) add(hat);
    BUMPS.forEach((b, i) => {
      const x = add((BUMP ??= keep(weld([tone(place(ball(1, 2), { sz: 0.62 }), '#ff5a4f', { shine: 0.6, part: 'bump' }), tone(place(ball(0.3, 1), { z: 0.6, sz: 0.5 }), '#ffd0c0', { part: 'bump2' })]))));
      x.position.set(...b.at);
      x.lookAt(new THREE.Vector3(...b.at).multiplyScalar(2));
      x.visible = false;
      this.bumps.push(x);
      this.grown[i] = 0;
    });
    this.update(0);
  }

  update(dt: number): void {
    this.t += dt;
    const f = this.face;
    [f.left, f.right].forEach((open, i) => {
      // 0.42 = the rims meet, −0.6 = wide open
      this.lids[i]!.rotation.x = 0.42 - open * 1.02;
      // more than open: the eyes pop out
      const pop = Math.max(0, open - 1);
      this.lows[i]!.rotation.x = Math.PI - 0.42 + pop * 0.8;
      this.lids[i]!.parent!.scale.setScalar(1 + 0.42 * pop);
      const p = this.pupils[i]!;
      p.rotation.y = f.look * 0.62;
      p.visible = open > 0.08;
      const b = this.brows[i]!;
      const s = i ? -1 : 1;
      b.position.y = 0.275 + 0.05 * open + 0.02 * f.brow + 0.07 * pop;
      b.rotation.z = s * (f.brow < 0 ? -f.brow * 0.42 : -f.brow * 0.35);
    });
    const shake = f.flutter * Math.sin(this.t * 58) * 0.012;
    const open = Math.max(0.05, f.mouth);
    this.mouth.scale.set(0.72 + 0.34 * open, open, 1);
    this.lip.scale.set(0.72 + 0.34 * open, 0.42 + 0.62 * open, 1);
    this.lip.position.y = -0.31 + shake * 2;
    this.stache.position.y = shake;
    this.stache.rotation.z = shake * 0.8;
    const b = f.bubble;
    this.bubble.visible = b > 0.03;
    this.bubble.scale.setScalar(Math.max(0.01, b));
    for (let i = 0; i < this.bumps.length; i++) {
      const want = i < this.bites ? 1 : 0;
      const g = (this.grown[i] = this.grown[i]! + (want - this.grown[i]!) * Math.min(1, dt * 5));
      const x = this.bumps[i]!;
      x.visible = g > 0.02;
      // swells, then throbs a little
      x.scale.setScalar(BUMPS[i]!.r * g * (1 + 0.35 * Math.sin(Math.min(1, g) * Math.PI) + 0.05 * Math.sin(this.t * 5 + i)));
    }
  }
}

let HEAD: G | undefined;
let TOP: G | undefined;
let SIDES: G | undefined;
let EYE: G | undefined;
let PUPIL: G | undefined;
let LOW: G | undefined;
let LID: G | undefined;
let BROW: G | undefined;
let BROW2: G | undefined;
let MOUTH: G | undefined;
let LIP: G | undefined;
let STACHE: G | undefined;
let BUBBLE: G | undefined;
let BUMP: G | undefined;
let PLUGS: G | undefined;

const half = (r: number): G => new THREE.SphereGeometry(r, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2);

/** Egg with cheeks, a big nose and ears. The faint shine of the face marks where the beard may grow. */
function skull(): G {
  const egg = mould(ball(0.5, 4), (v) => {
    const y = v.y / 0.5;
    const low = Math.max(0, -y);
    v.x *= 0.94 + 0.17 * Math.sin(Math.min(1, low * 1.35) * Math.PI * 0.85) - 0.05 * Math.max(0, y);
    v.z *= 0.95 + 0.04 * low;
    v.y *= y > 0 ? 1.04 : 1.0;
  });
  return weld([
    tone(egg, SKIN, { shine: 0.05, part: 'head' }),
    tone(place(ball(0.17, 3), { y: -0.02, z: 0.535, sx: 0.98, sy: 0.88, sz: 1.02 }), '#f59c78', { shine: 0.5, part: 'nose' }),
    ...pair((s) => tone(place(ball(0.085, 2), { x: s * 0.125, y: -0.055, z: 0.5, sy: 0.8 }), '#f59c78', { part: 'nose' })),
    ...pair((s) => tone(place(disc(0.03, 10), { x: s * 0.062, y: -0.142, z: 0.61, rx: 1.1 }), '#7c3040')),
    ...pair((s) => tone(place(ball(0.13, 3), { x: s * 0.49, y: 0.01, z: -0.02, sx: 0.42, sz: 0.72, sy: 1.12 }), SKIN, { part: `ear${s}` })),
    ...pair((s) => tone(place(ball(0.075, 2), { x: s * 0.515, y: 0.01, z: 0.025, sx: 0.42, sz: 0.62, sy: 1.12 }), SKIN2, { part: `ear2${s}` })),
    // rosy cheeks
    ...pair((s) => tone(place(ball(0.1, 2), { x: s * 0.325, y: -0.1, z: 0.36, sz: 0.4, sx: 0.98, ry: s * 0.7 }), '#f79a7e', { part: 'head' })),
  ]);
}

/** A wreath of hair around a bald top; `wild` adds the last three brave ones. */
function hair(wild: boolean): G {
  const out: G[] = [];
  for (let i = 0; i <= 14; i++) {
    const a = -1.72 + (i / 14) * 3.44;
    // from ear to ear around the back
    const x = Math.sin(a + Math.PI) * 0.45;
    const z = Math.cos(a + Math.PI) * 0.43 - 0.03;
    const side = Math.abs(a) / 1.72;
    const r = 0.135 - 0.05 * side ** 3 + 0.02 * Math.sin(i * 2.3);
    out.push(tone(place(ball(r, 2), { x, y: 0.16 + 0.05 * Math.cos(i * 1.7) + 0.05 * side, z, sy: 1.25 }), HAIR, { part: 'hair' }));
    if (side < 0.8) out.push(tone(place(ball(r * 0.95, 2), { x: x * 0.95, y: -0.1, z }), HAIR, { part: 'hair' }));
  }
  if (wild)
    for (const [x, dx, h] of [[-0.07, -0.16, 0.2], [0.01, 0.05, 0.25], [0.08, 0.19, 0.19]] as const) out.push(tone(worm([[x, 0.5, 0.02], [x + dx * 0.35, 0.5 + h * 0.8, 0.03], [x + dx, 0.5 + h, 0.06], [x + dx * 1.35, 0.5 + h * 0.8, 0.1]], [0.012, 0.011, 0.01, 0.005], 12, 6), HAIR, { part: 'hair' }));
  return weld(out);
}

function moustache(): G {
  return weld([
    ...pair((s) =>
      tone(
        worm(
          [[s * 0.015, -0.17, 0.575], [s * 0.12, -0.2, 0.565], [s * 0.25, -0.215, 0.475], [s * 0.35, -0.17, 0.385], [s * 0.405, -0.09, 0.335]],
          [0.062, 0.082, 0.072, 0.045, 0.012],
          18,
          12,
        ),
        HAIR,
        { part: 'stache', shine: 0.18 },
      ),
    ),
  ]);
}

const brow = (s: 1 | -1): G => tone(worm([[-s * 0.1, -0.012, 0.03], [0, 0.03, 0.035], [s * 0.115, -0.01, -0.02]], [0.032, 0.042, 0.018], 10, 8), HAIR, { part: `brow${s}` });

// ---------------------------------------------------------------- what he has on his head

const caps = new Map<Cap, G>();
function capOf(cap: Cap): G | null {
  if (cap === 'none') return null;
  let g = caps.get(cap);
  if (!g) caps.set(cap, (g = keep(weld(makeCap(cap)))));
  return g;
}

function makeCap(cap: Cap): G[] {
  switch (cap) {
    // for a head that lies on its other ear
    case 'nightcapL':
      return makeCap('nightcap').map((g) => place(g, { sx: -1 }));
    case 'nightcap': {
      const pts: P3[] = [[0, 0.24, -0.06], [0.0, 0.5, -0.08], [0.1, 0.78, -0.07], [0.36, 0.92, 0.0], [0.62, 0.8, 0.08], [0.74, 0.54, 0.12]];
      const fat = (t: number) => (t < 0.22 ? 0.525 : 0.03 + 0.495 * (1 - ((t - 0.22) / 0.78) ** 0.9) ** 0.8);
      const out: G[] = bands(pts, fat, 9, (g, i) => tone(g, i % 2 ? '#ffffff' : '#4f7de0', { part: `cap${i}` }), 28, 4);
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        out.push(tone(place(ball(0.088, 2), { x: Math.cos(a) * 0.505, y: 0.27 - Math.sin(a) * 0.04, z: Math.sin(a) * 0.495 - 0.045 }), '#ffffff', { part: 'brim' }));
      }
      out.push(tone(place(ball(0.125, 3), { x: 0.73, y: 0.43, z: 0.12 }), '#ffd23e', { part: 'pom' }));
      return out;
    }
    case 'towel': {
      const out: G[] = [];
      for (let i = 0; i < 4; i++) out.push(tone(place(ring(0.45 - i * 0.055, 0.105, 28, 12), { y: 0.33 + i * 0.13, rx: Math.PI / 2, ry: 0.09 * (i % 2 ? 1 : -1), rz: i }), i % 2 ? '#ffffff' : '#ff9eb8', { part: `towel${i}` }));
      out.push(tone(place(ball(0.3, 3), { y: 0.7, sy: 0.66 }), '#ff9eb8', { part: 'towel' }));
      return out;
    }
    case 'straw':
      return [
        tone(place(mould(new THREE.CylinderGeometry(0.86, 0.86, 0.035, 44, 1), (v) => { const r = Math.hypot(v.x, v.z); v.y += 0.09 * Math.sin(Math.atan2(v.z, v.x) * 3) * r - 0.1 * r * r; }, false), { y: 0.44, z: -0.1, rx: -0.32 }), '#ffd873', { part: 'brim' }),
        tone(place(ball(0.47, 3), { y: 0.45, z: -0.12, rx: -0.32, s: 1.08, sy: 0.84 }), '#ffcb52', { part: 'crown' }),
        tone(place(ring(0.475, 0.045, 32, 8), { y: 0.47, z: -0.11, rx: Math.PI / 2 - 0.32, s: 1.08 }), '#ff5a5a', { part: 'ribbon' }),
      ];
    case 'paper': {
      // folded from yesterday's newspaper
      const boat = mould(new THREE.ConeGeometry(0.62, 0.52, 4, 4), (v) => { v.z *= 0.62; }, false);
      return [
        tone(place(boat, { y: 0.6, ry: Math.PI / 4 }), '#f6f1e2', { part: 'hat' }),
        ...pair((s) => tone(place(rbox(0.92, 0.17, 0.02, 0.005), { y: 0.38, z: s * 0.33, rx: s * 0.22 }), '#fffdf4')),
        ...[0, 1, 2].map((i) => tone(place(rbox(0.6 - i * 0.12, 0.02, 0.01, 0.002), { x: -0.06, y: 0.43 - i * 0.045, z: 0.345 + i * 0.01, rx: 0.22 }), '#8a86a0')),
      ];
    }
    case 'lamp':
      return [
        tone(place(ring(0.475, 0.035, 32, 8), { y: 0.3, rx: Math.PI / 2 - 0.12 }), '#ff5a5a', { part: 'strap' }),
        tone(place(rbox(0.22, 0.17, 0.13, 0.03), { y: 0.36, z: 0.46, rx: -0.3 }), '#3b3f5c', { shine: 0.4 }),
        tone(place(disc(0.066, 16), { y: 0.378, z: 0.532, rx: -0.3 }), '#fff3b0', { glow: 1 }),
      ];
    default:
      return [];
  }
}

// ---------------------------------------------------------------- the rest of him

/** Striped sleeve or trouser leg through the points. */
export function limb(points: readonly P3[], r0: number, r1: number, colors: readonly [string, string], stripes = 7, name = 'limb'): G[] {
  return bands(points, (t) => r0 + (r1 - r0) * t, stripes, (g, i) => tone(g, colors[i % 2]!, { part: `${name}${i % 2}` }), 16, 4);
}

/** Hand, wrist at the origin, fingers along +x, palm to −y. */
export function hand(name = 'hand', curl = 0.35): G[] {
  const out: G[] = [tone(place(ball(0.13, 3), { x: 0.1, sy: 0.58, sz: 0.95 }), SKIN, { part: name })];
  for (let i = 0; i < 4; i++) {
    const z = -0.09 + i * 0.06;
    const l = i === 1 || i === 2 ? 0.17 : 0.14;
    out.push(tone(worm([[0.17, 0.0, z], [0.17 + l * 0.6, -0.02 - curl * 0.05, z * 1.12], [0.17 + l, -0.05 - curl * 0.12, z * 1.16]], [0.042, 0.041, 0.034], 7, 9), SKIN, { part: `${name}f${i}` }));
  }
  out.push(tone(worm([[0.06, -0.01, 0.1], [0.13, -0.03, 0.17], [0.2, -0.05, 0.175]], [0.045, 0.042, 0.034], 7, 9), SKIN, { part: `${name}t` }));
  return out;
}

/** Bare foot, heel at the origin, sole down, toes along +z; `side` −1 mirrors it. */
export function foot(name = 'foot', side: 1 | -1 = 1): G[] {
  const out: G[] = [
    tone(place(ball(0.14, 3), { y: 0.02, sy: 0.95 }), SKIN, { part: name }),
    tone(place(pill(0.13, 0.46, 14), { rx: Math.PI / 2, z: 0.17, sy: 1, sz: 0.62 }), SKIN, { part: name }),
  ];
  [[-0.1, 0.07], [-0.035, 0.05], [0.02, 0.046], [0.068, 0.042], [0.112, 0.037]].forEach(([x, r], i) => out.push(tone(place(ball(r!, 2), { x: x!, y: 0.02, z: 0.41 - i * 0.022 + (i ? 0 : 0.01) }), SKIN, { part: `${name}t${i}` })));
  return side < 0 ? out.map((g) => place(g, { sx: -1 })) : out;
}

/** Torso in striped pyjamas: a soft lump with stripes across the given axis. */
export function torso(w: number, h: number, d: number): G {
  return tone(mould(new THREE.SphereGeometry(0.5, 40, 26) as G, (v) => {
    const p = 0.72;
    v.set(Math.sign(v.x) * Math.abs(v.x * 2) ** p * 0.5 * w, Math.sign(v.y) * Math.abs(v.y * 2) ** p * 0.5 * h, Math.sign(v.z) * Math.abs(v.z * 2) ** p * 0.5 * d);
  }), '#4f7de0', { part: 'torso' });
}
/** GLSL of its stripes. */
export const pyjamas = (axis: 'x' | 'y' | 'z', step = 0.36, color = '1.0, 1.0, 1.0'): string => `{ float k = vAt.${axis} / ${step.toFixed(3)}; float w = fwidth(k); float f = abs(fract(k) - 0.5) * 2.0; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${color}), smoothstep(0.5 - w, 0.5 + w, f)); }`;
