// Small tools for part 3: a camera that rides in a moving frame (forward, side, up), rolling turns, and a pass-safe way to squash.
import * as THREE from "three";
import type { V3 } from "../kit/engine";
import { clamp, keys, keys3 } from "../film/anim";
import { add3, arr, unit, vec } from "../s2/rig";

export const G = 18;
/** a moving frame: f forward, r side, u up (all unit, world space) */
export type Frame = { f: V3; r: V3; u: V3 };
export const inFrame = (F: Frame, v: V3): V3 => [F.f[0] * v[0] + F.r[0] * v[1] + F.u[0] * v[2], F.f[1] * v[0] + F.r[1] * v[1] + F.u[1] * v[2], F.f[2] * v[0] + F.r[2] * v[1] + F.u[2] * v[2]];
export const toFrame = (F: Frame, w: V3): V3 => [w[0] * F.f[0] + w[1] * F.f[1] + w[2] * F.f[2], w[0] * F.r[0] + w[1] * F.r[1] + w[2] * F.r[2], w[0] * F.u[0] + w[1] * F.u[1] + w[2] * F.u[2]];
export type FShot = { t: number; off: V3; look: V3; up: V3; fov: number; lens?: number };
/** camera keys given in the frame of the anchor: offsets are (forward, side, up) */
export const frameRig = (k: FShot[], anchor: (t: number) => V3, frame: (t: number) => Frame) => {
  const o = keys3(k.map((s) => [s.t, s.off])), l = keys3(k.map((s) => [s.t, s.look])), u = keys3(k.map((s) => [s.t, s.up])), f = keys(k.map((s) => [s.t, s.fov])), e = keys(k.map((s) => [s.t, s.lens ?? 0.02]));
  return (t: number): number[] => { const F = frame(t), a = anchor(t); return [...add3(a, inFrame(F, o(t))), ...add3(a, inFrame(F, l(t))), ...unit(inFrame(F, u(t))), f(t), e(t)]; };
};
/** arc-length share of a path between a and b, so a rolling ball turns in step with the ground it covers */
export const along = (f: (t: number) => V3, a: number, b: number) => { const n = 120, L = [0]; for (let i = 1; i <= n; i++) { const p = f(a + ((b - a) * (i - 1)) / n), q = f(a + ((b - a) * i) / n); L.push(L[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])); } return { len: L[n], at: (t: number) => { const x = clamp((t - a) / (b - a)) * n, i = Math.min(n - 1, Math.floor(x)); return (L[i] + (L[i + 1] - L[i]) * (x - i)) / L[n]; } }; };
export type Spin = { a: number; b: number; axis: V3; turns: number; way: (t: number) => number };
/** whole turns between two moments, so the face comes back to the camera at the end */
export const spin = (f: (t: number) => V3, a: number, b: number, axis: V3, turns?: number): Spin => { const w = along(f, a, b); return { a, b, axis: unit(axis), turns: turns ?? Math.max(1, Math.round(w.len / Math.PI)), way: w.at }; };
export const turn = (q: THREE.Quaternion, t: number, l: Spin[]) => { for (const s of l) if (t > s.a && t < s.b) q.premultiply(new THREE.Quaternion().setFromAxisAngle(vec(s.axis), s.way(t) * s.turns * Math.PI * 2)); return q; };
/** the axis a ball rolls about when it moves along d on a surface with normal n */
export const rollAxis = (d: V3, n: V3 = [0, 1, 0]): V3 => arr(vec(n).cross(vec(d)).normalize());
/** a rolling ball's turn, kept as a table at 240 Hz from t0 to t1 (pure function of t afterwards) */
export const rollTable = (p: (t: number) => V3, t0: number, t1: number, start = new THREE.Quaternion(), r = 0.5) => {
  const hz = 240, n = Math.ceil((t1 - t0) * hz) + 1, tab: THREE.Quaternion[] = [], q = start.clone();
  for (let i = 0; i < n; i++) { if (i) { const a = p(t0 + (i - 1) / hz), b = p(t0 + i / hz), h = Math.hypot(b[0] - a[0], b[2] - a[2]), d: V3 = h > 1e-5 ? [b[0] - a[0], 0, b[2] - a[2]] : [0, 0, 1], L = dist(a, b); if (L > 1e-9) q.premultiply(new THREE.Quaternion().setFromAxisAngle(vec(rollAxis(d)), L / r)); } tab.push(q.clone()); }
  return (t: number, out: THREE.Quaternion) => { const x = clamp((t - t0) * hz, 0, n - 1.0001), i = Math.floor(x); return out.slerpQuaternions(tab[i], tab[i + 1], x - i); };
};
/** squash along n by k (k > 0 flat), without breaking the object's own turn */
const QZ = new THREE.Quaternion(), S = new THREE.Matrix4(), R = new THREE.Matrix4(), RI = new THREE.Matrix4(), Q = new THREE.Matrix4();
export const put = (o: THREE.Object3D, p: V3, q: THREE.Quaternion, n: V3 | null = null, k = 0, s = 1) => {
  o.matrixAutoUpdate = false; o.matrix.makeRotationFromQuaternion(q); if (s !== 1) o.matrix.scale(new THREE.Vector3(s, s, s));
  if (n && Math.abs(k) > 1e-3) { QZ.setFromUnitVectors(new THREE.Vector3(0, 0, 1), vec(n).normalize()); R.makeRotationFromQuaternion(QZ); RI.copy(R).invert(); const w = 1 / Math.sqrt(1 - k); S.makeScale(w, w, 1 - k); Q.copy(R).multiply(S).multiply(RI); o.matrix.premultiply(Q); }
  o.matrix.setPosition(...p); o.matrixWorldNeedsUpdate = true;
};
/** a soft squash pulse at time `at` */
export const pulse = (t: number, at: number, up = 0.03, down = 0.09) => (t < at ? clamp(1 - (at - t) / up) : Math.exp(-(t - at) / (down * 0.45)) * Math.cos(((t - at) / down) * 2.2));
/** deterministic random */
export const rand = (seed: number) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
export const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const camPos = (c: number[]): V3 => [c[0], c[1], c[2]];
