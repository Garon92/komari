/** Kitchen: dad fell asleep over the newspaper. Pots over the counter are the loudest thing in the house. */
import { box as cube, place, ring, tube } from '../../kit/game/three/paint';
import type { P3, Size } from '../../game/place';
import { Dad, hand, limb, pyjamas, torso } from '../dad';
import { worm, type G } from '../forms';
import { glass } from '../glass';
import { tone } from '../ink';
import * as P from '../props';
import { at, box, orb, Scenery, type RoomSet } from '../scenery';

export function kuchyn(size: Size): RoomSet {
  const s = new Scenery(size);
  const { w, left, right, top, tall } = size;
  // wall with a tiled strip, chequered floor
  s.mesh(tone(place(cube(w + 8, top + 8, 0.2), { y: top / 2, z: -0.1 }), '#f0a94c'), { coat: `if (vAt.y < ${(tall ? 3.25 : 3.0).toFixed(2)}) { diffuseColor.rgb = vec3(0.98, 0.93, 0.83); ${P.PATTERN.tiles(0.52, 0.52, [0.55, 0.42, 0.45])} } else { ${P.PATTERN.dots(0.62, 0.075, [0.93, 0.52, 0.2])} }`, coatDefs: P.LINES }, s.root, false);
  s.back(tone(place(cube(w + 8, 0.12, 0.1), { y: tall ? 3.25 : 3.0, z: 0.05 }), '#d9653b'));
  s.mesh(tone(place(cube(w + 8, 0.2, 14), { y: -0.1, z: 6.9 }), '#c8443c'), { coat: P.PATTERN.checker(1.05, [0.98, 0.9, 0.78]) }, s.root, false);

  // the table with dad
  const tx = tall ? 0.05 : 0.95;
  const tw = tall ? Math.min(4.5, w - 0.7) : 4.4;
  const th = 1.42;
  const tz = 2.15;
  s.solid('stul', 'wood', [box(tx, th - 0.12, tz, tw, 0.3, 1.75)], at(P.table(tw, 1.7, th, '#2fa39c', '#ff6b57'), { x: tx, z: tz }));
  s.put(at(P.newspaper(1.25, 0.8), { x: tx + 1.18, y: th + 0.05, z: tz + 0.28, ry: -0.35 }));
  s.loose('hrnek', 'china', [tx - tw / 2 + 0.55, th + 0.03, tz + 0.42], [box(0, 0.17, 0, 0.36, 0.36, 0.32)], P.mug('#4f7de0'), { how: 'fall', noise: 17, word: 'CINK!' });

  // dad: behind the table, head on his folded arms
  const dad = new Dad('paper');
  const hx = tx - 0.05;
  const head = s.group([hx, th + 0.6, tz + 0.12]);
  head.add(dad.head);
  dad.head.scale.setScalar(1.12);
  dad.head.rotation.set(0.1, 0.16, -1.02);
  s.mesh(
    [
      ...limb([[hx - 1.28, th + 0.62, tz - 0.75], [hx - 1.36, th + 0.24, tz + 0.1], [hx - 0.75, th + 0.17, tz + 0.52], [hx - 0.02, th + 0.17, tz + 0.56]], 0.27, 0.19, ['#ffffff', '#4f7de0'], 9, 'la'),
      ...at(P3hand('lh'), { x: hx + 0.0, y: th + 0.17, z: tz + 0.58, ry: 0.1 }),
      ...limb([[hx + 1.28, th + 0.62, tz - 0.75], [hx + 1.3, th + 0.24, tz + 0.05], [hx + 0.7, th + 0.15, tz + 0.3], [hx + 0.3, th + 0.15, tz + 0.34]], 0.27, 0.19, ['#ffffff', '#4f7de0'], 9, 'ra'),
    ],
    {},
  );
  const back = s.mesh(torso(2.95, 2.1, 1.5), { coat: pyjamas('x', 0.42) });
  back.position.set(hx + 0.06, th + 0.18, tz - 0.95);
  s.put(at(P.chairBack(1.9, 2.55, '#d9653b'), { x: hx, y: 0.2, z: tz - 1.75 }));
  s.solid('tata', 'skin', [orb(hx, th + 0.6, tz + 0.12, 0.62), box(hx, th + 0.2, tz - 0.85, 2.6, 1.75, 1.2), box(hx, th + 0.16, tz + 0.45, 2.2, 0.36, 0.5)]);
  s.spot('nos', 'nos', [hx + 0.02, th + 0.62, tz + 0.88], [0.1, 0.25, 1]);
  s.spot('ucho', 'ucho', [hx - 0.12, th + 1.2, tz + 0.12], [0, 1, 0.3]);
  s.spot('ruka', 'ruka', [hx + 0.42, th + 0.36, tz + 0.72], [0.1, 0.8, 0.6]);
  s.spot('zada', 'rameno', [hx - 0.95, th + 1.0, tz - 0.55], [-0.2, 0.9, 0.5]);

  // counter under the window, the sink and plates
  const cw = tall ? 2.7 : 4.1;
  const cx = left + cw / 2 - (tall ? 0.35 : 0.3);
  const ch = tall ? 2.7 : 2.0;
  s.solid('linka', 'wood', [box(cx, ch / 2, 0.55, cw, ch, 1.1)], at(P.counter(cw, ch, 1.05, '#2fa39c'), { x: cx, z: 0.52 }));
  const sink = tall ? cx + 0.2 : cx - 0.15;
  s.put(at(P.tap(), { x: sink, y: ch + 0.03, z: 0.35, s: 1.15 }), tone(place(tube(0.5, 0.5, 0.02, 30), { x: sink, y: ch + 0.035, z: 0.62, sz: 0.62 }), '#9fb0cc'), tone(place(ring(0.5, 0.035, 34, 8), { x: sink, y: ch + 0.045, z: 0.62, rx: Math.PI / 2, sy: 0.62 }), '#e8eefa', { shine: 0.5 }));
  s.loose('talire', 'china', [sink + (tall ? 0.85 : 0.98), ch + 0.03, 0.55], [box(0, 0.17, 0, 0.7, 0.38, 0.5)], P.plates(6), { how: 'wobble', noise: 13, word: 'CINK!' });

  // window with the moon; that is where they come from
  const wx = tall ? left + 1.35 : left + 1.95;
  const wy = tall ? 4.95 : 3.42;
  const ww = tall ? 1.85 : 2.1;
  const wh = tall ? 2.1 : 1.75;
  s.back(at(P.nightWindow(ww, wh, { frame: '#fff3dd' }), { x: wx, y: wy }));
  s.back(at(P.rail(ww + 0.8, '#d8923c', 0.34), { x: wx, y: wy + wh / 2 + 0.28 }), at(P.curtain(ww * 0.62, wh + 0.55, -1, '#ff6b57', '#ffd23e'), { x: wx - ww * 0.42, y: wy + 0.02, z: 0.08 }), at(P.curtain(ww * 0.62, wh + 0.55, 1, '#ff6b57', '#ffd23e'), { x: wx + ww * 0.42, y: wy + 0.02, z: 0.08 }));
  s.solid('okno', 'glass', [box(wx, wy, 0.08, ww, wh, 0.12)]);
  s.loose('kaktus', 'china', [wx + ww * 0.22, wy - wh / 2 - 0.09, 0.26], [box(0, 0.4, 0, 0.42, 0.82, 0.36)], P.cactus(), { how: 'fall', noise: 20, word: 'KŘÁP!' });
  s.door([wx, wy, -0.5]);

  // pots on a rail
  const px = tall ? right - 1.35 : left + 4.75;
  const py = tall ? 6.9 : 4.42;
  const pots: [string, G[], number, P3][] = [
    ['hrnec', P.pot(0.36, '#ff6b57'), -0.62, [0, -0.98, 0.2]],
    ['panev', P.pan(0.4), 0.18, [0, -1.0, 0.12]],
    ['nabera', P.ladle(), 0.78, [0, -0.7, 0.1]],
  ];
  s.back(at(P.rail(2.1, '#c9d2e3'), { x: px, y: py }));
  for (const [id, g, dx, c] of pots) s.loose(id, 'metal', [px + dx, py, 0.17], id === 'nabera' ? [box(0, -0.6, 0.05, 0.28, 0.8, 0.2)] : [orb(c[0], c[1], c[2] - 0.12, 0.38)], g, { how: 'swing', noise: 6, word: id === 'nabera' ? 'CINK!' : 'BONG!' });

  // fridge with children's drawings; when its motor starts, the whole kitchen knows
  const fridge = s.group();
  if (!tall) {
    const fx = right - 1.05;
    s.solid('lednice', 'metal', [box(fx, 2.25, 0.62, 1.9, 4.3, 1.25)]);
    s.mesh([...at(P.fridge(1.9, 4.1, 1.2, '#a5e0d4'), { x: fx, z: 0.62 }), ...at(P.drawing(0.72, 0.54, 0), { x: fx + 0.25, y: 2.05, z: 1.25, rz: 0.08 }), ...at(P.drawing(0.62, 0.5, 1), { x: fx + 0.3, y: 3.42, z: 1.25, rz: -0.07 }), ...at(P.magnet('#ff5a5a'), { x: fx + 0.2, y: 2.29, z: 1.26 }), ...at(P.magnet('#ffd23e'), { x: fx + 0.32, y: 3.64, z: 1.26 }), ...at(P.magnet('#4f7de0', 0.075), { x: fx - 0.2, y: 3.2, z: 1.26 })], {}, fridge);
    s.loose('radio', 'wood', [fx + 0.1, 4.2, 0.7], [box(0, 0.28, 0, 0.95, 0.56, 0.32)], P.radio('#ff6b57'), { how: 'wobble', noise: 10, word: 'CHRR…' });
  } else {
    const sy = 4.55;
    const sx = right - 1.35;
    s.solid('police', 'wood', [box(sx, sy, 0.22, 2.2, 0.12, 0.46)], at(P.shelf(2.2, '#d9653b'), { x: sx, y: sy }));
    s.loose('sklenice', 'glass', [sx - 0.7, sy + 0.05, 0.22], [box(0, 0.3, 0, 0.36, 0.62, 0.32)], P.jar(0.5, '#ffb92e'), { how: 'fall', noise: 20, word: 'KŘÁP!' });
    s.put(at(P.jar(0.42, '#9dd86a', '#ffd23e'), { x: sx - 0.25, y: sy + 0.05, z: 0.22 }), at(P.jar(0.56, '#ff9a8a', '#4f7de0'), { x: sx + 0.2, y: sy + 0.05, z: 0.22 }));
    s.loose('radio', 'wood', [sx + 0.72, sy + 0.05, 0.22], [box(0, 0.22, 0, 0.75, 0.45, 0.3)], at(P.radio('#ff6b57'), { s: 0.78 }), { how: 'wobble', noise: 10, word: 'CHRR…' });
    const by = 8.35;
    s.solid('police2', 'wood', [box(left + 1.5, by, 0.22, 2.4, 0.12, 0.46)], at(P.shelf(2.4, '#d9653b'), { x: left + 1.5, y: by }));
    s.put(at(P.jar(0.6, '#7cc8ff', '#ffd23e'), { x: left + 0.8, y: by + 0.05, z: 0.22 }), at(P.jar(0.44, '#ffb92e', '#4fae55'), { x: left + 1.22, y: by + 0.05, z: 0.22 }));
    s.loose('konvice', 'metal', [left + 2.05, by + 0.05, 0.22], [box(0, 0.25, 0, 0.7, 0.5, 0.4)], P.kettle('#ff6b57'), { how: 'fall', noise: 24, word: 'BONG!' });
    s.put(at(P.drawing(0.74, 0.56, 0), { x: left + 2.75, y: 5.4, z: 0.02, rz: 0.06 }), at(P.drawing(0.62, 0.5, 1), { x: left + 2.82, y: 4.62, z: 0.02, rz: -0.07 }));
  }

  // clock on the wall shows real time
  const kx = tall ? right - 1.3 : left + 6.55;
  const ky = tall ? 8.3 : 4.12;
  s.loose('hodiny', 'glass', [kx, ky, 0], [box(0, 0, 0.06, 0.92, 0.92, 0.14)], P.wallClock(0.47, '#2fa39c'), { how: 'wobble', noise: 9, word: 'KŘUP!' });
  const hours = s.group([kx, ky, 0.115]);
  const h1 = s.mesh(P.pointer(0.24, 0.045), {}, hours, false);
  const h2 = s.mesh(P.pointer(0.36, 0.032), {}, hours, false);
  h2.position.z = 0.012;

  // the lamp and what it does to the picture
  const lx = tx + (tall ? 0.5 : 0.55);
  const lampY = top + 0.4;
  const drop = tall ? top - 3.35 : 1.25;
  const lamp = s.group([lx, lampY, 1.7]);
  s.mesh(P.ceilingLamp(drop, 0.78, '#2fa39c'), {}, lamp, false);
  s.things.push({ id: 'lampa', stuff: 'metal', shapes: [orb(lx, lampY - drop - 0.45, 1.7, 0.55)], bare: false });

  // steam over the mug
  const steam = s.mesh([tone(worm([[0, 0, 0], [0.06, 0.16, 0], [-0.05, 0.34, 0], [0.04, 0.52, 0]], [0.035, 0.03, 0.02, 0.004], 14, 6), '#ffffff', { glow: 0.8 })], glass({ alpha: 0.9, dots: 0.62, sway: 'transformed.x += 0.05 * sin(uTime * 2.2 + position.y * 9.0) * position.y * 3.0;' }));
  steam.position.set(tx - tw / 2 + 0.55, th + 0.42, tz + 0.42);

  s.tick((_dt, t, mood) => {
    const now = new Date();
    h1.rotation.z = -((now.getHours() % 12) + now.getMinutes() / 60) * (Math.PI / 6);
    h2.rotation.z = -now.getMinutes() * (Math.PI / 30);
    lamp.rotation.z = Math.sin(t * 0.7) * 0.015 + mood.snore * Math.sin(t * 23) * 0.006 + mood.rush * Math.sin(t * 31) * 0.012;
    fridge.position.set(Math.sin(t * 58) * 0.03 * mood.rush, Math.abs(Math.sin(t * 41)) * 0.03 * mood.rush, 0);
    s.tremble(t, mood.rush);
    const b = mood.breath;
    back.scale.set(1 + 0.015 * b, 1 + 0.07 * b, 1 + 0.03 * b);
    head.position.y = th + 0.6 + 0.035 * b;
    head.rotation.z = 0.025 * b + mood.snore * Math.sin(t * 40) * 0.006;
  });

  return s.done(
    'kuchyn',
    dad,
    {
      from: [lx - 1.8, top + 3.4, 9.5],
      to: [lx - (tall ? 0.4 : 1.1), tall ? 3.6 : 2.0, 0],
      cone: tall ? 0.46 : 0.41,
      soft: 0.35,
      color: '#ffe0a3',
      power: 1.18,
      sky: '#9aa4ff',
      ground: '#7a4a8a',
      fill: 0.1,
      dark: '#54489c',
      air: '#2a2560',
      moon: { to: [-0.35, 0.62, -0.7], color: '#8fb4ff', win: [wx, wy, ww / 2, wh / 2], at: 0 },
    },
    [hx, th + 0.9, tz + 0.4],
    { ground: 'tile' },
  );
}

const P3hand = (n: string): G[] => hand(n, 0.5);
