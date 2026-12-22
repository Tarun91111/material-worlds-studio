// Small tools for this part: paths through knots with given speeds, cameras that ride along with an anchor, a gaussian that rounds off every corner of a camera move.
import * as THREE from "three";
import type { Cam, V3 } from "../kit/engine";
import { keys, keys3, mix } from "../film/anim";

export const D = Math.PI / 180;
export const vec = (v: V3) => new THREE.Vector3(...v);
export const arr = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
export const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const len3 = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const dist3 = (a: V3, b: V3) => len3(add3(a, b, -1));
export const unit = (a: V3): V3 => { const L = len3(a) || 1; return [a[0] / L, a[1] / L, a[2] / L]; };
/** v = speed through the knot; i and o = speed coming in and going out, for a hit */
export type Knot = { t: number; p: V3; v?: V3; i?: V3; o?: V3 };
export const path = (k: Knot[]) => (t: number): V3 => {
  let n = 0; while (n < k.length - 2 && t >= k[n + 1].t) n++;
  const a = k[n], b = k[n + 1], h = b.t - a.t, va = a.o ?? a.v ?? [0, 0, 0], vb = b.i ?? b.v ?? [0, 0, 0];
  if (t >= b.t) return add3(b.p, b.o ?? vb, t - b.t); if (t <= a.t) return add3(a.p, a.i ?? va, t - a.t);
  const x = (t - a.t) / h, x2 = x * x, x3 = x2 * x, q = [0, 1, 2].map((c) => (2 * x3 - 3 * x2 + 1) * a.p[c] + (x3 - 2 * x2 + x) * h * va[c] + (-2 * x3 + 3 * x2) * b.p[c] + (x3 - x2) * h * vb[c]); return q as V3;
};
/** a function of time kept as a table: averaged over a bell of width `s` seconds, then read back smoothly */
export const smooth = (f: (t: number) => number[], t0: number, t1: number, s: number, hz = 240) => {
  const n = Math.ceil((t1 - t0) * hz) + 1, W = s > 0 ? Math.ceil(s * 3 * hz) : 0, raw = Array.from({ length: n + 2 * W }, (_, i) => f(t0 + (i - W) / hz)), w = Array.from({ length: 2 * W + 1 }, (_, i) => (W ? Math.exp(-0.5 * ((i - W) / hz / s) ** 2) : 1)), S = w.reduce((a, b) => a + b, 0), m = raw[0].length;
  const tab = Array.from({ length: n }, (_, i) => { const o = new Array(m).fill(0); for (let j = 0; j <= 2 * W; j++) for (let c = 0; c < m; c++) o[c] += (raw[i + j][c] * w[j]) / S; return o as number[]; });
  return (t: number) => { const x = Math.min(n - 1.0001, Math.max(0, (t - t0) * hz)), i = Math.floor(x), h = x - i; return tab[i].map((a, c) => a + (tab[i + 1][c] - a) * h); };
};
/** what a camera needs, as 11 numbers: place, aim, up, view angle, lens */
export type Rig = (t: number) => number[];
export type Shot = { t: number; off: V3; look: V3; up: V3; fov: number; lens?: number };
export const rig = (k: Shot[], anchor: (t: number) => V3, aim: (t: number) => V3 = anchor): Rig => {
  const o = keys3(k.map((s) => [s.t, s.off])), l = keys3(k.map((s) => [s.t, s.look])), u = keys3(k.map((s) => [s.t, s.up])), f = keys(k.map((s) => [s.t, s.fov])), e = keys(k.map((s) => [s.t, s.lens ?? 0.02]));
  return (t) => [...add3(anchor(t), o(t)), ...add3(aim(t), l(t)), ...unit(u(t)), f(t), e(t)];
};
export const blendRig = (a: Rig, b: Rig, k: (t: number) => number): Rig => (t) => { const x = k(t); if (x <= 0) return a(t); if (x >= 1) return b(t); const p = a(t), q = b(t); return p.map((v, i) => mix(v, q[i], x)); };
/** the same camera in another space */
export const mapRig = (r: Rig, m: THREE.Matrix4): Rig => (t) => { const v = r(t), p = new THREE.Vector3(v[0], v[1], v[2]).applyMatrix4(m), q = new THREE.Vector3(v[3], v[4], v[5]).applyMatrix4(m), u = new THREE.Vector3(v[6], v[7], v[8]).transformDirection(m); return [...arr(p), ...arr(q), ...arr(u), v[9], v[10]]; };
export const toCam = (v: number[], focus?: V3): Cam => {
  const pos: V3 = [v[0], v[1], v[2]], tgt: V3 = [v[3], v[4], v[5]], z = vec(pos).sub(vec(tgt)).normalize(), u = new THREE.Vector3(v[6], v[7], v[8]);
  // the engine looks with "up" = +y and then rolls: find that roll
  const x0 = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y0 = z.clone().cross(x0); u.addScaledVector(z, -u.dot(z)).normalize();
  return { pos, tgt, fov: v[9], lens: v[10], roll: Math.atan2(-u.dot(x0), u.dot(y0)), focus };
};
/** a ball that looked from `p` at `eye` now stands at `p1` and is seen from `eye1`: turn it along */
export const reface = (q: THREE.Quaternion, p: V3, eye: V3, p1: V3, eye1: V3) => q.premultiply(faceTo(p1, eye1, [0, 1, 0]).multiply(faceTo(p, eye, [0, 1, 0]).invert()));
/** turn that points a ball's face at the eye, head up along `up` */
export const faceTo = (p: V3, eye: V3, up: V3, lean = 0, out = new THREE.Quaternion()) => {
  const z = vec(eye).sub(vec(p)).normalize(), x = vec(up).cross(z).normalize(), y = z.clone().cross(x); out.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  if (lean) out.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), lean)); return out;
};
