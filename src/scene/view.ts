/** Camera, lamp and print of one room. */
import * as THREE from 'three';
import type { P3, Size } from '../game/place';
import { press as inks } from './ink';
import type { RoomLight } from './scenery';

/**
 * The page of the comic is a window into the room: the back wall fits the window exactly and stays put, while the
 * eye may move a little, so things in front shift against it.
 */
export class Eye extends THREE.Camera {
  private at = new THREE.Vector3();
  zoom = 1;
  focus: [number, number] = [0, 0];
  /** the window moved over the wall, units: something else lies over a part of the page */
  pan: [number, number] = [0, 0];

  aim(size: Size, dx = 0, dy = 0): void {
    const [ex, ey, ez] = size.eye;
    this.at.set(ex + dx, ey + dy, ez);
    const n = 0.5;
    const k = n / ez;
    const z = 1 / this.zoom;
    const cx = this.focus[0];
    const cy = this.focus[1];
    const [px, py] = this.pan;
    const l = cx + (size.left + px - cx) * z;
    const r = cx + (size.right + px - cx) * z;
    const b = cy + (size.bottom + py - cy) * z;
    const t = cy + (size.top + py - cy) * z;
    this.projectionMatrix.makePerspective((l - this.at.x) * k, (r - this.at.x) * k, (t - this.at.y) * k, (b - this.at.y) * k, n, ez + 6);
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
    this.position.copy(this.at);
    this.updateMatrixWorld(true);
  }

  /** Point of the back wall under a place of the picture (−1 … 1). */
  onWall(size: Size, u: number, v: number): [number, number] {
    const z = 1 / this.zoom;
    const x = size.left + this.pan[0] + ((u + 1) / 2) * size.w;
    const y = size.bottom + this.pan[1] + ((v + 1) / 2) * size.h;
    return [this.focus[0] + (x - this.focus[0]) * z, this.focus[1] + (y - this.focus[1]) * z];
  }

  /** Where a point of the room is seen: shares of the picture from its top left corner. */
  onPage(size: Size, p: ArrayLike<number>): [number, number] {
    const k = this.at.z / (this.at.z - p[2]!);
    const x = this.at.x + (p[0]! - this.at.x) * k;
    const y = this.at.y + (p[1]! - this.at.y) * k;
    return [((x - this.focus[0]) * this.zoom + this.focus[0] - size.left - this.pan[0]) / size.w, 1 - ((y - this.focus[1]) * this.zoom + this.focus[1] - size.bottom - this.pan[1]) / size.h];
  }

  get from(): P3 {
    return [this.at.x, this.at.y, this.at.z];
  }
}

/** The lamp of the room and everything the printed colours depend on. */
export class Light {
  readonly key = new THREE.SpotLight('#fff', 1, 0, 0.6, 0.4, 0);
  readonly fill = new THREE.HemisphereLight('#fff', '#fff', 0.1);
  private base = 1;
  private is: RoomLight | null = null;

  constructor(scene: THREE.Scene, shadow = 2048) {
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(shadow, shadow);
    this.key.shadow.bias = -0.0016;
    this.key.shadow.normalBias = 0.022;
    this.key.shadow.camera.near = 2;
    this.key.shadow.camera.far = 26;
    scene.add(this.key, this.key.target, this.fill);
  }

  set(l: RoomLight): void {
    this.key.position.set(...l.from);
    this.key.target.position.set(...l.to);
    this.key.angle = l.cone;
    this.key.penumbra = l.soft ?? 0.4;
    this.key.color.set(l.color);
    this.base = l.power;
    this.key.intensity = l.power;
    this.fill.color.set(l.sky);
    this.fill.groundColor.set(l.ground);
    this.fill.intensity = l.fill;
    this.is = l;
  }

  /** The printed colours of this room; has to be done before every picture when there are more of them. */
  apply(): void {
    const l = this.is;
    if (!l) return;
    inks.uDark.value.set(l.dark);
    inks.uTint.value = l.tint ?? 0.75;
    inks.uRim.value.set(l.rim ?? '#6f7bff');
    inks.uRimK.value = l.rimK ?? 0.35;
    if (l.moon) {
      inks.uMoonDir.value.set(...l.moon.to).normalize();
      inks.uMoon.value.set(l.moon.color);
      inks.uWin.value.set(...l.moon.win);
      inks.uWinAt.value.set(l.moon.at, l.moon.side ? 1 : 0);
    } else {
      inks.uMoon.value.setRGB(0, 0, 0);
      inks.uWin.value.set(0, 0, 0, 0);
    }
    const spark = new THREE.Vector3(...l.from).sub(new THREE.Vector3(...l.to)).normalize();
    inks.uSpark.value.set(spark.x * 0.9, spark.y, spark.z * 0.8).normalize();
  }

  /** flicker of a fire or a screen, 1 = as it should be */
  flicker(k: number): void {
    this.key.intensity = this.base * k;
  }
}
