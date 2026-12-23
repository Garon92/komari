/** Things to slap with. The middle of the blow is the origin, the face looks to +z and the handle goes down along −y. */
import * as THREE from 'three';
import { ball, disc, lathe, place, rbox, ring, tube, weld } from '../kit/game/three/paint';
import { cut, inside, mould, pill, rod, scatter, worm, type G } from './forms';
import { tone } from './ink';

export type SwatterId = 'placacka' | 'noviny' | 'backora' | 'srdce' | 'raketa' | 'klepac' | 'varecka' | 'panev' | 'kure' | 'ruka';

const keep = (g: G): G => {
  g.userData.shared = true;
  return g;
};
const made = new Map<SwatterId, G>();
export const swatterOf = (id: SwatterId): G => {
  let g = made.get(id);
  if (!g) made.set(id, (g = keep(weld(MAKE[id]()))));
  return g;
};

/** Grid of a plastic swatter: a plate with holes. */
function grid(outline: (readonly [number, number])[], color: string, inside: (x: number, y: number) => boolean, name: string, step = 0.125, hole = 0.036): G[] {
  const holes: [number, number][][] = [];
  for (let y = -0.7; y <= 0.7; y += step)
    for (let x = -0.7; x <= 0.7; x += step) {
      if (!inside(x, y)) continue;
      holes.push([[x - hole, y - hole], [x - hole, y + hole], [x + hole, y + hole], [x + hole, y - hole]]);
    }
  const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false });
  g.translate(0, 0, -0.018);
  return [tone(g, color, { part: name })];
}

const soft = (w: number, h: number, r: number, n = 6): [number, number][] => {
  const out: [number, number][] = [];
  for (const [cx, cy, a0] of [[w - r, h - r, 0], [-w + r, h - r, 1], [-w + r, -h + r, 2], [w - r, -h + r, 3]] as const)
    for (let i = 0; i <= n; i++) {
      const a = (a0 + i / n) * (Math.PI / 2);
      out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  return out;
};

const rim = (pts: readonly (readonly [number, number])[], r: number, color: string, name: string): G =>
  tone(worm(pts.map(([x, y]) => [x, y, 0] as const), [r], Math.max(40, pts.length * 3), 8, true), color, { part: name, shine: 0.35 });

const MAKE: Record<SwatterId, () => G[]> = {
  placacka: () => {
    const o = soft(0.44, 0.5, 0.17);
    return [
      ...grid(o, '#ff5a4a', (x, y) => Math.abs(x) < 0.38 && Math.abs(y) < 0.44 && Math.hypot(Math.max(0, Math.abs(x) - 0.27), Math.max(0, Math.abs(y) - 0.33)) < 0.1, 'net'),
      rim(o, 0.034, '#ff5a4a', 'net'),
      tone(place(cut([[-0.12, -0.5], [0.12, -0.5], [0.035, -0.74], [-0.035, -0.74]]), { z: 0.02 }), '#ff5a4a', { part: 'net' }),
      tone(rod([0, -0.52, 0], [0, -1.5, 0], 0.032, 0.03, 10), '#ff5a4a', { part: 'net', shine: 0.3 }),
      tone(rod([0, -1.42, 0], [0, -2.05, 0], 0.062, 0.058, 12), '#ffd23e', { part: 'grip', shine: 0.3 }),
    ];
  },
  noviny: () => [
    tone(place(tube(0.15, 0.13, 1.5, 16), { y: -0.35 }), '#f4eedd', { part: 'paper' }),
    ...[-0.02, 0.055, 0.1].map((r, i) => tone(place(ring(0.05 + i * 0.04, 0.008, 18, 5), { y: 0.402, rx: Math.PI / 2 }), '#8b86a3', { part: `r${r}` })),
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => tone(place(rbox(0.16, 0.022, 0.01, 0.002), { x: i % 2 ? 0.02 : -0.01, y: 0.24 - i * 0.085, z: 0.146 }), '#8b86a3')),
    tone(place(rbox(0.17, 0.09, 0.01, 0.002), { y: 0.33, z: 0.146 }), '#241a3d'),
    tone(place(ring(0.148, 0.02, 22, 6), { y: -0.72, rx: Math.PI / 2 }), '#ff5a4a'),
  ],
  backora: () => {
    // checked slipper with a pompom, sole to the wall
    const sole = mould(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 40, 1), (v) => { v.z *= 1.75; const t = v.z / 0.63; v.x *= t > 0 ? 0.84 : 1.0; }, false);
    const upper = mould(ball(0.37, 4), (v) => { v.z = v.z * 0.98 - 0.27; v.y = Math.max(0, v.y) * 1.02 + 0.03; v.x *= 1.03; });
    return [
      tone(place(sole, { rx: Math.PI / 2, z: -0.05 }), '#e9c39a', { part: 'sole' }),
      tone(place(cut(Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * Math.PI * 2; return [Math.cos(a) * (Math.sin(a) < 0 ? 0.25 : 0.3), Math.sin(a) * 0.55] as [number, number]; })), { z: 0.004 }), '#c98a5a', { part: 'insole' }),
      tone(place(upper, { rx: Math.PI / 2 }), '#4f7de0', { part: 'upper' }),
      ...[-1, 0, 1].map((i) => tone(place(ring(0.375 - Math.abs(i) * 0.03, 0.016, 26, 5, Math.PI), { x: 0, y: 0.27 + i * 0.13, z: 0.03, rx: Math.PI / 2 }), '#ffd23e', { part: 'check' })),
      tone(place(ball(0.13, 3), { y: 0.13, z: 0.36 }), '#ff5a4a', { part: 'pom' }),
      ...Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (i / 12); return tone(place(ball(0.062, 2), { x: Math.cos(a) * 0.35, y: -0.02 + Math.sin(a) * -0.0, z: 0.04 + Math.sin(a) * 0.34 }), '#fff3df', { part: 'fur' }); }),
    ];
  },
  srdce: () => {
    const heart: [number, number][] = [];
    for (let i = 0; i < 44; i++) {
      const t = (i / 44) * Math.PI * 2;
      heart.push([(16 * Math.sin(t) ** 3) / 31, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 31 + 0.02]);
    }
    const room = (x: number, y: number) => [[0, 0], [0.07, 0], [-0.07, 0], [0, 0.07], [0, -0.07], [0.05, 0.05], [-0.05, 0.05]].every(([dx, dy]) => inside(heart, x + dx!, y + dy!));
    return [
      ...grid(heart, '#ff6fa0', room, 'net', 0.115, 0.034),
      rim(heart, 0.036, '#ff4d88', 'rim'),
      tone(rod([0, -0.5, 0], [0, -1.5, 0], 0.032, 0.03, 10), '#ffffff', { part: 'stick' }),
      ...[0, 1, 2, 3, 4].map((i) => tone(place(ring(0.034, 0.014, 14, 6), { y: -0.62 - i * 0.18, rx: Math.PI / 2 - 0.4 }), '#ff4d88')),
      tone(rod([0, -1.42, 0], [0, -2.05, 0], 0.06, 0.056, 12), '#ff4d88', { part: 'grip', shine: 0.4 }),
    ];
  },
  raketa: () => {
    const o: [number, number][] = Array.from({ length: 40 }, (_, i) => [Math.cos((i / 40) * Math.PI * 2) * 0.44, Math.sin((i / 40) * Math.PI * 2) * 0.54]);
    const strings: G[] = [];
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.115;
      const h = 0.54 * Math.sqrt(Math.max(0, 1 - (x / 0.44) ** 2));
      strings.push(tone(rod([x, -h, 0], [x, h, 0], 0.012, 0.012, 5), '#fff27a', { glow: 0.8, part: 'strings' }));
      const y = i * 0.14;
      const w = 0.44 * Math.sqrt(Math.max(0, 1 - (y / 0.54) ** 2));
      strings.push(tone(rod([-w, y, 0], [w, y, 0], 0.012, 0.012, 5), '#fff27a', { glow: 0.8, part: 'strings' }));
    }
    return [
      ...strings,
      rim(o, 0.045, '#4a56d8', 'rim'),
      tone(worm([[-0.2, -0.47, 0], [-0.07, -0.74, 0], [0, -0.92, 0]], [0.035, 0.036, 0.04], 10, 8), '#4a56d8', { part: 'rim' }),
      tone(worm([[0.2, -0.47, 0], [0.07, -0.74, 0], [0, -0.92, 0]], [0.035, 0.036, 0.04], 10, 8), '#4a56d8', { part: 'rim' }),
      tone(rod([0, -0.88, 0], [0, -1.3, 0], 0.06, 0.05, 12), '#4a56d8', { part: 'rim' }),
      tone(rod([0, -1.26, 0], [0, -2.05, 0], 0.082, 0.078, 12), '#241a3d', { part: 'grip', shine: 0.2 }),
      tone(place(ball(0.035, 2), { y: -1.42, z: 0.08 }), '#ff4d4d', { glow: 0.9 }),
      tone(place(cut([[0.02, 0.12], [-0.06, -0.02], [-0.005, -0.02], [-0.02, -0.12], [0.06, 0.02], [0.005, 0.02]]), { y: -1.1, z: 0.062 }), '#ffe14d', { glow: 0.8 }),
    ];
  },
  klepac: () => {
    // grandma's cane carpet beater
    const loop = (pts: [number, number, number][], n: string) => tone(worm(pts, [0.036], 60, 8, true), '#d89a4e', { part: n, shine: 0.3 });
    return [
      loop([[0, -0.52, 0], [-0.44, -0.22, 0.03], [-0.42, 0.26, 0], [0, 0.02, -0.03], [0.42, 0.26, 0], [0.44, -0.22, 0.03]], 'c1'),
      loop([[0, -0.52, 0.02], [-0.3, 0.12, 0], [-0.2, 0.56, 0.02], [0, 0.3, 0.05], [0.2, 0.56, 0.02], [0.3, 0.12, 0]], 'c2'),
      loop([[0, -0.4, -0.02], [-0.2, -0.05, 0.04], [0, 0.24, 0.0], [0.2, -0.05, 0.04]], 'c3'),
      tone(rod([0, -0.5, 0], [0, -2.05, 0], 0.056, 0.05, 10), '#d89a4e', { part: 'stick' }),
      ...[0, 1, 2, 3, 4, 5].map((i) => tone(place(ring(0.056, 0.017, 14, 6), { y: -0.56 - i * 0.05, rx: Math.PI / 2 }), '#a8662a', { part: `w${i % 2}` })),
    ];
  },
  varecka: () => [
    tone(place(mould(ball(0.36, 4), (v) => { v.z *= 0.16; v.y *= 1.25; if (v.z > 0) v.z -= 0.05 * (1 - (v.x * v.x + (v.y / 1.25) ** 2) / 0.13); }), {}), '#e2ab6a', { part: 'spoon', shine: 0.15 }),
    tone(rod([0, -0.4, 0], [0, -2.05, 0], 0.05, 0.058, 12), '#e2ab6a', { part: 'spoon' }),
    ...[0, 1, 2].map((i) => tone(place(ring(0.055, 0.012, 14, 6), { y: -1.5 - i * 0.12, rx: Math.PI / 2 }), '#a8662a')),
  ],
  panev: () => [
    tone(place(lathe([[0, 0], [0.45, 0], [0.55, 0.13], [0.58, 0.13], [0.48, -0.035], [0, -0.035]], 44), { rx: -Math.PI / 2, z: 0.03 }), '#3d4260', { part: 'pan', shine: 0.7 }),
    tone(place(ring(0.32, 0.008, 40, 5), { z: 0.07 }), '#59608a'),
    tone(rod([0, -0.52, 0.02], [0, -1.15, -0.02], 0.045, 0.04, 10), '#3d4260', { part: 'pan' }),
    tone(place(pill(0.075, 0.95, 14), { y: -1.55, z: -0.03, sz: 0.7 }), '#a8462a', { part: 'grip', shine: 0.4 }),
    tone(place(ring(0.045, 0.014, 16, 6), { y: -2.05, z: -0.03 }), '#c9d2e3', { shine: 0.8 }),
  ],
  kure: () => {
    // a rubber chicken, held by the legs, flies head first
    const y = '#ffd34d';
    return [
      tone(place(mould(ball(0.34, 4), (v) => { v.y *= 1.35; v.x *= v.y > 0 ? 0.86 : 1.06; }), { y: -0.05, sz: 0.62 }), y, { part: 'hen', shine: 0.5 }),
      tone(worm([[0, 0.3, 0], [0.03, 0.52, 0.02], [-0.02, 0.68, 0.05]], [0.13, 0.085, 0.09], 10, 12), y, { part: 'hen' }),
      tone(place(ball(0.14, 3), { x: -0.03, y: 0.76, z: 0.06 }), y, { part: 'hen', shine: 0.4 }),
      tone(place(tube(0, 0.06, 0.17, 12), { x: -0.03, y: 0.77, z: 0.24, rx: Math.PI / 2 }), '#ff8b2b', { part: 'beak' }),
      ...[0, 1, 2].map((i) => tone(place(ball(0.052, 2), { x: -0.03, y: 0.9 - i * 0.015, z: 0.11 - i * 0.075 }), '#ff4d4d', { part: 'comb' })),
      ...[1, -1].map((s) => tone(place(ball(0.038, 2), { x: -0.03 + s * 0.085, y: 0.81, z: 0.15 }), '#ffffff', { glow: 0.4, part: `e${s}` })),
      ...[1, -1].map((s) => tone(place(ball(0.018, 1), { x: -0.03 + s * 0.095, y: 0.812, z: 0.182 }), '#241a3d')),
      ...[1, -1].map((s) => tone(place(mould(ball(0.2, 3), (v) => { v.x *= 0.28; v.y *= 1.35; }), { x: s * 0.34, y: 0.0, z: 0.04, rz: s * 0.25 }), '#f2b92e', { part: `w${s}` })),
      ...[1, -1].map((s) => tone(worm([[s * 0.1, -0.4, 0], [s * 0.08, -0.8, 0.02], [s * 0.03, -1.3, 0]], [0.045, 0.034, 0.034], 12, 8), '#ff8b2b', { part: 'legs' })),
      ...[1, -1].flatMap((s) => scatter((i) => tone(rod([0, 0, 0], [(i - 1) * 0.08, -0.13, 0.03], 0.024, 0.014, 7), '#ff8b2b', { part: 'legs' }), [0, 1, 2].map(() => ({ x: s * 0.03, y: -1.3 })))),
    ];
  },
  ruka: () => {
    const skin = '#f6b88c';
    return [
      tone(place(mould(ball(0.3, 4), (v) => { v.z *= 0.34; v.y *= 1.12; }), { y: -0.06 }), skin, { part: 'palm' }),
      ...[[-0.215, 0.42, -0.16], [-0.075, 0.56, -0.04], [0.075, 0.55, 0.05], [0.215, 0.43, 0.17]].map(([x, h, tilt], i) => tone(worm([[x!, 0.12, 0], [x! + tilt! * 0.25, 0.12 + h! * 0.5, 0.012], [x! + tilt! * 0.7, 0.12 + h!, 0.03]], [0.082, 0.078, 0.062], 10, 12), skin, { part: `finger${i}` })),
      tone(worm([[0.22, -0.16, 0.02], [0.4, -0.02, 0.05], [0.47, 0.16, 0.07]], [0.09, 0.082, 0.062], 9, 12), skin, { part: 'thumb' }),
      ...[0, 1, 2].map((i) => tone(worm([[-0.17 + i * 0.03, -0.18 + i * 0.12, 0.1], [0.0, -0.13 + i * 0.09, 0.115], [0.17, -0.17 + i * 0.12, 0.1]], [0.008], 8, 5), '#d98760')),
      tone(rod([0, -0.32, 0], [0, -0.8, -0.03], 0.13, 0.14, 14), skin, { part: 'palm' }),
      tone(place(tube(0.2, 0.24, 1.3, 20), { y: -1.42, z: -0.05 }), '#4f7de0', { part: 'sleeve' }),
      tone(place(ring(0.2, 0.05, 24, 8), { y: -0.77, z: -0.05, rx: Math.PI / 2 }), '#ffffff', { part: 'cuff' }),
      ...[disc(0.03, 10)].map((g) => tone(place(g, { x: 0.05, y: -0.95, z: 0.17 }), '#ffd23e')),
    ];
  },
};

/** The fist that holds a handle, with a pyjama sleeve. Sits at the end of the handle. */
export function fist(sleeve: string, stripe: string): G {
  const skin = '#f9c39b';
  return keep(
    weld([
      tone(place(mould(ball(0.2, 4), (v) => { v.z *= 0.95; v.y *= 0.92; }), {}), skin, { part: 'fist' }),
      ...[0, 1, 2, 3].map((i) => tone(worm([[-0.15, 0.13 - i * 0.085, 0.04], [-0.06, 0.135 - i * 0.085, 0.2], [0.09, 0.125 - i * 0.085, 0.185]], [0.05, 0.054, 0.045], 9, 10), skin, { part: `k${i}` })),
      tone(worm([[0.17, 0.0, 0.05], [0.13, 0.14, 0.16], [0.02, 0.21, 0.19]], [0.06, 0.06, 0.05], 9, 10), skin, { part: 'kt' }),
      ...[0, 1, 2, 3, 4].map((i) => tone(place(tube(0.17 + i * 0.012, 0.182 + i * 0.012, 0.15, 20), { x: 0.05 + i * 0.03, y: -0.25 - i * 0.145, z: -0.03 - i * 0.03, rz: 0.2 }), i % 2 ? stripe : sleeve, { part: `s${i}` })),
      tone(place(ring(0.17, 0.045, 24, 8), { x: 0.04, y: -0.19, z: -0.02, rx: Math.PI / 2, ry: 0.2 }), '#ffffff', { part: 'cuff' }),
    ]),
  );
}
