/** Workshop: models side by side under the lamp. ?co=tata|komari|placacky */
import * as THREE from 'three';
import { box, clock, place, weld } from '../src/kit/game/three';
import { Dad, foot, hand, limb, type Cap } from '../src/scene/dad';
import { GLASS } from '../src/scene/glass';
import { ink, press as inks, tone } from '../src/scene/ink';
import { bodyOf, helmetOf, wingMaterial, wingsOf, type LookId } from '../src/scene/mosquito';
import { Press } from '../src/scene/press';
import type { SwatterId } from '../src/game/swatters';
import { fist, swatterOf } from '../src/scene/swatter';

const q = new URLSearchParams(location.search);
const what = q.get('co') ?? 'tata';
const canvas = document.querySelector('canvas')!;
const r = new THREE.WebGLRenderer({ canvas, antialias: false });
r.shadowMap.enabled = true;
r.shadowMap.type = THREE.PCFShadowMap;
const ratio = Math.max(1.5, devicePixelRatio);
r.setPixelRatio(ratio);
r.setSize(innerWidth, innerHeight, false);
const press = new Press();
press.resize(innerWidth * ratio, innerHeight * ratio, ratio);
const scene = new THREE.Scene();

const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 60);
cam.position.set(0, 0.4, Number(q.get('z') ?? 9));
const sun = new THREE.SpotLight('#ffd9a0', 1.15, 0, 0.6, 0.4, 0);
sun.position.set(-4, 6, 7);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.002;
sun.shadow.normalBias = 0.02;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 24;
scene.add(sun, sun.target, new THREE.HemisphereLight('#aab4ff', '#6a4a8a', 0.12));
const wall = new THREE.Mesh(weld([tone(place(box(40, 20, 0.2), { z: -2.4 }), '#8f8be0'), tone(place(box(40, 0.2, 20), { y: -2.4 }), '#b98e6a')]), ink());
wall.receiveShadow = true;
scene.add(wall);
const m = ink();
const mesh = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  scene.add(o);
  return o;
};
const spin: THREE.Object3D[] = [];
const dads: Dad[] = [];
if (what === 'tata') {
  const caps: Cap[] = ['none', 'nightcap', 'towel', 'straw', 'paper', 'lamp'];
  caps.forEach((c, i) => {
    const d = new Dad(c);
    d.head.position.set((i % 3) * 2 - 2, i < 3 ? 1.25 : -0.85, 0);
    d.head.rotation.y = [0, -0.5, 0.45][i % 3]!;
    d.bites = i;
    Object.assign(d.face, [{ mouth: 0.8 }, { mouth: 0.1, flutter: 1, bubble: 1 }, { left: 1, right: 0, brow: 1 }, { left: 1, right: 1, brow: -1, mouth: 1 }, { left: 0.4, right: 0.4, look: 0.6 }, { left: 1, right: 1, brow: 1, mouth: 0.4, look: -0.8 }][i]);
    scene.add(d.head);
    dads.push(d);
  });
  mesh(weld([...hand(), ...limb([[-0.02, 0, 0], [-0.4, 0.05, 0], [-0.8, 0.4, -0.2]], 0.13, 0.2, ['#4f7de0', '#ffffff'])]), 3.4, 0.6);
  mesh(weld(foot()), -3.7, 0.4).rotation.set(-1.1, 0.4, 0);
}
if (what === 'komari') {
  const ids: LookId[] = q.has('bossove') ? ['baron', 'primadona', 'kapitan', 'hrabe', 'dvojce', 'dvojce2', 'kralovna'] : ['komar', 'rychlik', 'tygrik', 'nindza', 'rytir', 'trubac', 'zlatak', 'kralovna', 'svetluska'];
  const w = wingMaterial();
  ids.forEach((id, i) => {
    const g = new THREE.Group();
    const s = Number(q.get('s') ?? 2.4);
    g.position.set(((i % 5) - 2) * 1.75, i < 5 ? 1.15 : -0.95, 0);
    if (i >= 5) g.position.x += 0.85;
    g.scale.setScalar(s);
    g.rotation.y = -0.55;
    const b = new THREE.Mesh(bodyOf(id), m);
    b.castShadow = b.receiveShadow = true;
    const ww = new THREE.Mesh(wingsOf(id), w);
    ww.layers.set(GLASS);
    g.add(b, ww);
    if (id === 'rytir') g.add(new THREE.Mesh(helmetOf(), m));
    scene.add(g);
    spin.push(g);
  });
}
if (what === 'placacky') {
  const ids: SwatterId[] = ['placacka', 'noviny', 'backora', 'srdce', 'raketa', 'klepac', 'varecka', 'panev', 'kure', 'ruka'];
  const f = fist('#4f7de0', '#ffffff');
  ids.forEach((id, i) => {
    const g = new THREE.Group();
    g.position.set((i - 4.5) * 1.12, 0.8 + (i % 2) * 0.4, 0);
    g.rotation.set(-0.25, 0.25, 0.12);
    const b = new THREE.Mesh(swatterOf(id), m);
    b.castShadow = b.receiveShadow = true;
    g.add(b);
    if (!['noviny', 'backora', 'ruka', 'kure'].includes(id)) {
      const h = new THREE.Mesh(f, m);
      h.position.y = -1.75;
      h.castShadow = true;
      g.add(h);
    }
    scene.add(g);
  });
}
inks.uSpark.value.set(-0.42, 0.72, 0.55).normalize();
let last = performance.now();
const loop = (now: number) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock.value += dt;
  for (const d of dads) d.update(dt);
  press.render(r, scene, cam);
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);
