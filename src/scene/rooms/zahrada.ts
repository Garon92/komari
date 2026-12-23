/** Garden: a hammock between two apple trees, a string of lights and a wind that does what it wants. */
import * as THREE from 'three';
import { ball, box as cube, disc, place, ring, tube } from '../../kit/game/three/paint';
import type { P3, Size } from '../../game/place';
import { Dad, foot, hand, limb, pyjamas, torso } from '../dad';
import { rod, type G } from '../forms';
import { tone } from '../ink';
import * as P from '../props';
import { at, box, orb, Scenery, type RoomSet } from '../scenery';
import { nightSky } from '../sky';

export function zahrada(size: Size): RoomSet {
  const s = new Scenery(size);
  const { w, left, right, top, tall } = size;
  nightSky(s, size, { low: '#5a5fd0', high: '#1a1a5c', moon: tall ? [0.85, 6.7, 0.78] : [left + 6.6, 3.95, 0.72], z: -3.2 }, [
    { y: tall ? 3.3 : 2.75, amp: 0.45, color: '#2b2f86', z: -3, seed: 1 },
    { y: tall ? 2.7 : 2.25, amp: 0.35, color: '#1f2468', z: -2.6, seed: 4 },
  ]);
  s.mesh(tone(place(cube(w + 12, 0.2, 18), { y: -0.1, z: 5.5 }), '#4fae55'), { coat: `{ float r = floor(vAt.z / 0.9 + 0.12 * sin(vAt.x * 2.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.74, 0.36), step(0.5, fract(r * 0.5))); }` }, s.root, false);
  // hedge and fence
  const hedge: G[] = [];
  for (let i = 0; i < 9; i++) hedge.push(...at(P.crown(0.95, i % 2 ? '#2f7f5a' : '#38946a', i + 1), { x: left - 0.6 + (i / 8) * (w + 1.2), y: 1.05 + 0.25 * Math.sin(i * 2.2), z: -1.3, sz: 0.6 }));
  s.back(hedge);
  s.solid('plot', 'wood', [box(0, 0.85, -0.05, w + 2, 1.7, 0.2)], at(P.fence(w + 2.5, 1.72, '#e9a25a'), { z: -0.05 }));

  // two trees
  const tx: [number, number] = tall ? [left + 0.38, right - 0.38] : [left + 1.15, right - 1.15];
  const th = tall ? 8.6 : 5.6;
  tx.forEach((x, i) => {
    s.solid(`strom${i}`, 'wood', [box(x, th / 2, 0.85, 0.62, th, 0.6)], at(P.tree(th, tall ? 0.27 : 0.33, '#8a5236', i ? -0.16 : 0.16), { x, z: 0.8 }));
    s.put(at(P.crown(tall ? 1.5 : 1.7, '#3f9e5a', 20 + i * 7), { x: x + (i ? 0.3 : -0.3), y: th + (tall ? 0.0 : -0.35), z: 0.75 }));
    s.things.push({ id: `koruna${i}`, stuff: 'plant', shapes: [orb(x + (i ? 0.3 : -0.3), th - 0.1, 0.8, tall ? 1.45 : 1.6)] });
    for (let k = 0; k < 4; k++) s.put(tone(place(ball(0.115, 2), { x: x + (i ? 0.3 : -0.3) + Math.cos(k * 2.1 + i) * 1.0, y: th - 0.9 + 0.28 * k, z: 1.62 }), '#ff5a4a', { shine: 0.5 }));
  });

  // hammock with dad: everything that swings hangs from one group high above
  const span = tx[1] - tx[0] - 0.5;
  const mid = (tx[0] + tx[1]) / 2;
  const hy = tall ? 2.55 : 2.62;
  const hz = 1.75;
  const swing = s.group([mid, hy + 1.6, hz]);
  const inside = s.group([0, -1.6, 0], swing);
  const half = span / 2 - 0.55;
  const sag = (u: number) => -1.02 * (1 - u * u);
  s.mesh(tone(cradle(half, sag), '#ff6b57', { part: 'cloth' }), { side: 2, coat: `{ float k = vAt.x / 0.52; float f = fract(k); vec3 c = f < 0.5 ? diffuseColor.rgb : f < 0.75 ? vec3(1.0, 0.95, 0.82) : vec3(1.0, 0.8, 0.3); diffuseColor.rgb = c; }` }, inside);
  for (const k of [-1, 1]) {
    s.mesh([tone(rod([k * half, 0.0, 0.62], [k * half, 0.0, -0.62], 0.05, 0.05, 8), '#8a5236'), ...[-0.6, -0.2, 0.2, 0.6].map((z) => tone(rod([k * half, 0, z], [k * (half + 0.62), 0.24, -0.2], 0.016, 0.016, 5), '#fff1d8', { part: 'ropes' })), tone(rod([k * (half + 0.6), 0.23, -0.2], [k * (span / 2 + 0.05), 0.36, -0.75], 0.035, 0.035, 7), '#fff1d8', { part: 'ropes' })], {}, inside);
    s.put(tone(place(ring(tall ? 0.31 : 0.37, 0.05, 22, 8), { x: k < 0 ? tx[0] : tx[1], y: hy + 0.36, z: 0.8, rx: Math.PI / 2 }), '#fff1d8'));
  }
  const dad = new Dad('straw');
  const hx = -half * 0.6;
  const head = s.group([hx, 0.1, 0.12], inside);
  head.add(dad.head);
  dad.head.scale.setScalar(1.08);
  dad.head.rotation.set(-0.05, 0.12, 0.62);
  const belly = s.mesh(torso(2.3, 1.45, 1.35), { coat: pyjamas('x', 0.34) }, inside);
  belly.position.set(hx + (tall ? 1.15 : 1.5), -0.42, 0);
  s.mesh(
    [
      ...limb([[hx + 0.85, 0.02, 0.55], [hx + 0.75, 0.02, 0.92], [hx + 0.72, -0.55, 1.02], [hx + 0.78, -1.15, 1.0]], 0.22, 0.15, ['#ffffff', '#4f7de0'], 7, 'ha'),
      ...at(hand('hh', 0.6), { x: hx + 0.78, y: -1.13, z: 1.0, rz: -Math.PI / 2, ry: 0.4 }),
      ...limb([[half * 0.28, -0.45, 0.2], [half * 0.55, -0.2, 0.3], [half * 0.8, 0.12, 0.42]], 0.3, 0.2, ['#4f7de0', '#ffffff'], 6, 'hl'),
      ...limb([[half * 0.3, -0.5, -0.25], [half * 0.6, -0.2, -0.2], [half * 0.86, 0.2, -0.1]], 0.3, 0.2, ['#4f7de0', '#ffffff'], 6, 'hr'),
    ],
    {},
    inside,
  );
  const feet = [0, 1].map((i) => {
    const g = s.group([half * (i ? 0.84 : 0.9), i ? 0.16 : 0.24, i ? 0.46 : -0.08], inside);
    g.rotation.set(-1.15, -0.85, 0);
    s.mesh(foot(`zf${i}`, i ? 1 : -1), {}, g);
    return g;
  });
  s.solid('tata', 'skin', [orb(mid + hx, hy + 0.1, hz + 0.12, 0.62), box(mid + hx + (tall ? 1.15 : 1.5), hy - 0.3, hz, 2.0, 1.1, 1.2), box(mid + half * 0.72, hy - 0.05, hz + 0.1, 0.9, 0.7, 0.9), box(mid + hx + 0.76, hy - 0.8, hz + 1.0, 0.3, 1.2, 0.3)]);
  s.solid('sit', 'soft', [box(mid, hy - 0.85, hz, half * 1.5, 0.95, 1.4)]);
  s.spot('nos', 'nos', [mid + hx + 0.02, hy + 0.14, hz + 0.86], [0, 0.3, 1]);
  s.spot('ucho', 'ucho', [mid + hx + 0.45, hy + 0.38, hz + 0.12], [0.7, 0.7, 0.2]);
  s.spot('ruka', 'ruka', [mid + hx + 0.84, hy - 1.2, hz + 1.12], [0.2, 0.2, 1]);
  s.spot('palec', 'palec u nohy', [mid + half * 0.84, hy + 0.62, hz + 0.56], [-0.1, 0.8, 0.6]);

  // a string of light bulbs
  const glow: { at: P3; color: string }[] = [];
  const strings: [P3, P3, number, number][] = tall
    ? [[[tx[0], 5.1, 1.1], [tx[1], 5.4, 1.1], 0.35, 7], [[tx[0], 6.9, 1.0], [tx[1], 6.5, 1.0], 0.4, 6]]
    : [[[tx[0], 4.15, 1.15], [tx[1], 4.35, 1.15], 0.24, 13]];
  strings.forEach(([a, b, sg, n], i) => {
    const { wire, lights } = P.bulbs(a, b, sg, n);
    s.put(wire);
    glow.push(...lights);
    s.things.push({ id: `zarovky${i}`, stuff: 'glass', shapes: [box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sg * 0.8, a[2], Math.abs(b[0] - a[0]) - 0.4, 0.34, 0.24)] });
  });
  s.mesh(glow.map((l) => tone(place(ball(0.105, 2), { x: l.at[0], y: l.at[1], z: l.at[2], sy: 1.25 }), l.color, { glow: 1 })), {}, s.root, false);

  // things in the grass
  const gx = tall ? right - 0.75 : right - 1.9;
  s.loose('trpaslik', 'china', [gx, 0, 3.2], [box(0, 0.52, 0, 0.55, 1.08, 0.5)], at(P.gnome(), { s: 1.05, ry: -0.3 }), { how: 'fall', noise: 22, word: 'KŘÁP!' });
  s.loose('konev', 'metal', [tall ? left + 0.85 : left + 2.35, 0, 2.95], [box(0.08, 0.3, 0, 0.85, 0.65, 0.5)], at(P.wateringCan(), { s: 1.05, ry: -0.35 }), { how: 'wobble', noise: 20, word: 'BONG!' });
  if (!tall) {
    // a small table with lemonade
    const lx = right - 0.95;
    s.solid('stolek', 'wood', [box(lx, 1.12, 2.3, 1.1, 0.12, 1.1), box(lx, 0.55, 2.3, 0.14, 1.1, 0.14)], [tone(place(tube(0.56, 0.56, 0.08, 34), { x: lx, y: 1.12, z: 2.3 }), '#ffffff', { part: 'tt' }), tone(place(tube(0.05, 0.05, 1.1, 10), { x: lx, y: 0.55, z: 2.3 }), '#ffffff'), tone(place(tube(0.3, 0.34, 0.07, 24), { x: lx, y: 0.04, z: 2.3 }), '#ffffff')]);
    s.loose('dzban', 'glass', [lx - 0.12, 1.17, 2.3], [box(0, 0.32, 0, 0.42, 0.66, 0.36)], pitcher(), { how: 'fall', noise: 23, word: 'KŘÁP!' });
  }
  const flowers: G[] = [];
  const cols = ['#ffffff', '#ff9eb8', '#ffd23e', '#c9a0ff'];
  for (let i = 0; i < (tall ? 9 : 16); i++) flowers.push(...at(P.daisy(cols[i % 4]!, 0.32 + 0.16 * ((i * 0.37) % 1)), { x: left + 0.3 + ((i * 0.618) % 1) * (w - 0.6), z: 0.5 + ((i * 0.382) % 1) * 1.1, s: 1.1 }));
  s.put(flowers, P.grass(w + 0.5, 1.2, tall ? 14 : 26, '#3f9e5a', 0.36, 2), at(P.grass(w * 0.9, 1.4, tall ? 10 : 18, '#5fc060', 0.34, 5), { z: 2.9 }));
  s.door([left - 0.6, 2.6, 0.6], [right + 0.6, 3.0, 0.6], [tall ? -1 : -2, 2.4, -0.6]);

  s.tick((_dt, t, mood) => {
    const b = mood.breath;
    const gust = mood.rush;
    swing.rotation.x = 0.05 * Math.sin(t * 1.1) + gust * 0.14 * Math.sin(t * 2.1);
    swing.rotation.z = 0.012 * Math.sin(t * 0.7) + mood.wind * 0.03;
    belly.scale.set(1 + 0.02 * b, 1 + 0.09 * b, 1 + 0.05 * b);
    head.position.y = 0.1 + 0.03 * b;
    head.rotation.z = mood.snore * Math.sin(t * 41) * 0.006;
    feet.forEach((f, i) => (f.rotation.z = Math.sin(t * 0.8 + i * 2.2) * 0.05 + (Math.sin(t * 0.31 + i) > 0.97 ? Math.sin(t * 20) * 0.08 : 0)));
  });
  return s.done(
    'zahrada',
    dad,
    {
      from: [-2.4, top + (tall ? 2.5 : 6.4), 8.6],
      to: [tall ? 0 : 0.2, tall ? 3.6 : 2.0, 0],
      cone: tall ? 0.5 : 0.46,
      soft: 0.4,
      color: '#ffe2a6',
      power: 1.1,
      sky: '#8fa4ff',
      ground: '#2f6a6a',
      fill: 0.14,
      dark: '#3a4a9c',
      rim: '#9fb8ff',
      rimK: 0.55,
      air: '#232a78',
    },
    [mid + hx, hy + 0.6, hz + 0.3],
    { wall: 'air', ground: 'plant' },
  );
}

/** Cloth of the hammock: hangs from two poles, sags in the middle. */
function cradle(half: number, sag: (u: number) => number): G {
  const g = new THREE.PlaneGeometry(1, 1, 34, 20);
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2;
    const v = p.getY(i) + 0.5;
    const open = 0.25 + 0.75 * (1 - Math.abs(u) ** 3);
    const a = Math.PI * v;
    p.setXYZ(i, u * half, sag(u) * 0.72 - Math.sin(a) * (0.12 + 0.62 * (1 - u * u) ** 0.8), Math.cos(a) * (0.5 + 0.34 * open));
  }
  g.computeVertexNormals();
  g.deleteAttribute('uv');
  return g;
}

const pitcher = (): G[] => [
  tone(place(tube(0.17, 0.2, 0.5, 20, true), { y: 0.25 }), '#d9f4ff', { shine: 0.9, part: 'pitcher' }),
  tone(place(tube(0.165, 0.19, 0.34, 20), { y: 0.19 }), '#ffe14d', { glow: 0.25, part: 'lemonade' }),
  tone(place(ring(0.13, 0.028, 18, 8), { x: 0.24, y: 0.28, sy: 1.25 }), '#d9f4ff', { part: 'pitcher' }),
  ...[0, 1].map((i) => tone(place(disc(0.075, 16), { x: -0.05 + i * 0.09, y: 0.2 + i * 0.09, z: 0.195 }), i ? '#fff7b0' : '#fff27a')),
  tone(rod([0.04, 0.3, 0], [0.1, 0.82, 0], 0.018, 0.018, 6), '#ff5a5a'),
];
