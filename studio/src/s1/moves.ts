// How the jar, the phone and the camera move in 1_jar. Plain functions of time (video clock), used by the scene and by the physics bake.
// The jar stands at x = 0, z = 0; its plinth is 0.42 high.
import { clamp, ease, keys, orbitCam } from "../film/anim.ts";
import type { V3 } from "../kit/engine";

const D = Math.PI / 180;
export const JAR_Y = 0.42, FLOOR_Y = JAR_Y + 0.17;
/** the Orb's landing in the empty jar: part 3 ends on this curve, 1_jar starts on it. It hits the glass at 23.2 */
export const CLINK = 23.2, G = 18;
export const orbLanding = (t: number): { p: V3; v: V3 } => {
  const e = [15, 4.2, 1.1], x = 0.05, z = 0.22; let s = t - CLINK, h: number, v: number;
  if (s < 0) { h = -e[0] * s - 0.5 * G * s * s; v = -e[0] - G * s; }
  else { const d1 = (2 * e[1]) / G; if (s < d1) { h = e[1] * s - 0.5 * G * s * s; v = e[1] - G * s; } else { s -= d1; h = Math.max(0, e[2] * s - 0.5 * G * s * s); v = h > 0 ? e[2] - G * s : 0; } }
  return { p: [x, FLOOR_Y + 0.5 + h, z], v: [0, v, 0] };
};

/** lean of the phone and the jar, radians, positive = to the left */
const leanK = keys([[28.42, 0], [28.98, 27], [29.14, 27], [29.5, 0], [30.36, 0], [30.7, -17], [31.12, 10], [31.42, -3], [31.7, 0]]);
const SH0 = 29.56, SH1 = 30.36, HZ = 4.7;
const env = (t: number) => ease(t, SH0, SH0 + 0.1) * (1 - ease(t, SH1 - 0.18, SH1 + 0.04));
export const lean = (t: number) => (leanK(t) + 6.5 * env(t) * Math.sin((t - SH0) * HZ * 2 * Math.PI + 0.5)) * D;
export const shake = (t: number): [number, number] => { const e = env(t), w = (t - SH0) * HZ * 2 * Math.PI; return [0.2 * e * Math.sin(w), e * (0.24 + 0.15 * Math.sin(w * 1.0 + 1.3))]; };
/** the jar tips on the edge of its foot */
export const jarPose = (t: number): { p: V3; a: number } => { const a = lean(t), px = -Math.sign(a) * 1.22, [sx, sy] = shake(t), c = Math.cos(a), s = Math.sin(a); return { p: [px - px * c + sx, JAR_Y - px * s + sy, 0], a }; };

export const PHONE_AT: V3 = [4.15, 0, 0.75];
/** the phone glides in on its stand, then rocks a little */
export const phoneIn = (t: number) => { const k = 1 - Math.pow(1 - clamp((t - 24.25) / 1.3), 3), r = clamp((t - 25.3) / 0.9); return { x: PHONE_AT[0] + (1 - k) * 8.5, rock: (t < 25.3 ? -1.6 * ease(t, 24.5, 25.1) : -1.6 * Math.cos(r * 9) * (1 - r) ** 2) * D }; };

/** the marble we push into at the end; beat 6 goes on from here */
export const PORTAL = { app: "spotify" };
export const makeCam = (portal: V3) => orbitCam([
  [23.59, { tgt: [0, 1.95, 0], az: 10, el: 11, view: 5.853, fov: 25 }],
  [25.3, { tgt: [1.3, 2.45, 0], az: 7.5, el: 10, view: 6.8, fov: 25 }],
  [26.65, { tgt: [1.6, 3.3, 0], az: 5, el: 8.5, view: 8.7, fov: 25 }],
  [27.3, { tgt: [1.6, 3.2, 0], az: 4.5, el: 8, view: 8.6, fov: 25 }],
  [28.5, { tgt: [1.55, 2.5, 0], az: 4, el: 8, view: 6.85, fov: 25 }],
  [30.2, { tgt: [1.7, 2.62, 0], az: 1, el: 8.5, view: 6.95, fov: 25 }],
  [32.1, { tgt: [1.5, 2.3, 0], az: 0, el: 9, view: 6.2, fov: 25 }],
  [34.2, { tgt: portal, az: 12, el: 10, view: 2.2, fov: 28 }],
]);
/** where the balls should turn to when they rest (close to the camera, simple on purpose) */
export const EYE: V3 = [2.3, 4.6, 14.5];
