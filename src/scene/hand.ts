/** The reader's hand: a swatter that waits at the side of the target, comes down and springs back. */
import * as THREE from 'three';
import { clamp, easeInOut, easeOutCubic } from '../core/math';
import type { P3 } from '../game/place';
import type { SwatterId } from '../game/swatters';
import { over, BEHIND, GLASS } from './glass';
import { ink } from './ink';
import { fist, swatterOf } from './swatter';

/** those that are held without a separate fist */
const BARE = new Set<SwatterId>(['noviny', 'backora', 'kure', 'ruka']);
const FISTS = new Map<string, THREE.BufferGeometry>();
const plain = ink({ front: true });
const O = new THREE.Vector3();
const H = new THREE.Vector3();
const X = new THREE.Vector3();
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const V = new THREE.Vector3();

const DOWN = 0.045;
const HOLD = 0.1;
const UP = 0.24;

/** Dashed circle on the surface under the pointer. */
const ringMaterial = (): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { ...over, uOn: { value: 0 }, uAlpha: { value: 0 }, uSpin: { value: 0 }, uFar: { value: 26 } },
    vertexShader: 'varying vec2 vP; varying float vDeep; uniform float uFar; void main(){ vP = position.xy; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDeep = -mv.z / uFar; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `precision highp float; varying vec2 vP; varying float vDeep; uniform float uOn, uAlpha, uSpin; ${BEHIND}
      void main(){ if (behind(vDeep, 0.03)) discard;
        float r = length(vP); float w = fwidth(r); float a = atan(vP.y, vP.x) / 6.2831853 + uSpin;
        float half_ = max(0.028, w * 1.6);
        float band = 1.0 - smoothstep(half_, half_ + w, abs(r - 0.94));
        float ink_ = 1.0 - smoothstep(half_ + 1.4 * w * uRatio, half_ + 1.4 * w * uRatio + w, abs(r - 0.94));
        float dash = mix(smoothstep(0.0, 0.03, abs(fract(a * 14.0) - 0.5) - 0.17), 1.0, uOn);
        float dot_ = 1.0 - smoothstep(0.05, 0.05 + w, r); float dotInk = 1.0 - smoothstep(0.05 + 1.4 * w * uRatio, 0.05 + 1.4 * w * uRatio + w, r);
        float cover = max(ink_ * dash, dotInk); if (cover < 0.02) discard;
        vec3 c = mix(uInk, mix(vec3(1.0), vec3(1.0, 0.88, 0.25), uOn), max(band * dash, dot_));
        gl_FragColor = vec4(c, cover * uAlpha); }`,
  });

export interface Aim {
  at: P3;
  out: P3;
}

export class Hand {
  readonly root = new THREE.Group();
  readonly ring: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private tool = new THREE.Group();
  private head: THREE.Mesh;
  private grip: THREE.Mesh;
  private at = new THREE.Vector3(0, 2, 0);
  private q = new THREE.Quaternion();
  /** seconds since the blow, big = at rest */
  t = 9;
  /** 0 … 1 how much of the hand is in the picture */
  private seen = 0;
  shown = false;
  /** it stays after the blow (mouse, keys) or leaves (fingers) */
  stays = true;
  /** size of the blow against the usual one */
  big = 1;
  private grow = 1;
  private reach = 0.42;
  /** which hand holds it */
  side = 1;

  constructor(id: SwatterId, sleeve = '#ffd23e', stripe = '#ff8a3c') {
    const key = sleeve + stripe;
    if (!FISTS.has(key)) FISTS.set(key, fist(sleeve, stripe));
    this.head = new THREE.Mesh(swatterOf(id), plain);
    this.grip = new THREE.Mesh(FISTS.get(key)!, plain);
    this.grip.position.y = -1.75;
    this.head.castShadow = this.grip.castShadow = true;
    this.tool.add(this.head, this.grip);
    this.root.add(this.tool);
    this.ring = new THREE.Mesh(new THREE.CircleGeometry(1.12, 48) as THREE.BufferGeometry, ringMaterial());
    this.ring.layers.set(GLASS);
    this.ring.renderOrder = 5;
    this.root.add(this.ring);
    this.take(id);
    this.root.visible = false;
  }

  take(id: SwatterId): void {
    this.head.geometry = swatterOf(id);
    this.grip.visible = !BARE.has(id);
  }

  /** Where it would land. `sure` = there is somebody under it. */
  aim(a: Aim, reach: number, sure: boolean, dt: number, zoom = 1): void {
    this.reach = reach;
    const free = this.t > DOWN + HOLD;
    if (free) {
      this.place(a, dt, 26);
    }
    const u = this.ring.material.uniforms;
    u.uOn!.value += ((sure ? 1 : 0) - u.uOn!.value) * Math.min(1, dt * 18);
    this.ring.position.set(a.at[0] + a.out[0] * 0.05, a.at[1] + a.out[1] * 0.05, a.at[2] + a.out[2] * 0.05);
    V.set(...a.out);
    this.ring.quaternion.setFromUnitVectors(Z1, V);
    this.ring.scale.setScalar(reach * zoom);
  }

  private place(a: Aim, dt: number, speed: number): void {
    O.set(a.out[0], a.out[1], a.out[2]);
    if (O.lengthSq() < 1e-4) O.set(0, 0, 1);
    // never quite edge-on: a page wants to be read
    O.z += 0.35;
    O.normalize();
    H.set(-0.28 * this.side, 1, -0.4);
    H.addScaledVector(O, -H.dot(O)).normalize();
    X.crossVectors(H, O);
    M.makeBasis(X, H, O);
    Q.setFromRotationMatrix(M);
    const k = speed >= 99 ? 1 : 1 - Math.exp(-dt * speed);
    this.at.lerp(V.set(a.at[0] + O.x * 0.06, a.at[1] + O.y * 0.06, a.at[2] + O.z * 0.06), k);
    this.q.slerp(Q, k);
  }

  slap(a: Aim): void {
    this.t = 0;
    this.place(a, 1, 99);
    this.seen = Math.max(this.seen, 0.75);
    this.root.visible = true;
  }

  get busy(): boolean {
    return this.t < DOWN + HOLD + UP;
  }

  update(dt: number, t: number): void {
    this.t += dt;
    const want = this.shown || this.t < DOWN + HOLD + 0.04 ? 1 : 0;
    this.seen += clamp(want - this.seen, -dt * 5.5, dt * 7);
    this.root.visible = this.seen > 0.01;
    if (!this.root.visible) return;
    this.grow += (this.big - this.grow) * Math.min(1, dt * 10);
    // 0 = lies on the target, 1 = ready to strike
    const lift = this.t < DOWN ? 1 - easeInOut(this.t / DOWN) : this.t < DOWN + HOLD ? 0 : easeOutCubic((this.t - DOWN - HOLD) / UP);
    const angle = lift * 1.02 + (this.t > 1 ? Math.sin(t * 2.6) * 0.03 : 0);
    const g = this.grow;
    const { tool } = this;
    // turns around the fist
    tool.quaternion.copy(this.q);
    X.set(1, 0, 0).applyQuaternion(this.q);
    H.set(0, 1, 0).applyQuaternion(this.q);
    O.set(0, 0, 1).applyQuaternion(this.q);
    Q.setFromAxisAngle(X, angle);
    tool.quaternion.premultiply(Q);
    const arm = 1.85 * g;
    tool.position
      .copy(this.at)
      .addScaledVector(H, -arm + Math.cos(angle) * arm - 0.5 * lift)
      .addScaledVector(O, Math.sin(angle) * arm + 0.7 * lift)
      .addScaledVector(X, 0.4 * lift * this.side);
    // comes in from under the picture
    const away = 1 - this.seen;
    tool.position.y -= away * 3.4;
    tool.position.z += away * 1.4;
    tool.scale.setScalar(g * (this.t < DOWN + HOLD ? 1 + 0.08 * Math.exp(-this.t * 30) : 1));
    const u = this.ring.material.uniforms;
    u.uAlpha!.value = this.stays && this.shown ? this.seen * (this.t < DOWN + HOLD ? 0 : lift) : 0;
    u.uSpin!.value = t * 0.06;
    this.ring.visible = u.uAlpha!.value > 0.02;
  }

  /** Middle of the swatter in the room, for things tied to it. */
  get position(): THREE.Vector3 {
    return this.tool.position;
  }

  get size(): number {
    return this.reach;
  }
}

const Z1 = new THREE.Vector3(0, 0, 1);
