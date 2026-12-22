// Part 8 in "phone space": the phone's foot is the origin, y is up, its screen looks along +z. Times are on the video's clock.
import * as THREE from "three";
import type { Cam, V3 } from "../kit/engine";
import { blinks, type Face } from "../film/orb";
import { clamp, ease, keys, keys3, mix, mix3, orbitCam, rollBy } from "../film/anim";
import { camK, MID, PROUD } from "../s7/moves";
import { blendRig, D, faceTo, smooth, toCam, type Rig } from "../s2/rig";

export const T0 = 64.4, T1 = 85.1, H = 7, W = 3.36, HALF = H / 2;
/** when each world comes: the phone turns round between a and b, the opening grows from g to e */
export const TURN = {
  tank: { a: 70.30, b: 70.86, g: 70.52, e: 70.96 }, room: { a: 71.46, b: 71.98, g: 71.66, e: 72.06 }, space: { a: 73.66, b: 74.2, g: 73.86, e: 74.3 },
  road: { a: 75.92, b: 76.46, g: 76.12, e: 76.56 }, table: { a: 79.12, b: 79.66, g: 79.32, e: 79.76 }, ten: { a: 0, b: 0, g: 82.36, e: 82.8 } };
export const RISE = { a: 64.8, b: 65.5 }, TAP = 67.86, SHEET = { a: 67.9, b: 68.32 }, FLICK = 81.27;

/* ── the ten ── */
export const TEN = ["dial", "shelf", "drift", "crate", "rack", "cloud", "road", "strings", "orbit", "magnet"] as const;
export const R0 = 34, STEP = 3.56 / R0, ANCHOR = 4, CLOUD = 5, FAN = { a: 82.46, b: 83.14 };
export const angleOf = (i: number, t: number) => (i - ANCHOR) * STEP * ease(t, FAN.a, FAN.b, "smoother");
/** place of phone i on the arc: foot, turn round y */
export const tenAt = (i: number, t: number): { p: V3; yaw: number } => {
  const k = i - ANCHOR, th = angleOf(i, t), deep = k === 0 ? 0 : (2 * Math.abs(k) - (k < 0 ? 1 : 0)) * 0.46 * (1 - ease(t, FAN.a + 0.42, FAN.b + 0.06)), R = R0 + deep;
  return { p: [R * Math.sin(th), 0, R0 - R * Math.cos(th)], yaw: -th };
};

/* ── the lens: one path all the way ── */
const lens8 = orbitCam([
  [64.2, { tgt: [0, 0.3, 0], az: 0, el: 68, view: 19.3, fov: 30, lens: 0.05 }], [64.62, { tgt: [0, 0.4, 0], az: 0, el: 66, view: 18.6, fov: 30, lens: 0.05 }],
  [65.62, { tgt: [0, 3.45, 0], az: 3, el: 14, view: 9.7, fov: 30, lens: 0.045 }], [67.3, { tgt: [0.1, 3.4, 0], az: -1.5, el: 11, view: 8.8, fov: 30, lens: 0.045 }],
  [68.4, { tgt: [0.1, 3.4, 0], az: -3, el: 10, view: 8.0, fov: 30, lens: 0.045 }], [70.3, { tgt: [0, 3.45, 0], az: 2, el: 9, view: 8.2, fov: 30, lens: 0.045 }],
  [71.3, { tgt: [0, 3.6, 0], az: 4, el: 7, view: 8.6, fov: 31, lens: 0.045 }], [72.1, { tgt: [0, 3.5, 0], az: 2, el: 8, view: 9.1, fov: 31, lens: 0.045 }],
  [73.5, { tgt: [0, 3.45, 0], az: -4, el: 9, view: 8.4, fov: 31, lens: 0.045 }], [74.4, { tgt: [0, 3.3, 0], az: -3, el: 13, view: 9.7, fov: 32, lens: 0.04 }],
  [75.8, { tgt: [0, 3.25, 0], az: 4, el: 15, view: 9.4, fov: 33, lens: 0.04 }], [76.7, { tgt: [0, 2.65, 0], az: 0, el: 10.5, view: 10.3, fov: 40, lens: 0.03 }],
  [77.9, { tgt: [0, 2.6, 0], az: -1.5, el: 10, view: 9.9, fov: 44, lens: 0.03 }], [79.1, { tgt: [0, 2.6, 0], az: 0.5, el: 10.5, view: 9.8, fov: 45, lens: 0.03 }],
  [79.9, { tgt: [-1.7, 2.65, 0], az: 2, el: 17, view: 10.3, fov: 33, lens: 0.04 }], [81.2, { tgt: [-1.9, 2.6, 0], az: 4, el: 18, view: 9.9, fov: 32, lens: 0.04 }],
  [82.3, { tgt: [-1.6, 2.65, 0], az: 5, el: 17, view: 10.0, fov: 32, lens: 0.04 }], [83.25, { tgt: [1.72, 2.6, 0], az: -2.4, el: 9, view: 22.8, fov: 36, lens: 0.03 }],
  [84.55, { tgt: [1.82, 2.65, 0], az: -3.6, el: 8.5, view: 22.7, fov: 36, lens: 0.03 }], [85.1, { tgt: [3.1, 3.2, 0.15], az: -5.2, el: 8, view: 15.0, fov: 34, lens: 0.035 }],
  [85.7, { tgt: [3.55, 3.5, 0.19], az: -6, el: 7, view: 8.3, fov: 30, lens: 0.04 }], [87.5, { tgt: [3.55, 3.5, 0.19], az: -6, el: 6, view: 7.9, fov: 30, lens: 0.04 }]]);
const own: Rig = (t) => { const c = lens8(t); return [...c.pos, ...c.tgt, 0, 1, 0, c.fov, c.lens ?? 0]; };
const old: Rig = (t) => { const v = camK(t); for (const i of [0, 3]) v[i] -= MID[0]; for (const i of [2, 5]) v[i] -= MID[2]; return v; };
/** part 7's own lens at the seam, then this part's path */
export const cam8: Rig = blendRig((t) => old(t).slice(), smooth(own, 64, 87.6, 0.05), (t) => ease(t, 64.4, 65.0, "smoother"));
export const eye8 = (t: number) => cam8(t).slice(0, 3) as V3;
const elev = (t: number) => { const v = cam8(t), d = [v[0] - v[3], v[1] - v[4], v[2] - v[5]]; return Math.atan2(d[1], Math.hypot(d[0], d[2])); };
export const camOf = (t: number): Cam => { const v = cam8(t); return { ...toCam(v), focus: focus8(t) }; };
const fz = keys([[82.4, 0.3], [83.1, 3], [84.6, 3], [85.3, 0.4]]);
const focus8 = (t: number): V3 => (t < 65 ? [cam8(t)[3], cam8(t)[4], cam8(t)[5]] : mix3([0, HALF, 0.3], [cam8(t)[3], HALF, fz(t)], ease(t, 82.4, 83.1)));

/* ── the phone ── */
const lift = keys([[76.2, 0], [76.7, 0.0]]);
/** foot, tilt back towards the lens, own turn (round y) and flip (round x) about its middle */
export const phoneAt = (t: number): { p: V3; tilt: number; spin: number; flip: number } => {
  const x = clamp((t - RISE.a) / (RISE.b - RISE.a)), up = t < RISE.a ? 0 : ease(t, RISE.a, RISE.b, "back"), y = mix(-7.9, 0, up); void x; void lift;
  let spin = 0, flip = 0; for (const [k, s] of [["tank", 1], ["room", -1], ["space", 1], ["table", -1]] as const) spin += s * 2 * Math.PI * ease(t, TURN[k].a, TURN[k].b, "smoother"); flip = 2 * Math.PI * ease(t, TURN.road.a, TURN.road.b, "smoother");
  const free = ease(t, TURN.space.a, TURN.space.b) * (1 - ease(t, TURN.table.a, TURN.table.b)), drive = ease(t, 76.4, 77) * (1 - ease(t, 79.0, 79.4)), kick = t > TAP ? Math.exp(-(t - TAP) * 7) * Math.sin((t - TAP) * 26) * 0.022 : 0;
  // it hops a little when it turns on a floor
  let hop = 0; for (const k of ["tank", "room", "space", "table"] as const) { const q = clamp((t - TURN[k].a) / (TURN[k].b - TURN[k].a)); hop += 4 * 0.5 * q * (1 - q); }
  return { p: [0.03 * drive * Math.sin(t * 9), y + hop + free * 0.1 * Math.sin(t * 2.4) + drive * 0.035 * Math.sin(t * 31) * Math.sin(t * 7), 0], tilt: -((0.72 - 0.42 * free) * Math.min(elev(t), 0.4) * ease(t, 65.0, 65.6)) + kick, spin, flip };
};

/* ── the space world: what circles the sun ── */
export const SUN: V3 = [0, 3.7, -4.7], SUN_R = 3.5, TIP = 27 * D, OMEGA = 1.45;
export const ringAt = (r: number, a: number): V3 => { const x = Math.sin(a) * r, z = Math.cos(a) * r; return [SUN[0] + x, SUN[1] - z * Math.sin(TIP), SUN[2] + z * Math.cos(TIP)]; }; // a = 0 in front, falls with time: front, left, back, right
export const swing = keys([[73.8, 0.9], [74.4, 0], [75.9, -OMEGA * 1.5], [76.5, -OMEGA * 1.95]]);
const orbRing = (t: number): V3 => ringAt(7.7, 0.62 + swing(t));

/* ── the table ── */
export const RACK: V3 = [-4.7, 0.5, 0.7], CORNER: V3 = [RACK[0] + 2.02, 0.5, RACK[2] + 1.75], SHOTDIR: V3 = [-0.9, 0, -0.436], HITP: V3 = [CORNER[0] - SHOTDIR[0] * 1.0, 0.5, CORNER[2] - SHOTDIR[2] * 1.0];
const T_START: V3 = [HITP[0] - SHOTDIR[0] * 3.2, 0.5, HITP[2] - SHOTDIR[2] * 3.2], V = 15;
export const orbTable = (t: number): V3 => {
  const back = 0.55 * ease(t, 80.45, 80.92), T_GO = 80.97;
  if (t < FLICK) { const L = 3.2 + 0.55, x = clamp((t - T_GO) / (FLICK - T_GO)), v = (V * (FLICK - T_GO)) / L, s = L * ((v - 2) * x ** 3 + (3 - v) * x ** 2); const q = t < T_GO ? -back : -0.55 + s; return [T_START[0] + SHOTDIR[0] * q, 0.5, T_START[2] + SHOTDIR[2] * q]; }
  const x = 1 - Math.exp(-(t - FLICK) * 4.2); return [HITP[0] + 1.75 * x, 0.5, HITP[2] + 0.95 * x];
};

/* ── the Orb ── */
type Hop = { a: number; b: number; to: (t: number) => V3; h: number };
const at = (...p: V3) => () => p;
export const ROADY = -1.55;
const floatTank = (t: number): V3 => [3.15 + 0.1 * Math.sin(t * 2), 2.5 + 0.3 * Math.sin(t * 2.6), 1.3];
const run = keys3([[82.7, [0.2, 0.5, 13.2]], [83.35, [-3.6, 0.5, 15.6]], [84.7, [4.2, 0.5, 15.6]], [85.4, [6.3, 0.5, 13.4]], [86, [6.4, 0.5, 13.2]]]);
const HOPS: Hop[] = [
  { a: 64.56, b: 64.96, to: at(3.0, 0.5, 1.5), h: 1.3 }, { a: 66.5, b: 66.84, to: at(3.0, 0.5, 1.5), h: 0.55 }, { a: 67.5, b: TAP, to: at(0.62, 1.05, 0.86), h: 0.7 }, { a: TAP, b: 68.22, to: at(2.85, 0.5, 1.7), h: 0.9 },
  { a: 68.22, b: 68.42, to: at(2.95, 0.5, 1.7), h: 0.14 }, { a: 69.3, b: 69.6, to: at(2.75, 0.5, 1.7), h: 0.4 }, { a: 70.4, b: 71.0, to: floatTank, h: 0.2 }, { a: 71.55, b: 71.98, to: at(2.75, 0.5, 2.5), h: 0.3 }, { a: 71.98, b: 72.2, to: at(2.75, 0.5, 2.5), h: 0.22 }, { a: 73.02, b: 73.36, to: at(2.75, 0.5, 2.5), h: 0.6 },
  { a: 73.76, b: 74.25, to: orbRing, h: 0.2 }, { a: 75.96, b: 76.5, to: at(0, ROADY + 0.52, 1.25), h: 0.4 }, { a: 79.2, b: 79.66, to: orbTable, h: 1.4 }, { a: 80.02, b: 80.32, to: orbTable, h: 0.4 }, { a: 82.3, b: 82.9, to: run, h: 1.6 }];
export const orbAt = (t: number): V3 => {
  let p: V3 = [0, 0.5, 0];
  for (const k of HOPS) { if (t < k.a) break; const x = clamp((t - k.a) / (k.b - k.a)), q = k.to(t); if (x >= 1) p = q; else { const from = p; p = mix3(from, q, x); p[1] += 4 * k.h * x * (1 - x); } }
  if (t > 76.5 && t < 79.2) p = [0.12 * Math.sin((t - 76.5) * 2.3), p[1] + 0.05 * Math.abs(Math.sin(t * 17)), p[2]];
  return p;
};
export const orbSize = (t: number) => mix(PROUD, 1, ease(t, 64.56, 64.94));
const UP: V3 = [0, 1, 0], tmp = new THREE.Quaternion();
/** face to the lens; `aim` turns it aside. Rolling is added on top while it runs on the ground */
const aimX = keys([[64.9, 0], [65.05, -0.5], [66.3, -0.5], [66.6, -0.15], [67.3, -0.2], [67.6, -0.75], [68.2, -0.7], [68.7, -0.3], [69.9, -0.15], [70.4, -0.35], [71.4, 0], [72.0, -0.4], [73.3, -0.25], [73.8, 0], [76.4, 0], [79.8, 0], [80.2, -0.35], [81.3, -0.3], [81.7, -0.45], [82.3, -0.1], [83.2, 0.35], [83.5, -0.5], [84.4, 0.5], [85, 0.7], [86, 0.5]]);
export const turnOrb = (t: number, q: THREE.Quaternion) => {
  const p = orbAt(t), lean = 0.05 * Math.sin((t - 64) * 2.1) * ease(t, 65, 65.4); faceTo(p, eye8(t), UP, lean, q); q.premultiply(tmp.setFromAxisAngle(new THREE.Vector3(0, 1, 0), aimX(t)));
  const spun = (a: number, b: number, rest: "a" | "b") => { if (t > a && t < b) { const f = orbAt(a), g = orbAt(b), n = rest === "b" ? g : f; const dx = p[0] - n[0], dz = p[2] - n[2]; rollBy(q, dx, dz); } };
  if (t > 80.4 && t < FLICK) spun(80.4, FLICK, "a"); if (t >= FLICK && t < 82.3) { const n = orbTable(83), dx = p[0] - n[0], dz = p[2] - n[2], L = Math.hypot(dx, dz), T = 2 * Math.PI; void T; rollBy(q, dx, dz); void L; }
  return q;
};
const lx = keys([[64.4, 0], [64.75, 0], [65.0, -0.9], [66.3, -0.8], [66.5, 0], [67.2, -0.1], [67.45, -0.9], [68.2, -0.7], [68.9, -0.6], [69.2, 0], [69.9, 0.1], [70.3, -0.8], [71.0, -0.5], [71.3, 0.6], [72.05, -0.8], [72.4, -0.2], [72.8, 0.8], [73.4, 0], [79.9, -0.2], [80.3, -0.8], [81.2, -0.9], [81.5, -0.6], [81.8, -0.9], [82.3, 0.2], [83.1, -0.7], [83.6, -0.9], [84.5, 0.9], [85.2, 0.9]]);
const ly = keys([[64.4, 0.25], [64.9, 0.3], [65.1, 0.2], [65.5, 0.95], [66.3, 0.8], [66.6, 0], [67.4, 0.4], [68.2, 0.6], [68.8, 0.7], [69.3, 0.1], [70.5, 0.6], [72.1, 0.9], [73.0, 0.5], [73.5, 0], [79.9, 0.1], [82.3, 0.1], [83.2, 0.5], [84.6, 0.4]]);
const HAPPY: [number, number][] = [[66.46, 67.1], [67.98, 68.6], [71.0, 71.42], [73.0, 73.7], [74.5, 75.7], [76.75, 78.95], [81.62, 82.3], [84.0, 84.5]];
export const faceOrb = (t: number): Face => {
  const happy = HAPPY.some(([a, b]) => t >= a && t < b); let w = 0; for (const [a, b, k] of [[65.0, 65.9, 0.9], [70.44, 70.9, 0.9], [71.55, 71.95, 0.7], [73.8, 74.35, 0.8], [76.0, 76.6, 0.9], [79.2, 79.7, 0.8], [81.24, 81.55, 0.9], [82.4, 83.2, 0.8]]) w = Math.max(w, k * ease(t, a, a + 0.08) * (1 - ease(t, b - 0.12, b)));
  return { look: [lx(t), ly(t)], happy, wide: happy ? 0 : w, open: blinks(t, [...HAPPY.flat(), 69.5, 80.1, 83.45, 84.95]) };
};

/* ── the road: how far we have driven ── */
const sp = keys([[76.0, 7], [76.6, 13], [77.5, 25], [78.4, 28], [79.0, 22], [79.8, 12]]);
export const speedAt = sp;
const tab = (() => { const a = [0]; for (let i = 0; i < 4.2 * 240; i++) a.push(a[i] + sp(75.8 + (i + 0.5) / 240) / 240); return a; })();
export const driven = (t: number) => { const x = clamp((t - 75.8) * 240, 0, tab.length - 1.001), i = Math.floor(x); return tab[i] + (tab[i + 1] - tab[i]) * (x - i); };
export { ease, keys, mix, clamp };
