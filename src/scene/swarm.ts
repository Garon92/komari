/** Mosquitoes of the rules in ink: how they turn, sit, drink, reel and come down as paper figures. */
import * as THREE from 'three';
import { ball, disc, place, rbox, weld } from '../kit/game/three/paint';
import { clamp } from '../core/math';
import type { Bug } from '../game/night';
import type { G } from './forms';
import { cut } from './forms';
import { Card, GLASS } from './glass';
import { ink, tone } from './ink';
import { bodyOf, helmetOf, wingMaterial, wingsOf, type LookId } from './mosquito';

/** size of a mosquito of size 1 */
const SCALE = 0.74;
const X = new THREE.Vector3();
const Y = new THREE.Vector3();
const Z = new THREE.Vector3();
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();

const keep = <T extends G>(g: T): T => {
  g.userData.shared = true;
  return g;
};
let BLOOD: G | undefined;
let CROSS: G | undefined;
let STAR: G | undefined;

export const starShape = (r = 1, k = 0.46, n = 5): [number, number][] => Array.from({ length: n * 2 }, (_, i) => [Math.sin((i / (n * 2)) * Math.PI * 2) * r * (i % 2 ? k : 1), Math.cos((i / (n * 2)) * Math.PI * 2) * r * (i % 2 ? k : 1)]);

/** Eyes of somebody who will not fly any more. */
const cross = (): G => {
  const out: G[] = [];
  for (const s of [1, -1]) {
    out.push(tone(place(disc(0.07, 18), { x: 0.2, y: 0.125, z: s * 0.15, ry: s < 0 ? Math.PI : 0 }), '#ffffff', { glow: 0.6, part: `dead${s}` }));
    for (const r of [0.78, -0.78]) out.push(tone(place(rbox(0.105, 0.024, 0.012, 0.004), { x: 0.2, y: 0.125, z: s * 0.158, rz: r }), '#241a3d', { part: `x${s}` }));
  }
  return weld(out);
};

/** every mosquito is cut out like a sticker with a white edge, so it can be seen against anything */
const plain = ink({ sticker: true });
/** a ninja dissolves into dots of the print, only his red scarf stays */
const ninja = (gone: { value: number }): THREE.Material =>
  ink({ uniforms: { uGone: gone }, coatDefs: 'uniform float uGone;', coat: 'if (dotScreen(gl_FragCoord.xy, uCell * 0.8) < uGone && !(diffuseColor.r > 0.6 && diffuseColor.g < 0.3)) discard;' }, true);

export class BugView {
  readonly root = new THREE.Group();
  /** leans, reels, falls */
  private body = new THREE.Group();
  private wings: THREE.Mesh;
  private helmet: THREE.Mesh | null = null;
  private blood: THREE.Mesh;
  private cross: THREE.Mesh | null = null;
  private stars: THREE.Group | null = null;
  private gone = { value: 0 };
  private card: Card | null = null;
  private yaw: number;
  private side = 1;
  private pitch = 0;
  private flat = 0;
  /** seconds since he was hit */
  hit = 9;
  touched = true;

  constructor(readonly look: LookId, readonly size: number, seed: number) {
    const hides = look === 'nindza' || look === 'hrabe';
    const b = new THREE.Mesh(bodyOf(look), hides ? ninja(this.gone) : plain);
    b.castShadow = b.receiveShadow = true;
    this.wings = new THREE.Mesh(wingsOf(look), WINGS ??= wingMaterial());
    this.wings.layers.set(GLASS);
    this.blood = new THREE.Mesh((BLOOD ??= keep(tone(ball(1, 3), '#ff3048', { shine: 0.9, part: 'blood' }))), plain);
    this.blood.visible = false;
    this.body.add(b, this.wings, this.blood);
    if (!hides) {
      this.card = new Card(1, 1);
      this.root.add(this.card);
    }
    if (look === 'rytir') {
      this.helmet = new THREE.Mesh(helmetOf(), plain);
      this.helmet.castShadow = true;
      this.body.add(this.helmet);
    }
    this.root.add(this.body);
    this.side = seed % 2 < 1 ? 1 : -1;
    this.yaw = this.side > 0 ? -0.5 : -Math.PI + 0.5;
  }

  update(b: Bug, dt: number, t: number, lit = 1): void {
    const { root, body } = this;
    this.hit += dt;
    root.visible = b.t >= 0;
    if (b.t < 0) return;
    root.position.set(b.p[0], b.p[1], b.p[2]);
    const sits = b.state === 'sit' || b.state === 'suck' || (b.state === 'land' && Math.hypot(b.q[0] - b.p[0], b.q[1] - b.p[1], b.q[2] - b.p[2]) < 0.35);
    const down = b.state === 'down';
    const k = 1 - Math.exp(-dt * (sits ? 12 : 8));
    if (Math.abs(b.v[0]) > 0.35) this.side = Math.sign(b.v[0]);
    if (sits) {
      Y.set(b.out[0], b.out[1], b.out[2]).normalize();
      // seen from above on a wall, from the side on a table
      const a = Y.z > 0.6 ? (b.seed % 1.9) * this.side : 0;
      if (Y.z > 0.6) X.set(Math.sin(a) * 0.9, Math.cos(a), 0);
      else X.set(this.side, 0, 0.45);
      X.addScaledVector(Y, -X.dot(Y)).normalize();
      Z.crossVectors(X, Y);
      M.makeBasis(X, Y, Z);
      Q.setFromRotationMatrix(M);
      root.quaternion.slerp(Q, k);
      this.yaw = X.x > 0 ? -0.5 : -Math.PI + 0.5;
    } else {
      const want = b.state === 'stalk' || b.state === 'dive' ? (b.v[0] >= 0 ? -0.35 : -Math.PI + 0.35) : this.side > 0 ? -0.5 : -Math.PI + 0.5;
      this.yaw += (want - this.yaw) * (1 - Math.exp(-dt * 9));
      Q.setFromEuler(E.set(0, down ? (Math.cos(this.yaw) >= 0 ? -0.12 : -Math.PI + 0.12) : this.yaw, 0));
      root.quaternion.slerp(Q, down ? 1 - Math.exp(-dt * 16) : 1 - Math.exp(-dt * 14));
    }
    // nose up when climbing, down when drinking
    const up = sits ? (b.state === 'suck' ? -0.42 : 0) : clamp(b.v[1] * 0.16, -0.5, 0.5);
    this.pitch += (up - this.pitch) * k;
    const s = SCALE * this.size;
    let rx = 0;
    let rz = this.pitch;
    let bob = 0;
    if (b.state === 'dizzy') {
      rx = Math.sin(b.t * 11) * 0.8;
      rz += Math.sin(b.t * 7) * 0.5;
    } else if (b.state === 'sing') {
      bob = Math.sin(b.t * 16) * 0.05;
      rz += 0.35;
    } else if (!sits && !down) bob = Math.sin(t * 9 + b.seed * 7) * 0.035;
    if (b.state === 'suck') {
      // happy little squats
      bob = Math.sin(b.t * 9) * 0.02;
    }
    // hit: squeezed flat like a page, then a sheet of paper that sways to the ground
    this.flat += ((down ? 1 : 0) - this.flat) * (1 - Math.exp(-dt * 26));
    const pop = Math.exp(-this.hit * 9) * Math.sin(Math.min(1, this.hit * 14) * Math.PI);
    if (down) rz = Math.sin(b.t * 5 + b.seed) * 0.75 * Math.min(1, b.t * 2.4);
    body.position.y = bob;
    body.rotation.set(rx, 0, rz);
    const grow = 1 + 0.26 * this.flat + pop * 0.35;
    body.scale.set(s * grow, s * grow, s * (1 - 0.9 * this.flat) * (1 + pop * 0.2));
    if (down && b.t > 2.1) body.scale.multiplyScalar(Math.max(0.01, 1 - (b.t - 2.1) / 0.5));
    if (this.card) {
      this.card.quaternion.copy(root.quaternion).invert();
      this.card.scale.set(s * grow * 2.4, s * grow * 2.1, 1);
      this.card.lit = lit;
    }
    // wings rest on the back when he sits
    this.wings.visible = !down && b.seen > 0.45;
    this.wings.rotation.z = sits ? 0.12 : 0;
    this.gone.value = (1 - b.seen) * 1.02;
    if (this.helmet) this.helmet.visible = b.helmet;
    const f = Math.max(b.full, down ? 0 : 0);
    this.blood.visible = f > 0.04 && !down;
    if (this.blood.visible) {
      const r = 0.05 + 0.15 * f;
      this.blood.scale.set(r * 1.25, r, r);
      this.blood.position.set(-0.2 - 0.04 * f, -0.085 - 0.03 * f, 0);
    }
    if (down && !this.cross) {
      this.cross = new THREE.Mesh((CROSS ??= keep(cross())), plain);
      body.add(this.cross);
    }
    const reel = b.state === 'dizzy';
    if (reel && !this.stars) {
      this.stars = new THREE.Group();
      for (let i = 0; i < 4; i++) this.stars.add(new THREE.Mesh((STAR ??= keep(tone(cut(starShape(0.085)), '#ffe14d', { glow: 1, part: 'star' }))), ink({ side: THREE.DoubleSide })));
      root.add(this.stars);
    }
    if (this.stars) {
      this.stars.visible = reel;
      const kids = this.stars.children;
      for (let i = 0; i < kids.length; i++) {
        const a = b.t * 6 + (i / kids.length) * Math.PI * 2;
        kids[i]!.position.set(Math.cos(a) * 0.36 * this.size, 0.34 * this.size + Math.sin(a) * 0.05, Math.sin(a) * 0.22 * this.size);
        kids[i]!.scale.setScalar(this.size * 0.9);
        // they always face the reader
        kids[i]!.quaternion.copy(root.quaternion).invert();
      }
    }
  }

  dispose(): void {
    this.root.removeFromParent();
    const m = (this.body.children[0] as THREE.Mesh).material as THREE.Material;
    if (!m.userData.shared) m.dispose();
  }
}

let WINGS: THREE.Material | undefined;

export class Swarm {
  readonly root = new THREE.Group();
  private views = new Map<number, BugView>();
  private twins = 0;

  /** Bring the figures to where the rules want them. */
  update(bugs: readonly Bug[], dt: number, t: number, lit: (p: ArrayLike<number>) => number = () => 1): void {
    for (const v of this.views.values()) v.touched = false;
    for (const b of bugs) {
      let v = this.views.get(b.id);
      if (!v) {
        const look: LookId = b.kind.id === 'dvojce' && this.twins++ % 2 ? 'dvojce2' : b.kind.id;
        v = new BugView(look, b.kind.size, b.seed);
        this.views.set(b.id, v);
        this.root.add(v.root);
      }
      v.touched = true;
      v.update(b, dt, t, lit(b.p));
    }
    for (const [id, v] of this.views) {
      if (v.touched) continue;
      v.dispose();
      this.views.delete(id);
    }
  }

  of(id: number): BugView | undefined {
    return this.views.get(id);
  }

  clear(): void {
    for (const v of this.views.values()) v.dispose();
    this.views.clear();
    this.twins = 0;
  }
}
