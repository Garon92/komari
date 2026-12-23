/**
 * See-through things: wings, bubbles, nets, halos. They are drawn over the finished print, so they blend properly
 * and bring their own outline; what stands in front of them is found out from the map of parts.
 */
import * as THREE from 'three';
import { press } from './ink';

/** layer of everything that goes over the print */
export const GLASS = 1;

export const over = {
  tInfo: { value: null as THREE.Texture | null },
  uPx: { value: new THREE.Vector2() },
  uRatio: { value: 1 },
  uInk: { value: new THREE.Color().setRGB(0.075, 0.055, 0.15) },
};

/** GLSL: hides what is behind the print. `vDeep` = depth of the fragment in shares of uFar. */
export const BEHIND = /* glsl */ `
uniform sampler2D tInfo; uniform vec2 uPx; uniform float uRatio; uniform vec3 uInk;
bool behind(float deep, float give) { return deep > texture2D(tInfo, gl_FragCoord.xy * uPx).z + give; }
`;

export interface GlassOptions {
  alpha: number;
  sway?: string;
  /** outline and spot of a ball instead of a painted edge */
  round?: boolean;
  /** extra tolerance in depth, shares of uFar */
  give?: number;
}

const cache = new Map<string, THREE.ShaderMaterial>();

/** Geometry painted with `tone`; the shine channel is the distance to the edge, 1 = on the outline. */
export function glass(o: GlassOptions): THREE.ShaderMaterial {
  const key = JSON.stringify(o);
  const hit = cache.get(key);
  if (hit) return hit;
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: o.round ? THREE.FrontSide : THREE.DoubleSide,
    uniforms: { ...over, uTime: press.uTime, uFar: press.uFar },
    vertexShader: `attribute vec3 finish; attribute vec3 color; varying vec3 vC; varying vec3 vF; varying float vDeep; varying vec3 vN; varying vec3 vV; uniform float uTime, uFar;
      void main(){ vec3 transformed = position; ${o.sway ?? ''} vC = color; vF = finish; vec4 mv = modelViewMatrix * vec4(transformed, 1.0); vDeep = -mv.z / uFar; vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `precision highp float; varying vec3 vC; varying vec3 vF; varying float vDeep; varying vec3 vN; varying vec3 vV; ${BEHIND}
      void main(){ if (behind(vDeep, ${(o.give ?? 0.004).toFixed(4)})) discard;
        vec3 c = pow(vC, vec3(1.0 / 2.2)); float a = ${o.alpha.toFixed(3)};
        ${
          o.round
            ? `float e = 1.0 - max(dot(normalize(vN), normalize(vV)), 0.0); float w = fwidth(e) * 1.2; float line = smoothstep(0.80 - w, 0.80 + w, e);
        float spot = smoothstep(0.93, 0.95, dot(normalize(vN), normalize(vec3(-0.5, 0.62, 0.6)))); c = mix(c, vec3(1.0), spot); a = mix(a, 0.95, spot); a = mix(a * (0.5 + e), 1.0, line); c = mix(c, uInk, line);`
            : `float w = fwidth(vF.y); float px = (1.0 - vF.y) / max(w, 1e-5); float line = 1.0 - smoothstep(1.2 * uRatio, 1.9 * uRatio, px); c = mix(c, uInk, line); a = mix(a, 1.0, line);`
        }
        gl_FragColor = vec4(c, a); }`,
  });
  m.userData.shared = true;
  cache.set(key, m);
  return m;
}
