/**
 * The press: the scene is drawn twice at once, as colour and as a map of parts, and then printed. Lines run where
 * one part meets another, where a surface breaks or where something stands far in front of something else.
 */
import * as THREE from 'three';
import { GLASS, over } from './glass';
import { press as inks } from './ink';

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor, tInfo;
uniform vec2 uPx, uShift;
uniform float uLine, uRatio, uFade, uFlash;
uniform vec3 uInk, uPaper;
uniform float uGloom, uCell;
uniform vec2 uGloomAt;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec3 unpackN(vec2 e){ vec2 n = e * 2.0 - 1.0; return vec3(n, sqrt(max(0.0, 1.0 - dot(n, n)))); }
float apart(vec4 a, vec3 na, vec4 b){
  // part number 0 = steam, smoke and other things without a line
  if (min(a.a, b.a) < 0.006) return 0.0;
  float id = smoothstep(0.004, 0.012, abs(a.a - b.a));
  float bend = smoothstep(0.32, 0.62, 1.0 - dot(na, unpackN(b.xy)));
  float gap = smoothstep(0.014, 0.024, abs(a.z - b.z));
  return max(id, max(bend, gap));
}
void main(){
  vec2 css = vUv / uPx / uRatio;
  // a hand that is not a ruler
  vec2 shake = (vec2(noise(css * 0.045), noise(css * 0.045 + 71.0)) - 0.5) * 1.5;
  float press = 0.72 + 0.62 * noise(css * 0.03 + 13.0);
  vec2 at = vUv + shake * uPx * uRatio;
  vec4 a = texture2D(tInfo, at);
  vec3 na = unpackN(a.xy);
  float d = 0.0;
  vec2 r = uPx * uLine * press;
  d += apart(a, na, texture2D(tInfo, at + r * vec2(1.0, 0.0)));
  d += apart(a, na, texture2D(tInfo, at + r * vec2(-1.0, 0.0)));
  d += apart(a, na, texture2D(tInfo, at + r * vec2(0.0, 1.0)));
  d += apart(a, na, texture2D(tInfo, at + r * vec2(0.0, -1.0)));
  d += apart(a, na, texture2D(tInfo, at + r * vec2(0.707, 0.707)));
  d += apart(a, na, texture2D(tInfo, at + r * vec2(-0.707, 0.707)));
  d += apart(a, na, texture2D(tInfo, at + r * vec2(0.707, -0.707)));
  d += apart(a, na, texture2D(tInfo, at + r * vec2(-0.707, -0.707)));
  float line = smoothstep(0.6, 2.6, d);
  // the colour plate never sits quite under the line plate
  vec3 col = texture2D(tColor, vUv + uShift * uPx * uRatio).rgb;
  col = mix(col, uInk, line);
  // paper
  float grain = noise(css * 0.9) * 0.6 + noise(css * 0.23) * 0.4;
  col *= 0.965 + 0.05 * grain;
  if (uGloom > 0.001) {
    vec2 g = (vUv - uGloomAt) / uPx * min(uPx.x, uPx.y);
    float far = clamp(smoothstep(0.3, 1.25, length(g) + 0.25 * uGloom) * uGloom, 0.0, 1.0);
    vec2 q = cos(mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / (uCell * 1.7) * 6.2831853);
    float s = 0.5 + 0.25 * (q.x + q.y);
    col = mix(col, uInk * vec3(1.2, 1.1, 1.5), 0.3 * far + 0.7 * smoothstep(1.0 - far * 1.2 - 0.09, 1.0 - far * 1.2 + 0.09, s) * step(0.02, far));
  }
  col = mix(col, uPaper, uFlash);
  col = mix(uInk, col, uFade);
  gl_FragColor = vec4(col, 1.0);
}`;

export class Press {
  readonly target: THREE.WebGLRenderTarget;
  /** corner of the picture on the canvas in device pixels, for small pictures over a big one */
  readonly origin = new THREE.Vector2();
  private cell = 7;
  private quad: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private scene = new THREE.Scene();
  readonly u;

  constructor(samples = 4) {
    this.target = new THREE.WebGLRenderTarget(4, 4, { count: 2, samples, depthBuffer: true, stencilBuffer: false });
    this.target.textures[0]!.minFilter = this.target.textures[0]!.magFilter = THREE.LinearFilter;
    this.target.textures[1]!.minFilter = this.target.textures[1]!.magFilter = THREE.NearestFilter;
    this.u = {
      tColor: { value: this.target.textures[0]! },
      tInfo: { value: this.target.textures[1]! },
      uPx: { value: new THREE.Vector2() },
      uRatio: { value: 1 },
      /** width of the line in device pixels */
      uLine: { value: 2 },
      uShift: { value: new THREE.Vector2(0.9, 0.5) },
      uInk: { value: new THREE.Color().setRGB(0.075, 0.055, 0.15) },
      uPaper: { value: new THREE.Color().setRGB(1, 0.98, 0.93) },
      uFade: { value: 1 },
      uFlash: { value: 0 },
      /** 0 … 1 darkness in dots that closes in from the edges, and the place it leaves alone (shares, y up) */
      uGloom: { value: 0 },
      uGloomAt: { value: new THREE.Vector2(0.5, 0.5) },
      uCell: { value: 7 },
    };
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    this.quad = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, depthTest: false, depthWrite: false }));
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  /** Size in device pixels; `ratio` = device pixels per CSS pixel. */
  resize(w: number, h: number, ratio: number): void {
    this.target.setSize(w, h);
    this.u.uPx.value.set(1 / w, 1 / h);
    this.u.uRatio.value = ratio;
    this.u.uLine.value = Math.max(1.1, 1.35 * ratio);
    this.cell = Math.max(4.5, 5.2 * ratio);
  }

  render(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, to: THREE.WebGLRenderTarget | null = null): void {
    inks.uCell.value = this.u.uCell.value = this.cell;
    over.uPx.value.copy(this.u.uPx.value);
    over.uOrigin.value.copy(this.origin);
    over.uRatio.value = this.u.uRatio.value;
    over.tInfo.value = this.target.textures[1]!;
    over.tColor.value = this.target.textures[0]!;
    cam.layers.set(0);
    r.setRenderTarget(this.target);
    r.render(scene, cam);
    r.setRenderTarget(to);
    r.render(this.scene, this.cam);
    // wings, bubbles, light: over the finished print
    const { background } = scene;
    const { autoClear, shadowMap } = r;
    const shadows = shadowMap.autoUpdate;
    scene.background = null;
    r.autoClear = false;
    shadowMap.autoUpdate = false;
    cam.layers.set(GLASS);
    r.render(scene, cam);
    cam.layers.set(0);
    scene.background = background;
    r.autoClear = autoClear;
    shadowMap.autoUpdate = shadows;
  }
}
