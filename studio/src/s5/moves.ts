// Part 5 as plain functions of time: where the Orb is, where the lens is, and how the four spaces fit together. No drawing here, so check.ts and hits.mjs can use it too.
import * as THREE from "three";
import type { V3 } from "../kit/engine";
import { clamp, ease, keys, keys3, mix, orbitCam } from "../film/anim";
import type { Face } from "../film/orb";
import { blinks } from "../film/orb";
import { makeCam } from "../s1/seams";
import { add3, arr, blendRig, dist3, faceTo, mapRig, path, rig, smooth, unit, vec, type Rig } from "../s2/rig";
import { spin, turn } from "../s3/util";
import { eyeLocal, heroHead } from "./shape";
import { MARBLE } from "./marble";

export const T0 = 33.07, T1 = 41.7, G = 18;
export type Frm = { p: V3; n: V3; m: THREE.Matrix4 };
/** a window: n looks out of it, towards the lens; its own up is as upright as it can be */
export const frm = (p: V3, n: V3): Frm => { const z = vec(n).normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x); return { p, n: arr(z), m: new THREE.Matrix4().makeBasis(x, y, z).setPosition(...p) }; };
const link = (a: Frm, b: Frm) => b.m.clone().multiply(a.m.clone().invert());
const D = Math.PI / 180, dirAE = (az: number, el: number): V3 => [Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), Math.cos(az * D) * Math.cos(el * D)];

/* ── 1. the jar's Spotify marble is the window into the teddies' room ── */
export const W_JAR = frm(MARBLE, dirAE(9, 8)), W_ROOM = frm([-0.6, 5.0, 16.5], dirAE(-3, 3));
export const JAR_TO_ROOM = link(W_JAR, W_ROOM), ROOM_TO_JAR = JAR_TO_ROOM.clone().invert();

/* ── 2. the hero's button eye is the window into the water ── */
const e = eyeLocal(-1), q0 = new THREE.Quaternion().setFromRotationMatrix(heroHead);
export const EYE = frm(arr(vec(e.p).applyMatrix4(heroHead)), arr(vec(e.n).applyQuaternion(q0))), HEAD_C = arr(new THREE.Vector3().setFromMatrixPosition(heroHead));
export const W_TANK = frm([0, 5.6, 9], [0, 0.1, 1]);
export const ROOM_TO_TANK = link(EYE, W_TANK), TANK_TO_ROOM = ROOM_TO_TANK.clone().invert();

/* ── the Orb in the room ── */
export const CUSH: V3 = [-3.3, 0, 2.3], CUSH_TOP = 1.42, T_CUSH = 35.56, T_OFF = 35.68, T_HEAD = 36.6, T_ROLL = 36.76, T_EYE = 37.4;
const eyeR = dist3(EYE.p, HEAD_C) + 0.5, nE = EYE.n, up0: V3 = unit(add3([0, 1, 0], [-0.12, 0, 0.1])), way = Math.acos(clamp(vec(up0).dot(vec(nE)), -1, 1)), axis = vec(up0).cross(vec(nE)).normalize();
const onDome = (k: number): V3 => { const d = vec(up0).applyAxisAngle(axis, way * k); return add3(HEAD_C, arr(d), mix(2.58, eyeR, k)); };
const cT: V3 = [CUSH[0], CUSH_TOP + 0.5, CUSH[2]], hT = onDome(0), dt = T_HEAD - T_OFF, vOut: V3 = [(hT[0] - cT[0]) / dt, (hT[1] - cT[1]) / dt + (G * dt) / 2, (hT[2] - cT[2]) / dt];
export const V_IN = 17.5, DENT = 0.62;
/** how deep the cushion is pressed */
export const dent = (t: number) => (t < T_CUSH ? 0 : t < T_OFF ? DENT * Math.sin((Math.PI * (t - T_CUSH)) / (T_OFF - T_CUSH)) : -0.16 * Math.exp(-(t - T_OFF) / 0.16) * Math.sin((t - T_OFF) * 24));
const HOP = (T_ROLL - T_HEAD) * G / 2;
export const orbRoom = (t: number): V3 => {
  if (t < T_CUSH) { const x = T_CUSH - t; return [cT[0] - 0.9 * x, cT[1] + V_IN * x - 0.5 * G * x * x, cT[2] - 0.6 * x]; }
  if (t < T_OFF) return [cT[0], cT[1] - dent(t), cT[2]];
  if (t < T_HEAD) { const x = t - T_OFF; return [cT[0] + vOut[0] * x, cT[1] + vOut[1] * x - 0.5 * G * x * x, cT[2] + vOut[2] * x]; }
  if (t < T_ROLL) { const x = t - T_HEAD; return add3(onDome(0.05 * ease(t, T_HEAD, T_ROLL, "lin")), [0, 1, 0], HOP * x - 0.5 * G * x * x); }
  if (t < T_EYE) { const x = (t - T_ROLL) / (T_EYE - T_ROLL); return onDome(0.05 + 0.95 * (0.35 * x + 1.45 * x * x - 0.8 * x * x * x)); }
  const x = t - T_EYE, z = x < 0.3 ? 9 * x * x : 0.81 + 5.4 * (x - 0.3); return add3(EYE.p, nE, 0.5 - z);
};

/* ── the Orb in the water, then in the bubble ── */
export const T_DIVE = 37.72, T_BUB = 39.12, BUB_V = 3.4;
const dv = add3([0, 0, 0], W_TANK.n, -5.4), map = (p: V3, m: THREE.Matrix4) => arr(vec(p).applyMatrix4(m));
const swim = path([
  { t: T_DIVE, p: map(orbRoom(T_DIVE), ROOM_TO_TANK), v: dv }, { t: 38.2, p: [-0.75, 4.95, 5.2], v: [-0.6, -0.8, -4.4] },
  { t: 38.68, p: [0.35, 4.35, 3.3], v: [2.2, -0.2, -3.4] }, { t: T_BUB, p: [0.7, 4.5, 2.2], v: [0.1, BUB_V, -1.0] }]);
/** the bubble: comes up from the sand, takes the Orb along, then swells until the lens is inside it */
export const bubAt = (t: number): V3 => { const c = swim(T_BUB), x = t - T_BUB; return x < 0 ? [c[0] - 0.5 * x * x, c[1] + 4.6 * x + 0.6 * x * x, c[2]] : [c[0], c[1] + BUB_V * x + 0.7 * x * x, c[2] - (1 - Math.exp(-5 * x)) / 5]; };
export const bubR = (t: number) => 0.92 + 0.14 * ease(t, 38.7, 39.2) + 0.12 * ease(t, 39.15, 39.5) + 5.2 * ease(t, 39.42, 40.0, "inn");
/** its wobble, as a scale on each axis */
export const bubS = (t: number): V3 => { const r = bubR(t), w = 0.05 * Math.sin(t * 17) * Math.exp(-Math.abs(t - T_BUB) * 1.6); return [r * (1 + w), r * (1 - w), r]; };
export const orbTank = (t: number): V3 => (t < T_DIVE ? map(orbRoom(t), ROOM_TO_TANK) : t < T_BUB ? swim(t) : bubAt(t));

/* ── 3. the bubble is the window into space ── */
export const RING = { r: 3.5, w: 0.62, top: 0.05 }, A0 = 125 * D, LET = 39.84, T_RIDE = 40.02, OMEGA = 3.5;
const spot = (a: number, y: number, r = RING.r): V3 => [Math.cos(a) * r, y, Math.sin(a) * r], REST = 0.5 + RING.top, HI = REST + 0.5 * G * (T_RIDE - LET) ** 2;
export const tankToSpace = (t: number) => new THREE.Matrix4().makeTranslation(...spot(A0, HI)).multiply(new THREE.Matrix4().makeRotationX(-17 * D)).multiply(new THREE.Matrix4().makeTranslation(...bubAt(t).map((v) => -v) as V3));
/** angle on the ring: it takes hold of the Orb when it lands, then carries it round */
export const rideTurn = (t: number) => { const R = 0.4, x = t - T_RIDE; return x <= 0 ? 0 : x < R ? OMEGA * (x * x / R - (x * x * x) / (3 * R * R)) * 1 : OMEGA * (R * (2 / 3) + (x - R)); };
export const rideA = (t: number) => A0 - rideTurn(t);
export const orbSpace = (t: number): V3 => { let y = REST; if (t < LET) y = HI; else if (t < T_RIDE) y = HI - 0.5 * G * (t - LET) ** 2; else { const x = t - T_RIDE, v = 1.15; y = REST + Math.max(0, v * x - 0.5 * G * x * x); } return spot(rideA(t), y); };

/* ── the lens ── */
/** jar: part 1's own camera, then straight on into the marble. `d` is the distance to the window */
const jarCam = makeCam(MARBLE), jarRig: Rig = (t) => { const c = jarCam(t); return [...c.pos, ...c.tgt, 0, 1, 0, c.fov, c.lens ?? 0]; };
const through = (w: Frm, d: (t: number) => number, fov: (t: number) => number, lens = 0.004): Rig => (t) => { const p = add3(w.p, w.n, d(t)), u = new THREE.Vector3().setFromMatrixColumn(w.m, 1); return [...p, ...add3(p, w.n, -4), u.x, u.y, u.z, fov(t), lens]; };
const inMarble = through(W_JAR, keys([[33.0, 9], [33.7, 5.6], [34.2, 3.1], [34.5, 1.45], [34.72, 0.3], [35.0, -1.6], [35.6, -5], [36.4, -8]]), keys([[33, 26], [34.0, 29], [34.75, 40], [35.3, 44]]));
const jarPush = blendRig(jarRig, inMarble, (t) => ease(t, 33.15, 34.3, "smoother"));
const inEye = through(EYE, keys([[36.8, 7], [37.2, 5.0], [37.5, 3.1], [37.75, 1.5], [37.92, 0.42], [38.1, -0.9], [38.5, -3], [39, -5]]), keys([[36.8, 44], [37.5, 46], [38, 52], [38.4, 54]]));
const O: V3 = [0, 0, 0], U: V3 = [0, 1, 0], still = () => O;
const roomRig = rig([
  { t: 34.8, off: [-1.1, 5.0, 15.2], look: [-0.9, 4.1, 0], up: U, fov: 42, lens: 0.05 },
  { t: 35.55, off: [-1.9, 3.6, 11.7], look: [-1.0, 3.2, 0], up: U, fov: 43, lens: 0.05 },
  { t: 36.1, off: [-1.6, 5.1, 11.2], look: [-0.1, 4.6, 0], up: U, fov: 43, lens: 0.05 },
  { t: 36.6, off: [-0.9, 6.5, 10.2], look: [0.7, 4.9, 0], up: U, fov: 43, lens: 0.05 },
  { t: 37.2, off: [0.2, 7.6, 8.4], look: [1.1, 5.4, 0.6], up: U, fov: 45, lens: 0.03 },
  { t: 38.0, off: [0.6, 7.8, 6], look: [1.1, 5.4, 0.6], up: U, fov: 46, lens: 0.02 }], still);
const roomAll = blendRig(blendRig(mapRig(jarPush, JAR_TO_ROOM), roomRig, (t) => ease(t, 34.6, 35.35, "smoother")), inEye, (t) => ease(t, 36.75, 37.6, "smoother"));
const tankRig = rig([
  { t: 37.8, off: [0.2, 0.7, 4.6], look: [0, 0, 0], up: U, fov: 52, lens: 0.02 },
  { t: 38.3, off: [0.9, 0.55, 4.7], look: [0.25, 0.1, 0], up: U, fov: 54, lens: 0.025 },
  { t: 38.75, off: [0.5, 0.35, 4.9], look: [0.1, 0.05, 0], up: U, fov: 53, lens: 0.025 },
  { t: 39.2, off: [0, 0.15, 4.7], look: [0, 0.1, 0], up: U, fov: 52, lens: 0.02 },
  { t: 39.9, off: [-0.2, 0.35, 4.5], look: [0.1, 0, 0], up: U, fov: 50, lens: 0.02 }], orbTank);
const tankAll = blendRig(mapRig(roomAll, ROOM_TO_TANK), tankRig, (t) => ease(t, 37.8, 38.5, "smoother"));
const wide = orbitCam([
  [39.6, { tgt: [-0.7, 0.4, 0.9], az: -4, el: 20, view: 5.8, fov: 48 }],
  [40.4, { tgt: [0.1, 0.15, 0.5], az: -10, el: 25, view: 7.3, fov: 46 }],
  [41.0, { tgt: [0, 0.2, 0], az: -28, el: 27, view: 7.0, fov: 45 }],
  [41.7, { tgt: [-1.5, 0.1, 0.6], az: -48, el: 25, view: 5.4, fov: 44 }],
  [42.6, { tgt: [-2.0, 0.1, 1.0], az: -62, el: 24, view: 4.6, fov: 43 }]]);
const wideRig: Rig = (t) => { const c = wide(t); return [...c.pos, ...c.tgt, 0, 1, 0, c.fov, 0.02]; };
const spaceAll = blendRig((t) => mapRig(tankAll, tankToSpace(t))(t), wideRig, (t) => ease(t, 39.72, 40.4, "smoother"));

/** when the lens is through each window */
export const X_ROOM = 34.645, X_TANK = 37.9, X_SPACE = 39.88;
const S = 0.022;
const mapped = (r: Rig, m: THREE.Matrix4): Rig => mapRig(r, m);
const sRoom = smooth(roomAll, 32.6, 38.6, S), sTank = smooth(tankAll, 37.0, 40.6, S), sSpace = smooth(spaceAll, 39.0, 42.8, S);
// part 1 ends on its own camera: exact at the seam, eased into the smoothed one just after
export const camJar = blendRig(jarRig, mapped(sRoom, ROOM_TO_JAR), (t) => ease(t, 33.1, 33.4));
export const camRoom: Rig = blendRig(sRoom, mapped(sTank, TANK_TO_ROOM), (t) => ease(t, 37.55, 37.85));
export const camTank: Rig = (t) => blendRig(sTank, mapped(sSpace, tankToSpace(t).invert()), (x) => ease(x, 39.4, 39.8))(t);
export const camSpace = sSpace;

/* ── the Orb's face and turn ── */
const lx = keys([[34.9, 0], [35.6, 0.2], [36.2, 0.5], [36.7, 0.2], [37.1, 0], [38.1, 0.5], [38.6, -0.5], [39.0, 0], [40.3, 0.3], [41.0, -0.2], [41.7, 0]]), ly = keys([[34.9, -0.6], [35.5, -0.3], [36.0, 0.6], [36.6, -0.3], [37.2, -0.5], [38, 0], [38.95, -0.5], [39.2, 0], [39.9, -0.3], [40.1, 0]]);
export const faceAt = (t: number): Face => {
  const happy = (t > 35.62 && t < 36.7) || (t > 38.32 && t < 38.98) || t > 40.14, wide = clamp(ease(t, 34, 34.1) - ease(t, 35.5, 35.6) + ease(t, 37.28, 37.36) - ease(t, 37.98, 38.1) + 0.9 * ease(t, 39.05, 39.12) - 0.9 * ease(t, 39.55, 39.7));
  return { look: [lx(t), ly(t)], happy, wide: happy ? 0 : wide, open: blinks(t, [35.62, 36.7, 38.1, 38.32, 38.98, 39.62, 40.14]), smile: 1 };
};
const SPR = [spin(orbRoom, T_OFF + 0.02, T_HEAD - 0.12, [1, 0, -0.55], 1), spin(orbRoom, T_ROLL - 0.06, T_EYE - 0.02, arr(axis), 1)], SPT = [spin(orbTank, 38.42, 38.95, [0, 0, -1], 1)];
const eyeUp = (c: number[]): [V3, V3] => [[c[0], c[1], c[2]], [c[6], c[7], c[8]]];
export const turnRoom = (t: number, q: THREE.Quaternion) => turn(faceTo(orbRoom(t), ...eyeUp(camRoom(t)), 0, q), t, SPR);
export const turnTank = (t: number, q: THREE.Quaternion) => turn(faceTo(orbTank(t), ...eyeUp(camTank(t)), 0.16 * Math.sin((t - 38) * 5) * ease(t, 38, 38.2) * (1 - ease(t, 39.2, 39.5)), q), t, SPT);
/** on the ring it leans into the bend */
export const turnSpace = (t: number, q: THREE.Quaternion) => { const a = rideA(t), k = 0.3 * ease(t, T_RIDE, T_RIDE + 0.5), u = unit([-Math.cos(a) * k, 1, -Math.sin(a) * k]); return faceTo(orbSpace(t), eyeUp(camSpace(t))[0], u, 0, q); };
export { keys3 };
