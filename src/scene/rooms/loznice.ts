/** Bedroom: pitch dark. The reader holds a torch; mosquitoes are only a pair of eyes until it finds them. */
import * as THREE from 'three';
import { ball, box as cube, place, rbox } from '../../kit/game/three/paint';
import type { Size } from '../../game/place';
import { Dad, foot, hand, limb } from '../dad';
import { cushion, type G } from '../forms';
import { tone } from '../ink';
import * as P from '../props';
import { at, box, orb, Scenery, type RoomSet } from '../scenery';

export function loznice(size: Size): RoomSet {
  const s = new Scenery(size);
  const { w, left, right, top, tall } = size;
  s.mesh(tone(place(cube(w + 8, top + 8, 0.2), { y: top / 2, z: -0.1 }), '#6a78e0'), {
    coat: `{ if (vAt.y < 1.3) { diffuseColor.rgb = vec3(0.92, 0.88, 1.0); ${P.PATTERN.panels(0.6, [0.5, 0.45, 0.8])} } else {
      vec2 c = vAt.xy / 0.95; c.x += 0.5 * mod(floor(c.y), 2.0); vec2 q = (fract(c) - 0.5) * 0.95; float a = atan(q.y, q.x) + 0.3 * mod(floor(c.x), 2.0); float l = length(q); float star = 0.115 * (0.68 + 0.32 * cos(a * 5.0)); float ww = fwidth(l);
      if (mod(floor(c.x) + floor(c.y), 3.0) < 1.0) { float m = max(1.0 - smoothstep(0.14 - ww, 0.14 + ww, l), 0.0) - (1.0 - smoothstep(0.12 - ww, 0.12 + ww, length(q - vec2(0.065, 0.03)))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.86, 0.45), clamp(m, 0.0, 1.0)); }
      else diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.86, 0.45), 1.0 - smoothstep(star - ww, star + ww, l)); } }`,
    coatDefs: P.LINES,
  }, s.root, false);
  s.back(tone(place(cube(w + 8, 0.1, 0.12), { y: 1.3, z: 0.05 }), '#ffffff'));
  s.mesh(tone(place(cube(w + 8, 0.2, 14), { y: -0.1, z: 6.9 }), '#c98a5a'), { coat: P.PATTERN.boards(0.62, [0.4, 0.2, 0.18]), coatDefs: P.LINES }, s.root, false);

  // bed: he lies on his side, his face to us
  const bw = tall ? Math.min(4.85, w - 0.25) : 6.4;
  const bx = tall ? 0 : 0.35;
  const bz = 1.75;
  const bh = 1.62;
  const bd = 2.1;
  s.put(at(P.rug(bw * 0.8, 1.7, '#a87cd0', '#ffffff', '#ff9eb8'), { x: bx, z: 3.15 }));
  s.put(at(P.bed(bw, bd, bh, '#a8623a', '#ffffff'), { x: bx, z: bz }));
  s.solid('postel', 'soft', [box(bx, bh / 2 + 0.05, bz, bw, bh + 0.1, bd)]);
  const bl = bx - bw / 2;
  // carved headboard
  const board: [number, number][] = [[-1.05, 0], [1.05, 0], [1.05, 1.5]];
  for (let i = 1; i < 12; i++) board.push([1.05 - (i / 12) * 2.1, 1.5 + 0.55 * Math.sin((i / 12) * Math.PI)]);
  board.push([-1.05, 1.5]);
  s.put(at([tone(place(new THREE.ExtrudeGeometry(new THREE.Shape(board.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.18, bevelEnabled: false }) as G, {}), '#a8623a', { part: 'head' })], { x: bl - 0.02, y: 0.75, z: bz, ry: Math.PI / 2 }));
  s.solid('celo', 'wood', [box(bl + 0.05, 1.85, bz, 0.24, 2.2, 2.0)]);
  s.put(tone(place(cushion(1.85, 0.72, 1.7, 0.4), { x: bl + 1.12, y: bh + 0.35, z: bz + 0.05, rz: 0.12 }), '#ffffff', { part: 'pillow' }));

  const hx = bl + 1.32;
  const dad = new Dad('nightcapL');
  const head = s.group([hx, bh + 0.92, bz + 0.45]);
  head.add(dad.head);
  dad.head.scale.setScalar(1.1);
  dad.head.rotation.set(-0.06, 0.16, 1.16);

  // quilt over the belly
  const L = bw - 2.55;
  const x0 = bl + 1.95;
  const quilt = s.mesh(tone(blanket(L, bd, 1.12), '#ff7a6b', { part: 'quilt' }), {
    coat: `{ vec2 id = floor(vAt.xz / 0.62 + vec2(0.0, 0.5)); float h = fract(sin(dot(id, vec2(12.7, 78.2))) * 437.58); vec3 c = h < 0.25 ? vec3(1.0, 0.45, 0.4) : h < 0.5 ? vec3(1.0, 0.82, 0.32) : h < 0.75 ? vec3(0.3, 0.72, 0.68) : vec3(0.98, 0.95, 0.86); if (h > 0.6 && h < 0.9) { vec2 q = fract(vAt.xz / 0.155) - 0.5; c = mix(c, vec3(1.0), disc2(q, 0.2)); } vec2 e = abs(fract(vAt.xz / 0.62 + vec2(0.0, 0.5)) - 0.5); float edge = max(e.x, e.y); float st = step(0.44, edge) * step(edge, 0.465) * step(0.5, fract((vAt.x + vAt.z) * 9.0)); c = mix(c, vec3(0.35, 0.2, 0.4), st); c *= 1.0 - 0.35 * step(0.488, edge); diffuseColor.rgb = c; }`,
    coatDefs: P.LINES,
  });
  quilt.position.set(x0, bh + 0.08, bz);
  s.mesh(tone(place(rbox(L + 0.1, 1.02, 0.09, 0.03), { x: x0 + L / 2, y: bh - 0.42, z: bz + bd / 2 + 0.06 }), '#ff7a6b', { part: 'drape' }), {
    coat: `{ vec2 p = vAt.xy - vec2(${x0.toFixed(3)}, ${bh.toFixed(3)}); vec2 id = floor(p / 0.62 + vec2(0.0, 0.0)) + 7.0; float h = fract(sin(dot(id, vec2(12.7, 78.2))) * 437.58); vec3 c = h < 0.25 ? vec3(1.0, 0.45, 0.4) : h < 0.5 ? vec3(1.0, 0.82, 0.32) : h < 0.75 ? vec3(0.3, 0.72, 0.68) : vec3(0.98, 0.95, 0.86); vec2 e = abs(fract(p / 0.62) - 0.5); float edge = max(e.x, e.y); c *= 1.0 - 0.35 * step(0.488, edge); diffuseColor.rgb = c; }`,
  });
  // turned-down edge of the sheet
  s.put(tone(place(cushion(0.42, 0.22, bd + 0.1, 0.4), { x: x0 + 0.02, y: bh + 0.55, z: bz, rz: 0.9 }), '#ffffff', { part: 'sheet' }));
  s.mesh([...limb([[x0 - 0.42, bh + 0.75, bz + 0.62], [x0 + 0.1, bh + 1.0, bz + 0.78], [x0 + 0.72, bh + 1.12, bz + 0.62]], 0.24, 0.17, ['#ffffff', '#4f7de0'], 6, 'ba'), ...at(hand('bh', 0.7), { x: x0 + 0.72, y: bh + 1.12, z: bz + 0.62, rz: -0.12, ry: -0.1 })]);
  const fx = x0 + L + 0.02;
  const feet = [0, 1].map((i) => {
    const g = s.group([fx, bh + 0.24, bz + (i ? 0.52 : -0.1)]);
    g.rotation.set(-1.35, i ? -0.75 : -0.95, 0);
    s.mesh(foot(`lf${i}`, i ? 1 : -1), {}, g);
    return g;
  });
  s.solid('tata', 'skin', [orb(hx, bh + 0.92, bz + 0.45, 0.62), box(x0 + L * 0.36, bh + 0.5, bz, L * 0.62, 1.05, 1.5), box(x0 + L * 0.82, bh + 0.25, bz, L * 0.36, 0.5, 1.4), box(fx + 0.12, bh + 0.4, bz + 0.25, 0.42, 0.72, 1.0)]);
  s.spot('nos', 'nos', [hx + 0.02, bh + 0.94, bz + 1.2], [0, 0.25, 1]);
  s.spot('ucho', 'ucho', [hx + 0.24, bh + 1.5, bz + 0.45], [0.25, 0.95, 0.2]);
  s.spot('ruka', 'ruka', [x0 + 0.9, bh + 1.27, bz + 0.62], [0, 0.95, 0.3]);
  s.spot('palec', 'palec u nohy', [fx + 0.16, bh + 0.78, bz + 0.66], [0.3, 0.7, 0.6]);

  // bedside table with the alarm clock, the worst thing in the house
  if (!tall) {
    const nx = left + 0.92;
    s.solid('nocni', 'wood', [box(nx, 0.8, 1.0, 1.25, 1.6, 1.0)], at(P.counter(1.2, 1.55, 0.95, '#e0a25a', '#a8623a', 1), { x: nx, z: 1.0 }));
    s.loose('budik', 'metal', [nx - 0.16, 1.62, 1.05], [box(0, 0.36, 0, 0.6, 0.76, 0.3)], P.alarmClock(), { how: 'ring', noise: 34, word: 'CRRRRR!' });
    s.loose('sklenicka', 'glass', [nx + 0.4, 1.62, 1.12], [box(0, 0.17, 0, 0.28, 0.36, 0.26)], P.waterGlass(), { how: 'fall', noise: 18, word: 'CINK!' });
  } else {
    s.solid('police', 'wood', [box(right - 1.1, 4.35, 0.22, 1.9, 0.12, 0.46)], at(P.shelf(1.9, '#e0a25a'), { x: right - 1.1, y: 4.35 }));
    s.loose('budik', 'metal', [right - 1.55, 4.4, 0.24], [box(0, 0.36, 0, 0.6, 0.76, 0.3)], P.alarmClock(), { how: 'ring', noise: 34, word: 'CRRRRR!' });
    s.loose('sklenicka', 'glass', [right - 0.75, 4.4, 0.24], [box(0, 0.17, 0, 0.28, 0.36, 0.26)], P.waterGlass(), { how: 'fall', noise: 18, word: 'CINK!' });
  }

  // window and the moon that prints itself on the floor
  const wx = tall ? left + 1.4 : left + 6.55;
  const wy = tall ? 6.35 : 3.92;
  const ww = tall ? 1.9 : 2.0;
  const wh = tall ? 2.3 : 1.7;
  const train = { value: 0 };
  s.back(at(P.nightWindow(ww, wh, { frame: '#ffffff', moon: [-0.32, 0.36, 0.3], sky: '#141452', sky2: '#4658d0' }), { x: wx, y: wy }));
  // the night express runs across the window now and then
  const express = s.mesh(tone(place(cube(ww, 0.34, 0.01), { x: wx, y: wy - wh * 0.27, z: 0.04 }), '#1a1440', { glow: 1, part: 'sky' }), {
    flat: true,
    uniforms: { uTrain: train },
    coatDefs: 'uniform float uTrain;',
    coat: `{ float x = vAt.x - uTrain; if (x > 0.0 || x < -9.0) discard; vec2 q = vec2(fract(x * 1.9) - 0.5, vAt.y - ${(wy - wh * 0.27).toFixed(3)}); vec3 c = vec3(0.75, 0.2, 0.25); if (abs(q.x) < 0.3 && abs(q.y - 0.03) < 0.075) c = vec3(1.0, 0.92, 0.55); if (q.y < -0.12) c = vec3(0.1, 0.08, 0.2); diffuseColor.rgb = c; }`,
  }, s.root, false);
  s.solid('okno', 'glass', [box(wx, wy, 0.08, ww, wh, 0.12)]);
  s.back(at(P.rail(ww + 0.8, '#ffd23e', 0.34), { x: wx, y: wy + wh / 2 + 0.28 }), at(P.curtain(ww * 0.6, wh + 0.6, -1, '#a87cd0', '#ffd23e'), { x: wx - ww * 0.45, y: wy, z: 0.08 }), at(P.curtain(ww * 0.6, wh + 0.6, 1, '#a87cd0', '#ffd23e'), { x: wx + ww * 0.45, y: wy, z: 0.08 }));
  s.door([wx, wy, -0.5]);

  // cuckoo clock and a picture
  const kx = tall ? right - 1.1 : left + 4.55;
  const ky = tall ? 7.6 : 4.35;
  s.loose('kukacky', 'wood', [kx, ky, 0.02], [box(0, 0, 0.18, 0.9, 1.0, 0.4)], P.cuckooClock(), { how: 'ring', noise: 24, word: 'KUKU!' });
  const ox = tall ? left + 1.2 : left + 2.35;
  const oy = tall ? 4.72 : 4.75;
  s.loose('obraz', 'glass', [ox, oy, 0], [box(0, -0.62, 0.06, 1.25, 1.0, 0.14)], P.picture(1.2, 0.95, '#ffd23e', 'hills'), { how: 'fall', noise: 22, word: 'KŘÁP!' });

  // wardrobe and somebody with shining eyes on top of it
  const catAt = tall ? ([right - 1.2, 8.95, 0.3] as const) : ([right - 0.95, 4.28, 0.6] as const);
  if (!tall) s.solid('skrin', 'wood', [box(right - 0.9, 2.05, 0.55, 2.1, 4.3, 1.1)], at(P.wardrobe(1.95, 3.95, 1.0, '#e0a25a'), { x: right - 0.9, z: 0.52 }));
  else s.solid('police2', 'wood', [box(right - 1.2, 8.88, 0.22, 2.0, 0.12, 0.5)], at(P.shelf(2.0, '#e0a25a'), { x: right - 1.2, y: 8.88 }));
  const cat = s.group([...catAt]);
  cat.scale.setScalar(tall ? 0.8 : 0.72);
  s.mesh(P.cat('#3b2a4a'), {}, cat);
  const eyes = s.mesh([-1, 1].map((k) => tone(place(ball(0.052, 2), { x: 0.42 + k * 0.085, y: 0.3, z: 0.4, sz: 0.4 }), '#d9ff5c', { glow: 1 })), {}, cat, false);
  if (!tall) {
    s.put(at(P.teddy(), { x: bx + bw / 2 - 0.55, y: 0.02, z: 3.35, s: 1.05, ry: -0.35 }));
    s.solid('medved', 'soft', [orb(bx + bw / 2 - 0.55, 0.55, 3.35, 0.5)]);
    s.put(at(P.slippers(), { x: bx - 1.5, z: 3.0, s: 1.05 }));
  } else {
    s.put(at(P.teddy(), { x: right - 0.72, y: 0.02, z: 3.0, s: 0.95, ry: -0.35 }), at(P.slippers(), { x: left + 1.3, z: 3.3 }));
    s.solid('medved', 'soft', [orb(right - 0.72, 0.5, 3.0, 0.45)]);
  }

  s.tick((dt, t, mood) => {
    const b = mood.breath;
    quilt.scale.y = 1 + 0.11 * b;
    head.position.y = bh + 0.92 + 0.03 * b;
    head.rotation.z = -0.03 * b + mood.snore * Math.sin(t * 41) * 0.006;
    feet.forEach((f, i) => (f.rotation.z = Math.sin(t * 0.8 + i * 2.2) * 0.05 + (Math.sin(t * 0.31 + i) > 0.97 ? Math.sin(t * 20) * 0.08 : 0)));
    const blink = Math.sin(t * 0.9) > 0.97 || Math.sin(t * 0.37) > 0.6;
    eyes.scale.y = blink ? 0.08 : 1;
    eyes.position.y = blink ? 0.28 : 0;
    train.value = mood.rush > 0 ? train.value + dt * 3.4 : wx - ww;
    express.visible = mood.rush > 0;
    s.tremble(t, mood.rush * 0.6);
  });
  return s.done(
    'loznice',
    dad,
    {
      from: [1.6, 0.2, 11.5],
      to: [hx + 1, 2.6, 1],
      cone: tall ? 0.165 : 0.19,
      soft: 0.45,
      color: '#fff2c0',
      power: 1.25,
      sky: '#5a6aff',
      ground: '#2a1a6a',
      fill: 0.1,
      dark: '#3d47a8',
      rim: '#7fb0ff',
      rimK: 0.7,
      air: '#141452',
      torch: true,
      moon: { to: [-0.42, 0.62, -0.62], color: '#a8c8ff', win: [wx, wy, ww / 2, wh / 2], at: 0 },
    },
    [hx, bh + 1.4, bz + 0.5],
  );
}

/** Quilt over a body: belly, thighs, feet. Origin at the pillow end on the mattress. */
function blanket(l: number, d: number, h: number): G {
  const g = new THREE.PlaneGeometry(1, 1, 46, 30);
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5;
    const v = p.getY(i) * 2;
    const belly = Math.exp(-(((u - 0.3) / 0.23) ** 2));
    const legs = 0.5 * Math.exp(-(((u - 0.68) / 0.3) ** 2));
    const feet = 0.34 * Math.exp(-(((u - 0.97) / 0.09) ** 2));
    const body = Math.max(belly, legs, feet) * h * Math.cos((Math.abs(v) ** 1.5) * Math.PI * 0.5) ** 0.8;
    p.setXYZ(i, u * l, 0.06 + body + 0.02 * Math.sin(u * 31 + v * 4) * (1 - Math.abs(v)), (-v * d) / 2);
  }
  g.computeVertexNormals();
  g.deleteAttribute('uv');
  return g;
}
