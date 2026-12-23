/** Icons and cards printed from the models of the game: /komari/lab/icons.html?cell=160[&set=karty][&only=oko,tata] */
import * as THREE from 'three';
import { ball, box, lathe, place, rbox, ring, slab, tube, weld } from '../src/kit/game/three';
import type { GiftId } from '../src/game/gifts';
import { Dad, SKIN } from '../src/scene/dad';
import { cushion, mould, rod, worm, type G } from '../src/scene/forms';
import { Card, glass, GLASS } from '../src/scene/glass';
import { ink, press as inks, tone } from '../src/scene/ink';
import { bodyOf, helmetOf, wingsOf, type LookId } from '../src/scene/mosquito';
import { Press } from '../src/scene/press';
import { alarmClock, duck, gnome, television } from '../src/scene/props';
import { starShape } from '../src/scene/swarm';
import type { SwatterId } from '../src/game/swatters';
import { fist, swatterOf } from '../src/scene/swatter';
import { Frog, GIFT_MODELS, parcel } from '../src/scene/tools';
import { CARDS, CARD_COLS, KIND_ICONS, COLS as ICON_COLS, SHEET, type IconId } from '../src/ui/sheet';

const q = new URLSearchParams(location.search);
/** karty = the villains one by one for the album, from up close */
const CLOSE = q.get('set') === 'karty';
const LIST: readonly IconId[] = CLOSE ? CARDS : SHEET;
const COLS = CLOSE ? CARD_COLS : ICON_COLS;
const ROWS = Math.ceil(LIST.length / COLS);
const CELL = Number(q.get('cell') ?? 160);
const only = q.get('only')?.split(',');
/** everything is drawn bigger and then made smaller */
const BIG = 3;
const N = CELL * BIG;

const both = ink({ side: THREE.DoubleSide });
const mesh = (g: G | G[], m: THREE.Material = both): THREE.Mesh => {
  const o = new THREE.Mesh(Array.isArray(g) ? weld(g) : g, m);
  o.castShadow = o.receiveShadow = true;
  return o;
};
const group = (...list: THREE.Object3D[]): THREE.Group => new THREE.Group().add(...list);
const turn = (o: THREE.Object3D, x: number, y: number, z = 0): THREE.Object3D => {
  o.rotation.set(x, y, z);
  return group(o);
};
const at = (o: THREE.Object3D, x: number, y: number, z = 0, s = 1): THREE.Object3D => {
  o.position.set(x, y, z);
  o.scale.multiplyScalar(s);
  return o;
};

const wings = glass({ alpha: 0.78 });
/** wings caught on their way up */
const raised = (id: LookId): G =>
  mould(wingsOf(id).clone() as G, (v) => {
    const side = Math.sign(v.z);
    const reach = Math.max(0, Math.abs(v.z) - 0.03);
    const a = side > 0 ? 0.95 : 1.12;
    v.y = 0.11 + (v.y - 0.11) * Math.cos(a) + reach * Math.sin(a);
    v.z = side * (0.03 + reach * Math.cos(a));
  }, false);
function bug(id: LookId, yaw = CLOSE ? -0.98 : -0.7): THREE.Object3D {
  const g = new THREE.Group();
  const w = new THREE.Mesh(raised(id), wings);
  w.layers.set(GLASS);
  g.add(mesh(bodyOf(id)), w);
  if (id === 'rytir') g.add(mesh(helmetOf()));
  return turn(g, CLOSE ? 0.1 : 0.16, yaw);
}
const swat = (id: SwatterId): THREE.Object3D => turn(mesh(swatterOf(id)), -0.12, id === 'kure' || id === 'panev' ? 0.35 : 0.22, -0.62);
const BRASS = '#ffc72e';

const MADE: Partial<Record<IconId, () => THREE.Object3D>> = {
  hvezda: () => turn(mesh([tone(slab(starShape(0.62, 0.52), 0.2, 0.06), '#ffd23e', { shine: 0.7, part: 'star', glow: 0.25 })]), 0.05, -0.25, 0.06),
  dvojce: () => group(at(bug('dvojce'), -0.1, 0.24, -0.3), at(bug('dvojce2'), 0.12, -0.2, 0.3)),
  boule: () => group(
    mesh([
      tone(place(ball(0.6, 4), { sz: 0.5 }), SKIN, { part: 'skin' }),
      tone(place(ball(0.26, 3), { x: 0.04, y: 0.06, z: 0.24, sz: 0.85 }), '#ff5a5a', { shine: 0.9, part: 'bump' }),
      ...[0.4, 1.4, 2.4, 3.5, 4.6, 5.6].map((a) => tone(rod([0.04 + Math.cos(a) * 0.68, 0.06 + Math.sin(a) * 0.66, 0.2], [0.04 + Math.cos(a) * 0.88, 0.06 + Math.sin(a) * 0.86, 0.2], 0.045, 0.02, 6), '#ff3f4e', { glow: 0.8, part: 'ray' })),
    ]),
  ),
  oko: () =>
    mesh([
      tone(place(ball(0.5, 4), { sy: 0.92 }), '#ffffff', { part: 'white', glow: 0.35, shine: 0.6 }),
      tone(place(new THREE.SphereGeometry(0.515, 30, 12, 0, Math.PI * 2, 0, 0.5) as G, { rx: Math.PI / 2 + 0.12, ry: 0.1, sy: 0.96 }), '#6a4326', { part: 'iris' }),
      tone(place(new THREE.SphereGeometry(0.525, 24, 8, 0, Math.PI * 2, 0, 0.26) as G, { rx: Math.PI / 2 + 0.12, ry: 0.1, sy: 0.96 }), '#160f2a', { part: 'pupil' }),
      tone(place(ball(0.055, 2), { x: 0.02, y: 0.1, z: 0.53 }), '#ffffff', { glow: 1, part: 'spot' }),
      tone(place(new THREE.SphereGeometry(0.565, 34, 14, 0, Math.PI * 2, 0, 1.15) as G, { rx: 0.35, sy: 0.96 }), SKIN, { part: 'lid' }),
      tone(place(worm([[-0.5, 0.62, 0.3], [-0.1, 0.84, 0.36], [0.5, 0.6, 0.3]], [0.07, 0.12, 0.05], 20, 10), {}), '#6a4326', { part: 'brow' }),
    ]),
  tata: () => {
    const d = new Dad('nightcap');
    Object.assign(d.face, { mouth: 0.55, left: 0, right: 0 });
    d.update(0.01);
    return turn(d.head, 0.05, -0.2, -0.1);
  },
  budik: () => turn(mesh(alarmClock()), 0.05, -0.3),
  mesic: () => {
    const a = Array.from({ length: 23 }, (_, i) => 0.75 + (i / 22) * 4.78);
    const outer = a.map((t) => [Math.cos(t) * 0.6, Math.sin(t) * 0.6] as [number, number]);
    const back = [...a].reverse().map((t) => [Math.cos(t) * 0.47 + 0.2, Math.sin(t) * 0.47] as [number, number]);
    return turn(mesh([
      tone(slab([...outer, ...back], 0.2, 0.05), '#ffe9a0', { part: 'moon', glow: 0.3, shine: 0.4 }),
      tone(place(slab(starShape(0.2, 0.5), 0.1, 0.03), { x: 0.36, y: 0.12, rz: 0.2 }), '#ffd23e', { part: 'a', glow: 0.4 }),
      tone(place(slab(starShape(0.12, 0.5), 0.08, 0.02), { x: 0.58, y: 0.5, rz: -0.2 }), '#ffd23e', { part: 'b', glow: 0.4 }),
    ]), 0, -0.2, 0.12);
  },
  polstar: () => turn(mesh([
    tone(place(cushion(1.3, 0.9, 0.4), {}), '#8fb4ff', { part: 'pillow' }),
    ...[0, 1, 2].map((i) => {
      const s = 0.13 + i * 0.045;
      const x = 0.0 + i * 0.27;
      const y = 0.42 + i * 0.26;
      return tone(place(slab([[-1, 1], [1, 1], [1, 0.62], [-0.32, -0.62], [1, -0.62], [1, -1], [-1, -1], [-1, -0.62], [0.32, 0.62], [-1, 0.62]].map(([a, b]) => [a! * s, b! * s] as [number, number]), 0.07, 0.01), { x, y, z: 0.34 }), '#ffffff', { glow: 0.6, part: `z${i}` });
    }),
  ]), 0.1, -0.3, -0.06),
  dum: () => turn(mesh([
    tone(place(box(1, 0.72, 0.7), { y: 0.1 }), '#ffb85c', { part: 'wall' }),
    tone(place(slab([[-0.68, 0], [0, 0.56], [0.68, 0]], 0.86, 0.02), { y: 0.44 }), '#e2483b', { part: 'roof' }),
    tone(place(box(0.14, 0.34, 0.14), { x: 0.34, y: 0.86, z: -0.1 }), '#b98e6a', { part: 'chimney' }),
    tone(place(rbox(0.28, 0.28, 0.05, 0.02), { x: -0.24, y: 0.16, z: 0.36 }), '#fff48a', { glow: 1, part: 'win' }),
    tone(place(rbox(0.03, 0.28, 0.03, 0.005), { x: -0.24, y: 0.16, z: 0.39 }), '#160f2a'),
    tone(place(rbox(0.28, 0.03, 0.03, 0.005), { x: -0.24, y: 0.16, z: 0.39 }), '#160f2a'),
    tone(place(rbox(0.25, 0.44, 0.05, 0.02), { x: 0.22, y: -0.03, z: 0.36 }), '#3a58e0', { part: 'door' }),
    tone(place(ball(0.03, 2), { x: 0.3, y: -0.04, z: 0.4 }), BRASS),
  ]), 0.16, -0.5),
  album: () => turn(mesh([
    tone(place(rbox(0.92, 1.2, 0.12, 0.03), { x: 0.02 }), '#ffffff', { part: 'pages' }),
    tone(place(rbox(0.96, 1.24, 0.05, 0.03), { z: 0.07 }), '#ff3f4e', { part: 'cover' }),
    tone(place(rbox(0.96, 1.24, 0.05, 0.03), { z: -0.07 }), '#c92a3a', { part: 'back' }),
    tone(place(rbox(0.8, 0.26, 0.02, 0.01), { y: 0.4, z: 0.1 }), '#ffd93b', { part: 'title' }),
    tone(place(slab(starShape(0.34, 0.66, 11), 0.02, 0.004), { y: -0.14, z: 0.1 }), '#fffaec', { part: 'burst' }),
    tone(place(ball(0.09, 2), { y: -0.14, z: 0.13, sx: 1.5, sz: 0.3 }), '#160f2a', { part: 'bug' }),
    ...[-1, 1].map((s) => tone(place(ball(0.07, 2), { x: -0.02 + s * 0.05, y: -0.03, z: 0.13, sy: 1.4, sz: 0.2, rz: -s * 0.4 }), '#5fd9ff', { part: `w${s}` })),
  ]), 0.05, -0.42, 0.05),
  velka: () => group(turn(mesh([
    place(swatterOf('placacka').clone() as G, { rz: -0.62, s: 1.1 }),
  ]), 0, 0.15), mesh([0.05, 0.75, 1.45, 2.15].map((a) => tone(rod([Math.cos(a) * 0.78, Math.sin(a) * 0.78, 0], [Math.cos(a) * 1.04, Math.sin(a) * 1.04, 0], 0.055, 0.02, 6), '#ffe14d', { glow: 1, part: 'spark' })))),
  hrnec: () => turn(mesh([
    tone(lathe([[0, 0], [0.5, 0], [0.56, 0.08], [0.56, 0.62], [0.6, 0.66], [0.54, 0.66], [0.5, 0.1], [0, 0.08]], 44), '#ff5a4a', { shine: 0.8, part: 'pot' }),
    ...[-1, 1].map((k) => tone(place(ring(0.13, 0.045, 18, 8), { x: k * 0.62, y: 0.42, sx: 0.8 }), '#3f4566', { part: `h${k}` })),
    tone(place(lathe([[0, 0.24], [0.1, 0.23], [0.4, 0.14], [0.61, 0], [0, 0]], 44), { x: 0.05, y: 0.76, rz: -0.24 }), '#ff7a5e', { shine: 0.9, part: 'lid' }),
    tone(place(ball(0.09, 3), { x: 0.13, y: 1.03 }), '#3f4566', { shine: 0.6, part: 'knob' }),
    ...[2.2, 1.57, 0.94].map((a) => tone(rod([Math.cos(a) * 0.86, 0.5 + Math.sin(a) * 0.76, 0], [Math.cos(a) * 1.02, 0.5 + Math.sin(a) * 0.98, 0], 0.04, 0.016, 6), '#ffe14d', { glow: 1, part: 'ray' })),
  ]), 0.26, -0.3),
  kachna: () => turn(mesh(duck()), 0.06, -0.6),
  trpaslik: () => turn(mesh(gnome()), 0.03, -0.35),
  televize: () => turn(mesh(television(1.5, 1.05)), 0.05, -0.32),
  darek: () => turn(mesh(parcel()), 0.12, -0.4),
  pohar: () => turn(mesh([
    tone(lathe([[0.001, 0], [0.3, 0], [0.3, 0.08], [0.1, 0.16], [0.07, 0.36], [0.2, 0.44], [0.42, 0.7], [0.46, 1.06], [0.42, 1.06], [0.001, 0.72]], 40), BRASS, { shine: 0.8, part: 'cup' }),
    ...[-1, 1].map((s) => tone(place(ring(0.2, 0.05, 24, 8), { x: s * 0.47, y: 0.8, sx: 0.8 }), BRASS, { shine: 0.6, part: `ear${s}` })),
    tone(place(rbox(0.66, 0.2, 0.66, 0.03), { y: -0.08 }), '#6b2e53', { part: 'foot' }),
    tone(place(slab(starShape(0.19, 0.5), 0.04, 0.01), { y: 0.76, z: 0.43 }), '#fffaec', { glow: 0.4, part: 'star' }),
  ]), 0.1, -0.2),
  koruna: () => turn(mesh([
    tone(place(tube(0.52, 0.46, 0.22, 40, true), {}), BRASS, { shine: 0.8, part: 'band' }),
    ...Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2;
      return [
        tone(place(slab([[-0.2, 0], [0.2, 0], [0, 0.46]], 0.05, 0.012), { x: Math.sin(a) * 0.49, y: 0.1, z: Math.cos(a) * 0.49, ry: a }), BRASS, { shine: 0.6, part: `t${i}` }),
        tone(place(ball(0.07, 2), { x: Math.sin(a) * 0.5, y: 0.57, z: Math.cos(a) * 0.5 }), i % 2 ? '#ff4d88' : '#5fd9ff', { shine: 0.9, part: `g${i}` }),
      ];
    }).flat(),
  ]), 0.22, 0.1, -0.06),
  blesk: () => turn(mesh([tone(slab([[0.12, 0.7], [-0.42, -0.08], [-0.06, -0.08], [-0.2, -0.7], [0.42, 0.14], [0.05, 0.14], [0.34, 0.7]], 0.2, 0.04), '#ffe14d', { part: 'bolt', glow: 0.3, shine: 0.5 })]), 0, -0.3),
  zaba: () => {
    const f = new Frog();
    f.shown = true;
    f.update(1, 0.6, [0, 0, 0]);
    const cards: THREE.Object3D[] = [];
    f.root.traverse((n) => {
      if (n instanceof Card) cards.push(n);
      else if (n instanceof THREE.Mesh) n.material = both;
    });
    for (const c of cards) c.removeFromParent();
    return turn(f.root, 0.12, -0.5);
  },
  's-ruka': () => {
    const g = group(mesh(swatterOf('ruka')));
    return turn(g, 0.05, 0.3, -0.25);
  },
};
void fist;

function make(id: IconId): THREE.Object3D {
  const own = MADE[id];
  if (own) return own();
  if (id.startsWith('s-')) return swat(id.slice(2) as SwatterId);
  if (id in GIFT_MODELS) return turn(mesh(GIFT_MODELS[id as GiftId]()), 0.12, -0.35);
  return bug(id as LookId);
}

// ---------------------------------------------------------------- printing

const gl = document.createElement('canvas');
const r = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true, preserveDrawingBuffer: true });
r.shadowMap.enabled = true;
r.shadowMap.type = THREE.PCFShadowMap;
r.setPixelRatio(1);
r.setSize(N, N, false);
const press = new Press();
press.resize(N, N, BIG);
press.u.uShift.value.set(0, 0);
const scene = new THREE.Scene();
const sun = new THREE.SpotLight('#fff0c8', 1.3, 0, 0.5, 0.4, 0);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.002;
sun.shadow.normalBias = 0.02;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 24;
sun.position.set(-4.4, 6.2, 8);
scene.add(sun, sun.target, new THREE.HemisphereLight('#cfd6ff', '#8a5a9a', 0.3));
const wall = new THREE.Mesh(tone(place(new THREE.PlaneGeometry(40, 40) as G, { z: -6 }), '#ffffff', { glow: 1, part: 'wall' }), ink({ flat: true }));
scene.add(wall);
inks.uDark.value.set('#7a6cc4');
inks.uTint.value = 0.5;
inks.uRim.value.set('#8fb0ff');
inks.uRimK.value = 0.3;
const FOV = CLOSE ? 34 : 14;
const cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
const white = new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide });

const sheet = document.querySelector<HTMLCanvasElement>('#sheet')!;
sheet.width = COLS * CELL;
sheet.height = ROWS * CELL;
const out = sheet.getContext('2d')!;
out.imageSmoothingQuality = 'high';
const paper = (): CanvasRenderingContext2D => {
  const c = document.createElement('canvas');
  c.width = c.height = N;
  return c.getContext('2d', { willReadFrequently: false })!;
};

/** Everything but the wall in plain white, to know what is inside the outline. */
function mask(o: THREE.Object3D): HTMLCanvasElement {
  wall.visible = false;
  const was = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  o.traverse((n) => {
    if (n instanceof THREE.Mesh) {
      was.set(n, n.material);
      n.material = white;
    }
  });
  cam.layers.enableAll();
  r.setRenderTarget(null);
  r.setClearColor(0, 0);
  r.clear();
  r.render(scene, cam);
  const c = paper();
  c.drawImage(gl, 0, 0);
  for (const [n, m] of was) n.material = m;
  wall.visible = true;
  return c.canvas;
}

const box3 = new THREE.Box3();
LIST.forEach((id, i) => {
  const flies = (KIND_ICONS as readonly string[]).includes(id);
  press.u.uLine.value = N * (CLOSE ? 0.0052 : flies ? 0.0074 : 0.0105);
  if (only && !only.includes(id)) return;
  const o = make(id);
  scene.add(o);
  o.updateMatrixWorld(true);
  box3.setFromObject(o, true);
  const s = box3.getSize(new THREE.Vector3());
  const c = box3.getCenter(new THREE.Vector3());
  // long thin things may stick out a little
  const slim = id === 'velka' ? 0.8 : id === 's-ruka' ? 0.86 : id.startsWith('s-') && id !== 's-backora' ? 0.74 : 1;
  const half = (Math.max(s.x, s.y) / 2 / 0.9) * slim;
  const far = half / Math.tan((FOV / 2) * (Math.PI / 180)) + (CLOSE ? s.z * 0.3 : 0);
  // what matters on a swatter is up there
  const lift = slim < 1 ? half * 0.36 : 0;
  cam.position.set(c.x + lift * 0.7, c.y + lift, c.z + far);
  cam.lookAt(c.x + lift * 0.7, c.y + lift, c.z);
  cam.far = far + 30;
  cam.near = Math.max(0.1, far - 8);
  cam.updateProjectionMatrix();
  sun.position.set(c.x - 4.4, c.y + 6.2, c.z + 8);
  sun.target.position.copy(c);
  inks.uFar.value = far + 30;
  const m = mask(o);
  press.render(r, scene, cam);
  const print = paper();
  print.drawImage(gl, 0, 0);
  // the mask grows by the line and a thin white edge
  const wide = paper();
  const grow = N * (CLOSE ? 0.014 : 0.0245);
  for (let k = 0; k < 40; k++) wide.drawImage(m, Math.cos((k / 40) * Math.PI * 2) * grow, Math.sin((k / 40) * Math.PI * 2) * grow);
  wide.drawImage(m, 0, 0);
  wide.globalCompositeOperation = 'source-in';
  wide.drawImage(print.canvas, 0, 0);
  const [x, y] = [(i % COLS) * CELL, Math.floor(i / COLS) * CELL];
  if (!CLOSE) out.drawImage(wide.canvas, x, y, CELL, CELL);
  else {
    // cut close to the figure
    const px = wide.getImageData(0, 0, N, N).data;
    const b = [N, N, 0, 0] as [number, number, number, number];
    for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) if (px[(v * N + u) * 4 + 3]! > 20) b[0] = Math.min(b[0], u), b[1] = Math.min(b[1], v), b[2] = Math.max(b[2], u), b[3] = Math.max(b[3], v);
    const [w, t] = [b[2] - b[0] + 1, b[3] - b[1] + 1];
    const k = (CELL * 0.98) / Math.max(w, t);
    out.drawImage(wide.canvas, b[0], b[1], w, t, x + (CELL - w * k) / 2, y + (CELL - t * k) / 2, w * k, t * k);
  }
  o.removeFromParent();
});
document.title = 'ready';
