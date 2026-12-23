/** Pictures for the pages of the comic: /komari/lab/obrazky.html?co=pokoj-kuchyn&w=400&h=300 (rooms, zacatek-1…4, konec-1…4) */
import * as THREE from 'three';
import { ball, box as cube, clock, disc, place, ring } from '../src/kit/game/three/paint';
import { KINDS, type KindId } from '../src/game/kinds';
import type { Bug, BugState } from '../src/game/night';
import { sizeFor, type P3, type Size } from '../src/game/place';
import { Dad, foot, hand, limb, pyjamas, torso } from '../src/scene/dad';
import { cushion, cut, pair, rod, type G } from '../src/scene/forms';
import { ink, tone } from '../src/scene/ink';
import * as P from '../src/scene/props';
import { ROOMS } from '../src/scene/rooms';
import { at, Scenery, type RoomLight, type RoomSet } from '../src/scene/scenery';
import { nightSky } from '../src/scene/sky';
import { fist, swatterOf } from '../src/scene/swatter';
import { Swarm } from '../src/scene/swarm';
import { Press } from '../src/scene/press';
import { Eye, Light } from '../src/scene/view';

const q = new URLSearchParams(location.search);
const what = q.get('co') ?? 'pokoj-kuchyn';
const W = Number(q.get('w') ?? 400);
const H = Number(q.get('h') ?? 300);
const ratio = Number(q.get('r') ?? 2);
document.getElementById('box')!.style.cssText = `width:${W}px;height:${H}px`;
const r = new THREE.WebGLRenderer({ canvas: document.querySelector('canvas')!, antialias: false, preserveDrawingBuffer: true });
r.shadowMap.enabled = true;
r.shadowMap.type = THREE.PCFShadowMap;
r.setPixelRatio(ratio);
r.setSize(W, H, false);
const press = new Press();
press.resize(W * ratio, H * ratio, ratio);
const scene = new THREE.Scene();
const light = new Light(scene, 4096);
const swarm = new Swarm();
scene.add(swarm.root);
const eye = new Eye();
const size = sizeFor(W / H);
/** dad's face, set by hand */
let zoom = 1;
let focus: [number, number] = [0, 0];
let cam: THREE.Camera = eye;

const bugs: Bug[] = [];
function bug(id: KindId, p: P3, o: { state?: BugState; v?: P3; out?: P3; t?: number; seed?: number; full?: number } = {}): void {
  bugs.push({
    id: bugs.length + 1, kind: KINDS[id], p: [...p], v: [...(o.v ?? [0, 0, 0])], q: [...p], state: o.state ?? 'fly', t: o.t ?? 1, out: [...(o.out ?? [0, 0, 1])], stuff: 'wall', spot: null,
    hunger: 9, hp: 1, helmet: id === 'rytir', full: o.full ?? 0, seen: 1, eyed: 0, seed: o.seed ?? bugs.length * 3.3, safe: 0, special: 9, stay: 9, push: 0,
  });
}

function show(room: RoomSet, l: Partial<RoomLight> = {}): RoomSet {
  scene.add(room.root);
  scene.background = new THREE.Color(l.air ?? room.light.air);
  light.set({ ...room.light, ...l });
  light.apply();
  return room;
}

/** close to one place of the back wall */
function look(at: P3, z: number, sz: Size = size): void {
  const e = sz.eye;
  const f = e[2] / (e[2] - at[2]);
  zoom = z;
  // the place moves to the middle of the picture
  const x = e[0] + (at[0] - e[0]) * f;
  const y = e[1] + (at[1] - e[1]) * f;
  const cx = (sz.left + sz.right) / 2;
  const cy = (sz.bottom + sz.top) / 2;
  focus = [(x * z - cx) / (z - 1), (y * z - cy) / (z - 1)];
}

const add = (g: G | G[], o: Parameters<typeof ink>[0] = {}): THREE.Mesh => {
  const s = new Scenery(size);
  const m = s.mesh(g, o);
  scene.add(s.root);
  return m;
};

/** A plain sheet behind a figure: rays from the middle, like the panel of dad's portrait. */
function sheet(a: string, b: string, z = -2, at: [number, number] = [0, 0], rays = 13): void {
  const c = (s: string) => new THREE.Color(s).toArray().map((x) => x.toFixed(4)).join(',');
  add(tone(place(new THREE.PlaneGeometry(40, 40) as G, { z }), a, { glow: 1, part: 'sheet' }), {
    flat: true,
    coat: `{ vec2 q = vAt.xy - vec2(${at[0].toFixed(2)}, ${at[1].toFixed(2)}); float a = atan(q.y, q.x) / 6.2831853; float ray = step(0.5, fract(a * ${rays}.0)); float r = length(q);
      vec3 c = mix(vec3(${c(a)}), vec3(${c(b)}), ray); float d = dotScreen(gl_FragCoord.xy, uCell * 1.3); float k = clamp((r - 1.6) / 4.0, 0.0, 1.0) * 0.8;
      diffuseColor.rgb = mix(c, c * vec3(0.72, 0.6, 0.86), smoothstep(1.0 - k - 0.08, 1.0 - k + 0.08, d)); }`,
  });
}
const STAGE: RoomLight = { from: [-3.6, 5, 8], to: [0, 0, 0], cone: 0.6, soft: 0.6, color: '#fff0c8', power: 1.2, sky: '#c4ccff', ground: '#7a5aa0', fill: 0.18, dark: '#6a5cb0', rim: '#8fb0ff', rimK: 0.45, tint: 0.7, air: '#4a5cd8' };
/** a free camera for figures without a room */
function studio(z: number, y = 0, x = 0, fov = 26): void {
  const c = new THREE.PerspectiveCamera(fov, W / H, 0.5, 40);
  c.position.set(x, y, z);
  c.lookAt(x, y, 0);
  c.updateMatrixWorld();
  cam = c;
  light.set(STAGE);
  light.apply();
}
/** morning over the pond: the night sky hides behind a sheet of paper */
function morning(room: RoomSet): void {
  const sx = size.right - 2.7;
  const sy = 3.35;
  const s = new Scenery(size);
  s.mesh(tone(place(new THREE.PlaneGeometry(size.w * 3, 24) as G, { z: -4.12, y: 4 }), '#ffb14a', { glow: 1, part: 'dawn' }), {
    flat: true,
    coat: `{ vec2 q = vAt.xy - vec2(${sx.toFixed(2)}, ${sy.toFixed(2)}); float r = length(q); float a = atan(q.y, q.x) / 6.2831853; float ray = step(0.5, fract(a * 17.0 + 0.1));
      float k = clamp(vAt.y / 7.5, 0.0, 1.0); k = floor(k * 5.0 + dotScreen(gl_FragCoord.xy, uCell * 1.3) * 0.999) / 5.0;
      vec3 c = mix(vec3(1.0, 0.62, 0.22), vec3(0.36, 0.62, 0.95), clamp(k, 0.0, 1.0)); c = mix(c, c * 0.72 + vec3(0.3, 0.26, 0.14), ray * 0.75);
      c = mix(c, vec3(1.0, 0.93, 0.55), step(r, 1.02)); diffuseColor.rgb = c; }`,
  }, s.root, false);
  s.mesh(tone(place(ring(1.02, 0.03, 60, 6), { x: sx, y: sy, z: -4.08 }), '#fff3b0', { glow: 1, part: 'sunrim' }), {}, s.root, false);
  scene.add(s.root);
  show(room, { color: '#ffdf9a', power: 1.25, sky: '#ffe1b8', ground: '#5f8f7a', fill: 0.42, dark: '#7a72c0', rim: '#ffe6a8', rimK: 0.5, air: '#ffb14a', from: [size.right + 1.5, 7.5, 9], to: [0.4, 1.2, 0], cone: 0.62 });
}
const smile = (d: Dad): void => {
  Object.assign(d.face, { left: 1.05, right: 1.05, look: 0, brow: 0.7, mouth: 0.62, flutter: 0, bubble: 0 });
};

const PICTURES: Record<string, () => void> = {
  'zacatek-1': () => {
    // a house in the evening, the only light far and wide
    const s = new Scenery(size);
    const { w } = size;
    nightSky(s, size, { low: '#6a5fd8', high: '#1a1a5c', moon: [size.left + 1.75, 5.1, 0.62], z: -3.4 }, [{ y: 2.7, amp: 0.5, color: '#2b2f86', z: -3.1, seed: 2 }]);
    s.mesh(tone(place(cube(w + 12, 0.2, 18), { y: -0.1, z: 5.5 }), '#3f8f5a'), { coat: '{ float r = floor(vAt.z / 1.1 + 0.18 * sin(vAt.x * 1.7)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.19, 0.42, 0.33), step(0.5, fract(r * 0.5))); }' }, s.root, false);
    const x = 0.75;
    s.mesh(tone(place(cube(4.6, 3.1, 2.6), { x, y: 1.55, z: -0.6 }), '#e8a052', { part: 'house' }), { coat: `{ float g = grid2(vAt.xy, vec2(0.62, 0.3), 0.016); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.45, 0.24), g); }`, coatDefs: P.LINES }, s.root);
    s.put(
      tone(place(cut([[-2.75, 0], [0, 2.15], [2.75, 0], [2.45, -0.14], [0, 1.8], [-2.45, -0.14]]), { x, y: 3.05, z: 0.86 }), '#ffd9a0', { part: 'gable' }),
      ...[-1, 1].map((k) => tone(place(cube(3.6, 0.16, 3.2), { x: x + k * 1.38, y: 4.08, z: -0.6, rz: -k * 0.665 }), '#b8384a', { part: `roof${k}` })),
      tone(place(cut([[-2.4, 0], [0, 1.88], [2.4, 0]]), { x, y: 3.05, z: 0.72 }), '#e8a052', { part: 'attic' }),
      tone(place(cube(0.5, 1.3, 0.5), { x: x + 1.25, y: 4.9, z: -0.9 }), '#a5533a', { part: 'chimney' }),
      tone(place(disc(0.36, 30), { x, y: 3.86, z: 0.75 }), '#ffe27a', { glow: 1, part: 'attic-win' }),
      tone(place(ring(0.36, 0.06, 30, 8), { x, y: 3.86, z: 0.77 }), '#fff3dd'),
    );
    const pane = (px: number, py: number, pw: number, ph: number) => [tone(place(cube(pw, ph, 0.04), { x: px, y: py, z: 0.72 }), '#ffe27a', { glow: 1, part: `pane${px}` }), ...[[0, ph / 2 + 0.05, pw + 0.24, 0.1], [0, -ph / 2 - 0.05, pw + 0.36, 0.12], [-pw / 2 - 0.05, 0, 0.1, ph], [pw / 2 + 0.05, 0, 0.1, ph], [0, 0, 0.06, ph], [0, 0.1, pw, 0.06]].map(([a, b, c, d]) => tone(place(cube(c!, d!, 0.12), { x: px + a!, y: py + b!, z: 0.78 }), '#fff3dd', { part: 'frame' }))];
    s.put(...pane(x - 1.2, 1.75, 1.15, 1.15), ...pane(x + 1.35, 1.75, 0.95, 1.15));
    // dad behind the window
    s.put(...([[0, 0.5, 0.2, 0.2], [0.2, 0.46, 0.075, 0.075], [-0.02, 0.72, 0.17, 0.13], [-0.2, 0.62, 0.07, 0.07], [0, 0.02, 0.46, 0.34]] as const).map(([a, b, c, d], i) => tone(place(disc(1, 26), { x: x - 1.32 + a, y: 1.2 + b, z: 0.745 + i * 0.001, sx: c, sy: d }), '#8a4a3a', { glow: 1, part: 'shade' })));
    s.put(tone(place(cube(0.95, 1.75, 0.08), { x: x + 0.12, y: 0.9, z: 0.74 }), '#3a58c8', { part: 'door' }), tone(place(ball(0.05, 2), { x: x + 0.45, y: 0.9, z: 0.82 }), '#ffd23e', { shine: 0.7 }), tone(place(cube(1.4, 0.14, 0.9), { x: x + 0.12, y: 0.07, z: 1.1 }), '#c9b6a8'));
    s.put(at(P.tree(4.6, 0.3, '#7a4a34', 0.1), { x: size.left + 0.7, z: 0.4 }), at(P.crown(1.35, '#2f7f5a', 4), { x: size.left + 0.75, y: 4.4, z: 0.3 }), at(P.spruce(3.9, 0.95, '#1f5a5a'), { x: size.right - 0.35, z: -1.2 }));
    s.put(at(P.fence(3.2, 1.0, '#fff1d8'), { x: size.left + 1.0, z: 1.9 }), at(P.grass(w, 1.4, 22, '#4fae6a', 0.34, 3), { z: 2.6 }));
    show(s.done('dum', new Dad(), { from: [size.left - 1, 8, 9], to: [0.6, 1.8, 0], cone: 0.6, color: '#b8c8ff', power: 0.98, sky: '#8f9cff', ground: '#4a3a8a', fill: 0.18, dark: '#4a4aa0', rim: '#ffd98a', rimK: 0.4, air: '#1a1a5c' }, [0, 1, 0]));
    for (const [bx, by, bz, k] of [[-3.0, 2.0, 2.2, 'komar'], [-2.2, 3.05, 2.0, 'komar'], [-3.5, 3.2, 2.4, 'rychlik'], [-1.7, 2.15, 1.9, 'komar'], [-2.5, 1.25, 2.6, 'tygrik']] as const) bug(k, [bx, by, bz], { v: [1.6, 0.1, 0], seed: 2 });
  },
  'zacatek-2': () => {
    // the window from inside
    const s = new Scenery(size);
    s.mesh(tone(place(cube(20, 14, 0.2), { y: 3, z: -0.1 }), '#f0a94c'), { coat: P.PATTERN.dots(0.62, 0.075, [0.93, 0.52, 0.2]), coatDefs: P.LINES }, s.root, false);
    const [wx, wy] = [-0.35, 3.35];
    const [ww, wh] = [3.6, 3.7];
    s.back(at(P.nightWindow(ww, wh, { sill: true, moon: [0.85, 0.75, 0.52] }).filter((_, i, l) => i < l.length - 3), { x: wx, y: wy }), tone(place(cube(ww + 0.9, 0.14, 0.7), { x: wx, y: wy - wh / 2 - 0.16, z: 0.35 }), '#fff3dd'));
    // both wings stand open into the room
    for (const k of [-1, 1]) {
      const wing = [[0, wh / 2 - 0.06, ww / 2, 0.13], [0, -wh / 2 + 0.06, ww / 2, 0.13], [-ww / 4 + 0.06, 0, 0.13, wh], [ww / 4 - 0.06, 0, 0.13, wh], [0, 0.2, ww / 2, 0.08]].map(([a, b, c, d]) => tone(place(cube(c!, d!, 0.1), { x: a!, y: b! }), '#fff3dd', { part: `wing${k}` }));
      s.put(at(wing, { x: wx + k * (ww / 2 + 0.36), y: wy, z: 0.85, ry: k * 1.12 }));
    }
    s.back(at(P.rail(ww + 2.4, '#d8923c', 0.5), { x: wx, y: wy + wh / 2 + 0.36 }), at(P.curtain(1.9, wh + 1.2, -1, '#ff6b57', '#ffd23e'), { x: wx - ww * 0.62, y: wy - 0.1, z: 0.75, ry: 0.35 }), at(P.curtain(1.9, wh + 1.2, 1, '#ff6b57', '#ffd23e'), { x: wx + ww * 0.66, y: wy - 0.1, z: 0.75, ry: -0.35 }));
    s.put(at(P.cactus(), { x: wx - 1.1, y: wy - wh / 2 - 0.08, z: 0.4, s: 1.25 }));
    show(s.done('okno', new Dad(), { from: [2.4, 8, 9], to: [-0.2, 2.8, 0], cone: 0.52, soft: 0.5, color: '#ffe0a3', power: 1.12, sky: '#9aa4ff', ground: '#7a4a8a', fill: 0.14, dark: '#54489c', rim: '#8fb4ff', air: '#2a2560' }, [0, 1, 0]));
    const list: [KindId, P3, P3][] = [['komar', [-0.2, 3.7, 1.6], [1, 0, 0]], ['trubac', [1.55, 2.75, 2.6], [1, -0.4, 0]], ['tygrik', [-1.3, 4.45, 1.0], [1, 0.3, 0]], ['rychlik', [0.75, 4.75, 1.2], [1.4, 0.2, 0]], ['rytir', [-1.55, 2.95, 2.4], [1, 0, 0]], ['komar', [2.7, 4.2, 2.2], [1, -0.5, 0]], ['komar', [0.35, 2.05, 3.2], [1, -0.2, 0]]];
    list.forEach(([k, p, v], i) => bug(k, p, { v, seed: i * 2 }));
  },
  'zacatek-3': () => {
    studio(5.6, 0.12, 0.1);
    sheet('#3a4fc8', '#4a62dc', -1.8, [0, 0]);
    const d = new Dad('nightcap');
    Object.assign(d.face, { mouth: 0.75, brow: -0.2 });
    d.head.rotation.set(0.02, 0.1, -0.16);
    d.head.position.set(-0.3, -0.05, 0);
    d.head.scale.setScalar(1.25);
    d.update(0.01);
    scene.add(d.head);
    const chest = add(torso(3.1, 2.2, 1.4), { coat: pyjamas('x', 0.4) });
    chest.position.set(-0.3, -1.75, -0.4);
    add(place(cushion(4.6, 2.2, 0.8, 0.5), { y: 0.0, z: -1.15 }) as G);
    const pillow = scene.children.at(-1)!;
    pillow.traverse((n) => n instanceof THREE.Mesh && tone(n.geometry as G, '#fff6e6', { part: 'pillow' }));
    bug('komar', [1.02, 0.35, 1.1], { v: [-1, 0, 0], seed: 1 });
  },
  'zacatek-4': () => {
    studio(7.2, 0.1, 0);
    sheet('#ffb92e', '#ffd95a', -2.4, [0.6, 0.4], 15);
    const g = new THREE.Group();
    const m = ink();
    const t = new THREE.Mesh(swatterOf('placacka'), m);
    const f = new THREE.Mesh(fist('#ffd23e', '#ff8a3c'), m);
    f.position.y = -1.75;
    t.castShadow = f.castShadow = true;
    f.receiveShadow = true;
    g.add(t, f);
    g.position.set(0.55, 0.6, 0);
    g.rotation.set(-0.15, 0.25, -0.34);
    g.scale.setScalar(1.42);
    scene.add(g);
    bug('komar', [-1.25, 0.95, 0.6], { v: [-1.5, 0.6, 0], seed: 2 });
    bug('komar', [1.75, 1.0, -0.4], { v: [1.5, 0.4, 0], seed: 5 });
    add([0, 1, 2].map((i) => tone(place(rod([0, 0, 0], [-0.32, 0.1 - i * 0.12, 0], 0.03, 0.01, 6), { x: -0.38 - i * 0.02, y: 1.28 - i * 0.26, z: 0.2 }), '#ffffff', { glow: 1, part: `w${i}` })));
  },
  'konec-1': () => {
    const room = ROOMS.tabor!(size);
    morning(room);
    Object.assign(room.dad.face, { mouth: 0.6 });
    room.dad.update(0.01);
  },
  'konec-2': () => {
    studio(5.6, 0.1, 0);
    sheet('#ff9f3a', '#ffc04a', -1.8, [0, -0.2], 15);
    const d = new Dad('none');
    smile(d);
    d.face.mouth = 0.9;
    d.face.left = d.face.right = 0.2;
    d.head.position.set(0, 0.0, 0.2);
    d.head.rotation.set(-0.2, 0.0, 0.08);
    d.head.scale.setScalar(1.15);
    d.update(0.01);
    scene.add(d.head);
    const chest = add(torso(2.5, 2.1, 1.3), { coat: pyjamas('x', 0.36) });
    chest.position.set(0, -1.6, -0.3);
    // arms up, a good stretch
    add([
      ...limb([[-0.95, -0.95, -0.2], [-1.55, -0.45, -0.1], [-1.5, 0.35, 0.0], [-1.2, 1.0, 0.05]], 0.3, 0.2, ['#ffffff', '#4f7de0'], 7, 'l'),
      ...limb([[0.95, -0.95, -0.2], [1.55, -0.45, -0.1], [1.55, 0.35, 0.0], [1.3, 1.0, 0.05]], 0.3, 0.2, ['#ffffff', '#4f7de0'], 7, 'r'),
      ...pair((k) => tone(place(ball(0.23, 3), { x: k * (k > 0 ? 1.27 : 1.17), y: 1.12, z: 0.08 }), '#f6b88c', { part: `fist${k}` })),
      ...[-1, 1].flatMap((k) => [0, 1, 2, 3].map((i) => tone(place(ball(0.085, 2), { x: k * (k > 0 ? 1.27 : 1.17) + (i - 1.5) * 0.1, y: 1.17, z: 0.26, sy: 1.5 }), '#f6b88c', { part: `n${k}${i}` }))),
    ]);
  },
  'konec-3': () => {
    const room = ROOMS.tabor!(size);
    morning(room);
    const [x, y, z] = room.ear;
    // the night's work lies all around him and he does not see it
    smile(room.dad);
    room.dad.face.mouth = 0.3;
    room.dad.face.brow = 0.9;
    room.dad.update(0.01);
    look([x + 0.75, y - 0.55, z], 1.95);
    const kinds: KindId[] = ['komar', 'tygrik', 'komar', 'rychlik', 'komar', 'trubac', 'nindza', 'komar', 'komar', 'rychlik', 'komar'];
    const spots: P3[] = [[-1.35, 0.35, 4.1], [-0.5, 0.25, 4.5], [0.45, 0.3, 4.4], [1.35, 0.25, 4.6], [2.15, 0.4, 4.2], [-0.95, 0.9, 3.2], [2.7, 1.0, 3.0], [1.2, 1.42, 2.9], [2.0, 1.35, 2.7], [3.0, 0.35, 4.4], [-1.9, 0.8, 3.4]];
    spots.forEach((p, i) => bug(kinds[i]!, [x + p[0], p[1], p[2]], { state: 'down', t: 0.35 + (i % 5) * 0.33, seed: i * 1.9 }));
  },
  'konec-4': () => {
    // whoever worked all night sleeps now
    studio(6.2, 0.0, 0);
    sheet('#4f6fe0', '#6f8cf0', -2.2, [0, 0.4], 11);
    add(tone(place(cushion(5.2, 2.6, 1.0, 0.5), { y: -0.55, z: -1.0, rx: -0.35 }), '#fff6e6', { part: 'pillow' }));
    add(tone(place(cushion(7.5, 1.7, 1.6, 0.4), { y: -2.05, z: 0.3 }), '#ff6b57', { part: 'quilt' }), { coat: '{ float k = floor(vAt.x / 0.55); float m = floor(vAt.y / 0.55 + 100.0); if (fract((k + m) * 0.5) > 0.25) diffuseColor.rgb = vec3(1.0, 0.82, 0.32); }' });
    const g = new THREE.Group();
    const m = ink();
    const t = new THREE.Mesh(swatterOf('placacka'), m);
    const f = new THREE.Mesh(fist('#ffd23e', '#ff8a3c'), m);
    f.position.y = -1.75;
    t.castShadow = f.castShadow = f.receiveShadow = true;
    g.add(t, f);
    g.rotation.set(-0.5, 0.12, 1.18);
    g.position.set(-1.15, -0.05, 0.35);
    g.scale.setScalar(1.3);
    scene.add(g);
    bug('komar', [-1.3, 0.62, 0.75], { state: 'sit', out: [0, 1, 0.25], seed: 1 });
  },
};

// ---------------------------------------------------------------- the three modes, each for a tall and for a wide panel
const wide = W / H > 1.4;
const NIGHT: RoomLight = { ...STAGE, from: [-5, 7, 7], to: [0.4, 1.6, 0], cone: 0.5, soft: 0.7, color: '#c8d4ff', power: 1.12, sky: '#8f9cff', ground: '#4a3a8a', fill: 0.16, dark: '#4a4aa0', rim: '#ffd98a', rimK: 0.5, air: '#1a1a5c' };

PICTURES['rezim-rano'] = () => {
  // he walks in his sleep, the mosquitoes go in line behind him
  const s = new Scenery(size);
  s.mesh(tone(place(cube(30, 16, 0.2), { y: 6, z: -1.7 }), '#6a58b8', { part: 'wall' }), { coat: P.PATTERN.stripes(0.9, [0.35, 0.28, 0.63]), coatDefs: P.LINES }, s.root, false);
  s.mesh(tone(place(cube(30, 0.2, 20), { y: -0.1, z: 8.2 }), '#9a6a4a', { part: 'floor' }), { coat: P.PATTERN.boards(0.55, [0.42, 0.26, 0.2]), coatDefs: P.LINES }, s.root, false);
  s.mesh(tone(place(cube(30, 0.34, 0.1), { y: 0.17, z: -1.55 }), '#fff3dd', { part: 'skirt' }), {}, s.root, false);
  const wx = wide ? -3.3 : -1.15;
  s.back(at(P.nightWindow(1.9, 2.3, { sill: true, moon: [0.25, 0.42, 0.42] }), { x: wx, y: 3.7, z: -1.58 }));
  s.back(at(P.picture(0.95, 0.8, '#ffd23e', 'granny'), { x: wide ? 2.5 : 1.75, y: 4.55, z: -1.58, rz: -0.12 }));
  s.mesh(tone(place(cube(26, 0.04, 2.1), { y: 0.02, z: 1.0 }), '#d8405a', { part: 'rug' }), { coat: '{ float e = abs(vAt.z - 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.85, 0.5), step(0.82, e) * step(e, 0.92)); }' }, s.root, false);
  show(s.done('chodba', new Dad(), NIGHT, [0, 1, 0]));
  const g = new THREE.Group();
  const d = new Dad('nightcap');
  Object.assign(d.face, { mouth: 0.62, brow: 0.35 });
  d.head.position.set(0.02, 3.52, 0.12);
  d.head.rotation.set(-0.12, 0.05, 0.16);
  d.head.scale.setScalar(1.18);
  d.update(0.01);
  g.add(d.head);
  const put = (x: THREE.Mesh, at?: P3) => {
    x.removeFromParent();
    if (at) x.position.set(...at);
    g.add(x);
  };
  put(add(torso(1.85, 2.15, 1.5), { coat: pyjamas('x', 0.34) }), [0, 2.02, 0]);
  put(add([
    ...limb([[-0.42, 1.3, 0], [-0.47, 0.78, -0.12], [-0.46, 0.3, -0.42]], 0.34, 0.25, ['#4f7de0', '#ffffff'], 6, 'nl'),
    ...limb([[0.42, 1.3, 0.05], [0.47, 0.85, 0.4], [0.46, 0.26, 0.42]], 0.34, 0.25, ['#4f7de0', '#ffffff'], 6, 'nr'),
    ...at(foot('nf0', -1), { x: -0.46, y: 0.2, z: -0.5, rx: 0.55 }),
    ...at(foot('nf1', 1), { x: 0.46, y: 0.12, z: 0.42 }),
    ...limb([[-0.78, 2.62, 0.3], [-0.84, 2.6, 0.95], [-0.62, 2.66, 1.72]], 0.27, 0.19, ['#ffffff', '#4f7de0'], 7, 'al'),
    ...limb([[0.78, 2.62, 0.3], [0.84, 2.72, 0.95], [0.6, 2.86, 1.68]], 0.27, 0.19, ['#ffffff', '#4f7de0'], 7, 'ar'),
    ...at(hand('ahl', 0.9), { x: -0.62, y: 2.66, z: 1.72, ry: -Math.PI / 2, rz: -0.75, s: 1.15 }),
    ...at(hand('ahr', 0.9), { x: 0.6, y: 2.86, z: 1.68, ry: -Math.PI / 2, rz: -0.75, s: 1.15 }),
    ...at(P.teddy(), { x: -0.62, y: 1.42, z: 2.02, s: 0.86, ry: 0.2, rz: 0.15 }),
  ]));
  g.position.set(0.25, 0, 0.6);
  g.rotation.y = 0.72;
  scene.add(g);
  ([[-1.5, 2.7, 0.9], [-2.35, 2.35, 0.7], [-3.15, 2.62, 0.5], [-3.95, 2.3, 0.3], [-4.7, 2.55, 0.2]] as P3[]).forEach((p, i) => bug(i === 2 ? 'tygrik' : 'komar', p, { v: [1.4, 0, 0.5], seed: i * 1.7 }));
  if (wide) studio(13.4, 2.42, 1.9, 23);
  else studio(17.4, 1.35, 0.35, 26);
  light.set(NIGHT);
  light.apply();
};
PICTURES['rezim-minuta'] = () => {
  const [cx, cy] = [0, 0.4];
  if (wide) studio(9, 0.42, 1.72, 21);
  else studio(9.6, -0.32, 0, 30);
  sheet('#ff5638', '#ff8b3d', -2.6, [cx, cy], 15);
  const g = new THREE.Group();
  const c = add(P.alarmClock());
  c.removeFromParent();
  c.position.y = -0.36;
  g.add(c);
  g.position.set(cx, cy, 0);
  g.rotation.set(0.05, -0.22, -0.13);
  g.scale.setScalar(wide ? 3.05 : 3.3);
  scene.add(g);
  // it rings
  for (const k of [-1, 1]) add([0, 1, 2].map((i) => { const a = 0.95 + i * 0.27; return tone(place(rod([0, 0, 0], [k * Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0], 0.045, 0.02, 6), { x: cx - 0.12 + k * Math.cos(a) * 1.34, y: cy + 0.24 + Math.sin(a) * 1.22, z: 0.3 }), '#ffffff', { glow: 1, part: `r${k}${i}` }); }));
  const ringOf: [KindId, number, number, number][] = [['komar', 200, 2.35, 0.9], ['rychlik', 155, 2.25, 0.2], ['tygrik', 25, 2.3, 0.5], ['komar', 335, 2.35, 1.0], ['komar', 262, 2.0, 1.7], ['trubac', 300, 2.75, 0.2], ['komar', 230, 2.9, 0.1], ['komar', 5, 2.75, -0.4], ['komar', 178, 2.95, -0.5]];
  ringOf.forEach(([k, a, r, z], i) => {
    const t = (a / 180) * Math.PI;
    // they circle around the clock
    bug(k, [cx + Math.cos(t) * r * (wide ? 0.74 : 0.68), cy + Math.sin(t) * r * (wide ? 0.62 : 0.8), z], { v: [-Math.sin(t) * 1.6, Math.cos(t) * 0.7, 0.2], seed: i * 2.1 });
  });
};
PICTURES['rezim-pohoda'] = () => {
  if (wide) studio(14.4, 0.12, 2.62, 21);
  else studio(14.6, -0.72, 0.12, 27);
  sheet('#4cc3f0', '#7ad8f8', -3.4, [0, 0.6], 13);
  // a cloud of his own
  const puffs: [number, number, number, number][] = [[-2.0, -0.75, 0, 0.85], [-1.05, -0.95, 0.35, 1.0], [0.1, -1.0, 0.3, 1.1], [1.2, -0.92, 0.3, 1.0], [2.15, -0.72, 0, 0.82], [-0.5, -1.35, 0.55, 0.85], [0.75, -1.4, 0.5, 0.85], [-1.6, -0.45, -0.7, 0.8], [1.7, -0.42, -0.7, 0.8], [0, -0.4, -0.9, 0.95]];
  add(puffs.map(([x, y, z, k]) => tone(place(ball(k, 4), { x, y, z, sy: 0.72 }), '#ffffff', { part: 'cloud', glow: 0.12 })));
  const g = new THREE.Group();
  const d = new Dad('nightcapL');
  Object.assign(d.face, { mouth: 0.5, brow: 0.5, bubble: 1.15 });
  d.plugs.visible = true;
  d.head.position.set(-1.42, 0.52, 0.55);
  d.head.rotation.set(-0.08, 0.14, 0.62);
  d.head.scale.setScalar(1.12);
  d.update(0.01);
  g.add(d.head);
  const belly = add(torso(2.45, 1.55, 1.5), { coat: pyjamas('x', 0.34) });
  belly.removeFromParent();
  belly.position.set(0.1, 0.32, 0.2);
  belly.rotation.z = -0.05;
  g.add(belly);
  const rest = add([
    ...limb([[-0.75, 0.62, 0.7], [-0.55, 0.35, 1.12], [-0.6, -0.35, 1.36], [-0.5, -0.95, 1.42]], 0.23, 0.16, ['#ffffff', '#4f7de0'], 7, 'pa'),
    ...at(hand('ph', 0.6), { x: -0.5, y: -0.93, z: 1.42, rz: -Math.PI / 2, ry: 0.35 }),
    ...limb([[0.95, 0.22, 0.45], [1.6, 0.36, 0.55], [2.2, 0.28, 0.62]], 0.32, 0.21, ['#4f7de0', '#ffffff'], 6, 'pl'),
    ...limb([[0.95, 0.2, -0.15], [1.65, 0.5, -0.1], [2.25, 0.5, 0.0]], 0.32, 0.21, ['#4f7de0', '#ffffff'], 6, 'pr'),
    ...at(foot('pf0', 1), { x: 2.32, y: 0.26, z: 0.62, rx: -Math.PI / 2 + 0.25, ry: 0.55 }),
    ...at(foot('pf1', -1), { x: 2.36, y: 0.5, z: 0.02, rx: -Math.PI / 2 + 0.25, ry: 0.55 }),
  ]);
  rest.removeFromParent();
  g.add(rest);
  scene.add(g);
  bug('komar', [0.35, 1.22, 0.35], { state: 'sit', out: [0.05, 1, 0.1], seed: 1 });
  bug('komar', [1.75, 1.75, -0.2], { v: [-1, 0.1, 0.3], seed: 4 });
  bug('tygrik', [-2.6, 1.9, -0.4], { v: [1, 0, 0.3], seed: 7 });
};

/** The icon: somebody very small on somebody's very big nose. `near` < 1 leaves room for masks cut to a circle. */
const icon = (near: number) => () => {
  studio(5.35 / near, -0.02, 0);
  sheet('#ffb92e', '#ffd95a', -1.9, [0, -0.35], 13);
  const d = new Dad('nightcapL');
  Object.assign(d.face, { mouth: 0.34, brow: 0.3 });
  d.head.position.set(0.05, -0.38, 0);
  d.head.rotation.set(-0.1, 0.06, 0.1);
  d.head.scale.setScalar(1.42);
  d.update(0.01);
  scene.add(d.head);
  add(torso(3.5, 2.2, 1.4), { coat: pyjamas('x', 0.46) }).position.set(0, -2.6, -0.5);
  bug('komar', [0.02, 0.0, 2.1], { state: 'sit', out: [0.05, 1, 0.25], seed: 1 });
};
PICTURES['ikona'] = icon(1);
PICTURES['ikona-maska'] = icon(0.74);

for (const id of Object.keys(ROOMS))
  PICTURES[`pokoj-${id}`] = () => {
    const room = show(ROOMS[id]!(size));
    Object.assign(room.dad.face, { mouth: 0.7 });
    room.dad.update(0.01);
    const [x, y, z] = room.ear;
    const side = x > 0 ? -1 : 1;
    bug('komar', [x + side * 1.1, y + 0.55, z + 0.4], { v: [-side, 0, 0], seed: 1 });
    bug('komar', [x + side * 2.4, y + 1.2, z], { v: [-side, 0, 0], seed: 4 });
    bug(id === 'loznice' ? 'nindza' : 'tygrik', [x - side * 1.7, y + 1.0, z], { v: [side, 0.2, 0], seed: 6 });
  };

clock.value = Number(q.get('t') ?? 2.35);
PICTURES[what]!();
for (let i = 0; i < 30; i++) swarm.update(bugs, 1 / 60, clock.value);
eye.focus = focus;
eye.zoom = zoom;
eye.aim(size, 0, 0);
// the first print compiles, the second one is right
for (let i = 0; i < 2; i++) press.render(r, scene, cam);
Object.assign(window, { scene, THREE, press });
document.title = 'ready';
