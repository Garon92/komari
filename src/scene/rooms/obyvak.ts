/** Living room: dad watches television with his eyes shut. The noise of the film helps, turning it off does not. */
import * as THREE from 'three';
import { ball, box as cube, place, rbox, tube } from '../../kit/game/three/paint';
import type { P3, Size } from '../../game/place';
import { Dad, foot, hand, limb, pyjamas, torso } from '../dad';
import { cushion, type G } from '../forms';
import { tone } from '../ink';
import * as P from '../props';
import { at, box, orb, Scenery, type RoomSet } from '../scenery';

export function obyvak(size: Size): RoomSet {
  const s = new Scenery(size);
  const { w, left, right, top, tall } = size;
  s.mesh(tone(place(cube(w + 8, top + 8, 0.2), { y: top / 2, z: -0.1 }), '#c4476d'), { coat: `if (vAt.y < 1.25) { diffuseColor.rgb = vec3(0.42, 0.18, 0.3); ${P.PATTERN.panels(0.72, [0.2, 0.07, 0.18])} } else { ${P.PATTERN.stripes(0.34, [0.68, 0.16, 0.36])} ${P.PATTERN.flowers(1.36, [0.98, 0.72, 0.62], [1, 0.86, 0.36])} }`, coatDefs: P.LINES }, s.root, false);
  s.back(tone(place(cube(w + 8, 0.1, 0.12), { y: 1.25, z: 0.05 }), '#8a3556'));
  s.mesh(tone(place(cube(w + 8, 0.2, 14), { y: -0.1, z: 6.9 }), '#b06a3c'), { coat: P.PATTERN.boards(0.62, [0.36, 0.17, 0.16]), coatDefs: P.LINES }, s.root, false);

  // armchair and dad in it
  const cx = tall ? 0.0 : 0.95;
  const cz = 1.15;
  s.put(at(P.rug(tall ? 5.2 : 6.2, 3.2, '#3a4fb0', '#ffb92e', '#ff6b57'), { x: cx, z: 2.9 }));
  s.put(at(P.armchair('#3f9e7a', '#2f7a66'), { x: cx, z: cz }));
  s.solid('kreslo', 'soft', [box(cx, 1.9, cz - 0.45, 3.0, 3.4, 0.8), box(cx - 1.3, 0.95, cz + 0.3, 0.68, 1.85, 2.0), box(cx + 1.3, 0.95, cz + 0.3, 0.68, 1.85, 2.0)]);
  const dad = new Dad('none');
  const head = s.group([cx + 0.18, 3.22, cz + 0.42]);
  head.add(dad.head);
  dad.head.scale.setScalar(1.16);
  dad.head.rotation.set(-0.16, -0.12, -0.38);
  const belly = s.mesh(torso(2.05, 1.95, 1.35), { coat: pyjamas('x', 0.36) });
  belly.position.set(cx, 1.98, cz + 0.62);
  s.mesh(
    [
      ...limb([[cx - 0.85, 2.72, cz + 0.35], [cx - 1.28, 2.28, cz + 0.5], [cx - 1.32, 1.98, cz + 0.95], [cx - 1.3, 1.95, cz + 1.2]], 0.25, 0.18, ['#4f7de0', '#ffffff'], 6, 'la'),
      ...at(hand('lh', 0.8), { x: cx - 1.3, y: 1.92, z: cz + 1.22, ry: -Math.PI / 2 + 0.1 }),
      ...limb([[cx + 0.85, 2.72, cz + 0.35], [cx + 1.28, 2.28, cz + 0.5], [cx + 1.32, 1.98, cz + 0.95], [cx + 1.3, 1.95, cz + 1.2]], 0.25, 0.18, ['#4f7de0', '#ffffff'], 6, 'ra'),
      ...at(hand('rh', 0.8), { x: cx + 1.3, y: 1.92, z: cz + 1.22, ry: -Math.PI / 2 - 0.1 }),
      // the remote he will not let go
      tone(place(rbox(0.2, 0.09, 0.62, 0.03), { x: cx + 1.33, y: 2.02, z: cz + 1.5 }), '#2b2b44', { part: 'remote' }),
      ...[0, 1, 2].map((i) => tone(place(ball(0.03, 1), { x: cx + 1.33, y: 2.07, z: cz + 1.36 + i * 0.12 }), i ? '#ffffff' : '#ff4d4d')),
      ...limb([[cx - 0.42, 1.5, cz + 0.9], [cx - 0.46, 1.42, cz + 1.7], [cx - 0.42, 1.08, cz + 2.35]], 0.33, 0.22, ['#4f7de0', '#ffffff'], 6, 'll'),
      ...limb([[cx + 0.42, 1.5, cz + 0.9], [cx + 0.46, 1.42, cz + 1.7], [cx + 0.42, 1.08, cz + 2.35]], 0.33, 0.22, ['#4f7de0', '#ffffff'], 6, 'rl'),
    ],
  );
  // footstool and the feet
  s.put(at([tone(place(cushion(1.75, 0.5, 0.95, 0.3), { y: 0.72 }), '#ffb92e', { part: 'stool' }), tone(place(rbox(1.6, 0.34, 0.82, 0.08), { y: 0.42 }), '#d98a00'), ...[-0.65, 0.65].map((x) => tone(place(tube(0.07, 0.05, 0.3, 10), { x, y: 0.15, z: 0.28 }), '#7a4a2c'))], { x: cx, z: cz + 2.35 }));
  const feet = [-1, 1].map((k) => {
    const g = s.group([cx + k * 0.36, 1.05, cz + 2.5]);
    g.rotation.set(-1.32, 0, -k * 0.22);
    s.mesh(foot(`f${k}`, k > 0 ? 1 : -1), {}, g);
    return g;
  });
  s.solid('tata', 'skin', [orb(cx + 0.18, 3.22, cz + 0.42, 0.62), box(cx, 1.95, cz + 0.62, 2.0, 1.9, 1.2), box(cx, 1.15, cz + 2.0, 1.3, 0.7, 1.3)]);
  s.spot('nos', 'nos', [cx + 0.14, 3.28, cz + 1.18], [0, 0.35, 1]);
  s.spot('celo', 'čelo', [cx + 0.36, 3.72, cz + 0.78], [0.2, 0.9, 0.55]);
  s.spot('ruka', 'ruka', [cx - 1.3, 2.1, cz + 1.38], [0, 1, 0.35]);
  s.spot('palec', 'palec u nohy', [cx - 0.44, 1.62, cz + 2.62], [-0.1, 0.55, 0.85]);

  // television
  const tvAt: P3 = tall ? [left + 1.15, 5.35, 0.75] : [left + 1.75, 1.05, 1.0];
  const tvS = tall ? 0.86 : 1.0;
  if (tall) s.solid('policetv', 'wood', [box(tvAt[0], tvAt[1] - 0.05, 0.6, 2.2, 0.14, 1.2)], at(P.shelf(2.2, '#8a4b2c', 1.15), { x: tvAt[0], y: tvAt[1] - 0.05 }));
  else s.solid('stolek', 'wood', [box(tvAt[0], 0.52, 0.9, 2.7, 1.05, 1.1)], at(P.counter(2.6, 1.02, 1.0, '#8a4b2c', '#a8623a', 2), { x: tvAt[0], z: 0.9 }));
  const tv = s.group(tvAt);
  tv.rotation.y = 0.34;
  tv.scale.setScalar(tvS);
  s.mesh(P.television(2.0, 1.45), {}, tv);
  const film = { value: 1 };
  const goal = { value: 0 };
  s.mesh(tone(place(rbox(1.22, 1.06, 0.04, 0.02), { x: -0.22, y: 0.945, z: 0.185 }), '#bfefff', { glow: 1 }), {
    flat: true,
    uniforms: { uFilm: film, uGoal: goal },
    coatDefs: `uniform float uFilm, uGoal; ${P.LINES}`,
    // football: a pitch, two teams and the ball everybody runs after
    coat: `{ vec2 q = vec2((vAt.x + 0.22) / 0.61, (vAt.y - 0.945) / 0.53);
      float pan = 0.5 * sin(uTime * 0.4) + 0.3 * sin(uTime * 0.93); vec2 f = vec2(q.x + pan, q.y);
      vec3 c = mix(vec3(0.3, 0.72, 0.32), vec3(0.36, 0.8, 0.38), step(0.5, fract(f.x * 1.6)));
      c = mix(c, vec3(1.0), softLine(f.x, 0.0, 0.02)); c = mix(c, vec3(1.0), softLine(length(f * vec2(1.0, 1.25)), 0.34, 0.018));
      c = mix(c, vec3(0.5, 0.42, 0.62), step(0.62, q.y)); c = mix(c, vec3(1.0, 0.8, 0.5), step(0.62, q.y) * step(0.62, hash2(floor(vec2(f.x * 15.0, q.y * 13.0 + floor(uTime * 5.0) * 0.0)))));
      vec2 ball = vec2(0.55 * sin(uTime * 1.1) + 0.25 * sin(uTime * 2.3), 0.3 * sin(uTime * 1.7) - 0.18) + vec2(-pan * 0.0, 0.0);
      for (int i = 0; i < 6; i++) { float k = float(i); vec2 at = ball * 0.8 + vec2(0.42 * sin(k * 2.4 + uTime * 0.7), 0.3 * cos(k * 1.7 + uTime * 0.5)); at.y = min(at.y, 0.36); at.y += 0.03 * abs(sin(uTime * 13.0 + k));
        vec2 r = (q - at) * vec2(1.0, 0.87); vec3 shirt = i % 2 == 0 ? vec3(1.0, 0.3, 0.25) : vec3(0.25, 0.4, 0.95);
        c = mix(c, vec3(0.1, 0.35, 0.18), step(length((r + vec2(0.0, 0.13)) * vec2(1.0, 2.6)), 0.09)); c = mix(c, shirt, step(max(abs(r.x), abs(r.y)), 0.065)); c = mix(c, vec3(1.0, 0.8, 0.62), step(length(r - vec2(0.0, 0.11)), 0.055)); }
      c = mix(c, vec3(1.0), step(length((q - ball) * vec2(1.0, 0.87)), 0.045));
      c = mix(c, vec3(0.12, 0.1, 0.25), step(abs(q.x + 0.66), 0.24) * step(abs(q.y - 0.74), 0.12)); c = mix(c, vec3(1.0, 0.85, 0.3), step(abs(q.x + 0.78), 0.03) * step(abs(q.y - 0.74), 0.07)); c = mix(c, vec3(1.0, 0.85, 0.3), step(length((q - vec2(-0.55, 0.74)) * vec2(1.4, 0.87)), 0.065) - step(length((q - vec2(-0.55, 0.74)) * vec2(1.4, 0.87)), 0.03)); c = mix(c, vec3(1.0, 0.85, 0.3), step(abs(q.x + 0.67), 0.014) * step(abs(abs(q.y - 0.74) - 0.04), 0.014));
      c = mix(c, mix(vec3(1.0, 0.9, 0.35), vec3(1.0, 0.35, 0.3), step(0.5, fract(uTime * 3.0 + q.x))), uGoal * step(abs(q.y + 0.1), 0.45));
      c *= 0.9 + 0.1 * step(0.5, fract(vAt.y * 26.0 + uTime * 2.0));
      float off = 1.0 - uFilm; c = mix(c, vec3(0.05, 0.05, 0.1), off); c = mix(c, vec3(1.0), off * step(length(q), 0.05));
      diffuseColor.rgb = c; }`,
  }, tv, false);
  s.loose('televize', 'glass', [tvAt[0], tvAt[1] + 0.95 * tvS, tvAt[2]], [box(0, 0, 0, 1.95 * tvS, 1.5 * tvS, 0.75)], [tone(place(cube(0.001, 0.001, 0.001), { z: -0.5 }), '#000')], { how: 'off', noise: 60, word: 'CVAK!' });

  // window
  const wx = tall ? right - 1.35 : left + 3.55;
  const wy = tall ? 7.55 : 3.62;
  const ww = tall ? 1.7 : 1.55;
  const wh = tall ? 2.0 : 1.75;
  s.back(at(P.nightWindow(ww, wh, { frame: '#ffe3c4', moon: [-0.2, 0.3, 0.3] }), { x: wx, y: wy }));
  s.back(at(P.rail(ww + 0.8, '#ffd23e', 0.34), { x: wx, y: wy + wh / 2 + 0.28 }), at(P.curtain(ww * 0.62, wh + 0.75, -1, '#3a4fb0', '#ffd23e'), { x: wx - ww * 0.42, y: wy - 0.08, z: 0.08 }), at(P.curtain(ww * 0.62, wh + 0.75, 1, '#3a4fb0', '#ffd23e'), { x: wx + ww * 0.42, y: wy - 0.08, z: 0.08 }));
  s.solid('okno', 'glass', [box(wx, wy, 0.08, ww, wh, 0.12)]);
  s.door([wx, wy, -0.5]);

  // pictures that hang by a thread
  const pics: [string, number, number, Parameters<typeof P.picture>][] = tall
    ? [['babicka', cx + 1.15, 5.95, [0.85, 1.0, '#ffd23e', 'granny']], ['lod', left + 0.98, 5.0, [1.1, 0.82, '#ff9a3c', 'boat']], ['kocka', cx + 0.12, 8.2, [0.62, 0.72, '#2fb5b0', 'cat']]]
    : [['babicka', cx - 0.72, 4.75, [0.72, 0.84, '#ffd23e', 'granny']], ['lod', cx + 1.42, 4.78, [1.0, 0.74, '#ff9a3c', 'boat']], ['kocka', left + 1.7, 4.62, [0.8, 0.86, '#2fb5b0', 'cat']]];
  for (const [id, x, y, o] of pics) s.loose(id, 'glass', [x, y, 0], [box(0, -o[1] / 2 - 0.12, 0.06, o[0], o[1], 0.14)], P.picture(...o), { how: id === 'lod' ? 'fall' : 'wobble', noise: id === 'lod' ? 22 : 7, word: id === 'lod' ? 'KŘÁP!' : 'CINK!' });

  // lamp, plant, books
  const lampX = tall ? right - 0.72 : cx + 2.35;
  s.put(at(P.floorLamp(tall ? 4.4 : 4.1, '#ffcf5a'), { x: lampX, z: 0.75 }));
  s.solid('lampa', 'soft', [box(lampX, (tall ? 4.4 : 4.1) - 0.2, 0.75, 1.1, 0.75, 0.9)]);
  s.put(at(P.monstera(tall ? 3.2 : 2.7), { x: tall ? left + 0.55 : cx - 2.15, z: 0.7 }));
  s.solid('kytka', 'plant', [orb(tall ? left + 0.55 : cx - 2.15, tall ? 2.35 : 2.0, 0.85, 0.72)]);
  if (!tall) {
    const bx = right - 0.85;
    const shelves: G[] = [tone(place(cube(1.85, 5.2, 0.55), { x: bx, y: 2.6, z: 0.28 }), '#8a4b2c', { part: 'case' })];
    for (let i = 0; i < 4; i++) {
      shelves.push(tone(place(cube(1.6, 0.92, 0.03), { x: bx, y: 0.85 + i * 1.1, z: 0.56 }), '#4a2a22'));
      shelves.push(tone(place(cube(1.72, 0.09, 0.62), { x: bx, y: 0.36 + i * 1.1, z: 0.36 }), '#a8623a'));
      if (i !== 2) shelves.push(...at(P.books(1.5, 0.76, 3 + i * 5), { x: bx, y: 0.41 + i * 1.1, z: 0.62 }));
    }
    s.solid('knihovna', 'wood', [box(bx, 2.6, 0.4, 1.85, 5.2, 0.8)], shelves);
    s.loose('pohar', 'metal', [bx - 0.35, 0.41 + 2.2, 0.66], [box(0, 0.32, 0, 0.45, 0.65, 0.3)], trophy(), { how: 'fall', noise: 21, word: 'BONG!' });
    s.put(at(P.books(0.62, 0.72, 21), { x: bx + 0.42, y: 2.61, z: 0.62 }));
  } else {
    s.solid('police', 'wood', [box(right - 1.2, 5.85 - 1.45, 0.22, 0.01, 0.01, 0.01)], [], true);
    s.solid('police3', 'wood', [box(left + 1.5, 7.35, 0.22, 2.3, 0.12, 0.46)], at(P.shelf(2.3, '#a8623a'), { x: left + 1.5, y: 7.35 }));
    s.put(at(P.books(1.35, 0.72, 4), { x: left + 1.12, y: 7.4, z: 0.24 }));
    s.loose('pohar', 'metal', [left + 2.2, 7.4, 0.24], [box(0, 0.32, 0, 0.45, 0.65, 0.3)], trophy(), { how: 'fall', noise: 21, word: 'BONG!' });
  }
  // cat on the rug, nobody wakes a cat either
  const cat = s.mesh(at(P.cat(), { s: 0.95 }));
  cat.position.set(tall ? cx - 1.75 : cx - 2.35, 0.03, tall ? 3.1 : 2.75);
  s.solid('kocour', 'soft', [orb(cat.position.x, 0.35, cat.position.z, 0.48)]);

  s.tick((_dt, t, mood) => {
    goal.value = mood.rush;
    const b = mood.breath;
    belly.scale.set(1 + 0.03 * b, 1 + 0.05 * b, 1 + 0.09 * b);
    head.position.y = 3.22 + 0.03 * b;
    head.rotation.x = -0.05 * b + mood.snore * Math.sin(t * 41) * 0.006;
    feet.forEach((f, i) => (f.rotation.z = (i ? 1 : -1) * -0.22 + Math.sin(t * 0.9 + i * 2) * 0.03 + (Math.sin(t * 0.37 + i) > 0.96 ? Math.sin(t * 22) * 0.06 : 0)));
    const c = 0.5 - 0.5 * Math.cos(t * 1.1);
    cat.scale.set(1 + 0.02 * c, 1 + 0.05 * c, 1);
  });

  const set = s.done(
    'obyvak',
    dad,
    {
      from: [cx + 2.4, top + 3.0, 9.4],
      to: [cx - (tall ? 0.2 : 0.4), tall ? 3.7 : 2.2, 0],
      cone: tall ? 0.47 : 0.41,
      soft: 0.4,
      color: '#ffd59a',
      power: 1.16,
      sky: '#7fc8ff',
      ground: '#7a3a7a',
      fill: 0.12,
      dark: '#4a4298',
      rim: '#6fd8ff',
      rimK: 0.5,
      air: '#2a1c52',
      moon: { to: [0.3, 0.6, -0.72], color: '#8fb4ff', win: [wx, wy, ww / 2, wh / 2], at: 0 },
    },
    [cx + 0.18, 3.6, cz + 0.6],
    { echo: 0.85 },
  );
  const { knock, tidy } = set;
  set.knock = (id, push) => {
    if (id !== 'televize') return knock(id, push);
    if (!film.value) return false;
    film.value = 0;
    return true;
  };
  set.tidy = () => {
    film.value = 1;
    tidy();
  };
  return set;
}

const trophy = (): G[] => [
  tone(place(rbox(0.32, 0.14, 0.26, 0.02), { y: 0.07 }), '#5b3a2e'),
  tone(place(tube(0.04, 0.09, 0.18, 14), { y: 0.22 }), '#ffd23e', { shine: 0.9, part: 'cup' }),
  tone(place(tube(0.19, 0.08, 0.32, 20), { y: 0.45 }), '#ffd23e', { shine: 0.9, part: 'cup' }),
  ...[-1, 1].map((k) => tone(place(new THREE.TorusGeometry(0.09, 0.022, 8, 16) as G, { x: k * 0.21, y: 0.48 }), '#ffd23e', { shine: 0.9 })),
];
