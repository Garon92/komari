/** Camp by the pond: a fire, frogs and the home of the queen. */
import * as THREE from 'three';
import { ball, box as cube, disc, place, ring, tube } from '../../kit/game/three/paint';
import type { Size } from '../../game/place';
import { Dad } from '../dad';
import { bands, cushion, cut, rod, worm, type G } from '../forms';
import { tone } from '../ink';
import * as P from '../props';
import { at, box, orb, Scenery, type RoomSet } from '../scenery';
import { nightSky } from '../sky';

export function tabor(size: Size): RoomSet {
  const s = new Scenery(size);
  const { w, left, right, top, tall } = size;
  nightSky(s, size, { low: '#3f8fb8', high: '#121a4a', moon: tall ? [-1.0, 7.1, 0.75] : [left + 2.3, 4.0, 0.66], z: -4.2 }, [
    { y: tall ? 4.1 : 3.1, amp: 0.7, color: '#24508a', z: -4, seed: 2.2 },
    { y: tall ? 3.2 : 2.55, amp: 0.4, color: '#1a3a6a', z: -3.8, seed: 5 },
  ]);
  // forest
  const woods: G[] = [];
  const n = tall ? 7 : 13;
  for (let i = 0; i < n; i++) {
    const x = left - 0.8 + (i / (n - 1)) * (w + 1.6);
    const h = (tall ? 4.4 : 3.5) + 1.1 * Math.sin(i * 2.3);
    if (!tall && i > 1 && i < 5) continue;
    woods.push(...at(P.spruce(h, 0.95, i % 2 ? '#1f5a5a' : '#256a62'), { x, z: -2.2 - 0.4 * (i % 3) }));
  }
  s.back(woods);
  s.mesh(tone(place(cube(w + 14, 0.2, 20), { y: -0.1, z: 5.0 }), '#4a8f5a'), { coat: `{ float r = floor(vAt.z / 1.1 + 0.18 * sin(vAt.x * 1.7)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.48, 0.32), step(0.5, fract(r * 0.5))); }` }, s.root, false);

  // the pond on the left with the moon in it
  const px = tall ? left + 0.9 : left + 1.9;
  const pz = tall ? 0.1 : 0.35;
  const pw = tall ? 1.9 : 2.9;
  s.mesh(tone(place(disc(1, 56), { x: px, y: 0.02, z: pz, rx: -Math.PI / 2, sx: pw, sy: 1.75 }), '#3fa0d0', { glow: 0.55, part: 'pond' }), {
    coat: `{ float r = sin(vAt.z * 21.0 + 1.6 * sin(vAt.x * 2.3 + uTime * 0.5) + uTime * 0.8); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.45, 0.72), step(0.55, r)); float m = step(abs(vAt.x - ${px.toFixed(2)} + 0.2 + 0.1 * sin(vAt.z * 17.0 + uTime)), 0.3 - 0.12 * abs(sin(vAt.z * 9.0 + uTime * 0.6))) * step(-0.2, r); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.95, 0.72), m); }`,
  }, s.root, false);
  s.back(tone(place(ring(1, 0.035, 60, 6), { x: px, y: 0.03, z: pz, rx: -Math.PI / 2, sx: pw, sy: 1.75, sz: 1.5 }), '#8a6a4a'));
  const reeds: G[] = [];
  for (let i = 0; i < (tall ? 5 : 9); i++) {
    const x = px - pw * 0.95 + (i / 8) * pw * (tall ? 1.6 : 1.1);
    const h = 1.5 + 0.55 * Math.sin(i * 2.7);
    const z = pz - 1.55 + 0.25 * Math.cos(i * 1.9);
    reeds.push(tone(worm([[x, 0, z], [x + 0.05, h * 0.6, z], [x + 0.12, h, z]], [0.025, 0.02], 8, 6), '#4fae55'), tone(worm([[x + 0.1, h * 0.82, z], [x + 0.13, h * 1.08, z]], [0.07], 4, 9), '#8a4b2c'), tone(place(cut([[-0.05, 0], [0.05, 0], [0.22, h * 0.8]]), { x: x + 0.12, z: z + 0.03 }), '#3f9e5a'));
  }
  s.put(reeds);
  s.solid('rakosi', 'plant', [box(px - pw * 0.4, 0.9, pz - 1.45, pw * 1.15, 1.8, 0.4)]);
  const frogs = (tall ? [[px + 0.35, pz + 0.55, 0.85]] : [[px - 0.75, pz + 0.35, 1.0], [px + 1.25, pz + 0.75, 0.85]]).map(([x, z, k], i) => {
    s.back(tone(place(tube(0.42 * k!, 0.42 * k!, 0.03, 26), { x: x!, y: 0.05, z: z! }), '#6cc04a', { part: `pad${i}` }));
    const g = s.group([x!, 0.06, z!]);
    g.scale.setScalar(k! * 1.15);
    g.rotation.y = 0.35 - i * 0.6;
    s.mesh(P.frog(i ? '#4fbf8a' : '#6cc04a'), {}, g);
    s.things.push({ id: `zaba${i}`, stuff: 'soft', bare: true, shapes: [orb(x!, 0.28, z!, 0.32 * k!)] });
    return g;
  });

  // tent
  const ex = tall ? right - 1.35 : right - 2.0;
  const ey = tall ? 3.0 : 3.1;
  const ew = tall ? 2.6 : 3.7;
  const ez = tall ? 0.2 : 0.5;
  s.solid('stan', 'soft', [box(ex, ey * 0.3, ez, ew * 0.8, ey * 0.6, 1.5), box(ex, ey * 0.72, ez, ew * 0.38, ey * 0.42, 1.5)], [
    ...[-1, 1].map((k) => tone(tri([ex, ey, ez + 0.75], [ex + (k * ew) / 2, 0, ez + 0.95], [ex + k * ew * 0.1, 0, ez + 1.0], [ex, ey, ez - 1.4], [ex + (k * ew) / 2, 0, ez - 1.6]), k < 0 ? '#ff8b3c' : '#ff9f52', { part: `tent${k}` })),
    tone(tri([ex, ey * 0.96, ez + 0.6], [ex - ew * 0.42, 0, ez + 0.6], [ex + ew * 0.42, 0, ez + 0.6]), '#5b2a3a', { part: 'dark' }),
    tone(rod([ex, 0, ez + 0.72], [ex, ey + 0.32, ez + 0.72], 0.04, 0.035, 8), '#e9c39a'),
    tone(place(cut([[0, 0], [0.55, -0.14], [0, -0.3]]), { x: ex + 0.02, y: ey + 0.32, z: ez + 0.72 }), '#4f7de0'),
    ...[-1, 1].map((k) => tone(rod([ex + (k * ew) / 2, 0.08, ez + 0.95], [ex + k * (ew / 2 + 0.55), 0, ez + 1.7], 0.012, 0.012, 4), '#ffffff')),
  ]);

  // fire
  const fx = tall ? left + 1.15 : left + 4.05;
  const fz = tall ? 3.0 : 2.7;
  s.put([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => tone(place(ball(0.17 + 0.03 * Math.sin(i * 3), 2), { x: fx + Math.cos(i * 0.698) * 0.72, y: 0.07, z: fz + Math.sin(i * 0.698) * 0.5, sy: 0.75 }), i % 2 ? '#8d8fb0' : '#a5a7c4')), [0, 1, 2].map((i) => tone(rod([fx + Math.cos(i * 2.1) * 0.5, 0.06, fz + Math.sin(i * 2.1) * 0.35], [fx - Math.cos(i * 2.1) * 0.12, 0.5, fz], 0.09, 0.075, 9), '#8a4b2c')));
  const flames = [
    { r: 0.36, h: 1.2, c: '#ff5a2b', z: 0 },
    { r: 0.26, h: 0.92, c: '#ffa52e', z: 0.13 },
    { r: 0.15, h: 0.58, c: '#fff0a0', z: 0.24 },
  ].map((f, i) => {
    const m = s.mesh(tone(flame(f.r, f.h), f.c, { glow: 1, part: `fl${i}` }), { sway: `{ float k = smoothstep(0.0, 1.0, position.y); transformed.x += k * (0.16 * sin(uTime * 7.0 + position.y * 4.0 + ${i}.0) + 0.07 * sin(uTime * 17.0 + position.y * 9.0)); transformed.y *= 1.0 + 0.12 * sin(uTime * 11.0 + ${i}.0 * 2.0); }`, quiet: i > 0 }, s.root, false);
    m.position.set(fx, 0.22, fz + f.z);
    return m;
  });
  s.solid('ohen', 'air', [box(fx, 0.6, fz, 0.7, 1.1, 0.6)], [], true);
  // pot over it
  s.put([0, 1, 2].map((i) => tone(rod([fx + Math.cos(i * 2.09 + 0.5) * 0.95, 0, fz + Math.sin(i * 2.09 + 0.5) * 0.7], [fx, 2.35, fz], 0.035, 0.03, 7), '#8a5236')));
  s.loose('kotlik', 'metal', [fx, 2.3, fz], [box(0, -0.72, 0, 0.82, 0.62, 0.7)], [tone(rod([0, 0, 0], [0, -0.36, 0], 0.014, 0.014, 5), P.DARK), tone(place(ring(0.32, 0.016, 22, 5, Math.PI), { y: -0.52 }), P.DARK), tone(place(new THREE.SphereGeometry(0.4, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2) as G, { y: -0.52, sy: 1.05 }), '#4a5078', { shine: 0.5, part: 'kotlik' }), tone(place(ring(0.4, 0.03, 28, 8), { y: -0.52, rx: Math.PI / 2 }), '#6b74a8'), tone(place(disc(0.38, 24), { y: -0.53, rx: -Math.PI / 2 }), '#d9653b')], { how: 'swing', noise: 8, word: 'BONG!' });

  // dad the caterpillar
  const dx = tall ? -0.55 : left + 5.95;
  const dl = tall ? 2.75 : 3.6;
  const dz = tall ? 3.15 : 2.35;
  const dy = 0.58;
  const dad = new Dad('lamp');
  s.put(tone(place(cushion(1.25, 0.5, 0.95, 0.4), { x: dx, y: 0.27, z: dz }), '#4f7de0', { part: 'roll' }));
  const head = s.group([dx, dy + 0.42, dz + 0.1]);
  head.add(dad.head);
  dad.head.scale.setScalar(1.08);
  dad.head.rotation.set(-0.05, 0.12, 0.98);
  const bag = s.mesh([
    ...bands([[dx + 0.42, dy + 0.12, dz], [dx + 0.42 + dl * 0.3, dy + 0.18, dz], [dx + 0.42 + dl * 0.66, dy + 0.02, dz + 0.05], [dx + 0.42 + dl, dy - 0.12, dz + 0.1]], (t) => (0.62 - 0.2 * t + 0.07 * Math.abs(Math.sin(t * Math.PI * 7))) * (t > 0.93 ? 1 - (t - 0.93) * 3 : 1), 7, (g, i) => tone(g, i % 2 ? '#e0467c' : '#ff6f91', { part: `bag${i}` }), 26, 5),
    tone(place(ring(0.6, 0.1, 30, 10), { x: dx + 0.45, y: dy + 0.13, z: dz, ry: Math.PI / 2, rz: 0.05 }), '#fff1d8', { part: 'collar' }),
    tone(worm([[dx + 0.5, dy + 0.72, dz + 0.28], [dx + 0.42 + dl * 0.4, dy + 0.62, dz + 0.42], [dx + 0.42 + dl * 0.8, dy + 0.3, dz + 0.38]], [0.018], 20, 5), '#ffd23e'),
  ]);
  s.solid('tata', 'skin', [orb(dx, dy + 0.42, dz + 0.1, 0.62), box(dx + 0.42 + dl * 0.42, dy + 0.1, dz, dl * 0.86, 1.2, 1.15), box(dx + 0.42 + dl * 0.9, dy - 0.05, dz + 0.05, dl * 0.2, 0.85, 0.8)]);
  s.spot('nos', 'nos', [dx + 0.02, dy + 0.46, dz + 0.85], [0, 0.3, 1]);
  s.spot('ucho', 'ucho', [dx + 0.32, dy + 0.94, dz + 0.1], [0.4, 0.9, 0.2]);
  s.spot('celo', 'čelo', [dx - 0.32, dy + 0.62, dz + 0.5], [-0.5, 0.5, 0.7]);

  // guitar and backpack
  if (!tall) {
    s.loose('kytara', 'wood', [right - 1.02, 0, 1.75], [box(0, 0.5, 0, 0.8, 1.0, 0.3), box(0.1, 1.5, 0, 0.26, 1.1, 0.2)], at(P.guitar(), { rz: -0.1, ry: -0.2 }), { how: 'wobble', noise: 18, word: 'BRNK!' });
    const bx = left + 1.72;
    s.put(at(P.backpack(), { x: bx, z: 3.2, ry: 0.35, s: 0.95 }));
    s.solid('batoh', 'soft', [box(bx, 0.68, 3.2, 0.95, 1.4, 0.7)]);
  } else {
    s.loose('kytara', 'wood', [right - 0.5, 0, 1.75], [box(0, 0.5, 0, 0.8, 1.0, 0.3), box(0, 1.5, 0, 0.24, 1.1, 0.2)], at(P.guitar(), { rz: 0.1, s: 0.95 }), { how: 'wobble', noise: 18, word: 'BRNK!' });
  }
  s.put(at(P.grass(w + 0.6, 1.3, tall ? 12 : 24, '#3f8f6a', 0.36, 3), { z: 0.7 }), at(P.grass(w * 0.9, 1.0, tall ? 9 : 16, '#4fae6a', 0.32, 8), { z: 3.3 }));
  s.door([px, 1.2, -1.2], [left - 0.6, 3.2, 0.5], [right + 0.6, 4.0, 0.5]);

  s.tick((_dt, t, mood) => {
    const b = mood.breath;
    bag.scale.set(1, 1 + 0.07 * b, 1 + 0.03 * b);
    head.position.y = dy + 0.42 + 0.03 * b;
    head.rotation.z = mood.snore * Math.sin(t * 41) * 0.006;
    flames.forEach((f, i) => f.scale.set(1 + 0.06 * Math.sin(t * 9 + i), 1 + 0.1 * Math.sin(t * 7.3 + i * 2) + mood.wind * 0.1, 1));
    frogs.forEach((f, i) => {
      const croak = mood.rush > 0 ? Math.max(0, Math.sin(t * 9 + i * 1.7)) : Math.max(0, Math.sin(t * 0.8 + i * 2) - 0.9) * 6;
      f.scale.y = (1.15 - 0.15 * i) * (1 + 0.16 * croak);
    });
  });
  return s.done(
    'tabor',
    dad,
    {
      from: [fx - 1.6, top * 0.55 + 1.2, 9.6],
      to: [fx + (tall ? 1.4 : 1.9), tall ? 2.6 : 1.5, 0.5],
      cone: tall ? 0.44 : 0.42,
      soft: 0.55,
      color: '#ffb868',
      power: 1.22,
      sky: '#6fc0ff',
      ground: '#2a4a6a',
      fill: 0.16,
      dark: '#335a96',
      rim: '#8fe0ff',
      rimK: 0.55,
      air: '#16245a',
    },
    [dx, dy + 1.0, dz + 0.3],
    { wall: 'air', ground: 'plant' },
  );
}

/** Tent wall: one triangle, or a flap with its long side going back. */
function tri(a: [number, number, number], b: [number, number, number], c: [number, number, number], a2?: [number, number, number], b2?: [number, number, number]): G {
  const g = new THREE.BufferGeometry();
  const f = a2 && b2 ? [...a, ...b, ...c, ...a, ...a2, ...b2, ...a, ...b2, ...b] : [...a, ...b, ...c];
  // both sides
  const back: number[] = [];
  for (let i = 0; i < f.length; i += 9) back.push(...f.slice(i, i + 3), ...f.slice(i + 6, i + 9), ...f.slice(i + 3, i + 6));
  g.setAttribute('position', new THREE.Float32BufferAttribute([...f, ...back], 3));
  g.computeVertexNormals();
  return g;
}

function flame(r: number, h: number): G {
  const g = new THREE.SphereGeometry(1, 20, 14);
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const y = (p.getY(i) + 1) / 2;
    const k = Math.sin(Math.min(1, y * 1.25) * Math.PI) ** 0.7 * (1 - 0.55 * y);
    const a = Math.atan2(p.getZ(i), p.getX(i));
    p.setXYZ(i, Math.cos(a) * r * k * 1.25, y * h, Math.sin(a) * r * k * 0.8);
  }
  g.computeVertexNormals();
  g.deleteAttribute('uv');
  return g as G;
}
