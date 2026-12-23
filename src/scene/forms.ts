/** Shapes that the kit does not have: things that bend, bulge and taper. */
import * as THREE from 'three';
import { ball, place, rbox, weld, type Place } from '../kit/game/three/paint';

export type G = THREE.BufferGeometry;
export type P3 = readonly [number, number, number];

const A = new THREE.Vector3();
const B = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const Q = new THREE.Quaternion();

/** Soft normals over points that share a place, whatever the triangles say. */
export function soften<T extends G>(g: T): T {
  g.computeVertexNormals();
  const p = g.attributes.position!;
  const n = g.attributes.normal!;
  const map = new Map<string, [number, number, number]>();
  const key = (i: number) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for (let i = 0; i < p.count; i++) {
    const k = key(i);
    const s = map.get(k) ?? [0, 0, 0];
    s[0] += n.getX(i);
    s[1] += n.getY(i);
    s[2] += n.getZ(i);
    map.set(k, s);
  }
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = map.get(key(i))!;
    const l = Math.hypot(x, y, z) || 1;
    n.setXYZ(i, x / l, y / l, z / l);
  }
  return g;
}

/** Push every point of a solid somewhere else; `fn` changes the vector in place. */
export function mould<T extends G>(g: T, fn: (v: THREE.Vector3) => void, smooth = true): T {
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    A.fromBufferAttribute(p, i);
    fn(A);
    p.setXYZ(i, A.x, A.y, A.z);
  }
  p.needsUpdate = true;
  return smooth ? soften(g) : (g.computeVertexNormals(), g);
}

/** Straight stick between two points. */
export function rod(a: P3, b: P3, r: number, r2 = r, n = 8): G {
  A.set(...a);
  B.set(...b);
  const len = A.distanceTo(B);
  const g = new THREE.CylinderGeometry(r2, r, len, n, 1);
  Q.setFromUnitVectors(UP, B.clone().sub(A).normalize());
  g.applyQuaternion(Q);
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}

/** Round-ended capsule standing on y, centred. */
export const pill = (r: number, h: number, n = 12): G => new THREE.CapsuleGeometry(r, Math.max(0.001, h - 2 * r), 5, n);

/** A worm through the points: radius goes through `radii`, evenly spread along the way. Ends are round. */
export function worm(points: readonly P3[], radii: readonly number[], rings = 20, sides = 10, closed = false): G {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed, 'centripetal');
  const frames = curve.computeFrenetFrames(rings, closed);
  const pos: number[] = [];
  const idx: number[] = [];
  const at = (t: number): number => {
    const x = t * (radii.length - 1);
    const i = Math.min(radii.length - 2, Math.floor(x));
    if (radii.length === 1) return radii[0]!;
    const f = x - i;
    return radii[i]! * (1 - f) + radii[i + 1]! * f;
  };
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const c = curve.getPointAt(t);
    const r = at(t);
    const n = frames.normals[i]!;
    const b = frames.binormals[i]!;
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      pos.push(c.x + (n.x * Math.cos(a) + b.x * Math.sin(a)) * r, c.y + (n.y * Math.cos(a) + b.y * Math.sin(a)) * r, c.z + (n.z * Math.cos(a) + b.z * Math.sin(a)) * r);
    }
  }
  for (let i = 0; i < rings; i++)
    for (let k = 0; k < sides; k++) {
      const a = i * sides + k;
      const b = i * sides + ((k + 1) % sides);
      idx.push(a, b, a + sides, b, b + sides, a + sides);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (closed) return g;
  const ends = [0, 1].map((t) => {
    const r = at(t);
    const c = curve.getPointAt(t);
    const e = ball(Math.max(0.0005, r * 0.995), 1);
    e.translate(c.x, c.y, c.z);
    return e;
  });
  return bare([g, ...ends]);
}

/** A worm in stripes: neighbours share their border, so nothing pokes through. `paint` gives stripe number i its colours. */
export function bands(points: readonly P3[], radius: (t: number) => number, n: number, paint: (g: G, i: number) => G, sides = 18, each = 4): G[] {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const rings = n * each;
  const frames = curve.computeFrenetFrames(rings, false);
  const pos = new Float32Array((rings + 1) * sides * 3);
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const c = curve.getPointAt(t);
    const r = radius(t);
    const N = frames.normals[i]!;
    const Bn = frames.binormals[i]!;
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      pos.set([c.x + N.x * x + Bn.x * y, c.y + N.y * x + Bn.y * y, c.z + N.z * x + Bn.z * y], (i * sides + k) * 3);
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < rings; i++)
    for (let k = 0; k < sides; k++) {
      const a = i * sides + k;
      const b = i * sides + ((k + 1) % sides);
      idx.push(a, b, a + sides, b, b + sides, a + sides);
    }
  const whole = new THREE.BufferGeometry();
  whole.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  whole.setIndex(idx);
  whole.computeVertexNormals();
  const nor = whole.attributes.normal!.array as Float32Array;
  const out: G[] = [];
  const per = (each * sides * 6);
  for (let i = 0; i < n; i++) {
    const g = new THREE.BufferGeometry();
    const from = i * each * sides * 3;
    const to = ((i + 1) * each + 1) * sides * 3;
    g.setAttribute('position', new THREE.BufferAttribute(pos.slice(from, to), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor.slice(from, to), 3));
    g.setIndex(idx.slice(i * per, (i + 1) * per).map((v) => v - i * each * sides));
    out.push(paint(g, i));
  }
  for (const t of [0, 1]) {
    const c = curve.getPointAt(t);
    const e = ball(Math.max(0.0005, radius(t) * 0.99), 2);
    e.translate(c.x, c.y, c.z);
    out.push(paint(e, t ? n - 1 : 0));
  }
  return out;
}

/** Is a point inside a closed outline? */
export function inside(pts: readonly (readonly [number, number])[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[i]!;
    const [bx, by] = pts[j]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

/** Merge unpainted solids into one that is painted as a whole. */
export function bare(list: G[]): G {
  const w = weld(list);
  w.deleteAttribute('color');
  w.deleteAttribute('finish');
  return w;
}

/** Cushion: a box whose sides bulge. */
export function cushion(w: number, h: number, d: number, puff = 0.5, seg = 8): G {
  const g = new THREE.BoxGeometry(w, h, d, seg, Math.max(2, Math.round(seg / 2)), seg);
  return mould(g, (v) => {
    const x = (v.x / w) * 2;
    const z = (v.z / d) * 2;
    const y = (v.y / h) * 2;
    // corners pull in, the middle swells
    const k = 1 - 0.1 * (x * x * z * z);
    const fat = Math.max(0.08, (1 - Math.abs(x) ** 3) * (1 - Math.abs(z) ** 3)) ** puff;
    v.set(v.x * k * (1 - 0.06 * y * y), v.y * fat, v.z * k * (1 - 0.06 * y * y));
  });
}

/** Same thing mirrored to the other side as well. */
export const pair = (make: (side: 1 | -1) => G): G[] => [make(1), make(-1)];

/** Many copies of a small solid welded together. */
export const scatter = (make: (i: number) => G, places: readonly Place[]): G[] => places.map((p, i) => place(make(i), p));

/** Plank with slightly soft edges, the workhorse of furniture. */
export const plank = (w: number, h: number, d: number, r = 0.03): G => rbox(w, h, d, r, 2);

/** Flat shape cut from paper, facing +z. */
export function cut(outline: readonly (readonly [number, number])[], holes: readonly (readonly (readonly [number, number])[])[] = [], smooth = false): G {
  const line = (pts: readonly (readonly [number, number])[], s: THREE.Path) => {
    if (smooth) {
      s.moveTo(pts[0]![0], pts[0]![1]);
      s.splineThru([...pts.slice(1), pts[0]!].map(([x, y]) => new THREE.Vector2(x, y)));
    } else pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  };
  const s = new THREE.Shape();
  line(outline, s);
  for (const h of holes) {
    const p = new THREE.Path();
    line(h, p);
    s.holes.push(p);
  }
  const g = new THREE.ShapeGeometry(s, 10);
  g.deleteAttribute('uv');
  return g;
}
