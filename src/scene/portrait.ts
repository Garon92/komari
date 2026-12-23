/** Dad's face in a panel of its own: the sleep meter of the game. The colder the paper, the deeper he sleeps. */
import * as THREE from 'three';
import { ball, place, weld } from '../kit/game/three/paint';
import { discard } from '../kit/game/three/stage';
import { Dad, pyjamas, SKIN, torso, type Cap } from './dad';
import { worm } from './forms';
import { ink, tone } from './ink';
import { Press } from './press';
import type { RoomLight } from './scenery';
import { Light } from './view';

const LAMP: RoomLight = { from: [-3.2, 4.2, 6.5], to: [0, 0, 0], cone: 0.5, soft: 0.6, color: '#fff0c8', power: 1.18, sky: '#c4ccff', ground: '#7a5aa0', fill: 0.16, dark: '#6a5cb0', rim: '#8fb0ff', rimK: 0.45, tint: 0.7, air: '#4a5cd8' };

export class Portrait {
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(24, 1, 0.5, 20);
  private press = new Press(4);
  private light = new Light(this.scene, 0);
  private mood = { value: 0 };
  private alarm = { value: 0 };
  private chest: THREE.Mesh;
  /** in the bathroom there is no pyjama to wear */
  private bare: THREE.Mesh;
  private neck = new THREE.Group();
  dad: Dad;
  private cap: Cap = 'none';
  private w = 1;
  private h = 1;
  private ratio = 1;
  private jolt = 0;

  constructor() {
    this.light.set(LAMP);
    this.light.key.castShadow = false;
    const sheet = tone(place(new THREE.PlaneGeometry(16, 16) as THREE.BufferGeometry, { z: -1.7 }), '#4a5cd8', { glow: 1 });
    this.scene.add(
      new THREE.Mesh(
        sheet,
        ink({
          flat: true,
          uniforms: { uMood: this.mood, uAlarm: this.alarm },
          coatDefs: 'uniform float uMood, uAlarm;',
          // calm: night blue with small dots; the lighter he sleeps, the more it burns and shoots rays
          coat: `{ vec2 q = vAt.xy - vec2(0.0, 0.05); float r = length(q); float a = atan(q.y, q.x) / 6.2831853;
            vec3 cold = vec3(0.17, 0.27, 0.78), warm = vec3(1.0, 0.72, 0.16), hot = vec3(1.0, 0.24, 0.2);
            vec3 c = mix(cold, warm, smoothstep(0.18, 0.52, uMood)); c = mix(c, hot, smoothstep(0.6, 0.78, uMood));
            float ray = step(0.5, fract(a * 13.0 + uTime * (0.02 + 0.12 * uAlarm)));
            vec3 light = mix(c, vec3(1.0, 0.96, 0.8), 0.32);
            c = mix(c, light, ray * smoothstep(0.3, 0.5, uMood));
            float d = dotScreen(gl_FragCoord.xy, uCell); float ring = clamp((r - 0.45) / 1.6, 0.0, 1.0);
            c = mix(c, c * vec3(0.62, 0.6, 0.82), smoothstep(1.0 - ring - 0.1, 1.0 - ring + 0.1, d));
            diffuseColor.rgb = c; }`,
        }, true),
      ),
    );
    this.chest = new THREE.Mesh(torso(2.3, 1.7, 1.2), ink({ coat: pyjamas('x', 0.3) }));
    this.chest.position.set(0, -1.32, -0.35);
    this.bare = new THREE.Mesh(
      weld([
        tone(torso(2.3, 1.7, 1.2), SKIN, { part: 'bare' }),
        ...[-0.2, -0.07, 0.07, 0.2].map((x, i) => tone(worm([[x, 0.42, 0.52], [x * 1.3 + 0.04, 0.38, 0.6], [x * 1.5 - 0.02, 0.32, 0.6]], [0.012, 0.012, 0.006], 6, 5), '#5b3a2e', { part: `fuzz${i}` })),
        // foam that has not slid down yet
        ...([[0.86, 0.66, 0.2, 0.2], [0.66, 0.78, 0.24, 0.15], [1.02, 0.5, 0.3, 0.16], [0.84, 0.54, 0.44, 0.13], [-0.98, 0.56, 0.3, 0.14], [-0.86, 0.68, 0.24, 0.1]] as const).map(([x, y, z, k], i) => tone(place(ball(k, 3), { x, y, z }), '#ffffff', { part: `foam${i}`, shine: 0.4 })),
      ]),
      ink(),
    );
    this.bare.position.copy(this.chest.position);
    this.bare.visible = false;
    this.scene.add(this.chest, this.bare, this.neck);
    this.dad = new Dad('none');
    this.neck.add(this.dad.head);
    this.cam.position.set(0, 0.06, 5.2);
    this.cam.lookAt(0, 0.0, 0);
  }

  wear(cap: Cap): void {
    if (cap === this.cap) return;
    this.cap = cap;
    this.bare.visible = cap === 'towel';
    this.chest.visible = !this.bare.visible;
    const old = this.dad;
    this.dad = new Dad(cap === 'nightcapL' ? 'nightcap' : cap);
    Object.assign(this.dad.face, old.face);
    this.dad.bites = old.bites;
    discard(old.head);
    this.neck.add(this.dad.head);
  }

  /** Size in CSS pixels. */
  resize(w: number, h: number, ratio: number): void {
    if (w === this.w && h === this.h && ratio === this.ratio) return;
    this.w = w;
    this.h = h;
    this.ratio = ratio;
    this.press.resize(Math.max(8, Math.round(w * ratio)), Math.max(8, Math.round(h * ratio)), ratio);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }

  /** He heard something. */
  hear(k: number): void {
    this.jolt = Math.max(this.jolt, Math.min(1, k));
  }

  update(dt: number, t: number, level: number, breath: number, awake: boolean): void {
    this.mood.value += (level / 100 - this.mood.value) * Math.min(1, dt * 6);
    this.alarm.value = awake ? 1 : 0;
    this.jolt = Math.max(0, this.jolt - dt * 3.2);
    this.chest.scale.set(1 + 0.02 * breath, 1 + 0.05 * breath, 1 + 0.05 * breath);
    this.bare.scale.copy(this.chest.scale);
    const shake = awake ? 1 : this.jolt;
    this.neck.position.set(Math.sin(t * 61) * 0.035 * shake, 0.035 * breath - 0.06 + Math.sin(t * 47) * 0.03 * shake, awake ? 0.35 : 0);
    // he sleeps with the head on his shoulder
    this.neck.rotation.z = awake ? Math.sin(t * 40) * 0.03 : -0.13 + 0.03 * Math.sin(t * 0.7);
    this.neck.rotation.x = awake ? 0 : 0.1 - 0.08 * breath;
    this.dad.update(dt);
  }

  /** Print it over the finished page; x, y = its top left corner in CSS pixels. */
  render(r: THREE.WebGLRenderer, x: number, y: number, page: number): void {
    const { ratio } = this;
    // whole device pixels, or the lines get soft
    const left = Math.round(x * ratio) / ratio;
    const bottom = Math.round((page - y - this.h) * ratio) / ratio;
    this.press.origin.set(left * ratio, bottom * ratio);
    this.light.apply();
    r.setViewport(left, bottom, this.w, this.h);
    r.setScissor(left, bottom, this.w, this.h);
    r.setScissorTest(true);
    this.press.render(r, this.scene, this.cam);
    r.setScissorTest(false);
    const s = r.getSize(new THREE.Vector2());
    r.setViewport(0, 0, s.x, s.y);
  }
}
