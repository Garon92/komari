/**
 * Ink and colour. Everything in the comic is built from solids (see kit/game/three/paint.ts); here they get a flat
 * colour, a number of their own, so that the press can draw a line around them, and one material that turns light
 * into printed tones: full colour, a screen of dots and a dark tone, never a smooth gradient.
 */
import * as THREE from 'three';
import { clock } from '../kit/game/three/paint';

export interface Tone {
  /** colour at the top of the solid, the main one stays at the bottom */
  top?: THREE.ColorRepresentation;
  /** white spot of a shiny thing, 0 … 1 */
  shine?: number;
  /** gives off its own light, 0 … 1 */
  glow?: number;
  /** solids with the same name share one outline */
  part?: string;
}

const C = new THREE.Color();
const names = new Map<string, number>();
let count = 0;
/** Neighbouring numbers are far apart, so the press sees the border between any two parts. */
const fresh = (): number => ((++count * 0.6180339887) % 1) * 0.96 + 0.02;

/** Paint a solid. Attributes: `color`, and `finish` = part number, shine, glow. */
export function tone<T extends THREE.BufferGeometry>(g: T, color: THREE.ColorRepresentation, o: Tone = {}): T {
  const pos = g.attributes.position!;
  const n = pos.count;
  const col = new Float32Array(n * 3);
  const fin = new Float32Array(n * 3);
  const a = new THREE.Color(color);
  const b = o.top !== undefined ? new THREE.Color(o.top) : null;
  let lo = 0;
  let hi = 1;
  if (b) {
    g.computeBoundingBox();
    lo = g.boundingBox!.min.y;
    hi = g.boundingBox!.max.y;
  }
  let id: number;
  if (o.part) {
    id = names.get(o.part) ?? fresh();
    names.set(o.part, id);
  } else id = fresh();
  for (let i = 0; i < n; i++) {
    C.copy(a);
    if (b) C.lerp(b, (pos.getY(i) - lo) / (hi - lo || 1));
    C.toArray(col, i * 3);
    fin[i * 3] = id;
    fin[i * 3 + 1] = o.shine ?? 0;
    fin[i * 3 + 2] = o.glow ?? 0;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('finish', new THREE.BufferAttribute(fin, 3));
  return g;
}

/** What all inked things share: the light of the room and the size of the dots. */
export const press = {
  uTime: clock,
  /** size of a dot cell in device pixels */
  uCell: { value: 7 },
  /** tone of the shadows, multiplies the colour */
  uDark: { value: new THREE.Color('#4a4389') },
  /** how much light turns dark into dots and dots into full colour */
  uSteps: { value: new THREE.Vector2(0.22, 0.62) },
  /** share of the lamp's own colour in lit places */
  uTint: { value: 0.75 },
  /** direction from which shiny things catch the light, view space */
  uSpark: { value: new THREE.Vector3(-0.42, 0.72, 0.55).normalize() },
  /** cold light along the edges */
  uRim: { value: new THREE.Color('#6f7bff') },
  uRimK: { value: 0.35 },
  /** moon through a window: direction to it, colour, middle of the window, half its size, its plane (0 = back wall, 1 = side wall) */
  uMoonDir: { value: new THREE.Vector3(0.4, 0.7, -0.6).normalize() },
  uMoon: { value: new THREE.Color(0, 0, 0) },
  uWin: { value: new THREE.Vector4(0, 0, 0, 0) },
  uWinAt: { value: new THREE.Vector2(0, 0) },
  /** depth that counts as far away */
  uFar: { value: 26 },
};

export interface InkOptions {
  /** GLSL for the vertex stage, works on `transformed` with `uTime` */
  sway?: string;
  defs?: string;
  /** GLSL that may change `diffuseColor`, with `vAt` = place on the untouched solid */
  coat?: string;
  coatDefs?: string;
  uniforms?: Record<string, THREE.IUniform>;
  side?: THREE.Side;
  /** no light at all: pure colour (windows, lamps, screens) */
  flat?: boolean;
  /** no outline around it */
  quiet?: boolean;
  /** see-through by a screen of dots, 0 … 1 */
  veil?: number;
  /** nothing in the room can cover it (the reader's hand) */
  front?: boolean;
  /** cut out like a sticker, see `halo` in glass.ts */
  sticker?: boolean;
}

const cache = new Map<string, THREE.MeshLambertMaterial>();

/** The material of all inked geometry. The same options return the same material unless `own`. */
export function ink(o: InkOptions = {}, own = false): THREE.MeshLambertMaterial {
  const key = JSON.stringify([o.sway, o.defs, o.coat, o.coatDefs, o.side, o.flat, o.quiet, o.veil, o.front, o.sticker]);
  const hit = own ? undefined : cache.get(key);
  if (hit) return hit;
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: o.side ?? THREE.FrontSide });
  m.userData.shared = !own;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, press, o.uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec3 finish;\nvarying vec3 vFinish;\nvarying vec3 vAt;\nvarying vec3 vWorld;\nvarying vec3 vWorldN;\nvarying float vDeep;\nuniform float uTime;\nuniform float uFar;\n${o.defs ?? ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvAt = position;\nvFinish = finish;\n${o.sway ?? ''}`)
      .replace(
        '#include <fog_vertex>',
        `vec4 inkWorld = vec4(transformed, 1.0);
        vec3 inkN = objectNormal;
        #ifdef USE_INSTANCING
          inkWorld = instanceMatrix * inkWorld;
          inkN = mat3(instanceMatrix) * inkN;
          vFinish.x = fract(vFinish.x + dot(instanceMatrix[3].xyz, vec3(0.371, 0.717, 0.533)));
        #endif
        inkWorld = modelMatrix * inkWorld;
        vWorld = inkWorld.xyz;
        vWorldN = mat3(modelMatrix) * inkN;
        vFinish.x = fract(vFinish.x + dot(modelMatrix[3].xyz, vec3(0.371, 0.717, 0.533)));
        vDeep = -mvPosition.z / uFar;
        ${o.front ? 'gl_Position.z = gl_Position.z * 0.06 - gl_Position.w * 0.94;' : ''}`,
      );
    s.fragmentShader = `layout(location = 1) out highp vec4 gInfo;\n${s.fragmentShader}`
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vFinish; varying vec3 vAt; varying vec3 vWorld; varying vec3 vWorldN; varying float vDeep;
        uniform float uTime, uCell, uTint, uRimK;
        uniform vec3 uDark, uSpark, uRim, uMoonDir, uMoon;
        uniform vec2 uSteps, uWinAt;
        uniform vec4 uWin;
        ${PRINT}
        ${o.coatDefs ?? ''}`,
      )
      .replace('#include <color_fragment>', `#include <color_fragment>\n${o.veil !== undefined ? `if (dotScreen(gl_FragCoord.xy, uCell * 0.62) < ${(1 - o.veil).toFixed(3)}) discard;` : ''}\n${o.coat ?? ''}\nvec3 inkBase = diffuseColor.rgb;\ndiffuseColor.rgb = vec3(1.0);`)
      .replace(
        /vec3 outgoingLight = [^;]+;/,
        o.flat
          ? 'vec3 outgoingLight = inkBase;'
          : `vec3 lamp = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * PI;
        vec3 wn = normalize(vWorldN) * (gl_FrontFacing ? 1.0 : -1.0);
        lamp += uMoon * moonAt(vWorld) * max(dot(wn, uMoonDir), 0.0);
        float power = max(lamp.r, max(lamp.g, lamp.b));
        vec3 hue = mix(vec3(1.0), lamp / max(power, 0.001), uTint);
        float cover = clamp((power - uSteps.x) / (uSteps.y - uSteps.x), 0.0, 1.0);
        ${o.front ? '// the reader holds a small lamp of his own: the hand never drowns in the dark\nfloat own = smoothstep(-0.35, 0.75, dot(normal, vec3(-0.45, 0.55, 0.7)));\nhue = mix(vec3(1.0, 0.97, 0.9), hue, cover);\ncover = max(cover, own);' : ''}
        float lit = printed(gl_FragCoord.xy, uCell, cover);
        vec3 toneDark = inkBase * uDark;
        vec3 toneLit = inkBase * hue;
        vec3 outgoingLight = mix(toneDark, toneLit, lit);
        // edge light: a clean cold sickle
        vec3 vdir = normalize(vViewPosition);
        float edge = 1.0 - max(dot(vdir, normal), 0.0);
        outgoingLight += uRim * uRimK * smoothstep(0.62, 0.68, edge) * smoothstep(0.15, 0.3, normal.y * 0.6 + normal.x * 0.5) * (0.4 + inkBase);
        // white spot
        float spark = dot(normalize(uSpark + vdir), normal);
        outgoingLight = mix(outgoingLight, vec3(1.0), vFinish.y * smoothstep(0.955, 0.965, spark));
        outgoingLight = mix(outgoingLight, inkBase * 1.08, clamp(vFinish.z, 0.0, 1.0));`,
      )
      .replace('#include <tonemapping_fragment>', '')
      .replace('#include <colorspace_fragment>', `gl_FragColor.rgb = pow(clamp(gl_FragColor.rgb, 0.0, 1.0), vec3(1.0 / 2.2));\ngInfo = vec4(normal.xy * 0.5 + 0.5, clamp(vDeep, 0.0, 1.0), ${o.quiet ? '0.0' : 'vFinish.x'});${o.sticker ? '\ngl_FragColor.a = 0.0;' : ''}`);
  };
  m.customProgramCacheKey = () => `ink:${key}`;
  if (!own) cache.set(key, m);
  return m;
}

/** Dots of the printing screen, in device pixels. */
export const PRINT = /* glsl */ `
float dotScreen(vec2 p, float cell) {
  vec2 q = mat2(0.7071, -0.7071, 0.7071, 0.7071) * p / cell;
  vec2 c = cos(q * 6.2831853);
  return 0.5 + 0.25 * (c.x + c.y);
}
float printed(vec2 p, float cell, float cover) {
  if (cover <= 0.001) return 0.0;
  if (cover >= 0.999) return 1.0;
  float d = dotScreen(p, cell);
  float soft = 1.6 / cell;
  // the ends of the scale are stretched, so dots grow out of nothing instead of popping up
  float t = cover * (1.0 + 2.0 * soft) - soft;
  return smoothstep(1.0 - t - soft, 1.0 - t + soft, d);
}
float moonAt(vec3 w) {
  if (uWin.z <= 0.0) return 0.0;
  vec3 at;
  vec2 q;
  if (uWinAt.y < 0.5) { float k = (uWinAt.x - w.z) / uMoonDir.z; if (k < 0.0) return 0.0; at = w + uMoonDir * k; q = (at.xy - uWin.xy) / uWin.zw; }
  else { float k = (uWinAt.x - w.x) / uMoonDir.x; if (k < 0.0) return 0.0; at = w + uMoonDir * k; q = (at.zy - uWin.xy) / uWin.zw; }
  vec2 a = abs(q);
  if (a.x > 1.0 || a.y > 1.0) return 0.0;
  // the bars of the window
  return step(0.05, a.x) * step(0.05, a.y);
}
`;
