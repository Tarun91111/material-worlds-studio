// Movement as pure functions of time (seconds on the video's clock).
import * as THREE from "three";
import type { Cam, V3 } from "../kit/engine";

export const FPS = 30;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const mix3 = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
/** 0 before a, 1 after b, eased between. smooth = soft both ends, inn = starts slow, out = ends slow, lin, back = overshoots a little */
export const ease = (t: number, a: number, b: number, kind: "smooth" | "smoother" | "inn" | "out" | "lin" | "back" = "smooth") => {
  const x = clamp((t - a) / (b - a));
  switch (kind) {
    case "lin": return x; case "inn": return x * x * x; case "out": return 1 - (1 - x) ** 3;
    case "smoother": return x * x * x * (x * (x * 6 - 15) + 10);
    case "back": { const c = 1.5, y = x - 1; return 1 + (c + 1) * y ** 3 + c * y * y; }
    default: return x * x * (3 - 2 * x);
  }
};
/** Smooth curve through [time, value] keys. Never overshoots a key, holds before the first and after the last. */
export const keys = (k: [number, number][]) => {
  const n = k.length, d = k.slice(1).map((b, i) => (b[1] - k[i][1]) / (b[0] - k[i][0]));
  const m = k.map((_, i) => { if (i === 0 || i === n - 1) return 0; const a = d[i - 1], b = d[i]; if (a * b <= 0) return 0; const h0 = k[i][0] - k[i - 1][0], h1 = k[i + 1][0] - k[i][0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; return (w1 + w2) / (w1 / a + w2 / b); });
  return (t: number) => {
    if (t <= k[0][0]) return k[0][1]; if (t >= k[n - 1][0]) return k[n - 1][1];
    let i = 0; while (t > k[i + 1][0]) i++;
    const h = k[i + 1][0] - k[i][0], x = (t - k[i][0]) / h, x2 = x * x, x3 = x2 * x;
    return (2 * x3 - 3 * x2 + 1) * k[i][1] + (x3 - 2 * x2 + x) * h * m[i] + (-2 * x3 + 3 * x2) * k[i + 1][1] + (x3 - x2) * h * m[i + 1];
  };
};
/** the same for points */
export const keys3 = (k: [number, V3][]) => { const c = [0, 1, 2].map((q) => keys(k.map(([t, v]) => [t, v[q]]))); return (t: number): V3 => [c[0](t), c[1](t), c[2](t)]; };

/**
 * One continuous camera from keys: [time, { tgt, az, el, view, fov, roll?, lens?, focus? }]. az and el are degrees round the target;
 * `view` is how many world units fit in the frame's height at the target (it is eased in proportion, so a long push-in feels even).
 */
export type Orbit = { tgt: V3; az: number; el: number; view: number; fov: number; roll?: number; lens?: number };
export const orbitCam = (k: [number, Orbit][]) => {
  const f = (g: (o: Orbit) => number) => keys(k.map(([t, o]) => [t, g(o)]));
  const tgt = keys3(k.map(([t, o]) => [t, o.tgt])), az = f((o) => o.az), el = f((o) => o.el), view = f((o) => Math.log(o.view)), fov = f((o) => o.fov), roll = f((o) => o.roll ?? 0), lens = f((o) => o.lens ?? 0);
  return (t: number): Cam => {
    const q = tgt(t), F = fov(t), a = (az(t) * Math.PI) / 180, e = (Math.min(89.9, el(t)) * Math.PI) / 180, d = Math.exp(view(t)) / (2 * Math.tan((F * Math.PI) / 360));
    return { pos: [q[0] + d * Math.sin(a) * Math.cos(e), q[1] + d * Math.sin(e), q[2] + d * Math.cos(a) * Math.cos(e)], tgt: q, fov: F, roll: roll(t), lens: lens(t) };
  };
};
/** height above the ground of a ball dropped at t0 from height h: g is gravity, e the part of the speed kept at each bounce */
export const drop = (t: number, t0: number, h: number, g = 18, e = 0.45) => {
  let x = t - t0; if (x <= 0) return h;
  const T = Math.sqrt((2 * h) / g); if (x < T) return h - 0.5 * g * x * x;
  x -= T; let v = g * T * e;
  for (let i = 0; i < 12; i++) { const d = (2 * v) / g; if (x < d) return v * x - 0.5 * g * x * x; x -= d; v *= e; }
  return 0;
};
/** rolling without slipping: turn `q` for a ball of radius r that moved by (dx, dz) on level ground */
export const rollBy = (q: THREE.Quaternion, dx: number, dz: number, r = 0.5) => { const L = Math.hypot(dx, dz); if (L > 1e-9) q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(dz / L, 0, -dx / L), L / r)); return q; };
