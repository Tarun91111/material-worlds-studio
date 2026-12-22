// The plush bear as a distance function: used for its mesh, and by moves.ts so the Orb rolls on the real head. Plain numbers, no drawing.
import * as THREE from "three";
import { smin, type Sdf } from "../kit/sdf";
import type { V3 } from "../kit/engine";
const cap = (p: V3, a: V3, b: V3, r: number, r2 = r) => { const q = [0, 1, 2].map((i) => p[i] - a[i]), d = [0, 1, 2].map((i) => b[i] - a[i]), h = Math.min(1, Math.max(0, (q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2))); return Math.hypot(q[0] - d[0] * h, q[1] - d[1] * h, q[2] - d[2] * h) - (r + (r2 - r) * h); };
const ell = (p: V3, c: V3, r: V3) => { const q = [0, 1, 2].map((i) => (p[i] - c[i]) / r[i]), L = Math.hypot(...q); return (L - 1) * Math.min(...r); };
/** sitting on y = 0, facing +z; mirror-symmetric */
export const bodySdf: Sdf = (x, y, z) => {
  const p: V3 = [Math.abs(x), y, z];
  let d = smin(ell(p, [0, 1.95, 0], [1.72, 1.95, 1.5]), ell(p, [0, 1.5, 0.35], [1.6, 1.4, 1.35]), 0.6);
  d = smin(d, cap(p, [1.0, 0.8, 0.5], [1.85, 0.74, 2.4], 0.82, 0.7), 0.28);
  d = smin(d, ell(p, [1.95, 0.98, 2.72], [0.82, 0.96, 0.56]), 0.2);
  return smin(d, cap(p, [1.35, 3.0, 0.1], [2.05, 1.55, 1.35], 0.52, 0.6), 0.2);
};
/** centre of the head at the origin */
export const headSdf: Sdf = (x, y, z) => {
  const p: V3 = [Math.abs(x), y, z];
  let d = ell(p, [0, 0, 0], [2.3, 2.05, 2.1]);
  d = smin(d, ell(p, [0, -0.72, 1.62], [1.0, 0.78, 0.86]), 0.35);
  const ear = Math.max(ell(p, [1.72, 1.6, -0.1], [0.86, 0.86, 0.5]), -ell(p, [1.76, 1.62, 0.52], [0.56, 0.56, 0.42]));
  return smin(d, ear, 0.22);
};
/** first point of the head along a direction */
export const onHead = (d: V3): number => { let r = 3.2; for (let i = 0; i < 60; i++) r -= 0.7 * headSdf(d[0] * r, d[1] * r, d[2] * r); return r; };
export const dirOf = (az: number, el: number): V3 => [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
export const EYE_AZ = 0.42, EYE_EL = 0.16, BTN = 0.69, PANE = 0.56;
export const eyeLocal = (s: number) => { const d = dirOf(s * EYE_AZ, EYE_EL), r = onHead(d) + 0.035; return { p: d.map((v) => v * r) as V3, n: d }; };
export const HEAD_AT: V3 = [0, 4.75, 0.15];
/** the hero bear: leans its head back and looks up */
export const HERO = { at: [2.0, 0, -0.7] as V3, yaw: -0.16, tilt: 0.36, s: 1 };
export const heroHead = new THREE.Matrix4().makeTranslation(...HERO.at).multiply(new THREE.Matrix4().makeRotationY(HERO.yaw)).multiply(new THREE.Matrix4().makeTranslation(...HEAD_AT)).multiply(new THREE.Matrix4().makeRotationX(-HERO.tilt));
