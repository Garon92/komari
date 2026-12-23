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
  /** the colours; alpha 0 = something cut out like a sticker */
  tColor: { value: null as THREE.Texture | null },
  uPx: { value: new THREE.Vector2() },
  uOrigin: { value: new THREE.Vector2() },
  uRatio: { value: 1 },
  uInk: { value: new THREE.Color().setRGB(0.075, 0.055, 0.15) },
};

/** GLSL: hides what is behind the print. `vDeep` = depth of the fragment in shares of uFar. */
export const BEHIND = /* glsl */ `
uniform sampler2D tInfo; uniform vec2 uPx, uOrigin; uniform float uRatio; uniform vec3 uInk;
bool behind(float deep, float give) { return deep > texture2D(tInfo, (gl_FragCoord.xy - uOrigin) * uPx).z + give; }
`;

export interface GlassOptions {
  alpha: number;
  sway?: string;
  /** outline and spot of a ball instead of a painted edge */
  round?: boolean;
  /** extra tolerance in depth, shares of uFar */
  give?: number;
  /** steam and smoke: a screen of dots that covers this share, 0 … 1 */
  dots?: number;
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
    side: o.round || o.dots ? THREE.FrontSide : THREE.DoubleSide,
    uniforms: { ...over, uTime: press.uTime, uFar: press.uFar, uCell: press.uCell },
    vertexShader: `attribute vec3 finish; attribute vec3 color; varying vec3 vC; varying vec3 vF; varying float vDeep; varying vec3 vN; varying vec3 vV; uniform float uTime, uFar;
      void main(){ vec3 transformed = position; ${o.sway ?? ''} vC = color; vF = finish; vec4 mv = modelViewMatrix * vec4(transformed, 1.0); vDeep = -mv.z / uFar; vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `precision highp float; varying vec3 vC; varying vec3 vF; varying float vDeep; varying vec3 vN; varying vec3 vV; uniform float uCell; ${BEHIND}
      void main(){ if (behind(vDeep, ${(o.give ?? 0.004).toFixed(4)})) discard;
        vec3 c = pow(vC, vec3(1.0 / 2.2)); float a = ${o.alpha.toFixed(3)};
        ${
          o.dots
            ? `vec2 q = cos(mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / (uCell * 0.8) * 6.2831853); float d = 0.5 + 0.25 * (q.x + q.y);
        a *= smoothstep(${(1 - o.dots).toFixed(3)} - 0.12, ${(1 - o.dots).toFixed(3)} + 0.12, d);`
            : o.round
            ? `float e = 1.0 - max(dot(normalize(vN), normalize(vV)), 0.0); float w = fwidth(e) * 1.2; float line = smoothstep(0.80 - w, 0.80 + w, e);
        float spot = smoothstep(0.93, 0.95, dot(normalize(vN), normalize(vec3(-0.5, 0.62, 0.6)))); c = mix(c, vec3(1.0), spot); a = mix(a, 0.95, spot); a = mix(a * (0.5 + e), 1.0, line); c = mix(c, uInk, line);`
            : `float w = fwidth(vF.y); float px = (1.0 - vF.y) / max(w, 1e-5); float line = 1.0 - smoothstep(1.2 * uRatio, 1.9 * uRatio, px); c = mix(c, uInk, line); a = mix(a, 1.0, line) * smoothstep(0.0, 1.0, px);`
        }
        gl_FragColor = vec4(c, a); }`,
  });
  m.userData.shared = true;
  cache.set(key, m);
  return m;
}

/** The white edge of a sticker, drawn on a card that covers it; the shape is read from the finished print. */
export const halo = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  depthTest: false,
  uniforms: { ...over, uHalo: { value: new THREE.Vector4(1, 1, 1, 1) } },
  vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `precision highp float; uniform sampler2D tColor; uniform vec2 uPx, uOrigin; uniform float uRatio; uniform vec4 uHalo;
    float cut(vec2 uv) { return 1.0 - texture2D(tColor, uv).a; }
    void main(){
      vec2 uv = (gl_FragCoord.xy - uOrigin) * uPx;
      vec2 r = uPx * uRatio;
      float near = cut(uv);
      float far = 0.0;
      for (int i = 0; i < 12; i++) {
        float a = float(i) * 0.5235988;
        vec2 d = vec2(cos(a), sin(a)) * r;
        near = max(near, cut(uv + d * 1.7));
        far = max(far, max(cut(uv + d * 3.1), cut(uv + d * 4.3)));
      }
      float k = smoothstep(0.12, 0.6, far) * (1.0 - smoothstep(0.25, 0.7, near));
      if (k < 0.01) discard;
      gl_FragColor = vec4(uHalo.rgb, uHalo.a * k); }`,
});
halo.userData.shared = true;

const CARD = new THREE.PlaneGeometry(1, 1);
CARD.userData.shared = true;

/** Gives the white edge to whatever is painted with `ink({ sticker: true })` in front of it. Always faces the reader. */
export class Card extends THREE.Mesh {
  /** 0 = no edge (in the dark), 1 = full */
  lit = 1;

  constructor(w: number, h: number) {
    super(CARD, halo);
    this.scale.set(w, h, 1);
    this.layers.set(GLASS);
    this.renderOrder = -1;
  }

  override onBeforeRender = (): void => {
    halo.uniforms.uHalo!.value.w = this.lit;
    halo.uniformsNeedUpdate = true;
  };
}
