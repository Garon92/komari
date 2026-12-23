/** Bathroom: dad fell asleep in the bath. Everything echoes from the tiles. */
import { PlaneGeometry } from 'three';
import { ball, box as cube, disc, place, tube } from '../../kit/game/three/paint';
import type { Size } from '../../game/place';
import { Dad, foot, hand, SKIN, torso } from '../dad';
import { rod, worm, type G } from '../forms';
import { glass } from '../glass';
import { tone } from '../ink';
import * as P from '../props';
import { at, box, orb, Scenery, type RoomSet } from '../scenery';

export function koupelna(size: Size): RoomSet {
  const s = new Scenery(size);
  const { w, left, right, top, tall } = size;
  const strip = tall ? 3.9 : 3.0;
  s.mesh(tone(place(cube(w + 8, top + 8, 0.2), { y: top / 2, z: -0.1 }), '#4fc4bd'), {
    coat: `{ float band = step(abs(vAt.y - ${strip.toFixed(2)}), 0.17); vec2 id = floor(vAt.xy / 0.58 + 0.5); float r = hash2(id); if (r > 0.93) diffuseColor.rgb = vec3(1.0, 0.62, 0.55); else if (r > 0.86) diffuseColor.rgb = vec3(0.97, 0.95, 0.82); ${P.PATTERN.tiles(0.58, 0.58, [0.85, 0.98, 0.95], 0.026)} diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.14, 0.32, 0.62), vec3(1.0, 0.85, 0.35), step(0.5, fract(vAt.x / 0.34))), band); }`,
    coatDefs: P.LINES,
  }, s.root, false);
  s.mesh(tone(place(cube(w + 8, 0.2, 14), { y: -0.1, z: 6.9 }), '#f4f0e0'), { coat: P.PATTERN.checker(0.7, [0.2, 0.4, 0.7]) }, s.root, false);

  // the bath
  const bw = tall ? Math.min(4.7, w - 0.4) : 5.5;
  const bx = tall ? 0 : 0.75;
  const bz = 1.95;
  const bh = 1.55;
  const bd = 2.0;
  s.put(at([tone(place(tube(1, 1, 0.02, 44), { sx: bw * 0.62, sz: 1.25, z: 0.35 }), '#ff9eb8')], { x: bx, y: 0.02, z: bz + 0.45 }));
  s.put(at(P.tub(bw, bh, bd, '#fff6ea'), { x: bx, z: bz }));
  s.put(tone(place(disc(1, 40), { x: bx, y: bh - 0.22, z: bz, rx: -Math.PI / 2, sx: bw * 0.485, sy: bd * 0.47 }), '#8fe0ff'));
  s.solid('vana', 'metal', [box(bx, bh / 2 + 0.05, bz, bw, bh + 0.05, bd)]);

  const hx = bx + bw / 2 - (tall ? 0.95 : 1.12);
  const dad = new Dad('towel');
  const head = s.group([hx, bh + 0.86, bz + 0.1]);
  head.add(dad.head);
  dad.head.scale.setScalar(1.12);
  dad.head.rotation.set(-0.12, -0.1, -0.42);
  const chest = s.mesh([place(torso(2.2, 1.7, 1.35), {})].map((g) => tone(g, SKIN, { part: 'chest' })));
  chest.position.set(hx - 0.62, bh - 0.06, bz);
  chest.rotation.z = 0.3;
  s.mesh([
    // one arm over the edge, a hand that touches the floor in dreams
    tone(worm([[hx - 0.75, bh + 0.35, bz + 0.45], [hx - 0.95, bh + 0.42, bz + 0.95], [hx - 1.0, bh - 0.05, bz + 1.24], [hx - 0.98, bh - 0.62, bz + 1.24]], [0.24, 0.21, 0.17, 0.13], 18, 12), SKIN, { part: 'arm' }),
    ...at(hand('dh', 0.5), { x: hx - 0.98, y: bh - 0.6, z: bz + 1.24, rz: -Math.PI / 2, ry: 0.5 }),
    // knees like two islands
    tone(place(ball(0.42, 3), { x: bx - 0.1, y: bh + 0.02, z: bz - 0.15, sy: 1.15 }), SKIN, { part: 'k1' }),
    tone(place(ball(0.42, 3), { x: bx - 0.55, y: bh - 0.02, z: bz + 0.28, sy: 1.1 }), SKIN, { part: 'k2' }),
  ]);
  const fx = bx - bw / 2 + 0.32;
  const feet = [0, 1].map((i) => {
    const g = s.group([fx + i * 0.5, bh + 0.02, bz + (i ? 0.38 : -0.2)]);
    g.rotation.set(-1.25, -0.5, 0);
    s.mesh(foot(`bf${i}`, i ? 1 : -1), {}, g);
    return g;
  });
  const foam = s.group([bx - 0.25, bh - 0.12, bz]);
  s.mesh([...P.foam(bw * 0.72, bd * 0.66, tall ? 30 : 40, 0.3, 1)], {}, foam);
  // it squeaks when hit; the waves rock the figure inside
  const duck = s.loose('kachna', 'soft', [bx - bw * 0.26, bh + 0.2, bz + 0.5], [orb(0, 0.3, 0, 0.4)], at(P.duck(), { s: 1.12, ry: 0.35 }), { how: 'wobble', noise: 6, word: 'KVÁÁK!' }).children[0]!;
  s.things.push({ id: 'pena', stuff: 'water', shapes: [box(bx - 0.4, bh + 0.02, bz, bw * 0.7, 0.34, bd * 0.8)] });
  s.solid('tata', 'skin', [orb(hx, bh + 0.86, bz + 0.1, 0.64), box(hx - 0.6, bh + 0.25, bz, 1.9, 0.9, 1.3), box(hx - 0.98, bh - 0.5, bz + 1.24, 0.34, 1.1, 0.34), orb(bx - 0.1, bh + 0.02, bz - 0.15, 0.46), orb(bx - 0.55, bh, bz + 0.28, 0.46), box(fx + 0.25, bh + 0.3, bz + 0.15, 0.8, 0.75, 0.7)]);
  s.spot('nos', 'nos', [hx - 0.04, bh + 0.92, bz + 0.86], [0, 0.3, 1]);
  s.spot('ucho', 'ucho', [hx - 0.55, bh + 1.05, bz + 0.2], [-0.8, 0.6, 0.3]);
  s.spot('koleno', 'koleno', [bx - 0.1, bh + 0.5, bz - 0.1], [0, 1, 0.3]);
  s.spot('palec', 'palec u nohy', [fx + 0.5, bh + 0.52, bz + 0.52], [-0.2, 0.8, 0.6]);

  // mirror and washbasin, or only the mirror when there is no room for more
  const mx = tall ? left + 1.25 : left + 1.35;
  const my = tall ? 6.0 : 3.75;
  if (!tall) {
    s.solid('umyvadlo', 'china', [box(mx, 1.2, 0.6, 1.7, 0.9, 1.1), box(mx, 0.5, 0.5, 0.4, 1.0, 0.4)], at(P.basin(1.7), { x: mx, z: 0.62 }));
    s.put(at(P.tap(), { x: mx, y: 1.45, z: 0.22, s: 0.9 }));
    s.loose('kartacky', 'glass', [mx + 0.62, 1.5, 0.5], [box(0, 0.25, 0, 0.3, 0.55, 0.3)], [...P.waterGlass(), tone(rod([0.02, 0.08, 0], [0.13, 0.62, 0], 0.02, 0.02, 7), '#ff5a5a'), tone(rod([-0.02, 0.08, 0], [-0.11, 0.6, 0.02], 0.02, 0.02, 7), '#4f7de0'), tone(place(cube(0.05, 0.14, 0.05), { x: 0.145, y: 0.6 }), '#ffffff'), tone(place(cube(0.05, 0.14, 0.05), { x: -0.12, y: 0.58, z: 0.02 }), '#ffffff')], { how: 'fall', noise: 18, word: 'CINK!' });
  }
  s.loose('zrcadlo', 'glass', [mx, my, 0], [box(0, 0, 0.06, 1.45, 1.75, 0.14)], P.mirror(1.35, 1.7), { how: 'wobble', noise: 9, word: 'KŘUP!' });

  // window above the bath
  const wx = tall ? right - 1.25 : left + 4.35;
  const wy = tall ? 8.1 : 4.05;
  const ww = tall ? 1.6 : 1.7;
  const wh = tall ? 1.5 : 1.15;
  s.back(at(P.nightWindow(ww, wh, { frame: '#ffffff', moon: [0.3, 0.12, 0.26] }), { x: wx, y: wy }));
  s.solid('okno', 'glass', [box(wx, wy, 0.08, ww, wh, 0.12)]);
  s.door([wx, wy, -0.5]);

  // shelf with bottles that only wait to fall
  const sx = tall ? right - 1.35 : left + 7.0;
  const sy = tall ? 5.35 : 3.45;
  s.solid('police', 'glass', [box(sx, sy, 0.22, 2.1, 0.1, 0.46)], at(P.shelf(2.1, '#fff1d8'), { x: sx, y: sy }));
  s.loose('sampon', 'soft', [sx - 0.72, sy + 0.05, 0.24], [box(0, 0.32, 0, 0.3, 0.68, 0.24)], P.bottle(0.56, '#ff6fa0', '#ffffff', 0), { how: 'fall', noise: 12, word: 'BUCH!' });
  s.loose('kolinska', 'glass', [sx - 0.15, sy + 0.05, 0.24], [box(0, 0.3, 0, 0.34, 0.66, 0.3)], P.bottle(0.56, '#ffd23e', '#d9653b', 1), { how: 'fall', noise: 22, word: 'KŘÁP!' });
  s.put(at(P.bottle(0.44, '#7a5ad0', '#ffd23e', 0), { x: sx + 0.32, y: sy + 0.05, z: 0.24 }), at(P.candle(0.24), { x: sx + 0.75, y: sy + 0.05, z: 0.24 }));

  // towel
  const tx = tall ? left + 1.05 : left + 2.78;
  const ty = tall ? 4.35 : 3.05;
  s.back(at(P.rail(1.15, '#ffd23e'), { x: tx, y: ty }));
  s.solid('rucnik', 'soft', [box(tx, ty - 0.62, 0.16, 0.92, 1.25, 0.2)], at(P.towel(0.9, 1.25, '#ff9eb8', '#ffffff'), { x: tx, y: ty + 0.03, z: 0.06 }));

  // toilet paper that runs away when hit
  const px = left + 6.05;
  const py = 2.05;
  if (!tall) s.loose('papir', 'paper', [px, py, 0.3], [box(0, 0, 0, 0.5, 0.5, 0.45)], [tone(place(tube(0.25, 0.25, 0.42, 26), { rz: Math.PI / 2 }), '#ffffff', { part: 'roll' }), tone(place(disc(0.09, 16), { x: 0.215, ry: Math.PI / 2 }), P.DARK), tone(place(cube(0.4, 0.42, 0.015), { y: -0.3, z: 0.235 }), '#ffffff', { part: 'roll' })], { how: 'wobble', noise: 2 });

  // shower: pipe, rose and the curtain
  const cx = tall ? right - 0.28 : right - 0.75;
  const pipe = tall ? right - 0.95 : right - 1.75;
  const ry = tall ? 4.5 : 4.35;
  const plumbing = s.mesh([tone(worm([[pipe, 1.8, 0.1], [pipe, ry - 0.1, 0.1], [pipe, ry + 0.2, 0.25], [pipe, ry + 0.16, 0.8]], [0.045], 26, 9), '#d5dcec', { shine: 0.9, part: 'pipe' }), tone(place(tube(0.07, 0.26, 0.2, 20), { x: pipe, y: ry + 0.03, z: 0.85, rx: 0.25 }), '#d5dcec', { shine: 0.9, part: 'rose' })]);
  // air in the pipes: the shower coughs up what was left in it
  const spit = Array.from({ length: 9 }, () => s.mesh(tone(place(ball(0.055, 2), { sy: 1.5 }), '#8fe0ff', { glow: 0.3 }), {}, s.root, false));
  s.solid('sprcha', 'metal', [orb(pipe, ry + 0.05, 0.85, 0.26)]);
  const curtainW = tall ? 0.95 : 1.7;
  const curtainTop = tall ? 5.0 : top + 0.2;
  const curtainH = curtainTop - 0.7;
  s.mesh(tone(place(wave(curtainW, curtainH), { x: cx, y: curtainTop - curtainH / 2, z: tall ? 0.45 : bz + 0.85 }), '#ffd9e4', { part: 'shower' }), { side: 2, coat: P.PATTERN.dots(0.62, 0.13, [1.0, 0.44, 0.52]), coatDefs: P.LINES, sway: 'transformed.x += 0.03 * sin(uTime * 1.1 + position.y * 1.3);' });
  if (!tall) s.solid('zaves', 'soft', [box(cx, curtainTop - curtainH / 2, bz + 0.85, curtainW, curtainH, 0.2)]);

  // steam
  const puffs = [0, 1, 2, 3, 4].map((i) => {
    const m = s.mesh(tone(place(ball(0.55 + 0.14 * (i % 3), 3), { sx: 1.5 }), '#ffffff', { glow: 0.6 }), glass({ alpha: 0.85, dots: 0.36, sway: 'transformed += normal * 0.08 * sin(uTime * 1.3 + position.x * 5.0 + position.y * 3.0);' }));
    return m;
  });
  s.tick((_dt, t, mood) => {
    const b = mood.breath;
    plumbing.position.set(Math.sin(t * 61) * 0.028 * mood.rush, Math.sin(t * 43) * 0.02 * mood.rush, 0);
    s.tremble(t, mood.rush);
    spit.forEach((d, i) => {
      const k = (t * 1.7 + i * 0.37) % 1;
      d.visible = mood.rush > 0.3 && k < 0.9;
      d.position.set(pipe + 0.42 * Math.sin(i * 2.4) * k, ry - 0.1 - 4.6 * k * k, 0.95 + 0.4 * k * (0.5 + Math.cos(i * 1.7)));
    });
    chest.scale.set(1 + 0.02 * b, 1 + 0.07 * b, 1 + 0.03 * b);
    head.position.y = bh + 0.86 + 0.04 * b;
    head.rotation.x = mood.snore * Math.sin(t * 41) * 0.006;
    foam.position.y = bh - 0.12 + 0.02 * Math.sin(t * 1.3) + 0.03 * b;
    duck.position.y = 0.05 * Math.sin(t * 1.7) + 0.03 * b;
    duck.rotation.set(0.08 * Math.sin(t * 1.3), 0.5 * Math.sin(t * 0.23), 0.1 * Math.sin(t * 1.7 + 1));
    feet.forEach((f, i) => (f.rotation.z = Math.sin(t * 0.8 + i * 2.2) * 0.05 + (Math.sin(t * 0.31 + i) > 0.97 ? Math.sin(t * 20) * 0.08 : 0)));
    puffs.forEach((p, i) => {
      const k = (t * 0.045 + i / puffs.length) % 1;
      p.position.set(bx - bw * 0.3 + ((i * 0.37) % 1) * bw * 0.6 + 0.4 * Math.sin(t * 0.3 + i * 2), bh + 0.6 + k * (tall ? 5.5 : 3.4), 1.1 + 0.5 * Math.sin(i * 1.9));
      p.scale.setScalar(Math.sin(Math.PI * k) * (0.6 + 0.8 * k) + 0.001);
    });
  });
  return s.done(
    'koupelna',
    dad,
    {
      from: [-3.6, top + 3.2, 9.6],
      to: [tall ? 0 : 0.5, tall ? 3.7 : 2.1, 0],
      cone: tall ? 0.48 : 0.42,
      soft: 0.35,
      color: '#fff0c4',
      power: 1.16,
      sky: '#bfe8ff',
      ground: '#4a6ab0',
      fill: 0.12,
      dark: '#3f4c9c',
      rim: '#bff3ff',
      air: '#1c2a5a',
      moon: { to: [-0.3, 0.62, -0.72], color: '#8fb4ff', win: [wx, wy, ww / 2, wh / 2], at: 0 },
    },
    [hx - 0.4, bh + 1.0, bz + 0.3],
    { echo: 1.15, wall: 'tile', ground: 'tile' },
  );
}

/** Hanging cloth in folds. */
function wave(w: number, h: number): G {
  const g = new PlaneGeometry(w, h, 26, 10);
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.09 * Math.sin(((p.getX(i) + w / 2) / w) * Math.PI * 9) * (0.75 + 0.25 * (0.5 - p.getY(i) / h)));
  g.computeVertexNormals();
  g.deleteAttribute('uv');
  return g;
}
