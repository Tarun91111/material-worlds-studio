// Part 6 as plain functions of time: where the Orb is, where the lens is, how the three new spaces fit together. No drawing here, so check.ts and hits.mjs can use it too.
// Spaces: V = part 5's space and the turntable (same origin: the sun is the label). S = the cradle and the sky above it. F = the Ferris wheel.
import * as THREE from "three";
import type { V3 } from "../kit/engine";
import { clamp, ease, keys, mix, orbitCam } from "../film/anim";
import type { Face } from "../film/orb";
import { blinks } from "../film/orb";
import { add3, arr, blendRig, dist3, faceTo, mapRig, path, rig, smooth, unit, vec, type Rig } from "../s2/rig";
import { spin, turn } from "../s3/util";
import { camSpace, frm, OMEGA, rideTurn, RING } from "../s5/moves";

export const T0 = 41.7, T1 = 49.3, D = Math.PI / 180;
const U: V3 = [0, 1, 0], az = (a: number): V3 => [Math.sin(a * D), 0, Math.cos(a * D)], map = (p: V3, m: THREE.Matrix4) => arr(vec(p).applyMatrix4(m));
const slope = (f: (t: number) => V3, t: number, e = 1e-3): V3 => add3([0, 0, 0], add3(f(t + e), f(t - e), -1), 1 / (2 * e));

/* ── 1. the record ── */
export const DISC = { r: 5.2, top: RING.top, label: 1.72, needle: 4.72 }, W45 = 4.712, T_OFF = 43.3;
const S0 = 41.76, SD = 0.5;
/** how far the ring, then the record, has turned: part 5's 33 rpm runs up to 45 rpm */
export const recTurn = (t: number) => { const x = (t - S0) / SD; return rideTurn(t) + (W45 - OMEGA) * (x <= 0 ? 0 : x < 1 ? SD * (x ** 3 - x ** 4 / 2) : SD * 0.5 + (t - S0 - SD)); };
const A0 = 125 * D, slide = (t: number) => { const x = clamp((t - (T_OFF - 0.36)) / 0.36); return RING.r + 1.75 * x * x * (1.6 - 0.6 * x); };
export const onRec = (t: number): V3 => { const a = A0 - recTurn(t), r = slide(t); return [Math.cos(a) * r, 0.5 + DISC.top, Math.sin(a) * r]; };
/** compass angle (as the cameras use it, degrees) of the place where it leaves the record, and the way it flies */
export const LEAVE = (() => { const p = onRec(T_OFF); let a = Math.atan2(p[0], p[2]) / D; while (a > 90) a -= 360; return a; })(), FLY = LEAVE + 90, C_END = LEAVE - 90;
export const RELV = slope(onRec, T_OFF - 0.002, 1e-3);

/* ── the record's sleeve is the window into the cradle ── */
export const SLEEVE = { w: 8.6, foot: 6.5, y: 3.62 };
const PHI = LEAVE + 52, fl = unit([RELV[0], 0, RELV[2]]), p0 = onRec(T_OFF), nS = az(PHI), hitD = (SLEEVE.foot - (p0[0] * nS[0] + p0[2] * nS[2])) / (fl[0] * nS[0] + fl[2] * nS[2]);
export const FLY_LEN = hitD;
export const W_SLEEVE = frm([p0[0] + fl[0] * hitD, SLEEVE.y, p0[2] + fl[2] * hitD], az(PHI + 180)), W_CRADLE = frm([-3.75, 4.9, 6.75], az(-25));
export const V_TO_S = W_CRADLE.m.clone().multiply(W_SLEEVE.m.clone().invert()), S_TO_V = V_TO_S.clone().invert();

/* ── 2. the cradle: half a swing takes P seconds, so the clicks fall on "bounce" (43.91), 44.47, "cradle" (45.03), 45.59 ── */
export const HIT = 43.91, P = 0.56, L = 5, AMP = 0.64, KEEP = 0.96, N = 5, GAP = 1.003, T_HOOK = 43.735, T_REL = 45.8;
export const CLICKS = [0, 1, 2, 3].map((n) => ({ t: HIT + n * P, k: KEEP ** n }));
export const rowX = (i: number) => (i - (N - 1) / 2) * GAP;
/** angle of ball i on its string, + to the right */
export const swing = (i: number, t: number) => {
  if (t < HIT) return i === 0 ? AMP * Math.sin((Math.PI * Math.max(t - HIT, -P / 2)) / P) : 0;
  const n = Math.floor((t - HIT) / P), a = AMP * KEEP ** n * Math.sin((Math.PI * (t - HIT - n * P)) / P);
  if (n > 3) return 0; return n % 2 ? (i === 0 ? -a : 0) : i === N - 1 ? a : 0;
};
export const ballAt = (i: number, th: number): V3 => [rowX(i) + L * Math.sin(th), L * (1 - Math.cos(th)), 0];
const onString = (t: number) => ballAt(0, swing(0, t));

/* ── 3. it lets go and floats ── */
const r0 = onString(T_REL), rv = slope(onString, T_REL - 0.003);
const air = path([{ t: T_REL, p: r0, v: rv }, { t: 46.15, p: add3(r0, [-0.45, 1.25, 1.9]), v: [0.0, 2.5, 2.2] }, { t: 46.7, p: add3(r0, [-0.35, 2.45, 2.3]), v: [0.5, 1.75, 0] }, { t: 47.3, p: add3(r0, [-0.15, 3.5, 2.25]), v: [0.3, 1.7, -0.1] }, { t: 48.0, p: add3(r0, [-0.2, 4.7, 2.2]), v: [-0.3, 1.7, 0] }]);
/** everything that belongs to the ground, and the balloons above it, comes down by this much: seen from the Orb that is rising */
export const RISE = 17, sink = (t: number) => RISE * ease(t, 45.84, 46.86, "smoother") + 0.5 * Math.max(0, t - 46.86);
const fromRec = path([{ t: T_OFF, p: map(p0, V_TO_S), v: arr(vec(RELV).transformDirection(V_TO_S).multiplyScalar(vec(RELV).length())) }, { t: T_HOOK, p: onString(T_HOOK), v: slope(onString, T_HOOK) }]);
const airS = (t: number): V3 => (t < T_OFF ? map(onRec(t), V_TO_S) : t < T_HOOK ? fromRec(t) : t < T_REL ? onString(t) : air(t));


/* ── 4. the wheel. Hub at (0, 5.9, 0), ten cabins, turning clockwise ── */
export const WHEEL = { hub: [0, 5.9, 0] as V3, r: 3.7, n: 10, drop: 1.12 }, SPIN = 1.02, T_SEAT = 48.5, T_TOP = 49.2;
export const wheelTurn = (t: number) => -SPIN * (t - T_TOP);
/** cabin 0 is the Orb's: at the top at T_TOP. Returns the place of the marble in it */
export const cabin = (i: number, t: number): V3 => { const a = Math.PI / 2 + wheelTurn(t) + (i * Math.PI * 2) / WHEEL.n; return [WHEEL.hub[0] + WHEEL.r * Math.cos(a), WHEEL.hub[1] + WHEEL.r * Math.sin(a) - WHEEL.drop, 0]; };
const T_LINK = 47.8, LINK_YAW = 6 * D;
export const S_TO_F = new THREE.Matrix4().makeTranslation(-3.5, 5.6, 6.2).multiply(new THREE.Matrix4().makeRotationY(LINK_YAW)).multiply(new THREE.Matrix4().makeTranslation(...arr(vec(airS(T_LINK)).negate()))), F_TO_S = S_TO_F.clone().invert();
export const T_GO = 47.95; const airF = (t: number) => map(airS(t), S_TO_F) , seat = (t: number) => cabin(0, t);
const board = path([{ t: T_GO, p: airF(T_GO), v: slope(airF, T_GO) }, { t: 48.32, p: add3(seat(48.38), [-0.35, 0.12, 1.5]), v: [1.6, 2.2, -5.2] }, { t: T_SEAT, p: seat(T_SEAT), v: slope(seat, T_SEAT) }]);
export const orbF = (t: number): V3 => (t < T_GO ? airF(t) : t < T_SEAT ? board(t) : seat(t));
export const orbS = (t: number): V3 => (t < T_GO ? airS(t) : map(orbF(t), F_TO_S));
export const orbV = (t: number): V3 => (t < T_OFF ? onRec(t) : map(orbS(t), S_TO_V));

/* ── the big balloon that drifts by behind the Orb: the wheel's evening is on its other side ── */
export const BIG = { r: 4.15, away: 11.4 };

/* ── the lens ── */
const O: V3 = [0, 0, 0], ce = C_END;
const wide = orbitCam([
  [41.5, { tgt: [-1.4, 0.1, 0.7], az: -46, el: 25, view: 5.6, fov: 44 }],
  [42.3, { tgt: [-0.2, 0.2, 0.0], az: -72, el: 37, view: 9.6, fov: 43 }],
  [42.85, { tgt: [0, 0.4, 0], az: mix(-72, ce, 0.55), el: 34, view: 9.6, fov: 43 }],
  [43.35, { tgt: [p0[0] * 0.45, 1.0, p0[2] * 0.45], az: ce + 4, el: 23, view: 7.6, fov: 44 }],
  [44.0, { tgt: [p0[0] * 0.7, 1.4, p0[2] * 0.7], az: ce, el: 16, view: 6, fov: 44 }]]);
const wideRig: Rig = (t) => { const c = wide(t); return [...c.pos, ...c.tgt, 0, 1, 0, c.fov, 0.03]; };
const camV0 = blendRig(camSpace, wideRig, (t) => ease(t, T0, 42.5, "smoother"));
const cradleO = orbitCam([
  [43.3, { tgt: [-0.9, 1.5, 0], az: -26, el: 4, view: 6.0, fov: 49 }],
  [43.92, { tgt: [-0.7, 1.7, 0], az: -23, el: 4.5, view: 6.3, fov: 49 }],
  [44.5, { tgt: [-0.1, 1.75, 0], az: -14, el: 4.5, view: 7.2, fov: 48 }],
  [45.1, { tgt: [0, 1.8, 0], az: -7, el: 4.5, view: 7.4, fov: 47 }],
  [45.6, { tgt: [-0.5, 1.8, 0], az: 0, el: 4, view: 7.3, fov: 46 }],
  [46.2, { tgt: [-1.2, 2.2, 0], az: 3, el: 2, view: 7.1, fov: 45 }]]);
const cradleRig: Rig = (t) => { const c = cradleO(t); return [...c.pos, ...c.tgt, 0, 1, 0, c.fov, 0.035]; };
const soft = smooth((t) => airS(t), 45, 48.6, 0.09), anchor = (t: number) => soft(t) as V3;
const skyRig = rig([
  { t: 45.9, off: [1.6, -0.6, 7.4], look: [1.1, 0.3, 0], up: U, fov: 43, lens: 0.03 },
  { t: 46.5, off: [1.5, -1.3, 6.5], look: [1.05, 0.35, 0], up: U, fov: 43, lens: 0.03 },
  { t: 47.2, off: [0.7, -1.1, 6.2], look: [0.9, 0.35, 0], up: U, fov: 42, lens: 0.03 },
  { t: 48.0, off: [-0.1, -0.6, 6.0], look: [1.2, 0.1, 0], up: U, fov: 41, lens: 0.02 }], anchor);
const camS0 = blendRig(blendRig(mapRig(camV0, V_TO_S), cradleRig, (t) => ease(t, 43.12, 43.95, "smoother")), skyRig, (t) => ease(t, 45.62, 46.4, "smoother"));
export const wheelCam = orbitCam([
  [47.6, { tgt: [-0.6, 5.3, 0], az: -13, el: 2, view: 11.6, fov: 40 }],
  [48.2, { tgt: [-0.3, 5.4, 0], az: -11, el: 2, view: 11.4, fov: 40 }],
  [48.75, { tgt: [-0.75, 7.2, 0], az: -7, el: 2, view: 7.2, fov: 40 }],
  [49.1, { tgt: [-0.15, 7.4, 0], az: -3, el: 2.5, view: 6.9, fov: 40 }],
  [49.8, { tgt: [0, 5.6, 0], az: 5, el: 6, view: 13.0, fov: 40 }],
  [50.6, { tgt: [0, 4.9, 0], az: 9, el: 8, view: 19, fov: 40 }]]);
const wheelRig: Rig = (t) => { const c = wheelCam(t); return [...c.pos, ...c.tgt, 0, 1, 0, c.fov, 0.025]; };
const camF0 = blendRig(mapRig(camS0, S_TO_F), wheelRig, (t) => ease(t, 47.7, 48.5, "smoother"));
const SM = 0.022, sV = smooth(blendRig(camV0, mapRig(camS0, S_TO_V), (t) => (t > 43.12 ? 1 : 0)), 41.75, 44.2, SM), sS = smooth(blendRig(camS0, mapRig(camF0, F_TO_S), (t) => (t > 47.7 ? 1 : 0)), 43.0, 48.6, SM), sF = smooth(camF0, 47.0, 51, SM);
export const camV: Rig = blendRig(camSpace, sV, (t) => ease(t, 41.78, 42.1)), camS: Rig = sS, camF: Rig = sF;
/** when the lens goes through the sleeve */
export const X_S = (() => { const n = W_SLEEVE.n, c = W_SLEEVE.p; for (let t = 43.2; t < 44.4; t += 1 / 960) { const p = camV(t); if ((p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[1] + (p[2] - c[2]) * n[2] < 0.03) return t; } return 99; })(), X_F = 48.18;

/** centre of the big balloon in S: it crosses the picture from right to left */
export const bigAt = (t: number): V3 => {
  const c = camS(t), p: V3 = [c[0], c[1], c[2]], f = unit(add3([c[3], c[4], c[5]], p, -1)), r = unit(arr(vec(f).cross(vec(U)))), u = arr(vec(r).cross(vec(f))), w = 2 * BIG.away * Math.tan((c[9] * D) / 2) * (16 / 9), x = w * mix(1.03, -1.04, clamp((t - 47.22) / (48.16 - 47.22), -0.4, 1.3));
  return add3(add3(add3(p, f, BIG.away), r, x), u, 0.25 * Math.sin((t - 47) * 2.4));
};

/* ── face and turn ── */
const lx = keys([[41.7, 0], [42.3, 0.3], [43.2, 0.2], [43.5, 0], [43.8, 0.6], [44.1, 0.9], [44.45, 0.9], [44.8, 0.4], [45.1, 0.9], [45.55, 0.8], [45.85, 0], [46.3, 0.2], [46.8, 0.6], [47.3, 0.4], [47.7, 0.7], [48.3, 0.5], [48.8, 0]]), ly = keys([[41.7, 0], [43.5, 0], [44.0, 0], [45.5, 0], [45.95, 0.7], [46.4, 0.7], [46.9, 0.1], [47.5, 0.1], [48.2, 0.2], [48.7, 0.1]]);
export const faceAt = (t: number): Face => {
  const happy = t < 43.22 || (t > 44.52 && t < 45.52) || (t > 46.32 && t < 46.95) || t > 48.42;
  const wide = clamp(ease(t, 43.22, 43.27) - 0.9 * ease(t, 44.0, 44.15) + 0.9 * ease(t, 45.56, 45.62) - ease(t, 46.1, 46.25) + 0.75 * ease(t, 47.6, 47.7) - 0.75 * ease(t, 48.1, 48.25));
  return { look: [lx(t), ly(t)], happy, wide: happy ? 0 : wide, open: blinks(t, [43.22, 43.93, 44.52, 45.05, 45.52, 46.32, 46.95, 48.42]), smile: 1 };
};
const eye = (c: number[]) => [c[0], c[1], c[2]] as V3;
const FLIP = [spin(orbS, T_OFF, 43.72, [-1, 0, 0], 1)];
export const turnV = (t: number, q: THREE.Quaternion) => { if (t > T_OFF) { turnS(t, q); return q.premultiply(new THREE.Quaternion().setFromRotationMatrix(S_TO_V)); } const p = onRec(t), k = 0.3, u = unit([-p[0] * k / 3.5, 1, -p[2] * k / 3.5]); return faceTo(p, eye(camV(t)), u, 0, q); };
export const turnS = (t: number, q: THREE.Quaternion) => { const p = orbS(t), th = t > 43.6 && t < T_REL ? swing(0, t) : t >= T_REL ? swing(0, T_REL) * Math.exp(-(t - T_REL) * 3) * Math.cos((t - T_REL) * 5) : 0, sway = 0.09 * Math.sin((t - 46) * 3.1) * ease(t, 46, 46.5), u: V3 = [-Math.sin(th) + sway, Math.cos(th), 0]; return turn(faceTo(p, eye(camS(t)), u, 0, q), t, FLIP); };
export const turnF = (t: number, q: THREE.Quaternion) => faceTo(orbF(t), add3(eye(camF(t)), [0, 3.4 * ease(t, 48.3, 48.6), 0]), [0.07 * Math.sin((t - 48) * 4), 1, 0], 0, q);
export { add3, arr, vec, dist3, unit, map };
