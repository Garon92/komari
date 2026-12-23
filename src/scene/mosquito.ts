/** Mosquitoes: a comic body with big eyes, a long nose and striped stockings, and what each kind wears. Nose points to +x. */
import * as THREE from 'three';
import { ball, cone, disc, lathe, place, rbox, ring, tube, weld } from '../kit/game/three/paint';
import { bands, pair, rod, soften, worm, type G, type P3 } from './forms';
import { tone } from './ink';
import { glass } from './glass';

export type KindId = 'komar' | 'rychlik' | 'tygrik' | 'nindza' | 'rytir' | 'trubac' | 'zlatak' | 'kralovna' | 'svetluska';

interface Look {
  body: string;
  /** stripes of the belly and stockings */
  two: string;
  belly: number;
  long: number;
  eye: number;
  wing: string;
  nose: number;
}

const LOOKS: Record<KindId, Look> = {
  komar: { body: '#8d86b8', two: '#4c4577', belly: 1, long: 1, eye: 1, wing: '#d9f1ff', nose: 1 },
  rychlik: { body: '#5cc8e8', two: '#1c6fa5', belly: 0.74, long: 0.95, eye: 0.92, wing: '#e6fbff', nose: 0.9 },
  tygrik: { body: '#ff9a3c', two: '#3b2140', belly: 1.02, long: 1.1, eye: 1, wing: '#fff0d6', nose: 1.05 },
  nindza: { body: '#3a3566', two: '#1f1b40', belly: 0.9, long: 1.05, eye: 1.05, wing: '#9fa7ff', nose: 1 },
  rytir: { body: '#a87cd0', two: '#6b3f9c', belly: 1.5, long: 0.92, eye: 1.08, wing: '#f0e3ff', nose: 0.9 },
  trubac: { body: '#ff6f91', two: '#a72a5b', belly: 1.12, long: 0.95, eye: 1.02, wing: '#ffe3ec', nose: 0.5 },
  zlatak: { body: '#ffd23e', two: '#d98a00', belly: 0.95, long: 1, eye: 1, wing: '#fff8cf', nose: 1 },
  kralovna: { body: '#e0467c', two: '#7c1a57', belly: 1.55, long: 1.35, eye: 1.1, wing: '#ffd7f0', nose: 1.25 },
  svetluska: { body: '#6a4a3a', two: '#d9ff5c', belly: 1.15, long: 0.8, eye: 1.05, wing: '#fff7d0', nose: 0 },
};

const LINE = '#241a3d';

/** One wing, root at the origin, spread along +z. The shine channel holds the distance to the edge for the outline. */
function wing(k: Look): G {
  const pts: [number, number][] = [[0, 0], [0.02, 0.06], [-0.05, 0.2], [-0.16, 0.36], [-0.29, 0.42], [-0.36, 0.36], [-0.32, 0.22], [-0.18, 0.09], [-0.06, 0.02]];
  const line = new THREE.SplineCurve([...pts, pts[0]!].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(34);
  const mid = [-0.17, 0.23] as const;
  const pos: number[] = [];
  const fin: number[] = [];
  const lift = (z: number) => 0.05 * (z / 0.42) ** 2;
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i]!;
    const b = line[i + 1]!;
    for (const [x, z, e] of [[mid[0], mid[1], 0], [a.x, a.y, 1], [b.x, b.y, 1]] as const) {
      pos.push(x, lift(z), z);
      fin.push(0, e, 0.5);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  soften(g);
  tone(g, k.wing);
  g.setAttribute('finish', new THREE.Float32BufferAttribute(fin, 3));
  return g;
}

/** Body without wings. */
function body(id: KindId): G {
  const k = LOOKS[id];
  const out: G[] = [];
  const shine = id === 'zlatak' ? 0.9 : 0.35;
  const fur = `fur-${id}`;
  // chest
  out.push(tone(place(ball(0.125, 3), { x: 0, y: 0.02, sx: 1.12, sy: 1.05 }), k.body, { shine, part: fur }));
  // striped belly hangs behind
  const rings = 5;
  const len = 0.42 * k.long;
  const at = (t: number): P3 => [-0.06 - len * t, -0.02 - 0.13 * t - 0.12 * t * t, 0];
  const fat = (t: number) => (0.075 + 0.055 * Math.sin(Math.PI * Math.min(1, t * 1.05) ** 0.75)) * k.belly * (t > 0.82 ? 1 - (t - 0.82) * 2.6 : 1);
  out.push(
    ...bands([0, 0.25, 0.5, 0.75, 1].map(at), fat, rings, (g, i) => {
      const last = id === 'svetluska' && i >= 2;
      return tone(g, i % 2 || last ? k.two : k.body, { shine: shine * 0.7, glow: last ? 1 : 0, part: `${id}-ring${i}` });
    }),
  );
  // head and face
  const hx = 0.17;
  const hy = 0.075;
  out.push(tone(place(ball(0.1, 3), { x: hx, y: hy }), k.body, { shine, part: fur }));
  if (k.nose > 0) {
    const n = k.nose;
    out.push(tone(worm([[hx + 0.075, hy - 0.035, 0], [hx + 0.17 * n, hy - 0.085, 0], [hx + 0.29 * n, hy - 0.165, 0]], [0.017, 0.012, 0.004], 8, 7), LINE, { shine: 0.2 }));
  }
  // eyes: two big balls that nearly touch, looking a bit to the sides, so a face is seen from everywhere
  for (const s of [1, -1] as const) {
    const r = 0.079 * k.eye;
    const eye = { x: hx + 0.026, y: hy + 0.05, z: s * 0.066 };
    out.push(tone(place(ball(r, 3), eye), '#ffffff', { glow: 0.35, part: `${id}-eye${s}` }));
    const a = s * 0.92;
    out.push(tone(place(ball(r * 0.44, 2), { x: eye.x + Math.cos(a) * r * 0.74, y: eye.y - 0.004, z: eye.z + Math.sin(a) * r * 0.74, ry: -a, sx: 0.55 }), LINE, { part: `${id}-pupil${s}` }));
    out.push(tone(place(ball(r * 0.13, 1), { x: eye.x + Math.cos(a * 0.8) * r * 1.0, y: eye.y + 0.016, z: eye.z + Math.sin(a * 0.8) * r * 1.0 }), '#ffffff', { glow: 1 }));
    // lids give them a mind of their own
    if (id !== 'svetluska') out.push(tone(place(new THREE.SphereGeometry(r * 1.09, 18, 9, 0, Math.PI * 2, 0, id === 'komar' || id === 'zlatak' ? 0.95 : 1.2) as G, { ...eye, rx: s * 0.3, rz: id === 'komar' || id === 'zlatak' ? 0.1 : -0.35 }), k.two, { part: `${id}-lid${s}` }));
  }
  // feelers
  out.push(...pair((s) => tone(worm([[hx + 0.02, hy + 0.09, s * 0.03], [hx + 0.07, hy + 0.17, s * 0.06], [hx + 0.15, hy + 0.19, s * 0.1]], [0.008, 0.006, 0.01], 7, 6), LINE)));
  // six legs in stockings
  for (const s of [1, -1] as const)
    [[0.07, 0.13, 0.05], [0.0, 0.02, 0.0], [-0.06, -0.13, -0.05]].forEach(([x, knee, foot], i) => {
      const a: P3 = [x!, -0.05, s * 0.05];
      const b: P3 = [x! + knee! * 0.8, -0.075 + 0.05 * (i === 1 ? 0.4 : 1), s * 0.17];
      const c: P3 = [x! + knee! * 0.8 + foot!, -0.27 - 0.03 * i, s * 0.2];
      const d: P3 = [c[0] + 0.045, c[1] - 0.012, c[2] + s * 0.012];
      out.push(tone(rod(a, b, 0.012, 0.011, 6), LINE));
      out.push(tone(rod(b, c, 0.011, 0.009, 6), LINE));
      const m: P3 = [(b[0] * 2 + c[0] * 3) / 5, (b[1] * 2 + c[1] * 3) / 5, (b[2] * 2 + c[2] * 3) / 5];
      const n: P3 = [(b[0] + c[0] * 3) / 4, (b[1] + c[1] * 3) / 4, (b[2] + c[2] * 3) / 4];
      out.push(tone(rod(m, n, 0.015, 0.014, 6), k.wing));
      out.push(tone(rod(c, d, 0.013, 0.008, 6), LINE));
    });
  out.push(...dress(id, hx, hy));
  return weld(out);
}

/** What makes a kind recognisable from across the room. */
function dress(id: KindId, x: number, y: number): G[] {
  switch (id) {
    case 'rychlik': {
      // pilot's cap with goggles and a scarf that flies behind
      const cap = place(new THREE.SphereGeometry(0.108, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2) as G, { x: x - 0.012, y: y + 0.02, rz: 0.5 });
      return [
        tone(cap, '#8a4b2c', { part: 'cap' }),
        ...pair((s) => tone(place(ring(0.05, 0.012, 18, 6), { x: x + 0.055, y: y + 0.135, z: s * 0.05, ry: 1.2, rz: 0.5 }), '#f2c14e', { shine: 0.6 })),
        ...pair((s) => tone(place(disc(0.045, 16), { x: x + 0.062, y: y + 0.137, z: s * 0.05, ry: 1.2 }), '#bff3ff', { glow: 0.5 })),
        tone(worm([[x - 0.09, y - 0.04, 0], [x - 0.2, y + 0.08, 0.03], [x - 0.33, y + 0.06, -0.03], [x - 0.45, y + 0.14, 0.02]], [0.03, 0.034, 0.03, 0.02], 14, 6), '#ff4d4d', { part: 'scarf' }),
      ];
    }
    case 'tygrik':
      return [
        // ears and teeth
        ...pair((s) => tone(place(cone(0.034, 0.07, 10), { x: x - 0.03, y: y + 0.115, z: s * 0.06, rx: s * 0.4 }), '#ff9a3c', { part: 'ears' })),
        ...pair((s) => tone(place(cone(0.011, 0.04, 6), { x: x + 0.085, y: y - 0.055, z: s * 0.022, rx: Math.PI }), '#ffffff', { glow: 0.4 })),
      ];
    case 'nindza':
      return [
        tone(place(ring(0.098, 0.022, 22, 8), { x: x + 0.002, y: y + 0.075, rx: Math.PI / 2, ry: 0.12 }), '#ff3b5c', { part: 'band' }),
        ...pair((s) => tone(worm([[x - 0.1, y + 0.08, 0.01 * s], [x - 0.2, y + 0.1 + 0.04 * s, 0.03 * s], [x - 0.31, y + 0.05 + 0.05 * s, 0.05 * s]], [0.014, 0.02, 0.012], 8, 5), '#ff3b5c', { part: `tail${s}` })),
      ];
    case 'rytir':
      // a thimble makes a fine helmet
      return [
        tone(place(lathe([[0.125, 0], [0.13, 0.012], [0.118, 0.03], [0.108, 0.12], [0.085, 0.165], [0, 0.178]], 22), { x: x - 0.03, y: y + 0.075, rz: 0.2 }), '#c9d2e3', { shine: 1, part: 'helmet' }),
        tone(place(ring(0.128, 0.013, 24, 6), { x: x - 0.032, y: y + 0.083, rx: Math.PI / 2, ry: 0.2 }), '#8c98b3', { shine: 0.5 }),
        ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => tone(place(ball(0.011, 1), { x: x - 0.062 + Math.cos(i * 0.785) * 0.112, y: y + 0.165 + Math.cos(i * 0.785) * 0.02, z: Math.sin(i * 0.785) * 0.112 }), '#7d89a6')),
        tone(worm([[x - 0.07, y + 0.25, 0], [x - 0.13, y + 0.33, 0], [x - 0.24, y + 0.32, 0]], [0.018, 0.036, 0.012], 9, 7), '#ff4d6d', { part: 'plume' }),
      ];
    case 'trubac':
      return [
        // a trumpet instead of the sting, bandsman's hat
        tone(place(lathe([[0.012, 0], [0.013, 0.16], [0.02, 0.22], [0.075, 0.29], [0.08, 0.295], [0.018, 0.2]], 18), { x: x + 0.06, y: y - 0.06, rz: -1.35 }), '#ffcf3f', { shine: 1, part: 'horn' }),
        tone(place(ring(0.045, 0.011, 16, 6), { x: x + 0.15, y: y - 0.085, sx: 1.5 }), '#e0a21b', { shine: 0.6 }),
        tone(place(tube(0.09, 0.08, 0.1, 18), { x: x - 0.03, y: y + 0.155, rz: 0.18 }), '#3f6fd8', { part: 'hat' }),
        tone(place(tube(0.093, 0.093, 0.022, 18), { x: x - 0.04, y: y + 0.198, rz: 0.18 }), '#ffd23e', { part: 'hatband' }),
        tone(place(rbox(0.09, 0.012, 0.13, 0.005), { x: x + 0.055, y: y + 0.122, rz: -0.1 }), '#241a3d'),
      ];
    case 'zlatak':
      return [
        ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => tone(place(cone(0.016, 0.07, 6), { x: x - 0.02 + Math.cos(i * 0.785) * 0.0, y: y + 0.13 + Math.sin(i * 0.785) * 0.09, z: Math.cos(i * 0.785) * 0.09, rx: Math.PI / 2 - i * 0.785 }), '#fff2a8', { glow: 0.8 })),
      ];
    case 'kralovna': {
      const points: G[] = [tone(place(tube(0.098, 0.085, 0.05, 22, true), { x: x - 0.02, y: y + 0.145 }), '#ffd23e', { shine: 0.8, part: 'crown' })];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        points.push(tone(place(cone(0.03, 0.075, 5), { x: x - 0.02 + Math.cos(a) * 0.088, y: y + 0.2, z: Math.sin(a) * 0.088 }), '#ffd23e', { shine: 0.8, part: 'crown' }));
        points.push(tone(place(ball(0.017, 2), { x: x - 0.02 + Math.cos(a) * 0.09, y: y + 0.245, z: Math.sin(a) * 0.09 }), i % 2 ? '#ff5a8a' : '#6fe0ff', { shine: 1 }));
      }
      // ermine collar, lipstick and lashes
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2;
        points.push(tone(place(ball(0.05, 2), { x: 0.075 + Math.cos(a) * 0.012, y: 0.03 + Math.sin(a) * 0.105, z: Math.cos(a) * 0.115 }), '#fff7ea', { part: 'collar' }));
        points.push(tone(place(ball(0.012, 1), { x: 0.115, y: 0.03 + Math.sin(a) * 0.115, z: Math.cos(a) * 0.125 }), LINE));
      }
      points.push(...pair((s) => tone(place(ball(0.022, 2), { x: x + 0.088, y: y - 0.045, z: s * 0.018, sy: 0.8 }), '#ff2f5e', { part: 'lips', shine: 0.5 })));
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) points.push(tone(rod([x + 0.06, y + 0.115, s * (0.045 + i * 0.028)], [x + 0.115, y + 0.165 - i * 0.012, s * (0.05 + i * 0.045)], 0.007, 0.003, 5), LINE));
      return points;
    }
    case 'svetluska':
      return [
        // a miner's lamp of her own and rosy cheeks
        ...pair((s) => tone(place(disc(0.022, 12), { x: x + 0.088, y: y - 0.02, z: s * 0.06, ry: Math.PI / 2 - s * 0.7 }), '#ff9a8a', { glow: 0.4 })),
        tone(worm([[x + 0.092, y - 0.045, -0.03], [x + 0.1, y - 0.06, 0], [x + 0.092, y - 0.045, 0.03]], [0.006, 0.007, 0.006], 6, 5), LINE),
      ];
    default:
      return [];
  }
}

const bodies = new Map<KindId, G>();
const wings = new Map<KindId, G>();
export const bodyOf = (id: KindId): G => {
  let g = bodies.get(id);
  if (!g) {
    bodies.set(id, (g = body(id)));
    g.userData.shared = true;
  }
  return g;
};
export const wingsOf = (id: KindId): G => {
  let g = wings.get(id);
  if (!g) {
    const k = LOOKS[id];
    const s = id === 'kralovna' ? 1.3 : id === 'svetluska' ? 0.9 : id === 'rytir' ? 1.12 : 1;
    const one = (side: 1 | -1, small: number) => {
      const w = place(wing(k), { s: s * small, sz: side });
      return place(w, { x: -0.02 - (1 - small) * 0.12, y: 0.11, z: side * 0.03 });
    };
    g = weld([one(1, 1), one(-1, 1), one(1, 0.72), one(-1, 0.72)]);
    g.userData.shared = true;
    wings.set(id, g);
  }
  return g;
};

/** Wings beat around the root; the number of the beat comes from the place in the room, so no two go together. */
export const wingMaterial = (): THREE.Material =>
  glass({
    alpha: 0.5,
    sway: `float beat = sin(uTime * 46.0 + modelMatrix[3].x * 9.0 + modelMatrix[3].y * 5.0);
      float side = sign(transformed.z);
      float reach = abs(transformed.z) - 0.03;
      float a = 0.35 + beat * 0.75;
      transformed.y = 0.11 + (transformed.y - 0.11) * cos(a) + max(reach, 0.0) * sin(a);
      transformed.z = side * (0.03 + max(reach, 0.0) * cos(a));`,
  });
