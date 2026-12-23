/** What flies around: dust, stars, notes, noise on its way to dad's ear, sparks. */
import * as THREE from 'three';
import { ball, place, tube, weld } from '../kit/game/three/paint';
import { Solids } from '../kit/game/three/particles';
import type { P3, Stuff } from '../game/place';
import { cut, type G } from './forms';
import { GLASS } from './glass';
import { ink, tone } from './ink';
import { helmetOf } from './mosquito';
import { starShape } from './swarm';

const R = (a: number, b: number): number => a + Math.random() * (b - a);

/** colour of the dust that comes off */
const DUST: Record<Stuff, string[]> = {
  wall: ['#ffffff', '#f3e6d0'], tile: ['#ffffff', '#dfe9ff'], wood: ['#f0c48a', '#ffe3b8'], metal: ['#ffffff', '#cfd8ea'], glass: ['#dff4ff', '#ffffff'], china: ['#ffffff', '#ffe9e0'],
  soft: ['#ffffff', '#ffe0ea'], paper: ['#fffdf0', '#ffffff'], plant: ['#b9ec8a', '#8fd46a'], water: ['#bfeaff', '#ffffff'], skin: ['#ffd9c0', '#ffffff'], air: ['#ffffff', '#ffffff'],
};

const note = (): G => weld([
  tone(place(ball(0.5, 2), { x: -0.18, y: -0.55, sx: 0.62, sy: 0.46, sz: 0.3, rz: 0.35 }), '#ffffff', { part: 'note', glow: 1 }),
  tone(place(tube(0.05, 0.05, 1.1, 6), { x: 0.1, y: 0.02 }), '#ffffff', { part: 'note', glow: 1 }),
  tone(place(cut([[0, 0], [0.42, -0.18], [0.46, -0.5], [0.3, -0.32], [0, -0.26]]), { x: 0.08, y: 0.57 }), '#ffffff', { part: 'note', glow: 1 }),
]);

const heart = (): [number, number][] => {
  const p: [number, number][] = [];
  for (let i = 0; i < 26; i++) {
    const t = (i / 26) * Math.PI * 2;
    p.push([(16 * Math.sin(t) ** 3) / 17, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17]);
  }
  return p;
};

interface Wave {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  from: THREE.Vector3;
  to: THREE.Vector3;
  t: number;
  long: number;
  stop: number;
  big: number;
}

const WAVE_FRAG = `precision highp float; varying vec2 vP; uniform vec3 uColor, uInk; uniform float uAlpha, uRatio;
void main(){ vec2 q = vP + vec2(1.35, 0.0); float r = length(q); float a = atan(q.y, q.x); float w = fwidth(r);
  if (abs(a) > 0.52) discard;
  float best = 1.0; for (int i = 0; i < 3; i++) { best = min(best, abs(r - 0.75 - float(i) * 0.5)); }
  float cap = smoothstep(0.52, 0.47, abs(a));
  float body = 1.0 - smoothstep(0.1, 0.1 + w, best); float line = 1.0 - smoothstep(0.1 + 1.6 * w * uRatio, 0.1 + 1.6 * w * uRatio + w, best);
  if (line * cap < 0.02) discard; gl_FragColor = vec4(mix(uInk, uColor, body), line * cap * uAlpha); }`;

interface Bolt {
  mesh: THREE.Mesh;
  t: number;
}

const A = new THREE.Vector3();
const B = new THREE.Vector3();
const C = new THREE.Vector3();
const Q = new THREE.Quaternion();
const Z1 = new THREE.Vector3(0, 0, 1);

export class Fx {
  readonly root = new THREE.Group();
  private puffs: Solids;
  private stars: Solids;
  private notes: Solids;
  private hearts: Solids;
  private helmets: Solids;
  private waves: Wave[] = [];
  private bolts: Bolt[] = [];
  /** fewer bits on slower machines */
  thin = 1;

  constructor() {
    const two = ink({ side: THREE.DoubleSide });
    this.puffs = new Solids(tone(ball(0.5, 2), '#ffffff', { part: 'puff' }), 120, { material: ink(), cast: false });
    this.stars = new Solids(tone(cut(starShape(0.5)), '#ffffff', { glow: 1, part: 'star' }), 60, { material: two });
    this.notes = new Solids(note(), 24, { material: two });
    this.hearts = new Solids(tone(cut(heart()), '#ffffff', { glow: 1, part: 'heart' }), 24, { material: two });
    this.helmets = new Solids(place(helmetOf().clone(), { x: -0.14, y: -0.2 }), 4, { material: ink(), cast: true });
    for (const s of this.all) {
      s.gravity = 6;
      this.root.add(s.mesh);
    }
    for (let i = 0; i < 7; i++) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2) as THREE.BufferGeometry, new THREE.ShaderMaterial({
        transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uColor: { value: new THREE.Color() }, uInk: { value: new THREE.Color().setRGB(0.075, 0.055, 0.15) }, uAlpha: { value: 1 }, uRatio: { value: 1 } },
        vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: WAVE_FRAG,
      }));
      mesh.layers.set(GLASS);
      mesh.renderOrder = 8;
      mesh.visible = false;
      this.root.add(mesh);
      this.waves.push({ mesh, from: new THREE.Vector3(), to: new THREE.Vector3(), t: 9, long: 1, stop: 1, big: 1 });
    }
  }

  private get all(): Solids[] {
    return [this.puffs, this.stars, this.notes, this.hearts, this.helmets];
  }

  /** The knight loses his helmet. */
  thimble(at: ArrayLike<number>): void {
    this.helmets.add({ x: at[0]!, y: at[1]! + 0.2, z: at[2]! + 0.2, vx: R(-1.6, 1.6), vy: 4.4, vz: 1.2, size: 0.95, life: 1.5, gravity: 1.7, spin: R(7, 12), colors: ['#ffffff'], rise: 0.01, end: 1 });
  }

  /** Air moved by a hand. */
  swoosh(at: ArrayLike<number>): void {
    for (let i = 0; i < 5; i++) this.puffs.add({ x: at[0]! + R(-0.4, 0.4), y: at[1]! + R(-0.3, 0.3), z: at[2]! + 0.3, vx: R(-2.4, 2.4), vy: R(0.2, 1.4), size: R(0.12, 0.24), life: R(0.28, 0.45), drag: 3, colors: ['#ffffff'], rise: 0.1 });
  }

  /** Dust off a surface. */
  dust(at: P3, out: P3, stuff: Stuff, strong = 1): void {
    const n = Math.round((stuff === 'air' ? 4 : 7) * strong * this.thin);
    const colors = DUST[stuff];
    A.set(...out);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + R(-0.3, 0.3);
      // along the surface and a bit away from it
      B.set(Math.cos(a), Math.sin(a), 0);
      Q.setFromUnitVectors(Z1, A);
      B.applyQuaternion(Q);
      const v = R(1.6, 2.8) * strong ** 0.5;
      this.puffs.add({ x: at[0] + B.x * 0.25, y: at[1] + B.y * 0.25, z: at[2] + B.z * 0.25 + 0.1, vx: B.x * v + A.x * 0.7, vy: B.y * v + A.y * 0.7 + 0.2, vz: B.z * v + A.z * 0.7, size: R(0.16, 0.34) * strong ** 0.4, life: R(0.32, 0.55), drag: 5, colors: [colors[i % colors.length]!], rise: 0.12, end: 0 });
    }
  }

  splash(at: P3): void {
    for (let i = 0; i < 9 * this.thin; i++) this.puffs.add({ x: at[0], y: at[1], z: at[2] + 0.1, vx: R(-1.6, 1.6), vy: R(1.6, 3.6), vz: R(-0.2, 1.4), size: R(0.08, 0.2), life: R(0.4, 0.75), gravity: 1.3, colors: ['#9fdcff'], rise: 0.05 });
  }

  burst(at: ArrayLike<number>, colors: string[], n = 7, speed = 3.4): void {
    for (let i = 0; i < n * this.thin; i++) {
      const a = (i / n) * Math.PI * 2 + R(-0.25, 0.25);
      this.stars.add({ x: at[0]!, y: at[1]!, z: at[2]! + 0.25, vx: Math.cos(a) * speed * R(0.7, 1.15), vy: Math.sin(a) * speed * R(0.7, 1.15) + 1, vz: R(0.2, 1.8), size: R(0.18, 0.36), life: R(0.5, 0.85), drag: 2.2, gravity: 0.8, spin: R(-9, 9), colors: [colors[i % colors.length]!], rise: 0.08 });
    }
  }

  /** A tune on its way to dad. */
  toot(from: ArrayLike<number>, ear: P3, color = '#ffd23e'): void {
    const life = 0.9;
    this.notes.add({ x: from[0]! + R(-0.1, 0.1), y: from[1]! + R(0, 0.2), z: from[2]! + 0.2, vx: (ear[0] - from[0]!) / life, vy: (ear[1] - from[1]!) / life + R(0.1, 0.6), vz: (ear[2] - from[2]!) / life + 0.4, gravity: 0.1, size: R(0.26, 0.38), life, spin: R(-1.5, 1.5), colors: [color], rise: 0.15 });
  }

  love(at: ArrayLike<number>, n = 3): void {
    for (let i = 0; i < n; i++) this.hearts.add({ x: at[0]! + R(-0.3, 0.3), y: at[1]! + 0.2, z: at[2]! + 0.2, vx: R(-0.4, 0.4), vy: R(0.8, 1.5), vz: 0.2, size: R(0.13, 0.22), life: R(0.8, 1.2), delay: i * 0.09, spin: R(-1, 1), colors: ['#ff6f9f'], rise: 0.2 });
  }

  /** Smelly cloud that rolls through the whole picture. */
  spray(left: number, right: number, low: number, high: number): void {
    const n = Math.round(46 * this.thin);
    for (let i = 0; i < n; i++) {
      const u = i / n;
      this.puffs.add({ x: left + (right - left) * u, y: R(low, high), z: R(1, 4), vx: R(0.6, 1.8), vy: R(-0.2, 0.5), size: R(0.6, 1.25), life: R(0.9, 1.5), delay: u * 0.55, drag: 1, colors: ['#d8f58a', '#b5e05c'], rise: 0.3 });
    }
  }

  /** Noise flies to the ear. `heard` = how much of it gets there, the rest drowns in the snore. */
  noise(from: P3, ear: P3, loud: number, heard: number, ratio: number): void {
    if (loud < 4) return;
    let w = this.waves[0]!;
    for (const x of this.waves) if (x.t / x.long > w.t / w.long) w = x;
    w.from.set(from[0], from[1], from[2] + 0.4);
    w.to.set(ear[0], ear[1] + 0.2, ear[2] + 0.4);
    w.long = 0.3 + w.from.distanceTo(w.to) * 0.035;
    w.t = 0;
    const share = heard / Math.max(1, loud);
    w.stop = share < 0.3 ? 0.55 : 1;
    w.big = Math.min(1.5, 0.38 + loud * 0.032);
    const u = w.mesh.material.uniforms;
    u.uRatio!.value = ratio;
    (u.uColor!.value as THREE.Color).set(share < 0.3 ? '#b9c6e8' : loud > 26 ? '#ff4d3a' : loud > 14 ? '#ff9a2e' : '#ffe14d').convertLinearToSRGB();
  }

  bolt(a: ArrayLike<number>, b: ArrayLike<number>): void {
    A.set(a[0]!, a[1]!, a[2]! + 0.1);
    B.set(b[0]!, b[1]!, b[2]! + 0.1);
    const n = 8;
    const pos: number[] = [];
    const idx: number[] = [];
    const side = C.subVectors(B, A).cross(Z1).normalize().clone();
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const p = A.clone().lerp(B, u).addScaledVector(side, i && i < n ? (i % 2 ? 1 : -1) * R(0.08, 0.26) : 0);
      const w = i && i < n ? 0.05 : 0.01;
      pos.push(p.x - side.x * w, p.y - side.y * w, p.z, p.x + side.x * w, p.y + side.y * w, p.z);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(tone(g, '#fff27a', { glow: 1, part: 'bolt' }), ink({ side: THREE.DoubleSide }));
    this.root.add(mesh);
    this.bolts.push({ mesh, t: 0 });
  }

  update(dt: number): void {
    for (const s of this.all) s.update(dt);
    for (const w of this.waves) {
      w.t += dt;
      const u = w.t / w.long;
      w.mesh.visible = u < 1.12;
      if (!w.mesh.visible) continue;
      const k = Math.min(1, u) * w.stop;
      w.mesh.position.lerpVectors(w.from, w.to, k);
      // a small arch on the way
      w.mesh.position.y += Math.sin(k * Math.PI) * 0.5;
      w.mesh.rotation.z = Math.atan2(w.to.y - w.from.y + Math.cos(k * Math.PI) * 1.2, w.to.x - w.from.x);
      w.mesh.scale.setScalar(w.big * (0.5 + 0.5 * Math.min(1, u * 3)) * (w.stop < 1 ? 1 - 0.4 * u : 1));
      w.mesh.material.uniforms.uAlpha!.value = u < 0.1 ? u * 10 : w.stop < 1 ? Math.max(0, 1 - u) : u > 1 ? Math.max(0, 1 - (u - 1) * 8) : 1;
    }
    this.bolts = this.bolts.filter((b) => {
      b.t += dt;
      b.mesh.visible = b.t < 0.07 || (b.t > 0.1 && b.t < 0.2);
      if (b.t < 0.2) return true;
      b.mesh.geometry.dispose();
      b.mesh.removeFromParent();
      return false;
    });
  }

  clear(): void {
    for (const s of this.all) s.clear();
    for (const w of this.waves) w.t = 9;
  }
}
