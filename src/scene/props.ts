/** Furniture and small things for the rooms, each around its own origin (middle of the base unless said otherwise). */
import * as THREE from 'three';
import { ball, box as cube, cone, disc, lathe, lump, place, rbox, ring, tube } from '../kit/game/three/paint';
import { cushion, cut, mould, pair, pill, plank, rod, worm, type G, type P3 } from './forms';
import { tone } from './ink';
import { at } from './scenery';

export const DARK = '#241a3d';
const C = (n: number) => Math.cos(n);
const S = (n: number) => Math.sin(n);

// ---------------------------------------------------------------- patterns for walls and floors (GLSL)

export const LINES = /* glsl */ `
float softLine(float v, float at, float half_) { float w = fwidth(v) * 0.8; return 1.0 - smoothstep(half_ - w, half_ + w, abs(v - at)); }
float grid2(vec2 p, vec2 size, float half_) { vec2 q = abs(fract(p / size + 0.5) - 0.5) * size; vec2 w = fwidth(p) * 0.8; vec2 l = 1.0 - smoothstep(vec2(half_) - w, vec2(half_) + w, q); return max(l.x, l.y); }
float disc2(vec2 p, float r) { float d = length(p); float w = fwidth(d) * 0.8; return 1.0 - smoothstep(r - w, r + w, d); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
`;
/** vertical stripes, tiny flowers, polka dots, tiles, planks */
export const PATTERN = {
  stripes: (w: number, color: P3) => `float st = smoothstep(-0.02, 0.02, sin(vAt.x * ${(Math.PI / w).toFixed(4)}) ); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${color.join(',')}), st);`,
  dots: (step: number, r: number, color: P3) => `{ vec2 c = vAt.xy / ${step.toFixed(3)}; c.x += 0.5 * mod(floor(c.y), 2.0); vec2 q = (fract(c) - 0.5) * ${step.toFixed(3)}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${color.join(',')}), disc2(q, ${r.toFixed(3)})); }`,
  flowers: (step: number, petal: P3, heart: P3) => `{ vec2 c = vAt.xy / ${step.toFixed(3)}; c.x += 0.5 * mod(floor(c.y), 2.0); vec2 q = (fract(c) - 0.5) * ${step.toFixed(3)}; float a = atan(q.y, q.x); float l = length(q); float f = ${(step * 0.17).toFixed(3)} * (0.72 + 0.38 * cos(a * 5.0)); float w = fwidth(l); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${petal.join(',')}), 1.0 - smoothstep(f - w, f + w, l)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${heart.join(',')}), disc2(q, ${(step * 0.055).toFixed(3)})); }`,
  tiles: (w: number, h: number, joint: P3, line = 0.022) => `{ float g = grid2(vAt.xy, vec2(${w.toFixed(3)}, ${h.toFixed(3)}), ${line.toFixed(3)}); vec2 id = floor(vAt.xy / vec2(${w.toFixed(3)}, ${h.toFixed(3)}) + 0.5); diffuseColor.rgb *= 0.94 + 0.1 * hash2(id); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${joint.join(',')}), g); }`,
  checker: (s: number, other: P3) => `{ vec2 c = vAt.xz / ${s.toFixed(3)}; vec2 f = abs(fract(c) - 0.5); vec2 w = fwidth(c); float e = step(0.5, fract((floor(c.x) + floor(c.y)) * 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${other.join(',')}), e); }`,
  boards: (w: number, line: P3) => `{ float r = floor(vAt.z / ${w.toFixed(3)}); diffuseColor.rgb *= 0.9 + 0.16 * hash2(vec2(r, 3.0)); float x = vAt.x + r * 1.7; float l = max(softLine(fract(vAt.z / ${w.toFixed(3)}) * ${w.toFixed(3)}, 0.0, 0.018), softLine(mod(x, 3.1), 0.0, 0.018)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${line.join(',')}), l); }`,
  panels: (w: number, line: P3) => `{ float l = softLine(fract(vAt.x / ${w.toFixed(3)}) * ${w.toFixed(3)}, 0.0, 0.02); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${line.join(',')}), l); }`,
};

// ---------------------------------------------------------------- windows and light

/** Night sky behind a window, in the plane of the wall. `glow` parts need no light. */
export function nightWindow(w: number, h: number, o: { frame?: string; moon?: P3; open?: boolean; sill?: boolean; sky?: string; sky2?: string } = {}): G[] {
  const f = o.frame ?? '#fff3dd';
  const out: G[] = [
    tone(place(cube(w, h, 0.02), { z: 0.012 }), o.sky2 ?? '#3f4fc4', { top: o.sky ?? '#1b1c5e', glow: 1, part: 'sky' }),
    // hills and roofs far away
    tone(place(cut([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, -h * 0.24], [w * 0.3, -h * 0.17], [w * 0.12, -h * 0.3], [-w * 0.14, -h * 0.2], [-w * 0.34, -h * 0.29], [-w / 2, -h * 0.22]]), { z: 0.026 }), '#191a4c', { glow: 1, part: 'hills' }),
  ];
  const [mx, my, mr] = o.moon ?? [w * 0.18, h * 0.2, Math.min(w, h) * 0.17];
  out.push(tone(place(disc(mr, 32), { x: mx, y: my, z: 0.03 }), '#fff3c4', { glow: 1, part: 'moon' }));
  for (const [x, y, r] of [[-0.3, 0.2, 0.2], [0.35, -0.3, 0.16], [0.15, 0.5, 0.11]] as const) out.push(tone(place(disc(mr * r, 14), { x: mx + mr * x, y: my + mr * y, z: 0.033 }), '#f0d98f', { glow: 1, part: 'moon' }));
  for (let i = 0; i < 9; i++) {
    const x = (((i * 0.618) % 1) - 0.5) * w * 0.9;
    const y = (((i * 0.382 + 0.1) % 1) * 0.6 - 0.1) * h;
    if (Math.hypot(x - mx, y - my) > mr * 1.4) out.push(tone(place(disc(0.018 + 0.012 * (i % 3), 5), { x, y, z: 0.03 }), '#ffffff', { glow: 1, part: 'sky' }));
  }
  const t = 0.11;
  const bar = (x: number, y: number, bw: number, bh: number, d = 0.16) => tone(place(rbox(bw, bh, d, 0.02), { x, y, z: d / 2 }), f, { part: 'frame' });
  out.push(bar(0, h / 2 + t / 2, w + t * 2, t), bar(0, -h / 2 - t / 2, w + t * 2, t), bar(-w / 2 - t / 2, 0, t, h), bar(w / 2 + t / 2, 0, t, h), bar(0, 0, t * 0.75, h, 0.12), bar(0, h * 0.08, w, t * 0.65, 0.12));
  if (o.sill ?? true) out.push(tone(place(plank(w + 0.5, 0.1, 0.42), { y: -h / 2 - 0.14, z: 0.2 }), f));
  return out;
}

/** Curtain gathered to one side: `side` −1 left, 1 right. */
export function curtain(w: number, h: number, side: -1 | 1, color: string, two: string): G[] {
  const g = new THREE.PlaneGeometry(w, h, 18, 14);
  mould(g as unknown as G, (v) => {
    const u = v.x / w + 0.5;
    const t = 0.5 - v.y / h;
    // held by a ribbon at two thirds
    const tie = Math.exp(-(((t - 0.62) / 0.2) ** 2));
    const open = 1 - 0.62 * tie - 0.12 * t;
    v.x = side * (w / 2 - (side > 0 ? 1 - u : u) * w * open);
    v.z = 0.055 * S(u * 26) * (1 - 0.6 * tie) + 0.26;
  });
  const g2 = side > 0 ? g : g;
  return [
    tone(place(g2 as unknown as G, {}), color, { part: `curtain${side}` }),
    tone(place(ring(w * 0.2, 0.05, 18, 6), { x: side * w * 0.31, y: -h * 0.12, z: 0.27, rx: Math.PI / 2, sy: 0.6 }), two, { part: 'tie' }),
  ];
}

export const rail = (w: number, color = '#d8923c', z = 0.16): G[] => [tone(rod([-w / 2, 0, z], [w / 2, 0, z], 0.035, 0.035, 10), color, { shine: 0.4 }), ...pair((s) => tone(place(ball(0.075, 2), { x: (s * w) / 2, z }), color, { shine: 0.4 }))];

/** Hanging lamp, origin at the ceiling hook, the shade `drop` below. */
export function ceilingLamp(drop: number, r: number, color: string, inner = '#fff0a8'): G[] {
  return [
    tone(rod([0, 0, 0], [0, -drop, 0], 0.018, 0.018, 6), DARK),
    tone(place(lathe([[0.05, 0], [0.12, -0.05], [r * 0.45, -0.2], [r, -0.52], [r * 1.02, -0.58]], 34), { y: -drop }), color, { shine: 0.45, part: 'shade' }),
    tone(place(lathe([[r * 0.98, -0.57], [r * 0.4, -0.24], [0, -0.2]], 34), { y: -drop }), inner, { glow: 1, part: 'inner' }),
    tone(place(ring(r * 1.01, 0.03, 38, 8), { y: -drop - 0.57, rx: Math.PI / 2 }), '#ffffff', { part: 'edge' }),
    tone(place(ball(0.17, 3), { y: -drop - 0.55 }), '#fffbe0', { glow: 1 }),
  ];
}

export function floorLamp(h: number, color: string): G[] {
  return [
    tone(place(tube(0.32, 0.36, 0.09, 24), { y: 0.045 }), '#7a4a2c', { part: 'foot' }),
    tone(rod([0, 0.08, 0], [0, h - 0.5, 0], 0.035, 0.03, 10), '#7a4a2c'),
    tone(place(tube(0.38, 0.62, 0.72, 30, true), { y: h - 0.2 }), color, { glow: 0.75, part: 'shade' }),
    ...[0.38, 0.62].map((r, i) => tone(place(ring(r, 0.022, 30, 6), { y: h - 0.2 + (i ? -0.36 : 0.36), rx: Math.PI / 2 }), '#ffffff')),
    tone(rod([0.25, h - 0.6, 0.25], [0.25, h - 1.0, 0.25], 0.008, 0.008, 5), DARK),
    tone(place(ball(0.035, 1), { x: 0.25, y: h - 1.02, z: 0.25 }), '#ffd23e'),
  ];
}

// ---------------------------------------------------------------- kitchen

export function counter(w: number, h: number, d: number, color: string, top = '#fff1d8', doors = Math.max(1, Math.round(w / 0.95))): G[] {
  const out: G[] = [
    tone(place(cube(w, h - 0.1, d), { y: (h - 0.1) / 2, z: 0 }), color, { part: 'counter' }),
    tone(place(cube(w, 0.12, d * 0.9), { y: 0.06, z: 0 }), DARK),
    tone(place(plank(w + 0.12, 0.13, d + 0.14, 0.03), { y: h - 0.03 }), top, { shine: 0.2 }),
  ];
  const dw = w / doors;
  for (let i = 0; i < doors; i++) {
    const x = -w / 2 + dw * (i + 0.5);
    out.push(tone(place(rbox(dw * 0.88, h * 0.72, 0.06, 0.03), { x, y: h * 0.48, z: d / 2 + 0.02 }), color));
    out.push(tone(place(ball(0.05, 2), { x: x + (i % 2 ? -1 : 1) * dw * 0.32, y: h * 0.72, z: d / 2 + 0.08 }), '#ffd23e', { shine: 0.8 }));
  }
  return out;
}

export const tap = (): G[] => [
  tone(place(tube(0.06, 0.08, 0.1, 14), { y: 0.05 }), '#d5dcec', { shine: 0.9, part: 'tap' }),
  tone(worm([[0, 0.05, 0], [0, 0.46, 0], [0, 0.6, 0.12], [0, 0.55, 0.3], [0, 0.46, 0.32]], [0.036], 18, 10), '#d5dcec', { shine: 0.9, part: 'tap' }),
  ...pair((s) => tone(place(ball(0.055, 2), { x: s * 0.13, y: 0.13 }), s > 0 ? '#ff5a5a' : '#5aa9ff', { shine: 0.5 })),
  tone(rod([-0.13, 0.1, 0], [0.13, 0.1, 0], 0.022, 0.022, 8), '#d5dcec', { part: 'tap' }),
];

export function fridge(w: number, h: number, d: number, color: string): G[] {
  return [
    tone(place(rbox(w, h, d, 0.16, 4), { y: h / 2 + 0.1 }), color, { shine: 0.28, part: 'fridge' }),
    tone(place(cube(w * 0.96, 0.03, 0.02), { y: h * 0.66, z: d / 2 + 0.005 }), DARK),
    ...[h * 0.79, h * 0.45].map((y, i) => tone(worm([[-w * 0.37, y - (i ? 0.42 : 0.22), d / 2], [-w * 0.37, y - (i ? 0.36 : 0.17), d / 2 + 0.12], [-w * 0.37, y + (i ? 0.36 : 0.17), d / 2 + 0.12], [-w * 0.37, y + (i ? 0.42 : 0.22), d / 2]], [0.045], 16, 8), '#eef3ff', { shine: 0.9 })),
    ...pair((s) => tone(place(tube(0.07, 0.07, 0.14, 10), { x: s * w * 0.38, y: 0.05, z: d * 0.3 }), DARK)),
  ];
}

/** A child's drawing: house, sun and a figure. */
export function drawing(w = 0.62, h = 0.46, which = 0): G[] {
  const z = 0.012;
  const out: G[] = [tone(place(cube(w, h, 0.01), {}), '#fffdf2')];
  const p = (pts: [number, number][], c: string, dz = z) => tone(place(cut(pts.map(([x, y]) => [x * w, y * h])), { z: dz }), c);
  if (which === 0) {
    out.push(p([[-0.38, -0.3], [-0.08, -0.3], [-0.08, 0.04], [-0.38, 0.04]], '#ff8a5a'), p([[-0.42, 0.04], [-0.04, 0.04], [-0.23, 0.3]], '#d04848'), tone(place(disc(w * 0.09, 16), { x: w * 0.3, y: h * 0.24, z }), '#ffd23e'), p([[-0.45, -0.38], [0.45, -0.38], [0.45, -0.3], [-0.45, -0.3]], '#6cc04a'));
    out.push(tone(place(disc(w * 0.05, 14), { x: w * 0.2, y: -h * 0.04, z }), '#ffc9a0'), tone(rod([w * 0.2, -h * 0.12, z], [w * 0.2, -h * 0.24, z], 0.012, 0.012, 5), '#4f7de0'));
  } else {
    // a crossed-out mosquito
    out.push(tone(place(disc(w * 0.13, 16), { y: h * 0.02, z, sx: 1.5 }), '#8d86b8'), tone(rod([w * 0.18, 0, z], [w * 0.36, -h * 0.12, z], 0.008, 0.008, 5), DARK), ...pair((s) => tone(place(disc(w * 0.09, 12), { x: -w * 0.05, y: h * 0.2, z, sx: 0.6, sy: 1.5, rz: s * 0.5 }), '#d9f1ff')));
    out.push(tone(rod([-w * 0.4, -h * 0.4, z + 0.01], [w * 0.4, h * 0.4, z + 0.01], 0.018, 0.018, 6), '#ff3b3b'), tone(rod([-w * 0.4, h * 0.4, z + 0.01], [w * 0.4, -h * 0.4, z + 0.01], 0.018, 0.018, 6), '#ff3b3b'));
  }
  return out;
}

export const magnet = (color: string, r = 0.06): G[] => [tone(place(ball(r, 2), { sz: 0.5 }), color, { shine: 0.6 })];

/** Hanging pot, origin at the hook. */
export function pot(r: number, color: string): G[] {
  return [
    tone(place(ring(0.055, 0.016, 14, 6), { y: -0.02 }), '#c9d2e3'),
    tone(rod([0, -0.07, 0], [0, -0.62, 0.02], 0.036, 0.042, 8), DARK, { part: 'h' }),
    tone(place(lathe([[0, 0], [r * 0.9, 0], [r, 0.1], [r, 0.42], [r * 1.06, 0.45], [r * 1.02, 0.47], [r * 0.93, 0.42], [r * 0.92, 0.1], [0, 0.06]], 30), { y: -0.62 - r, z: 0.26, rx: Math.PI / 2 }), color, { shine: 0.8, part: 'pot' }),
    tone(place(ring(r * 0.62, 0.012, 30, 5), { y: -0.62 - r, z: 0.262 }), DARK),
  ];
}

export function pan(r: number, color = '#3f4566'): G[] {
  return [
    tone(place(ring(0.05, 0.015, 14, 6), { y: -0.02 }), '#c9d2e3'),
    tone(rod([0, -0.07, 0], [0, -0.6, 0.02], 0.04, 0.046, 8), '#a8462a'),
    tone(place(lathe([[0, 0], [r * 0.82, 0], [r, 0.13], [r * 1.03, 0.13], [r * 0.86, -0.03], [0, -0.03]], 32), { y: -0.6 - r, z: 0.1, rx: Math.PI / 2 }), color, { shine: 0.5, part: 'pan' }),
  ];
}

export const ladle = (): G[] => [tone(place(ring(0.045, 0.013, 14, 6), { y: -0.02 }), '#d5dcec'), tone(rod([0, -0.06, 0], [0, -0.75, 0], 0.02, 0.024, 7), '#d5dcec', { shine: 0.8, part: 'ladle' }), tone(place(new THREE.SphereGeometry(0.16, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2) as G, { y: -0.86, z: 0.07, rx: -Math.PI / 2 }), '#d5dcec', { shine: 0.8, part: 'ladle' }), tone(place(disc(0.155, 20), { y: -0.86, z: 0.072 }), '#8f99b3')];

export function jar(h: number, color: string, lid = '#ff5a5a'): G[] {
  return [tone(place(tube(0.17, 0.17, h, 20), { y: h / 2 }), color, { shine: 0.5, part: 'jar' }), tone(place(tube(0.185, 0.185, 0.1, 20), { y: h + 0.03 }), lid), tone(place(cube(0.2, h * 0.36, 0.01), { y: h * 0.46, z: 0.171 }), '#fffdf2')];
}

export const mug = (color: string, s = 1): G[] => at([tone(place(tube(0.15, 0.13, 0.3, 20), { y: 0.15 }), color, { shine: 0.5, part: 'mug' }), tone(place(ring(0.09, 0.03, 16, 8), { x: 0.17, y: 0.15 }), color, { part: 'mug' }), tone(place(disc(0.13, 18), { y: 0.301, rx: -Math.PI / 2 }), '#5a3320')], { s });

export function plates(n: number, r = 0.34): G[] {
  const out: G[] = [];
  for (let i = 0; i < n; i++) out.push(tone(place(lathe([[0, 0], [r * 0.55, 0], [r, 0.07], [r, 0.09], [r * 0.55, 0.03], [0, 0.03]], 26), { y: i * 0.062, x: 0.02 * S(i * 2.1), z: 0.015 * C(i * 3) }), i % 2 ? '#8fd0ff' : '#ffffff', { shine: 0.35 }));
  return out;
}

export function wallClock(r: number, color: string): G[] {
  const out: G[] = [
    tone(place(tube(r, r, 0.1, 34), { rx: Math.PI / 2, z: 0.05 }), color, { shine: 0.4, part: 'clock' }),
    tone(place(disc(r * 0.84, 34), { z: 0.103 }), '#fffbe8'),
  ];
  for (let i = 0; i < 12; i++) out.push(tone(place(cube(i % 3 ? 0.018 : 0.03, i % 3 ? 0.05 : 0.09, 0.01), { x: S(i * 0.5236) * r * 0.7, y: C(i * 0.5236) * r * 0.7, z: 0.108, rz: -i * 0.5236 }), DARK, { part: 'ticks' }));
  return out;
}

/** Hand of a clock, turned around its origin. */
export const pointer = (l: number, w: number, color = DARK): G[] => [tone(place(rbox(w, l, 0.02, w * 0.4), { y: l * 0.42 }), color)];

export const kettle = (color: string): G[] => [
  tone(place(lathe([[0, 0], [0.32, 0], [0.35, 0.08], [0.3, 0.34], [0.14, 0.44], [0, 0.45]], 26), {}), color, { shine: 0.7, part: 'kettle' }),
  tone(place(ball(0.055, 2), { y: 0.5 }), DARK),
  tone(worm([[0.27, 0.16, 0], [0.42, 0.24, 0], [0.47, 0.4, 0]], [0.075, 0.055, 0.04], 10, 10), color, { part: 'kettle' }),
  tone(place(ring(0.25, 0.028, 22, 8, Math.PI), { y: 0.36, sy: 1.2 }), DARK),
];

export function table(w: number, d: number, h: number, color: string, cloth?: string): G[] {
  const out: G[] = [tone(place(plank(w, 0.14, d, 0.05), { y: h - 0.07 }), color, { part: 'top' })];
  for (const x of [-1, 1]) for (const z of [-1, 1]) out.push(tone(place(tube(0.09, 0.07, h - 0.14, 12), { x: x * (w / 2 - 0.22), y: (h - 0.14) / 2, z: z * (d / 2 - 0.2) }), color));
  if (cloth) {
    out.push(tone(place(plank(w * 0.98, 0.03, d + 0.06, 0.012), { y: h + 0.012 }), cloth, { part: 'cloth' }));
    // scalloped edge hanging over the front
    const n = Math.round(w / 0.36);
    for (let i = 0; i < n; i++) out.push(tone(place(cut(Array.from({ length: 13 }, (_, k) => [C(Math.PI + (k / 12) * Math.PI) * 0.18, S(Math.PI + (k / 12) * Math.PI) * 0.17] as [number, number])), { x: -w * 0.49 + (i + 0.5) * ((w * 0.98) / n), y: h - 0.16, z: d / 2 + 0.034, sx: (w * 0.98) / n / 0.36 }), i % 2 ? '#ffffff' : cloth), tone(place(cube((w * 0.98) / n, 0.19, 0.01), { x: -w * 0.49 + (i + 0.5) * ((w * 0.98) / n), y: h - 0.07, z: d / 2 + 0.03 }), i % 2 ? '#ffffff' : cloth));
  }
  return out;
}

export function chairBack(w: number, h: number, color: string): G[] {
  return [
    ...pair((s) => tone(rod([(s * w) / 2, 0, 0], [(s * w) / 2, h, -0.08], 0.05, 0.045, 10), color)),
    ...[0.45, 0.7, 0.93].map((k) => tone(place(plank(w, 0.13, 0.06), { y: h * k, z: -0.05 }), color)),
  ];
}

export function newspaper(w = 1.0, d = 0.7): G[] {
  const y = 0.012;
  const out: G[] = [tone(place(plank(w, 0.02, d, 0.008), {}), '#f8f2e0')];
  out.push(tone(place(cube(w * 0.82, 0.004, d * 0.12), { y, z: -d * 0.34 }), DARK));
  for (let c = 0; c < 3; c++) for (let i = 0; i < 6; i++) out.push(tone(place(cube(w * 0.25, 0.004, 0.018), { x: (c - 1) * w * 0.29, y, z: -d * 0.18 + i * d * 0.1 }), '#9a95ad'));
  return out;
}

export const cactus = (): G[] => [
  tone(place(tube(0.2, 0.15, 0.26, 18), { y: 0.13 }), '#d9653b', { part: 'pot' }),
  tone(place(tube(0.225, 0.225, 0.07, 18), { y: 0.25 }), '#d9653b'),
  tone(place(pill(0.13, 0.62, 14), { y: 0.55 }), '#4fae55', { part: 'cactus' }),
  tone(worm([[0.1, 0.52, 0], [0.25, 0.54, 0], [0.27, 0.72, 0]], [0.065, 0.068, 0.06], 10, 10), '#4fae55', { part: 'cactus' }),
  ...[[0, 0.87, 0], [0.27, 0.78, 0]].map((p) => tone(place(ball(0.055, 2), { x: p[0], y: p[1], z: 0.02 }), '#ff6fa0')),
  ...[0, 1, 2, 3, 4, 5].map((i) => tone(rod([C(i) * 0.12, 0.42 + i * 0.06, 0.06], [C(i) * 0.17, 0.44 + i * 0.06, 0.15], 0.006, 0.002, 4), '#ffffff')),
];

export function radio(color: string): G[] {
  return [
    tone(place(rbox(0.95, 0.56, 0.32, 0.08), { y: 0.28 }), color, { shine: 0.3, part: 'radio' }),
    tone(place(disc(0.19, 24), { x: -0.24, y: 0.27, z: 0.162 }), '#fff1d8'),
    ...[0.05, 0.1, 0.15].map((r) => tone(place(ring(r, 0.008, 20, 5), { x: -0.24, y: 0.27, z: 0.165 }), DARK)),
    tone(place(cube(0.36, 0.13, 0.01), { x: 0.22, y: 0.38, z: 0.163 }), '#ffe9a0', { glow: 0.9 }),
    ...[0.1, 0.33].map((x) => tone(place(tube(0.055, 0.055, 0.05, 14), { x, y: 0.17, z: 0.17, rx: Math.PI / 2 }), '#fff1d8')),
    tone(rod([0.35, 0.55, 0], [0.62, 1.05, -0.05], 0.012, 0.008, 5), '#c9d2e3', { shine: 0.8 }),
  ];
}

export const shelf = (w: number, color: string, d = 0.42): G[] => [tone(place(plank(w, 0.1, d), { z: d / 2 }), color), ...pair((s) => tone(place(cut([[0, 0], [0.26, 0], [0, -0.3]]), { x: s * w * 0.38, y: -0.05, z: 0.05, ry: -Math.PI / 2 }), color)), ...pair((s) => tone(place(plank(0.06, 0.26, 0.26, 0.01), { x: s * w * 0.38, y: -0.17, z: 0.14 }), color))];

// ---------------------------------------------------------------- living room

export function armchair(color: string, two: string): G[] {
  return [
    tone(place(cushion(2.9, 3.0, 0.75, 0.35), { y: 2.1, z: -0.45, rx: -0.08 }), color, { part: 'back' }),
    ...pair((s) => tone(place(ball(0.52, 3), { x: s * 1.18, y: 3.05, z: -0.25, sz: 0.85 }), color, { part: `wing${s}` })),
    tone(place(rbox(2.7, 0.75, 1.9, 0.2, 3), { y: 0.62, z: 0.25 }), color, { part: 'base' }),
    tone(place(cushion(1.9, 0.62, 1.65, 0.3), { y: 1.1, z: 0.4 }), two, { part: 'seat' }),
    ...pair((s) => tone(place(rbox(0.62, 1.25, 1.95, 0.26, 4), { x: s * 1.28, y: 0.98, z: 0.32 }), color, { part: `arm${s}` })),
    ...pair((s) => tone(place(tube(0.32, 0.32, 1.98, 22), { x: s * 1.28, y: 1.55, z: 0.32, rx: Math.PI / 2 }), color, { part: `arm${s}` })),
    ...pair((s) => tone(place(disc(0.22, 20), { x: s * 1.28, y: 1.55, z: 1.315 }), two)),
    ...pair((s) => tone(place(tube(0.08, 0.05, 0.28, 10), { x: s * 1.2, y: 0.12, z: 1.05 }), '#7a4a2c')),
  ];
}

export function television(w: number, h: number): G[] {
  return [
    tone(place(rbox(w, h, 0.5, 0.12, 3), { y: h / 2 + 0.22, z: -0.1 }), '#6b3f2a', { part: 'tv', shine: 0.25 }),
    tone(place(rbox(w * 0.7, h * 0.84, 0.05, 0.02), { x: -w * 0.11, y: h / 2 + 0.22, z: 0.16 }), DARK),
    ...[0.72, 0.5].map((k, i) => tone(place(tube(0.1, 0.1, 0.08, 16), { x: w * 0.36, y: h * k + 0.22, z: 0.18, rx: Math.PI / 2 }), i ? '#ff5a5a' : '#ffd23e', { shine: 0.5 })),
    ...[0, 1, 2].map((i) => tone(place(cube(w * 0.17, 0.02, 0.02), { x: w * 0.36, y: h * 0.27 + i * 0.07 + 0.22, z: 0.16 }), DARK)),
    ...pair((s) => tone(rod([s * w * 0.3, 0.26, 0], [s * w * 0.38, 0, 0.1], 0.04, 0.03, 8), '#6b3f2a')),
    // rabbit ears
    ...pair((s) => tone(rod([s * 0.05, h + 0.2, -0.05], [s * 0.55, h + 0.95, -0.1], 0.014, 0.01, 6), '#c9d2e3', { shine: 0.6 })),
    ...pair((s) => tone(place(ball(0.04, 2), { x: s * 0.55, y: h + 0.95, z: -0.1 }), '#ff5a5a')),
    tone(place(ball(0.14, 2), { y: h + 0.22, z: -0.05, sy: 0.6 }), DARK),
  ];
}

export function books(w: number, h: number, seed = 1): G[] {
  const colors = ['#ff5a4a', '#ffd23e', '#4f7de0', '#4fae55', '#fff1d8', '#a87cd0', '#ff8b2b', '#2fb5b0'];
  const out: G[] = [];
  let x = -w / 2;
  let i = seed;
  while (x < w / 2 - 0.08) {
    const t = 0.09 + 0.07 * Math.abs(S(i * 7.3));
    const bh = h * (0.72 + 0.28 * Math.abs(S(i * 3.7 + 1)));
    if (x + t > w / 2) break;
    const lean = i % 6 === 5 ? 0.16 : 0;
    out.push(tone(place(rbox(t, bh, 0.3, 0.012), { x: x + t / 2 + lean * 0.2, y: bh / 2, z: 0, rz: lean }), colors[i % colors.length]!));
    if (i % 2) out.push(tone(place(cube(t * 0.7, 0.03, 0.01), { x: x + t / 2 + lean * 0.2, y: bh * 0.78, z: 0.152, rz: lean }), '#fff1d8'));
    x += t + 0.006 + lean * 0.5;
    i++;
  }
  return out;
}

/** Framed picture, origin at the nail. */
export function picture(w: number, h: number, frame: string, which: 'boat' | 'hills' | 'granny' | 'cat' | 'flower' = 'hills'): G[] {
  const y = -h / 2 - 0.12;
  const out: G[] = [
    tone(rod([-w * 0.3, y + h / 2, 0.03], [0, 0, 0.02], 0.008, 0.008, 4), DARK),
    tone(rod([w * 0.3, y + h / 2, 0.03], [0, 0, 0.02], 0.008, 0.008, 4), DARK),
    tone(place(rbox(w, h, 0.08, 0.03), { y, z: 0.05 }), frame, { shine: 0.35, part: 'frame' }),
  ];
  const iw = w * 0.8;
  const ih = h * 0.78;
  const p = (pts: [number, number][], c: string, z = 0.1, smooth = false) => tone(place(cut(pts.map(([a, b]) => [a * iw, b * ih]), [], smooth), { y, z }), c, { part: `pic${z}${c}` });
  const sq: [number, number][] = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
  if (which === 'boat') out.push(p(sq, '#8fe0ff', 0.092), p([[-0.5, -0.5], [0.5, -0.5], [0.5, -0.18], [-0.5, -0.14]], '#2f7fd8', 0.095), p([[-0.25, -0.2], [0.25, -0.2], [0.17, -0.36], [-0.17, -0.36]], '#d04848', 0.098), p([[0, -0.15], [0.24, -0.15], [0, 0.34]], '#ffffff', 0.098), p([[-0.03, -0.12], [-0.03, 0.24], [-0.2, -0.12]], '#ffd23e', 0.098));
  if (which === 'hills') out.push(p(sq, '#ffd9a0', 0.092), tone(place(disc(ih * 0.16, 20), { x: iw * 0.2, y: y + ih * 0.16, z: 0.094 }), '#ff8b2b'), p([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.02], [0.2, -0.12], [-0.12, 0.12], [-0.5, -0.1]], '#5b8fd0', 0.096), p([[-0.5, -0.5], [0.5, -0.5], [0.5, -0.24], [0.1, -0.16], [-0.5, -0.32]], '#4fae55', 0.098));
  if (which === 'granny') out.push(p(sq, '#a7d7c5', 0.092), tone(place(disc(ih * 0.2, 22), { y: y + ih * 0.06, z: 0.095 }), '#f6b88c'), tone(place(disc(ih * 0.23, 22), { y: y + ih * 0.16, z: 0.094, sy: 0.8 }), '#e9e4f2'), tone(place(disc(ih * 0.09, 16), { y: y + ih * 0.37, z: 0.094 }), '#e9e4f2'), p([[-0.32, -0.5], [0.32, -0.5], [0.2, -0.16], [-0.2, -0.16]], '#a87cd0', 0.096), ...pair((s) => tone(place(ring(ih * 0.055, 0.008, 16, 5), { x: s * ih * 0.07, y: y + ih * 0.08, z: 0.1 }), DARK)));
  if (which === 'cat') out.push(p(sq, '#ffb3c7', 0.092), tone(place(disc(ih * 0.24, 22), { y: y - ih * 0.02, z: 0.095, sx: 1.12 }), '#3b2a4a'), ...pair((s) => tone(place(cut([[-0.07, 0], [0.07, 0], [0, 0.16]]), { x: s * ih * 0.17, y: y + ih * 0.14, z: 0.095, s: 1.1 }), '#3b2a4a')), ...pair((s) => tone(place(disc(ih * 0.06, 14), { x: s * ih * 0.1, y: y + ih * 0.02, z: 0.099 }), '#d9ff5c')));
  if (which === 'flower') out.push(p(sq, '#fff1d8', 0.092), tone(rod([0, y - ih * 0.45, 0.095], [0.02, y, 0.095], 0.014, 0.014, 5), '#4fae55'), ...[0, 1, 2, 3, 4].map((i) => tone(place(disc(ih * 0.12, 16), { x: C(i * 1.257) * ih * 0.14, y: y + ih * 0.1 + S(i * 1.257) * ih * 0.14, z: 0.096 }), '#ff6fa0')), tone(place(disc(ih * 0.09, 16), { y: y + ih * 0.1, z: 0.099 }), '#ffd23e'));
  return out;
}

export function monstera(h: number, n = 7): G[] {
  const out: G[] = [tone(place(tube(0.36, 0.26, 0.55, 22), { y: 0.275 }), '#f2a65a', { part: 'pot' }), tone(place(tube(0.39, 0.39, 0.1, 22), { y: 0.55 }), '#f2a65a')];
  const leaf: [number, number][] = [[0, 0], [0.2, 0.04], [0.36, 0.22], [0.2, 0.26], [0.38, 0.42], [0.2, 0.44], [0.28, 0.62], [0.1, 0.62], [0, 0.82], [-0.1, 0.62], [-0.28, 0.62], [-0.2, 0.44], [-0.38, 0.42], [-0.2, 0.26], [-0.36, 0.22], [-0.2, 0.04]];
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const r = 0.35 + 0.35 * ((i * 0.37) % 1);
    const y = 0.6 + (h - 0.9) * (0.35 + 0.65 * ((i * 0.618) % 1));
    const end: P3 = [C(a) * r, y, 0.15 + S(a) * 0.25];
    out.push(tone(worm([[0, 0.5, 0], [end[0] * 0.3, 0.5 + (y - 0.5) * 0.7, end[2] * 0.3], end], [0.022, 0.018, 0.014], 10, 6), '#2f7a46'));
    const g = cut(leaf);
    mould(g, (v) => { v.z = -0.25 * v.x * v.x - 0.16 * (v.y - 0.3) ** 2; });
    out.push(tone(place(g, { x: end[0], y: end[1], z: end[2], rz: -C(a) * 0.9, rx: -0.35, s: 0.95 }), i % 2 ? '#3f9e5a' : '#4fbf6a'));
  }
  return out;
}

export function rug(w: number, d: number, a: string, b: string, c: string): G[] {
  return [1, 0.8, 0.52].map((k, i) => tone(place(tube(1, 1, 0.02, 48), { y: 0.012 + i * 0.006, sx: (w / 2) * k, sz: (d / 2) * k }), [a, b, c][i]!, { part: `rug${i}` }));
}

/** Sleeping cat, a croissant with ears. */
export function cat(color = '#ff9a3c'): G[] {
  return [
    tone(place(ball(0.42, 3), { y: 0.27, sx: 1.25, sy: 0.72, sz: 0.85 }), color, { part: 'cat' }),
    tone(place(ball(0.22, 3), { x: 0.42, y: 0.24, z: 0.2, sx: 1.1 }), color, { part: 'cathead' }),
    ...pair((s) => tone(place(cone(0.075, 0.14, 8), { x: 0.42 + s * 0.12, y: 0.44, z: 0.18, rz: -s * 0.25 }), color, { part: 'cathead' })),
    ...pair((s) => tone(worm([[0.42 + s * 0.05, 0.25, 0.42], [0.42 + s * 0.1, 0.23, 0.42], [0.42 + s * 0.15, 0.25, 0.39]], [0.011], 6, 5), DARK)),
    tone(place(ball(0.025, 1), { x: 0.42, y: 0.2, z: 0.435 }), '#ff6f91'),
    tone(worm([[-0.45, 0.2, 0], [-0.62, 0.16, 0.22], [-0.3, 0.12, 0.42], [0.1, 0.12, 0.44]], [0.085, 0.085, 0.08, 0.06], 16, 10), color, { part: 'tail' }),
    // stripes just above the fur
    ...[-0.3, -0.12, 0.06].map((x) => {
      const k = Math.sqrt(1 - (x / 0.525) ** 2);
      return tone(place(ring(1, 0.09, 20, 5, 1.5), { x, y: 0.27, z: 0, ry: Math.PI / 2, sx: 0.335 * k, sy: 0.285 * k, sz: 0.5 }), '#d9702a', { part: 'catstripe' });
    }),
    ...[-0.3, -0.12, 0.06].map((x) => {
      const k = Math.sqrt(1 - (x / 0.525) ** 2);
      return tone(place(ring(1, 0.09, 20, 5, 1.2), { x, y: 0.27, z: 0, ry: -Math.PI / 2, sx: 0.335 * k, sy: 0.285 * k, sz: 0.5 }), '#d9702a', { part: 'catstripe' });
    }),
  ];
}

// ---------------------------------------------------------------- bathroom

export function tub(w: number, h: number, d: number, color: string): G[] {
  const n = 40;
  const prof = (k: number, y: number): G => {
    const pts: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const c = C(a);
      const s = S(a);
      pts.push([Math.sign(c) * Math.abs(c) ** 0.55 * (w / 2) * k, Math.sign(s) * Math.abs(s) ** 0.75 * (d / 2) * k]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([x, z]) => [x, y, z]), 3));
    return g;
  };
  const rings = [prof(0.8, h * 0.16), prof(0.93, h * 0.45), prof(0.98, h * 0.8), prof(1.0, h)];
  const pos: number[] = [];
  const idx: number[] = [];
  rings.forEach((r) => pos.push(...(r.attributes.position!.array as unknown as number[])));
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) {
    const a = k * n + i;
    const b = k * n + ((i + 1) % n);
    idx.push(a, a + n, b, b, a + n, b + n);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const edge: P3[] = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    edge.push([Math.sign(C(a)) * Math.abs(C(a)) ** 0.55 * (w / 2), h, Math.sign(S(a)) * Math.abs(S(a)) ** 0.75 * (d / 2)]);
  }
  return [
    tone(g, color, { shine: 0.4, part: 'tub' }),
    tone(worm(edge, [0.1], 80, 10, true), '#ffffff', { shine: 0.5, part: 'rim' }),
    ...[-1, 1].map((s) => tone(place(ball(0.2, 3), { x: s * w * 0.34, y: 0.13, z: d * 0.3, sx: 1.2 }), '#ffd23e', { shine: 0.9 })),
  ];
}

export const duck = (): G[] => [
  tone(place(ball(0.24, 3), { y: 0.14, sx: 1.25, sy: 0.82 }), '#ffd23e', { shine: 0.6, part: 'duck' }),
  tone(place(cone(0.12, 0.24, 12), { x: -0.3, y: 0.24, rz: 0.95 }), '#ffd23e', { part: 'duck' }),
  tone(place(ball(0.16, 3), { x: 0.16, y: 0.4 }), '#ffd23e', { shine: 0.6, part: 'duckh' }),
  tone(place(ball(0.075, 2), { x: 0.32, y: 0.37, sx: 1.3, sy: 0.5 }), '#ff7a2b'),
  ...pair((s) => tone(place(ball(0.026, 2), { x: 0.24, y: 0.45, z: s * 0.115 }), DARK)),
  ...pair((s) => tone(place(ball(0.13, 2), { x: -0.03, y: 0.17, z: s * 0.2, sx: 1.2, sy: 0.7, sz: 0.4 }), '#ffb92e')),
];

export function bottle(h: number, color: string, cap = '#ffffff', kind = 0): G[] {
  return kind === 0
    ? [tone(place(rbox(0.26, h, 0.17, 0.06), { y: h / 2 }), color, { shine: 0.45, part: 'bottle' }), tone(place(tube(0.06, 0.07, 0.12, 12), { y: h + 0.05 }), cap), tone(place(cube(0.18, h * 0.32, 0.01), { y: h * 0.45, z: 0.088 }), '#fffdf2')]
    : [tone(place(lathe([[0, 0], [0.13, 0], [0.15, 0.05], [0.14, h * 0.6], [0.05, h * 0.82], [0.05, h], [0, h]], 20), {}), color, { shine: 0.55, part: 'bottle' }), tone(place(ball(0.065, 2), { y: h + 0.04 }), cap)];
}

export const candle = (h = 0.3): G[] => [tone(place(tube(0.13, 0.13, h, 18), { y: h / 2 }), '#ffb3c7', { part: 'wax' }), tone(rod([0, h, 0], [0, h + 0.07, 0], 0.008, 0.008, 4), DARK), tone(place(ball(0.055, 2), { y: h + 0.14, sy: 1.9 }), '#ffd23e', { glow: 1 }), tone(place(ball(0.028, 2), { y: h + 0.11, sy: 1.7 }), '#fffbe0', { glow: 1 })];

export function basin(w: number): G[] {
  return [
    tone(place(lathe([[0.16, 0], [0.13, 0.5], [0.2, 1.0]], 20), {}), '#ffffff', { shine: 0.3, part: 'leg' }),
    tone(place(new THREE.SphereGeometry(1, 30, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2) as G, { y: 1.42, sx: w / 2, sy: 0.46, sz: 0.55 }), '#ffffff', { shine: 0.4, part: 'bowl' }),
    tone(place(ring(1, 0.07, 40, 10), { y: 1.42, rx: Math.PI / 2, sx: w / 2, sy: 0.55, sz: 1 }), '#ffffff', { shine: 0.4, part: 'edge' }),
    tone(place(disc(1, 34), { y: 1.36, rx: -Math.PI / 2, sx: w / 2 - 0.04, sy: 0.5 }), '#a8e6ff'),
  ];
}

export const mirror = (w: number, h: number, frame = '#ffd23e'): G[] => [
  tone(place(tube(1, 1, 0.09, 44), { rx: Math.PI / 2, z: 0.05, sx: w / 2 + 0.1, sy: h / 2 + 0.1 }), frame, { shine: 0.4, part: 'frame' }),
  tone(place(disc(1, 44), { z: 0.098, sx: w / 2, sy: h / 2 }), '#9fd8f5', { glow: 0.35 }),
  ...[0, 1].map((i) => tone(place(cut([[-0.09 + i * 0.26, -0.42], [0.02 + i * 0.22, -0.42], [0.3 + i * 0.16, 0.42], [0.19 + i * 0.2, 0.42]].map(([x, y]) => [x! * w * 0.72 - w * 0.12, y! * h * 0.72] as [number, number])), { z: 0.101 }), '#d9f4ff', { glow: 0.5 })),
];

export function towel(w: number, h: number, color: string, two: string): G[] {
  const n = 7;
  return Array.from({ length: n }, (_, i) => tone(place(rbox(w, h / n + 0.005, 0.1, 0.015), { y: -((i + 0.5) * h) / n, z: 0.08 + 0.012 * S(i * 1.6) }), i === n - 2 || i === n - 4 ? two : color, { part: i === n - 2 || i === n - 4 ? 'tw2' : 'tw' }));
}

/** Foam: a heap of bubbles along a line. */
export function foam(w: number, d: number, n: number, r = 0.2, seed = 1): G[] {
  return Array.from({ length: n }, (_, i) => {
    const u = ((i * 0.618 + seed * 0.13) % 1) - 0.5;
    const v = ((i * 0.382 + seed * 0.37) % 1) - 0.5;
    const s = r * (0.6 + 0.6 * ((i * 0.77 + seed) % 1));
    return tone(place(ball(s, 2), { x: u * w, y: s * 0.35 + 0.1 * S(i * 3.1), z: v * d }), i % 5 === 0 ? '#d8f3ff' : '#ffffff', { shine: i % 3 === 0 ? 0.7 : 0, part: 'foam' });
  });
}

// ---------------------------------------------------------------- bedroom

export function bed(w: number, d: number, h: number, wood: string, sheet: string): G[] {
  return [
    tone(place(rbox(w, 0.42, d, 0.08), { y: h - 0.42 }), wood, { part: 'frame' }),
    tone(place(rbox(w * 0.98, 0.45, d * 0.97, 0.16, 4), { y: h - 0.08 }), sheet, { part: 'mattress' }),
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => tone(place(tube(0.09, 0.07, h - 0.5, 10), { x: x * (w / 2 - 0.12), y: (h - 0.5) / 2, z: z * (d / 2 - 0.12) }), wood))),
  ];
}

export const alarmClock = (): G[] => [
  tone(place(tube(0.27, 0.27, 0.18, 26), { y: 0.34, rx: Math.PI / 2 }), '#ff4d4d', { shine: 0.5, part: 'ac' }),
  tone(place(disc(0.22, 24), { y: 0.34, z: 0.092 }), '#fffbe8', { glow: 0.3 }),
  tone(place(cube(0.02, 0.13, 0.01), { y: 0.39, z: 0.1 }), DARK),
  tone(place(cube(0.02, 0.1, 0.01), { x: 0.035, y: 0.32, z: 0.1, rz: -1.1 }), DARK),
  ...pair((s) => tone(place(new THREE.SphereGeometry(0.12, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2) as G, { x: s * 0.17, y: 0.58, rz: -s * 0.55 }), '#ffd23e', { shine: 0.8 })),
  tone(rod([-0.05, 0.62, 0], [0.05, 0.72, 0], 0.014, 0.014, 5), DARK),
  ...pair((s) => tone(rod([s * 0.14, 0.12, 0], [s * 0.2, 0, 0.03], 0.024, 0.02, 7), '#ffd23e')),
];

export const waterGlass = (): G[] => [tone(place(tube(0.12, 0.1, 0.32, 18, true), { y: 0.16 }), '#cfeeff', { shine: 0.9, part: 'glass' }), tone(place(tube(0.108, 0.095, 0.19, 18), { y: 0.1 }), '#7cc8ff', { part: 'water' })];

export function wardrobe(w: number, h: number, d: number, color: string): G[] {
  return [
    tone(place(cube(w, h, d), { y: h / 2 + 0.1 }), color, { part: 'wardrobe' }),
    tone(place(plank(w + 0.22, 0.16, d + 0.16, 0.05), { y: h + 0.16 }), color),
    ...pair((s) => tone(place(rbox(w * 0.45, h * 0.86, 0.05, 0.02), { x: (s * w) / 4, y: h * 0.52, z: d / 2 + 0.01 }), color)),
    ...pair((s) => tone(place(rbox(w * 0.32, h * 0.33, 0.03, 0.015), { x: (s * w) / 4, y: h * 0.71, z: d / 2 + 0.04 }), color)),
    ...pair((s) => tone(place(rbox(w * 0.32, h * 0.33, 0.03, 0.015), { x: (s * w) / 4, y: h * 0.33, z: d / 2 + 0.04 }), color)),
    ...pair((s) => tone(place(ball(0.055, 2), { x: s * 0.09, y: h * 0.5, z: d / 2 + 0.08 }), '#ffd23e', { shine: 0.8 })),
  ];
}

export function teddy(color = '#c98a4a'): G[] {
  return [
    tone(place(ball(0.3, 3), { y: 0.32, sy: 1.08 }), color, { part: 'teddy' }),
    tone(place(ball(0.17, 2), { y: 0.32, z: 0.2, sz: 0.5 }), '#f0cf9a'),
    tone(place(ball(0.235, 3), { y: 0.77 }), color, { part: 'teddyh' }),
    ...pair((s) => tone(place(ball(0.09, 2), { x: s * 0.18, y: 0.94, sz: 0.6 }), color, { part: 'teddyh' })),
    tone(place(ball(0.1, 2), { y: 0.71, z: 0.18, sz: 0.7 }), '#f0cf9a'),
    tone(place(ball(0.035, 2), { y: 0.74, z: 0.255 }), DARK),
    ...pair((s) => tone(place(ball(0.027, 2), { x: s * 0.09, y: 0.82, z: 0.2 }), DARK)),
    ...pair((s) => tone(place(pill(0.09, 0.34), { x: s * 0.31, y: 0.44, z: 0.06, rz: s * 0.7 }), color)),
    ...pair((s) => tone(place(pill(0.11, 0.36), { x: s * 0.2, y: 0.11, z: 0.2, rx: Math.PI / 2 - 0.2 }), color)),
    ...pair((s) => tone(place(disc(0.075, 14), { x: s * 0.2, y: 0.14, z: 0.385 }), '#f0cf9a')),
  ];
}

export const slippers = (color = '#4f7de0'): G[] => [-0.22, 0.24].flatMap((x, i) => at([tone(place(pill(0.17, 0.72, 14), { rx: Math.PI / 2, sy: 1, sz: 0.3, y: 0.05 }), '#e9c39a'), tone(place(ball(0.2, 3), { y: 0.1, z: 0.14, sx: 0.92, sy: 0.72, sz: 1.15 }), color, { part: `slip${i}` }), tone(place(ball(0.065, 2), { y: 0.25, z: 0.2 }), '#ffffff')], { x, ry: i ? 0.25 : -0.12, z: i ? 0.12 : 0 }));

// ---------------------------------------------------------------- outside

export function tree(h: number, r: number, color = '#7a4a34', lean = 0): G[] {
  const top: P3 = [lean, h, 0];
  return [
    tone(worm([[0, -0.15, 0], [lean * 0.15, h * 0.35, 0], [lean * 0.55, h * 0.7, 0], top], [r * 1.35, r, r * 0.9, r * 0.8], 22, 14), color, { part: 'trunk' }),
    ...[0, 1, 2, 3].map((i) => tone(worm([[C(i * 1.7) * r * 0.6, 0.35, S(i * 1.7) * r * 0.6], [C(i * 1.7) * r * 1.4, 0.06, S(i * 1.7) * r * 1.4], [C(i * 1.7) * r * 2.1, -0.06, S(i * 1.7) * r * 2.1]], [r * 0.42, r * 0.3, r * 0.1], 8, 8), color, { part: 'trunk' })),
    ...[0.3, 0.52, 0.74].map((k, i) => tone(place(ring(r * 0.2, 0.02, 14, 5), { x: lean * k * k + r * 0.25 * (i % 2 ? -1 : 1), y: h * k, z: r * 0.93, sy: 1.5 }), '#4a2a22')),
  ];
}

export const crown = (r: number, color: string, seed: number, part = `crown${seed}`): G[] => [0, 1, 2, 3, 4].map((i) => tone(place(lump(r * (i ? 0.62 : 0.86), 3, 0.09, seed + i), { x: i ? C(i * 1.57 + seed) * r * 0.66 : 0, y: i ? S(i * 1.57 + seed) * r * 0.42 : 0, z: i ? 0.12 * i : 0, sz: 0.7 }), color, { part }));

export function fence(w: number, h: number, color: string): G[] {
  const n = Math.max(2, Math.round(w / 0.42));
  const out: G[] = [0.3, 0.72].map((k) => tone(place(plank(w, 0.1, 0.05), { y: h * k, z: -0.02 }), color));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * (w / n);
    const b = 0.13;
    const hh = h * (0.96 + 0.05 * S(i * 2.7));
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-b, 0], [b, 0], [b, hh - 0.13], [0, hh], [-b, hh - 0.13]].map(([a, c]) => new THREE.Vector2(a, c))), { depth: 0.06, bevelEnabled: false });
    out.push(tone(place(g, { x, z: 0.02, rz: 0.02 * S(i * 5) }), color));
  }
  return out;
}

export function gnome(): G[] {
  return [
    tone(place(lathe([[0, 0], [0.24, 0], [0.27, 0.16], [0.2, 0.42], [0, 0.46]], 20), {}), '#4f7de0', { part: 'coat' }),
    tone(place(ring(0.245, 0.03, 20, 6), { y: 0.2, rx: Math.PI / 2 }), DARK),
    tone(place(ball(0.17, 3), { y: 0.52 }), '#f6b88c', { part: 'face' }),
    tone(place(ball(0.17, 3), { y: 0.4, z: 0.08, sy: 1.15, sz: 0.8 }), '#ffffff', { part: 'beard' }),
    tone(place(cone(0.19, 0.5, 18), { y: 0.84, rz: 0.08 }), '#ff4d4d', { part: 'hat' }),
    tone(place(ball(0.05, 2), { y: 0.53, z: 0.17 }), '#f59c78', { shine: 0.4 }),
    ...pair((s) => tone(place(ball(0.02, 1), { x: s * 0.07, y: 0.59, z: 0.155 }), DARK)),
    ...pair((s) => tone(place(ball(0.09, 2), { x: s * 0.12, y: 0.02, z: 0.14, sz: 1.4, sy: 0.7 }), '#7a4a2c')),
  ];
}

export const wateringCan = (color = '#2fb5b0'): G[] => [
  tone(place(tube(0.24, 0.28, 0.46, 22), { y: 0.23 }), color, { shine: 0.4, part: 'can' }),
  tone(rod([0.22, 0.12, 0], [0.62, 0.52, 0], 0.05, 0.035, 9), color, { part: 'can' }),
  tone(place(tube(0.1, 0.035, 0.1, 14), { x: 0.65, y: 0.56, rz: -0.8 }), color, { part: 'rose' }),
  tone(place(ring(0.2, 0.03, 20, 8, Math.PI), { x: -0.12, y: 0.42, rz: 0.5 }), color, { part: 'can' }),
];

export function grass(w: number, d: number, n: number, color: string, h = 0.3, seed = 1): G[] {
  const out: G[] = [];
  for (let i = 0; i < n; i++) {
    const x = (((i * 0.618 + seed * 0.21) % 1) - 0.5) * w;
    const z = ((i * 0.382 + seed * 0.57) % 1) * d;
    const s = h * (0.6 + 0.8 * ((i * 0.77 + seed) % 1));
    out.push(tone(place(cut([[-0.09, 0], [0.09, 0], [0.13, s * 0.75], [0.05, s * 0.4], [0, s], [-0.05, s * 0.45], [-0.14, s * 0.8]]), { x, z, ry: 0.4 * S(i * 3) }), color, { part: `grass${i % 7}` }));
  }
  return out;
}

export const daisy = (color: string, h = 0.4): G[] => [
  tone(worm([[0, 0, 0], [0.03, h * 0.6, 0], [0, h, 0.02]], [0.014], 6, 5), '#4fae55'),
  ...[0, 1, 2, 3, 4, 5].map((i) => tone(place(ball(0.055, 2), { x: C(i * 1.047) * 0.075, y: h + S(i * 1.047) * 0.075, z: 0.04, sz: 0.5 }), color, { part: 'petal' })),
  tone(place(ball(0.045, 2), { y: h, z: 0.065 }), '#ffd23e'),
];

/** String of light bulbs between two points; returns the places of the bulbs. */
export function bulbs(a: P3, b: P3, sag: number, n: number): { wire: G[]; lights: { at: P3; color: string }[] } {
  const p = (t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  const colors = ['#ffd23e', '#ff6f91', '#6fe0ff', '#9dff7a', '#ff9a3c'];
  const wire = [tone(worm([0, 0.25, 0.5, 0.75, 1].map(p), [0.018], 26, 6), DARK, { part: 'wire' })];
  const lights: { at: P3; color: string }[] = [];
  for (let i = 0; i < n; i++) {
    const q = p((i + 0.5) / n);
    wire.push(tone(place(tube(0.045, 0.045, 0.1, 10), { x: q[0], y: q[1] - 0.06, z: q[2] }), DARK));
    lights.push({ at: [q[0], q[1] - 0.19, q[2]], color: colors[i % colors.length]! });
  }
  return { wire, lights };
}

export function guitar(): G[] {
  // stands on its bottom
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.splineThru([[0.32, 0.05], [0.42, 0.3], [0.3, 0.58], [0.31, 0.78], [0.2, 0.95], [0, 0.98], [-0.2, 0.95], [-0.31, 0.78], [-0.3, 0.58], [-0.42, 0.3], [-0.32, 0.05], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false, curveSegments: 6 });
  return [
    tone(place(g, { z: -0.1 }), '#e08a3c', { shine: 0.2, part: 'guitar' }),
    tone(place(disc(0.11, 20), { y: 0.6, z: 0.104 }), DARK),
    tone(place(cube(0.24, 0.04, 0.03), { y: 0.26, z: 0.112 }), DARK),
    tone(place(plank(0.1, 1.05, 0.06, 0.01), { y: 1.35, z: 0.1 }), '#5b3a2e'),
    tone(place(plank(0.17, 0.26, 0.05, 0.02), { y: 1.98, z: 0.09 }), '#5b3a2e'),
    ...[-0.024, 0, 0.024].map((x) => tone(rod([x, 0.26, 0.135], [x, 1.95, 0.135], 0.004, 0.004, 4), '#ffffff')),
    ...[1, -1].flatMap((q) => [0, 1, 2].map((i) => tone(place(ball(0.022, 1), { x: q * 0.105, y: 1.9 + i * 0.075, z: 0.09 }), '#ffd23e'))),
  ];
}

export function cuckooClock(): G[] {
  return [
    tone(place(rbox(0.8, 0.86, 0.34, 0.03), { y: -0.1, z: 0.17 }), '#8a4b2c', { part: 'cuckoo' }),
    ...pair((s) => tone(place(plank(0.74, 0.1, 0.5, 0.02), { x: s * 0.27, y: 0.46, z: 0.2, rz: -s * 0.72 }), '#d9653b')),
    tone(place(cut([[-0.42, 0], [0.42, 0], [0, 0.4]]), { y: 0.3, z: 0.342 }), '#8a4b2c', { part: 'cuckoo' }),
    tone(place(disc(0.25, 26), { y: -0.18, z: 0.345 }), '#fffbe8'),
    ...Array.from({ length: 12 }, (_, i) => tone(place(disc(0.018, 8), { x: S(i * 0.5236) * 0.2, y: -0.18 + C(i * 0.5236) * 0.2, z: 0.348 }), DARK)),
    tone(place(rbox(0.2, 0.22, 0.03, 0.02), { y: 0.33, z: 0.345 }), '#4a2a22'),
    tone(place(ball(0.075, 2), { y: 0.32, z: 0.39 }), '#ffd23e', { part: 'bird' }),
    tone(place(cone(0.03, 0.09, 8), { y: 0.32, z: 0.48, rx: Math.PI / 2 }), '#ff7a2b'),
    ...pair((s) => tone(rod([s * 0.16, -0.5, 0.16], [s * 0.16, -1.02 - s * 0.14, 0.16], 0.008, 0.008, 4), DARK)),
    ...pair((s) => tone(place(lump(0.08, 2, 0.08, 3), { x: s * 0.16, y: -1.1 - s * 0.14, z: 0.16, sy: 1.6 }), '#7a4a2c')),
  ];
}

/** Spruce, a stack of skirts. */
export const spruce = (h: number, r: number, color: string, glow = 0): G[] => [tone(place(tube(r * 0.13, r * 0.16, h * 0.2, 8), { y: h * 0.1 }), '#3b2630', { glow }), ...[0, 1, 2, 3].map((i) => tone(place(cone(r * (1 - i * 0.2), h * (0.42 - i * 0.03), 9), { y: h * (0.32 + i * 0.185) }), color, { glow, part: `sp${i}${color}` }))];

export function frog(color = '#6cc04a'): G[] {
  return [
    tone(place(ball(0.22, 3), { y: 0.17, sy: 0.82, sz: 1.05 }), color, { shine: 0.4, part: 'frog' }),
    tone(place(ball(0.17, 3), { y: 0.13, z: 0.1, sy: 0.7 }), '#e8f5b0', { part: 'frogb' }),
    ...pair((s) => tone(place(ball(0.075, 2), { x: s * 0.11, y: 0.35, z: 0.07 }), color, { part: 'frog' })),
    ...pair((s) => tone(place(ball(0.055, 2), { x: s * 0.115, y: 0.365, z: 0.105 }), '#ffffff', { glow: 0.5 })),
    ...pair((s) => tone(place(ball(0.026, 1), { x: s * 0.12, y: 0.368, z: 0.152 }), DARK)),
    tone(worm([[-0.12, 0.225, 0.19], [0, 0.185, 0.235], [0.12, 0.225, 0.19]], [0.012], 10, 5), DARK),
    ...pair((s) => tone(place(ball(0.12, 2), { x: s * 0.21, y: 0.09, z: -0.02, sz: 1.35, sy: 0.75 }), color, { part: `leg${s}` })),
    ...pair((s) => tone(place(ball(0.055, 2), { x: s * 0.13, y: 0.02, z: 0.2, sx: 1.3, sy: 0.5 }), color, { part: `toe${s}` })),
  ];
}

export function backpack(): G[] {
  return [
    tone(place(cushion(0.95, 1.15, 0.6, 0.25), { y: 0.58 }), '#d9653b', { part: 'pack' }),
    tone(place(cushion(0.98, 0.42, 0.66, 0.3), { y: 1.05, z: 0.02 }), '#b04a2a', { part: 'lid' }),
    tone(place(cushion(0.6, 0.45, 0.3, 0.3), { y: 0.4, z: 0.34 }), '#b04a2a', { part: 'pocket' }),
    ...pair((s) => tone(place(plank(0.07, 0.42, 0.03, 0.01), { x: s * 0.2, y: 0.8, z: 0.36 }), '#ffd23e')),
    tone(place(tube(0.17, 0.17, 1.15, 18), { y: 1.32, rz: Math.PI / 2 }), '#4f7de0', { part: 'mat' }),
    ...pair((s) => tone(place(disc(0.1, 16), { x: s * 0.576, y: 1.32, ry: (s * Math.PI) / 2 }), '#a5c0ff')),
  ];
}
