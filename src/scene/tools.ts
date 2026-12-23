/** Things from the presents: Kvido the frog, the blue lamp, the net, and small models of all of them for the icons. */
import * as THREE from 'three';
import { ball, disc, lathe, place, rbox, ring, tube, weld } from '../kit/game/three/paint';
import type { GiftId } from '../game/gifts';
import { bands, mould, pair, pill, rod, worm, type G, type P3 } from './forms';
import { BEHIND, Card, GLASS, over } from './glass';
import { ink, tone } from './ink';
import { swatterOf } from './swatter';

const LINE = '#241a3d';
const keep = (g: G): G => {
  g.userData.shared = true;
  return g;
};
/** things that matter in the game are cut out like stickers */
const plain = ink({ sticker: true });
const solid = (g: G | G[], shadow = true): THREE.Mesh => {
  const m = new THREE.Mesh(Array.isArray(g) ? weld(g) : g, plain);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
};

// ---------------------------------------------------------------- the frog

/** Kvido, a borrowed frog with a bow tie. Sits at the origin, looks to +x and up. */
export class Frog {
  readonly root = new THREE.Group();
  private jaw: THREE.Mesh;
  private body = new THREE.Group();
  private tongue: THREE.Mesh;
  private cheeks: THREE.Mesh;
  private lick = 9;
  private to = new THREE.Vector3();
  private from = new THREE.Vector3();
  private seen = 0;
  shown = false;

  constructor() {
    const skin = '#6fcf4f';
    // he must not get lost in the dark corner where he sits
    const lit = 0.34;
    const dark = '#3f9a3a';
    const belly = '#f4f0b8';
    const b: G[] = [
      tone(place(mould(ball(0.42, 4), (v) => { v.x *= 0.92; v.y *= v.y < 0 ? 0.8 : 0.96; v.z *= 1.08; }), { y: 0.34 }), skin, { part: 'frog', glow: lit }),
      tone(place(ball(0.34, 3), { x: 0.14, y: 0.29, sx: 0.9, sz: 1.05, sy: 0.84 }), belly, { part: 'belly', glow: lit }),
      // folded legs and round toes
      ...pair((s) => tone(place(ball(0.21, 3), { x: -0.16, y: 0.17, z: s * 0.36, sx: 1.3, sy: 0.82, sz: 0.7, rz: 0.3 }), skin, { part: `thigh${s}`, glow: lit })),
      ...pair((s) => tone(place(pill(0.05, 0.34, 10), { x: 0.1, y: 0.04, z: s * 0.44, rz: Math.PI / 2, ry: -s * 0.3 }), skin, { part: `sole${s}` })),
      ...[1, -1].flatMap((s) => [0, 1, 2].map((i) => tone(place(ball(0.05, 2), { x: 0.26 + (i === 1 ? 0.05 : 0), y: 0.04, z: s * (0.36 + i * 0.08) }), '#ffb14a', { part: `toe${s}` }))),
      ...pair((s) => tone(worm([[0.2, 0.32, s * 0.24], [0.33, 0.18, s * 0.26], [0.35, 0.03, s * 0.2]], [0.06, 0.05, 0.05], 8, 8), skin, { part: `arm${s}`, glow: lit })),
      // spots on the back
      ...([[-0.3, 0.52, 0.12, 0.07], [-0.34, 0.4, -0.12, 0.09], [-0.2, 0.62, -0.16, 0.06]] as const).map(([x, y, z, r]) => tone(place(ball(r, 2), { x, y, z, sx: 0.5 }), dark, { part: 'spots' })),
      // bow tie
      ...pair((s) => tone(place(new THREE.ConeGeometry(0.08, 0.15, 10) as G, { x: 0.4, y: 0.4, z: s * 0.075, rx: (s * Math.PI) / 2, sx: 0.6 }), '#ff4d5e', { part: 'bow' })),
      tone(place(ball(0.035, 2), { x: 0.42, y: 0.4 }), '#ffd23e', { part: 'knot' }),
      // upper half of the head, eyes on top
      tone(place(mould(new THREE.SphereGeometry(0.36, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2) as G, (v) => { v.y *= 0.6; v.z *= 1.12; }, false), { x: 0.1, y: 0.62 }), skin, { part: 'frog', glow: lit }),
      ...pair((s) => tone(place(ball(0.125, 3), { x: 0.14, y: 0.84, z: s * 0.2 }), skin, { part: 'frog', glow: lit })),
      ...pair((s) => tone(place(ball(0.1, 3), { x: 0.19, y: 0.86, z: s * 0.21 }), '#ffffff', { glow: 0.35, part: `fe${s}` })),
      ...pair((s) => tone(place(ball(0.052, 2), { x: 0.262, y: 0.87, z: s * 0.215, sx: 0.5, sy: 0.72, sz: 1.2 }), LINE, { part: `fp${s}` })),
      ...pair((s) => tone(place(ball(0.013, 1), { x: 0.286, y: 0.888, z: s * 0.215 }), '#ffffff', { glow: 1 })),
      ...pair((s) => tone(place(disc(0.014, 8), { x: 0.455, y: 0.7, z: s * 0.05, ry: Math.PI / 2 }), dark)),
    ];
    this.jaw = solid(tone(place(mould(new THREE.SphereGeometry(0.355, 26, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2) as G, (v) => { v.y *= 0.36; v.z *= 1.12; }, false), {}), belly, { part: 'jaw', glow: lit }));
    this.jaw.position.set(0.1, 0.62, 0);
    const mouth = solid(tone(place(disc(0.35, 26), { rx: -Math.PI / 2, sx: 1, sy: 1.1 }), '#a72a4b', { part: 'maw' }));
    this.jaw.add(mouth);
    this.cheeks = solid(tone(ball(0.17, 3), belly, { part: 'croak' }));
    this.cheeks.position.set(0.3, 0.42, 0);
    this.body.add(solid(b), this.jaw, this.cheeks);
    this.tongue = new THREE.Mesh(weld([tone(place(tube(0.035, 0.05, 1, 8), { y: 0.5 }), '#ff6f91', { part: 'tongue' }), tone(place(ball(0.085, 2), { y: 1 }), '#ff6f91', { part: 'tongue' })]), plain);
    this.tongue.visible = false;
    const card = new Card(1.7, 1.8);
    card.position.set(0.05, 0.5, 0);
    this.root.add(this.body, card);
    this.root.visible = false;
  }

  /** The tongue lives in the room, not on the frog, so it reaches exactly where it should. */
  get string(): THREE.Object3D {
    return this.tongue;
  }

  catch(p: ArrayLike<number>): void {
    this.lick = 0;
    this.to.set(p[0]!, p[1]!, p[2]!);
  }

  update(dt: number, t: number, at: P3): void {
    this.seen += ((this.shown ? 1 : 0) - this.seen) * Math.min(1, dt * 7);
    this.root.visible = this.seen > 0.02;
    this.tongue.visible = false;
    if (!this.root.visible) return;
    this.root.position.set(at[0], at[1] - 1.4 * (1 - this.seen), at[2]);
    this.root.scale.setScalar(0.92);
    this.lick += dt;
    const out = this.lick < 0.3 ? Math.sin(Math.min(1, this.lick / 0.3) * Math.PI) : 0;
    const croak = Math.max(0, Math.sin(t * 2.6)) ** 6;
    this.jaw.rotation.z = -0.75 * out;
    this.cheeks.scale.setScalar(0.55 + 0.75 * croak * (1 - out));
    this.body.scale.y = 1 + 0.05 * Math.sin(t * 5) - 0.1 * out;
    this.body.rotation.z = 0.12 * out;
    if (out > 0.02) {
      this.from.set(at[0] + 0.34, at[1] + 0.56, at[2]);
      const l = this.from.distanceTo(this.to) * out;
      this.tongue.visible = true;
      this.tongue.position.copy(this.from);
      this.tongue.quaternion.setFromUnitVectors(UP, V.copy(this.to).sub(this.from).normalize());
      this.tongue.scale.set(1, l, 1);
    }
  }
}
const UP = new THREE.Vector3(0, 1, 0);
const V = new THREE.Vector3();

// ---------------------------------------------------------------- the lamp

/** Blue light that no mosquito can resist. Hangs on a chain from above, the light is the origin. */
export class Lure {
  readonly root = new THREE.Group();
  private glow: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private seen = 0;
  private spark = 0;
  shown = false;

  constructor() {
    this.root.add(solid(lureParts(true)));
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6) as THREE.BufferGeometry, halo('#6f9bff'));
    this.glow.layers.set(GLASS);
    this.root.add(this.glow, new Card(1.2, 1.8));
    this.root.visible = false;
  }

  zap(): void {
    this.spark = 1;
  }

  update(dt: number, t: number, at: P3): void {
    this.seen += ((this.shown ? 1 : 0) - this.seen) * Math.min(1, dt * 6);
    this.root.visible = this.seen > 0.02;
    this.spark = Math.max(0, this.spark - dt * 4);
    this.root.position.set(at[0], at[1] + (1 - this.seen) * 5, at[2]);
    this.root.rotation.z = Math.sin(t * 1.7) * 0.06;
    this.glow.material.uniforms.uPower!.value = this.seen * (0.5 + 0.08 * Math.sin(t * 9) + 0.5 * this.spark);
  }
}

const lureParts = (chain: boolean): G[] => [
  tone(place(tube(0.13, 0.13, 0.52, 18), {}), '#9fd0ff', { glow: 1, part: 'bulb' }),
  tone(place(lathe([[0, 0.5], [0.09, 0.48], [0.34, 0.3], [0.32, 0.27], [0, 0.3]], 26), {}), '#3b3f7c', { part: 'roof', shine: 0.5 }),
  tone(place(tube(0.29, 0.24, 0.09, 22), { y: -0.31 }), '#3b3f7c', { part: 'dish', shine: 0.4 }),
  ...Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    return tone(rod([Math.cos(a) * 0.26, -0.28, Math.sin(a) * 0.26], [Math.cos(a) * 0.28, 0.29, Math.sin(a) * 0.28], 0.014, 0.014, 5), '#5d64b8', { part: 'bars' });
  }),
  ...[-0.1, 0.1].map((y) => tone(place(ring(0.272, 0.013, 26, 5), { y, rx: Math.PI / 2 }), '#5d64b8', { part: 'bars' })),
  tone(place(ring(0.06, 0.018, 14, 6), { y: 0.55 }), '#c9d2e3', { shine: 0.6 }),
  ...(chain ? [tone(rod([0, 0.6, 0], [0, 9, 0], 0.02, 0.02, 6), '#8c98b3')] : []),
];

/** Light in the air: rings of dots around a source, drawn over the print. */
export const halo = (color: string): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { ...over, uColor: { value: new THREE.Color(color) }, uPower: { value: 1 }, uFar: { value: 26 } },
    vertexShader: 'varying vec2 vP; varying float vDeep; uniform float uFar; void main(){ vP = uv * 2.0 - 1.0; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDeep = -mv.z / uFar; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `precision highp float; varying vec2 vP; varying float vDeep; uniform vec3 uColor; uniform float uPower; ${BEHIND}
      void main(){ if (behind(vDeep, 0.05)) discard; float r = length(vP); if (r > 1.0) discard;
        vec2 q = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / (6.5 * uRatio); vec2 c = cos(q * 6.2831853); float d = 0.5 + 0.25 * (c.x + c.y);
        float k = (1.0 - r) * (1.0 - r); float dots = smoothstep(1.0 - k - 0.12, 1.0 - k + 0.12, d);
        gl_FragColor = vec4(uColor * (0.26 * k + 0.5 * dots * k + 0.18 * dots) * uPower, 1.0); }`,
  });

// ---------------------------------------------------------------- the net

/** Net over dad: a cone hanging from a hoop, transparent, with a real mesh. */
export class Net {
  readonly root = new THREE.Group();
  private skin: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private hoop: THREE.Mesh;
  private seen = 0;
  shown = false;
  /** somebody bounced off it */
  private poke = 0;

  constructor() {
    const pts = Array.from({ length: 15 }, (_, i) => {
      const u = i / 14;
      return new THREE.Vector2(0.06 + 0.94 * u ** 0.62, 1 - u);
    });
    this.skin = new THREE.Mesh(new THREE.LatheGeometry(pts, 40) as THREE.BufferGeometry, new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.FrontSide,
      uniforms: { ...over, uShow: { value: 0 }, uPoke: { value: 0 }, uFar: { value: 26 }, uTime: { value: 0 } },
      vertexShader: 'varying vec2 vP; varying float vDeep; varying float vEdge; uniform float uFar, uTime, uPoke; void main(){ vP = uv; vec3 p = position; float w = sin(uv.x * 100.5 + uTime * 0.8) * 0.02 * (1.0 - uv.y * 0.3) + uPoke * 0.05 * sin(uTime * 40.0 + position.y * 9.0); p.xz *= 1.0 + w; vec4 mv = modelViewMatrix * vec4(p, 1.0); vDeep = -mv.z / uFar; vEdge = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
      fragmentShader: `precision highp float; varying vec2 vP; varying float vDeep; varying float vEdge; uniform float uShow; ${BEHIND}
        void main(){ if (behind(vDeep, 0.006)) discard; if (vP.y < 1.0 - uShow) discard;
          vec2 q = vec2(vP.x * 96.0, vP.y * 34.0); vec2 w = fwidth(q); vec2 f = abs(fract(q) - 0.5);
          float net = max(smoothstep(0.5 - w.x * 1.1, 0.5, f.x), smoothstep(0.5 - w.y * 1.1, 0.5, f.y));
          float hem = 1.0 - smoothstep(0.02, 0.03, 1.0 - vP.y); float rim = 1.0 - smoothstep(0.1, 0.18, vEdge);
          float fold = smoothstep(0.62, 0.7, sin(vP.x * 100.5) * 0.5 + 0.5) * 0.16;
          float a = max(max(net * 0.55, 0.16 + fold), hem * 0.9);
          vec3 c = mix(vec3(1.0), vec3(1.0, 0.72, 0.86), hem);
          gl_FragColor = vec4(mix(c, uInk, rim), max(a, rim)); }`,
    }));
    this.skin.layers.set(GLASS);
    this.hoop = solid([tone(place(ring(0.12, 0.03, 26, 7), { rx: Math.PI / 2 }), '#ff9ec2', { part: 'hoop' }), tone(rod([0, 0, 0], [0, 9, 0], 0.012, 0.012, 5), '#ffffff')], false);
    this.root.add(this.skin, this.hoop);
    this.root.visible = false;
  }

  hit(): void {
    this.poke = 1;
  }

  /** Over what it hangs. */
  over(x: number, y: number, z: number, wide: number, high: number, deep: number): void {
    this.root.position.set(x, y, z);
    this.skin.scale.set(wide, high, deep);
    this.hoop.position.y = high;
  }

  update(dt: number, t: number): void {
    this.seen += ((this.shown ? 1 : 0) - this.seen) * Math.min(1, dt * 5);
    this.poke = Math.max(0, this.poke - dt * 2.6);
    this.root.visible = this.seen > 0.01;
    const u = this.skin.material.uniforms;
    u.uShow!.value = this.seen;
    u.uPoke!.value = this.poke;
    u.uTime!.value = t;
    this.hoop.visible = this.root.visible;
  }
}

// ---------------------------------------------------------------- the parcel

let PARCEL: G | undefined;
/** A present on a parachute made of a handkerchief. The box is the origin. */
export const parcel = (): G => (PARCEL ??= keep(weld([
  tone(rbox(0.42, 0.36, 0.42, 0.03), '#ffd23e', { part: 'box' }),
  tone(rbox(0.44, 0.38, 0.1, 0.02), '#ff4d5e', { part: 'band' }),
  tone(rbox(0.1, 0.38, 0.44, 0.02), '#ff4d5e', { part: 'band' }),
  ...pair((s) => tone(place(ring(0.085, 0.03, 16, 7), { x: s * 0.085, y: 0.235, rz: s * 0.5, sz: 1 }), '#ff4d5e', { part: `loop${s}` })),
  ...chute(),
])));

function chute(): G[] {
  const r = 0.62;
  const out: G[] = [];
  const n = 8;
  for (let i = 0; i < n; i++) {
    const g = new THREE.SphereGeometry(r, 5, 8, (i / n) * Math.PI * 2, (Math.PI * 2) / n, 0, 1.25) as G;
    mould(g, (v) => { v.y *= 0.78; }, false);
    out.push(tone(place(g, { y: 0.72 }), i % 2 ? '#ffffff' : '#ff6b57', { part: `gore${i % 2}${i}` }));
  }
  const y = 0.72 + Math.cos(1.25) * r * 0.78;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    out.push(tone(rod([Math.cos(a) * r * 0.94, y, Math.sin(a) * r * 0.94], [Math.cos(a) * 0.16, 0.18, Math.sin(a) * 0.16], 0.008, 0.008, 4), LINE));
  }
  return out;
}

// ---------------------------------------------------------------- small models for the icons

export const GIFT_MODELS: Record<GiftId, () => G> = {
  velka: () => weld([place(swatterOf('placacka').clone(), { rz: -0.5, rx: -0.1, s: 0.8 }), ...sparks(0.62)]),
  spunty: () => weld([1, -1].flatMap((s) => bands([[s * 0.24, -0.34, 0], [s * 0.2, 0, 0], [s * 0.14, 0.4, 0]], (t) => 0.2 - 0.07 * t, 3, (g, i) => tone(g, ['#ff8a3c', '#ffb14a', '#ff8a3c'][i]!, { part: `plug${s}${i}` }), 18))),
  sit: () => weld([
    tone(place(new THREE.LatheGeometry([[0.04, 0.62], [0.2, 0.5], [0.42, 0.1], [0.55, -0.45], [0.52, -0.45], [0.38, 0.08]].map(([x, y]) => new THREE.Vector2(x, y)), 30) as G, {}), '#ffe3f0', { part: 'net', shine: 0.2 }),
    ...Array.from({ length: 5 }, (_, i) => tone(place(ring(0.2 + i * 0.082, 0.012, 34, 5), { y: 0.46 - i * 0.2, rx: Math.PI / 2 }), '#ff7ab0', { part: 'mesh' })),
    ...Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      return tone(worm([[Math.cos(a) * 0.05, 0.62, Math.sin(a) * 0.05], [Math.cos(a) * 0.43, 0.1, Math.sin(a) * 0.43], [Math.cos(a) * 0.56, -0.45, Math.sin(a) * 0.56]], [0.012], 10, 5), '#ff7ab0', { part: 'mesh' });
    }),
    tone(place(ring(0.1, 0.03, 20, 6), { y: 0.64, rx: Math.PI / 2 }), '#ff4d88'),
  ]),
  sprej: () => weld([
    tone(place(tube(0.26, 0.26, 0.78, 26), { y: -0.16 }), '#5cc85a', { part: 'can', shine: 0.7 }),
    tone(place(tube(0.262, 0.262, 0.3, 26), { y: -0.18 }), '#fff3c4', { part: 'label' }),
    tone(place(lathe([[0.26, 0.23], [0.22, 0.3], [0.13, 0.35], [0, 0.35]], 26), {}), '#c9d2e3', { part: 'neck', shine: 0.8 }),
    tone(place(tube(0.075, 0.09, 0.14, 16), { y: 0.41 }), '#ff4d5e', { part: 'knob' }),
    tone(place(ball(0.1, 2), { x: 0.02, y: -0.16, z: 0.25, sz: 0.3 }), '#241a3d', { part: 'sign' }),
    ...[0, 1, 2].map((i) => tone(place(ball(0.11 + 0.05 * i, 2), { x: -0.2 - i * 0.19, y: 0.46 + 0.04 * i }), '#c9f27a', { part: 'cloud' })),
  ]),
  zaba: () => {
    const f = new Frog();
    const parts: G[] = [];
    f.root.visible = true;
    f.update(1, 0.6, [0, 0, 0]);
    f.root.position.set(0, 0, 0);
    f.root.scale.setScalar(1);
    f.root.updateMatrixWorld(true);
    f.root.traverse((n) => {
      if (n instanceof THREE.Mesh) parts.push((n.geometry as G).clone().applyMatrix4(n.matrixWorld) as G);
    });
    return place(weld(parts), { y: -0.45, ry: 0.5 });
  },
  lampa: () => place(weld(lureParts(false)), { s: 1.05, y: -0.1 }),
  hodinky: () => weld([
    tone(place(tube(0.46, 0.46, 0.12, 36), { rx: Math.PI / 2 }), '#ffd23e', { part: 'case', shine: 0.6 }),
    tone(place(ring(0.45, 0.06, 40, 8), { z: 0.05 }), '#f2b92e', { part: 'case2', shine: 0.7 }),
    tone(place(disc(0.4, 36), { z: 0.075 }), '#fffaf0', { part: 'dial', glow: 0.3 }),
    ...Array.from({ length: 12 }, (_, i) => tone(place(rbox(i % 3 ? 0.02 : 0.035, 0.07, 0.01, 0.003), { x: Math.sin((i / 6) * Math.PI) * 0.33, y: Math.cos((i / 6) * Math.PI) * 0.33, z: 0.08, rz: (-i / 6) * Math.PI }), LINE)),
    tone(rod([0, 0, 0.09], [-0.12, 0.14, 0.09], 0.024, 0.016, 6), LINE),
    tone(rod([0, 0, 0.095], [0.22, 0.1, 0.095], 0.018, 0.01, 6), '#ff4d5e'),
    tone(place(ball(0.035, 2), { z: 0.09 }), LINE),
    tone(place(tube(0.05, 0.06, 0.1, 12), { y: 0.53 }), '#f2b92e', { shine: 0.5 }),
    tone(place(ring(0.1, 0.026, 22, 7), { y: 0.65 }), '#f2b92e', { shine: 0.5 }),
    // it sleeps as well
    ...pair((s) => tone(worm([[s * 0.2 - 0.06, -0.08, 0.09], [s * 0.2, -0.12, 0.09], [s * 0.2 + 0.06, -0.08, 0.09]], [0.014], 8, 5), LINE)),
  ]),
};

const sparks = (r: number): G[] => [0.6, 1.4, 2.3].map((a) => tone(rod([Math.cos(a) * r, Math.sin(a) * r, 0], [Math.cos(a) * (r + 0.2), Math.sin(a) * (r + 0.2), 0], 0.03, 0.012, 6), '#ffe14d', { glow: 1, part: 'spark' }));

