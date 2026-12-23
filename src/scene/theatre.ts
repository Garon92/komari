/** The page on which everything is drawn: one room at a time, everybody in it, and dad's portrait in the corner. */
import * as THREE from 'three';
import { clamp } from '../core/math';
import { clock } from '../kit/game/three/paint';
import { discard, Stage } from '../kit/game/three/stage';
import type { Falling } from '../game/gifts';
import type { Night } from '../game/night';
import { rayTo, sizeFor, strike, type Hit, type Place, type Ray, type Size } from '../game/place';
import { Sleep } from '../game/sleep';
import type { SwatterId } from '../game/swatters';
import type { Cap } from './dad';
import { Fx } from './fx';
import { Card } from './glass';
import { Hand } from './hand';
import { ink } from './ink';
import { mimic } from './mimic';
import { Portrait } from './portrait';
import { Press } from './press';
import { ROOMS } from './rooms';
import type { Mood, RoomSet } from './scenery';
import { Swarm } from './swarm';
import { Frog, Lure, Net, parcel } from './tools';
import { Eye, Light } from './view';

const MOUTH = new THREE.Vector3();
const A = new THREE.Vector3();
const B = new THREE.Vector3();
const CAPS: Record<string, Cap> = { kuchyn: 'paper', obyvak: 'none', koupelna: 'towel', loznice: 'nightcap', zahrada: 'straw', tabor: 'lamp' };

export class Theatre {
  readonly scene = new THREE.Scene();
  readonly eye = new Eye();
  readonly press = new Press();
  readonly light: Light;
  readonly swarm = new Swarm();
  readonly fx = new Fx();
  readonly portrait = new Portrait();
  readonly frog = new Frog();
  readonly lure = new Lure();
  readonly net = new Net();
  readonly hands = new Map<number, Hand>();
  readonly stage: Stage;
  size: Size = sizeFor(1.6);
  room!: RoomSet;
  private parcels = new Map<number, THREE.Mesh>();
  /** the portrait's window on the page, CSS pixels */
  panel: { x: number; y: number; w: number; h: number } | null = null;
  /** the night going on, or nothing: then dad just sleeps */
  night: Night | null = null;
  private alone = new Sleep('spunty');
  time = 0;
  /** −1 … 1, the eye follows the pointer a little */
  private look: [number, number] = [0, 0];
  private lean: [number, number] = [0, 0];
  private shake = 0;
  private punch = 0;
  private beat = 0;
  /** close look at dad */
  private near = 0;
  nearTo = 0;
  /** 0 … 1 the page gets dark around dad */
  gloom = 0;
  smile = false;
  /** where on the page dad should be (shares), when a menu covers a part of it; nothing = the room as it is */
  dadAt: [number, number] | null = null;
  /** the picture jumps there at once instead of sliding */
  cut = true;
  /** called when the room was built again for another shape of the window */
  onRoom: (room: RoomSet) => void = () => {};
  private sizeTimer = 0;
  private id = 'kuchyn';

  constructor(canvas: HTMLCanvasElement, frame: (dt: number) => void) {
    this.light = new Light(this.scene);
    this.scene.add(this.swarm.root, this.fx.root, this.frog.root, this.frog.string, this.lure.root, this.net.root);
    this.stage = new Stage({
      canvas,
      antialias: false,
      maxRatio: 2,
      resize: (w, h) => this.fit(w, h),
      onLevel: (l) => {
        this.fx.thin = l === 2 ? 1 : l === 1 ? 0.7 : 0.5;
      },
      frame: (dt) => frame(dt),
    });
    this.stage.renderer.toneMapping = THREE.NoToneMapping;
  }

  private get ratio(): number {
    return this.stage.renderer.getPixelRatio();
  }

  private fit(w: number, h: number): void {
    // the first call comes from the constructor of the stage
    queueMicrotask(() => {
      const r = this.ratio;
      this.press.resize(Math.floor(w * r), Math.floor(h * r), r);
      const next = sizeFor(w / h);
      const was = this.size;
      if (Math.abs(next.w - was.w) < 0.02 && Math.abs(next.h - was.h) < 0.02) return;
      this.size = next;
      if (!this.room) return;
      // the window is still being pulled: wait until it stops
      clearTimeout(this.sizeTimer);
      this.sizeTimer = window.setTimeout(() => this.show(this.id, true), 120);
    });
  }

  /** Build a room; the old one goes away. */
  show(id: string, again = false): RoomSet {
    if (this.room && this.id === id && !again) {
      this.room.tidy();
      return this.room;
    }
    if (this.room) discard(this.room.root);
    this.id = id;
    const room = ROOMS[id]!(this.size);
    this.room = room;
    this.scene.add(room.root);
    this.scene.background = new THREE.Color(room.light.air);
    this.light.set(room.light);
    this.light.apply();
    this.portrait.wear(CAPS[id] ?? 'none');
    this.placeNet(room);
    this.fx.clear();
    this.cut = true;
    this.camera(0, this.time, 0);
    this.onRoom(room);
    return room;
  }

  /** Where the snoring comes out. */
  get mouth(): [number, number, number] {
    const v = this.room.dad.head.localToWorld(MOUTH.set(0, -0.32, 0.62));
    return [v.x, v.y, v.z];
  }

  get place(): Place {
    return this.room;
  }

  private placeNet(room: RoomSet): void {
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    let z = 0;
    let n = 0;
    for (const t of room.things) {
      if (t.id !== 'tata') continue;
      for (const s of t.shapes) {
        const c = 'ball' in s ? s.ball : s.box;
        const h = 'ball' in s ? ([s.r, s.r, s.r] as const) : s.half;
        x0 = Math.min(x0, c[0] - h[0]);
        x1 = Math.max(x1, c[0] + h[0]);
        y0 = Math.min(y0, c[1] - h[1]);
        y1 = Math.max(y1, c[1] + h[1]);
        z += c[2];
        n++;
      }
    }
    if (!n) return;
    const high = Math.max(2.6, y1 - y0 + 1.7);
    this.net.over((x0 + x1) / 2, y0 - 0.1, z / n + 0.1, (x1 - x0) / 2 + 0.75, high, 1.75);
  }

  // ---------------------------------------------------------------- from the page to the room and back

  /** u, v = −1 … 1 over the picture, v up */
  ray(u: number, v: number): Ray {
    const [x, y] = this.eye.onWall(this.size, u, v);
    return rayTo(this.size, x, y, this.eye.from);
  }

  under(ray: Ray): Hit {
    return strike(this.room, ray, this.night?.gone);
  }

  /** Shares of the page from its top left corner. */
  onPage(p: ArrayLike<number>): [number, number] {
    return this.eye.onPage(this.size, p);
  }

  /** CSS pixels per unit at a depth. */
  scaleAt(z: number): number {
    return (this.stage.width / this.size.w) * (this.size.eye[2] / (this.size.eye[2] - z)) * this.eye.zoom;
  }

  lookAt(u: number, v: number): void {
    this.look = [u, v];
  }

  jolt(k: number): void {
    this.shake = Math.min(1, Math.max(this.shake, k));
  }

  zoomIn(k: number): void {
    this.punch = Math.max(this.punch, k);
  }

  tick(beat: number): void {
    this.beat = beat;
  }

  // ---------------------------------------------------------------- hands

  hand(by: number, id: SwatterId, o: { stays: boolean; sleeve?: string; stripe?: string } = { stays: true }): Hand {
    let h = this.hands.get(by);
    if (!h) {
      h = new Hand(id, o.sleeve, o.stripe);
      h.stays = o.stays;
      this.hands.set(by, h);
      this.scene.add(h.root);
    }
    return h;
  }

  dropHands(): void {
    for (const h of this.hands.values()) discard(h.root);
    this.hands.clear();
  }

  // ---------------------------------------------------------------- one picture

  update(dt: number): void {
    this.time += dt;
    clock.value = this.time;
    const { room, night, time: t } = this;
    const sleep = night?.sleep ?? this.alone;
    if (!night) {
      this.alone.level = 0;
      this.alone.step(dt);
    }
    const mood: Mood = { breath: sleep.breath, snore: sleep.snore, awake: sleep.level, wind: night?.wind || Math.sin(t * 0.5) * 0.25, beat: this.beat, rush: night?.rush ?? 0 };
    room.tick(dt, t, mood);
    const tickle = night?.bugs.some((b) => b.state === 'suck' || b.state === 'dive') ? 1 : 0;
    for (const d of [room.dad, this.portrait.dad]) {
      mimic(d.face, sleep, t, dt, { tickle, smile: this.smile });
      d.bites = night ? Math.min(8, night.score.bites) : 0;
      d.plugs.visible = !!night && (night.plan.depth === 'spunty' ? night.plan.mode !== 'dum' : night.active.has('spunty'));
    }
    room.dad.update(dt);
    this.portrait.update(dt, t, sleep.level, sleep.breath, sleep.state === 'awake');
    this.swarm.update(night?.bugs ?? [], dt, t, room.light.torch ? this.torchlight : undefined);
    for (const h of this.hands.values()) h.update(dt, t);
    this.presents(night?.falling ?? [], dt, t);
    this.fx.update(dt);
    this.camera(dt, t, sleep.snore);
  }

  private presents(list: readonly Falling[], dt: number, t: number): void {
    const n = this.night;
    this.frog.shown = !!n?.active.has('zaba');
    this.lure.shown = !!n?.active.has('lampa');
    this.net.shown = !!n?.active.has('sit');
    if (n) {
      this.frog.update(dt, t, n.frogAt);
      this.lure.update(dt, t, n.lampAt);
    } else {
      this.frog.update(dt, t, [0, 0, 0]);
      this.lure.update(dt, t, [0, 9, 1]);
    }
    this.net.update(dt, t);
    for (const f of list) {
      let m = this.parcels.get(f.id);
      if (!m) {
        m = new THREE.Mesh(parcel(), ink({ side: THREE.DoubleSide, sticker: true }));
        m.castShadow = true;
        const card = new Card(1.8, 2);
        card.position.y = 0.45;
        m.add(card);
        this.scene.add(m);
        this.parcels.set(f.id, m);
      }
      m.position.set(f.x, f.y, f.z);
      m.rotation.set(0.12, f.t * 0.8, Math.sin(f.t * 2.2) * 0.22);
      m.children[0]!.quaternion.copy(m.quaternion).invert();
      m.scale.setScalar(Math.min(1, f.t * 5) * 0.95);
    }
    for (const [id, m] of this.parcels)
      if (!list.some((f) => f.id === id)) {
        m.removeFromParent();
        this.parcels.delete(id);
      }
  }

  private camera(dt: number, t: number, snore: number): void {
    const k = 1 - Math.exp(-dt * 5);
    this.lean[0] += (this.look[0] - this.lean[0]) * k;
    this.lean[1] += (this.look[1] - this.lean[1]) * k;
    this.shake = Math.max(0, this.shake - dt * 3.4);
    this.punch = Math.max(0, this.punch - dt * 4.5);
    this.near += (this.nearTo - this.near) * (1 - Math.exp(-dt * 3.4));
    const s = this.shake * this.shake;
    const { eye, size, room } = this;
    const { uGloom, uGloomAt } = this.press.u;
    uGloom.value += (this.gloom - uGloom.value) * (1 - Math.exp(-dt * 9));
    if (uGloom.value > 0.001) {
      const [x, y] = this.onPage(room.ear);
      uGloomAt.value.set(x, 1 - y - 0.04);
    }
    // the window trembles with the snore
    const rumble = snore * 0.012;
    const ear = room.ear;
    const c = size.eye;
    const f = c[2] / (c[2] - ear[2]);
    eye.focus = [c[0] + (ear[0] - c[0]) * f, c[1] + (ear[1] - 0.3 - c[1]) * f];
    eye.zoom = 1 + 0.035 * this.punch + 0.9 * this.near;
    // the window slides so that dad is in the free part of the page
    const way = this.dadAt ? [clamp((eye.focus[0] - size.left) / size.w - this.dadAt[0], -0.34, 0.34) * size.w, clamp((eye.focus[1] + 0.3 - size.bottom) / size.h - 1 + this.dadAt[1], -0.45, 0.3) * size.h] : [0, 0];
    const slide = this.cut ? 1 : 1 - Math.exp(-dt * 6);
    this.cut = false;
    eye.pan[0] += (way[0]! - eye.pan[0]) * slide;
    eye.pan[1] += (way[1]! - eye.pan[1]) * slide;
    const dx = this.lean[0] * 0.42 + Math.sin(t * 71) * 0.24 * s + Math.sin(t * 83) * rumble;
    const dy = this.lean[1] * 0.24 + Math.sin(t * 59) * 0.2 * s + Math.sin(t * 97) * rumble;
    eye.aim(size, dx, dy);
  }

  /** In the dark the white edge shows only in the light of the torch. */
  private torchlight = (p: ArrayLike<number>): number => {
    const { position, target, angle } = this.light.key;
    A.subVectors(target.position, position).normalize();
    B.set(p[0]!, p[1]!, p[2]!).sub(position).normalize();
    return 0.12 + 0.88 * (1 - clamp((Math.acos(clamp(A.dot(B), -1, 1)) / angle - 0.85) / 0.25, 0, 1));
  };

  /** The torch of the bedroom points where the reader does. */
  torch(p: ArrayLike<number>, dt: number): void {
    if (!this.room.light.torch) return;
    const g = this.light.key.target.position;
    const k = 1 - Math.exp(-dt * 16);
    g.x += (p[0]! - g.x) * k;
    g.y += (p[1]! - g.y) * k;
    g.z += (p[2]! - g.z) * k;
  }

  print(): void {
    const { renderer } = this.stage;
    this.light.apply();
    this.press.render(renderer, this.scene, this.eye);
    const p = this.panel;
    if (p && p.w > 4) {
      this.portrait.resize(p.w, p.h, this.ratio);
      this.portrait.render(renderer, p.x, p.y, this.stage.height);
    }
  }

}
