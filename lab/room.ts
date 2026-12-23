/** One room, empty of rules: ?pokoj=kuchyn&tvary=1 shows the shapes the rules see. */
import * as THREE from 'three';
import { clock } from '../src/kit/game/three';
import { Rng } from '../src/core/rng';
import { perch, sizeFor } from '../src/game/place';
import { GLASS } from '../src/scene/glass';
import { ink } from '../src/scene/ink';
import { bodyOf, wingMaterial, wingsOf } from '../src/scene/mosquito';
import { Press } from '../src/scene/press';
import { ROOMS } from '../src/scene/rooms';
import { Eye, Light } from '../src/scene/view';

const q = new URLSearchParams(location.search);
const canvas = document.querySelector('canvas')!;
const r = new THREE.WebGLRenderer({ canvas, antialias: false });
r.shadowMap.enabled = true;
r.shadowMap.type = THREE.PCFShadowMap;
const ratio = Number(q.get('r') ?? Math.max(1.5, devicePixelRatio));
r.setPixelRatio(ratio);
r.setSize(innerWidth, innerHeight, false);
const press = new Press();
press.resize(innerWidth * ratio, innerHeight * ratio, ratio);
const scene = new THREE.Scene();
const size = sizeFor(innerWidth / innerHeight);
const t0 = performance.now();
const room = ROOMS[q.get('pokoj') ?? 'kuchyn']!(size);
console.log('stavba', Math.round(performance.now() - t0), 'ms');
scene.add(room.root);
scene.background = new THREE.Color(room.light.air);
const light = new Light(scene);
light.set(room.light);
light.apply();
const eye = new Eye();
if (q.has('tvary')) {
  for (const t of room.things)
    for (const s of t.shapes) {
      const g = 'ball' in s ? new THREE.IcosahedronGeometry(s.r, 1) : new THREE.BoxGeometry(s.half[0] * 2, s.half[1] * 2, s.half[2] * 2);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ wireframe: true, color: t.loose ? '#ff2f5e' : '#00ff66' }));
      m.position.set(...('ball' in s ? s.ball : s.box));
      m.layers.set(GLASS);
      scene.add(m);
    }
}
const rng = new Rng(Number(q.get('s') ?? 3));
const w = wingMaterial();
for (let i = 0; i < Number(q.get('n') ?? 5); i++) {
  const p = perch(room, rng);
  const g = new THREE.Group();
  const b = new THREE.Mesh(bodyOf(i === 4 ? 'tygrik' : i === 3 ? 'rytir' : 'komar'), ink());
  b.castShadow = true;
  const ww = new THREE.Mesh(wingsOf('komar'), w);
  ww.layers.set(GLASS);
  g.add(b, ww);
  g.position.set(p.at[0] + p.out[0] * 0.22, p.at[1] + p.out[1] * 0.22, p.at[2] + p.out[2] * 0.22);
  if (p.out[2] > 0.5) g.rotation.set(Math.PI / 2, rng.range(-3, 3), 0, 'XYZ');
  else g.rotation.y = rng.range(-0.8, 0.8);
  g.scale.setScalar(0.72);
  scene.add(g);
}
let last = performance.now();
let n = 0;
const loop = (now: number) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock.value += dt;
  const t = clock.value;
  const breath = 0.5 - 0.5 * Math.cos(t * 1.6);
  room.dad.face.mouth = 0.15 + 0.6 * breath;
  room.dad.face.bubble = 1 - breath;
  room.dad.update(dt);
  room.tick(dt, t, { breath, snore: 0, awake: 0, wind: Math.sin(t * 0.5), beat: 0, rush: q.has('rush') ? 1 : 0 });
  eye.aim(size, Number(q.get('px') ?? 0), 0);
  press.render(r, scene, eye);
  n++;
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);
Object.assign(window, { room, scene, THREE, r, frames: () => n });
