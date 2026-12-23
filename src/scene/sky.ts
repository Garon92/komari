/** Night outside: sky with stars and a moon, far behind everything. */
import * as THREE from 'three';
import { cut, type G } from './forms';
import { place } from '../kit/game/three/paint';
import { tone } from './ink';
import { LINES } from './props';
import type { Size } from '../game/place';
import type { Scenery } from './scenery';

export interface NightSky {
  low: string;
  high: string;
  moon: readonly [number, number, number];
  z: number;
}

/** Sky, moon and stars drawn by one shader; ridges are cut from paper in front of it. */
export function nightSky(s: Scenery, size: Size, o: NightSky, ridges: readonly { y: number; amp: number; color: string; z: number; seed: number }[]): void {
  const w = size.w * 2.2;
  const h = size.top * 2 + 6;
  const [mx, my, r] = o.moon;
  s.mesh(tone(place(new THREE.PlaneGeometry(w, h) as G, { y: h / 2 - 3, z: o.z }), '#ffffff', { glow: 1, part: 'nightsky' }), {
    flat: true,
    coatDefs: LINES,
    uniforms: { uLow: { value: new THREE.Color(o.low) }, uHigh: { value: new THREE.Color(o.high) } },
    coat: `{ float k = clamp(vAt.y / ${(size.top * 1.05).toFixed(2)}, 0.0, 1.0); k = floor(k * 7.0 + dotScreen(gl_FragCoord.xy, uCell * 1.3) * 0.999) / 7.0;
      vec3 c = mix(vec3(${rgb(o.low)}), vec3(${rgb(o.high)}), clamp(k, 0.0, 1.0));
      vec2 m = vAt.xy - vec2(${mx.toFixed(2)}, ${my.toFixed(2)}); float d = length(m);
      c = mix(c, c * 1.35 + 0.05, step(d, ${(r * 2.3).toFixed(2)})); c = mix(c, c * 1.25 + 0.05, step(d, ${(r * 1.55).toFixed(2)}));
      vec2 g = vAt.xy / 0.92; vec2 id = floor(g); vec2 q = fract(g) - 0.5; float n = hash2(id);
      if (n > 0.52) { vec2 at = vec2(hash2(id + 3.1), hash2(id + 7.7)) * 0.7 - 0.35; vec2 e = abs(q - at) * 0.92; float tw = 0.75 + 0.25 * sin(uTime * (1.0 + n * 2.0) + n * 40.0); float big = step(0.86, n);
        float star = step(e.x + e.y, 0.022 + big * 0.03 * tw) + big * step(e.x * 5.0 + e.y, 0.085 * tw) + big * step(e.x + e.y * 5.0, 0.085 * tw); c = mix(c, vec3(1.0, 0.97, 0.85), min(star, 1.0)); }
      float moon = disc2(m, ${r.toFixed(2)}); vec3 mc = vec3(1.0, 0.94, 0.72); mc = mix(mc, vec3(0.93, 0.82, 0.55), max(disc2(m - ${r.toFixed(2)} * vec2(-0.32, 0.22), ${(r * 0.24).toFixed(3)}), max(disc2(m - ${r.toFixed(2)} * vec2(0.36, -0.3), ${(r * 0.17).toFixed(3)}), disc2(m - ${r.toFixed(2)} * vec2(0.12, 0.5), ${(r * 0.1).toFixed(3)}))));
      c = mix(c, mc, moon); c = mix(c, vec3(0.08, 0.06, 0.18), softLine(d, ${r.toFixed(2)}, 0.022)); diffuseColor.rgb = c; }`,
  }, s.root, false);
  for (const g of ridges) {
    const pts: [number, number][] = [[-w / 2, -3]];
    const n = 44;
    for (let i = 0; i <= n; i++) {
      const x = -w / 2 + (i / n) * w;
      pts.push([x, g.y + g.amp * (0.6 * Math.sin(x * 0.55 + g.seed) + 0.3 * Math.sin(x * 1.31 + g.seed * 2.3) + 0.14 * Math.sin(x * 3.1 + g.seed))]);
    }
    pts.push([w / 2, -3]);
    s.mesh(tone(place(cut(pts), { z: g.z }), g.color, { glow: 1 }), { flat: true }, s.root, false);
  }
}

const rgb = (c: string): string => {
  const x = new THREE.Color(c);
  return `${x.r.toFixed(4)}, ${x.g.toFixed(4)}, ${x.b.toFixed(4)}`;
};
