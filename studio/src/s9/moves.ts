// Part 9 in "stage space": the foot of the Candy gumballs phone is the origin, y is up, its screen looks along +z. toWorld() goes to part 8's phone space. Times are on the video's clock.
import * as THREE from "three";
import type { Cam, V3 } from "../kit/engine";
import { blinks, type Face } from "../film/orb";
import { clamp, ease, keys, keys3, mix, mix3, orbitCam } from "../film/anim";
import { camOf, cam8, CLOUD, orbAt as orb8, phoneAt as phone8At, T1, tenAt, turnOrb as turn8 } from "../s8/moves";
import { blendRig, faceTo, mapRig, smooth, toCam, type Rig } from "../s2/rig";
export { clamp, ease, keys, mix };

export const A0 = 85.1, B0 = 89.2, C0 = 101.0, END = 110.6, H = 7, W = 3.36;
const home = tenAt(CLOUD, T1), q0 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), home.yaw);
export const STAGE = new THREE.Matrix4().compose(new THREE.Vector3(...home.p), q0, new THREE.Vector3(1, 1, 1));
const INV = STAGE.clone().invert(), QI = q0.clone().invert();
export const toWorld = (p: V3): V3 => new THREE.Vector3(...p).applyMatrix4(STAGE).toArray() as V3;
export const toStage = (p: V3): V3 => new THREE.Vector3(...p).applyMatrix4(INV).toArray() as V3;

/* ── places ── */
/** middle jar; the jars stand GAP apart */
export const X0 = 17, GAP = 6.6, JARS = [X0 - GAP, X0, X0 + GAP], PLINTH = 2.05;
/** the phone's last place, for the small settings */
export const X1 = 33;

/* ── what happens when ── */
export const PICK = 85.75, GATHER = 87.29, COME = [86.88, 87.93] as const;
export const SPIN = { jars: { a: 89.42, b: 89.98 }, status: { a: 101.55, b: 102.1 }, disc: { a: 104.74, b: 105.2 }, weather: { a: 106.5, b: 106.95 } };
export const SLIDE = { work: { a: 94.55, b: 94.95 }, focus: { a: 97.42, b: 97.8 } }, HIDE = { a: 104.12, b: 104.42 }, FADE = { a: 105.5, b: 106.38 }, FLIP = { a: 107.52, b: 108.02 }, SHEET = { a: 109.2, b: 109.62 };
export const WATER = { a: 91.96, b: 93.0 }, RUN = 94.5, POUR = { a: 97.33, b: 98.15 }, RAKE = { a: 98.5, b: 99.15 }, LINE = { a: 99.05, b: 100.62 };
export const spinMid = (k: keyof typeof SPIN) => (SPIN[k].a + SPIN[k].b) / 2;

/* ── the lens ── */
const own9 = orbitCam([
  [84.6, { tgt: [0, 3.5, 0], az: 0, el: 7, view: 8.3, fov: 30, lens: 0.035 }], [85.8, { tgt: [0.05, 3.45, 0], az: 0.3, el: 6.8, view: 8.1, fov: 30, lens: 0.035 }],
  [87.0, { tgt: [0, 3.0, 0.3], az: 0.2, el: 9, view: 8.9, fov: 30, lens: 0.03 }], [88.6, { tgt: [0.15, 2.8, 0.4], az: -1, el: 9.5, view: 8.6, fov: 30, lens: 0.03 }],
  [90.25, { tgt: [X0, 2.95, -0.5], az: -4, el: 8.5, view: 11.4, fov: 30, lens: 0.03 }], [91.5, { tgt: [X0 - 0.3, 2.9, -0.5], az: 0, el: 8.5, view: 10.9, fov: 30, lens: 0.03 }],
  [92.6, { tgt: [X0 - GAP + 1.6, 2.92, 0], az: -4, el: 8, view: 7.4, fov: 30, lens: 0.03 }], [93.9, { tgt: [X0 - GAP + 1.55, 2.9, 0], az: -1, el: 7.5, view: 7.0, fov: 30, lens: 0.03 }],
  [94.85, { tgt: [X0 + 1.6, 2.92, 0], az: -4, el: 7, view: 7.3, fov: 30, lens: 0.03 }], [96.9, { tgt: [X0 + 1.5, 2.88, 0], az: 0.5, el: 7, view: 7.0, fov: 30, lens: 0.03 }],
  [97.95, { tgt: [X0 + GAP - 1.6, 2.8, 0], az: 0, el: 11, view: 7.2, fov: 30, lens: 0.03 }], [99.15, { tgt: [X0 + GAP - 1.05, 2.1, 0], az: 2, el: 22, view: 5.7, fov: 30, lens: 0.03 }],
  [100.85, { tgt: [X0 + 0.1, 2.85, -0.4], az: 0, el: 12.5, view: 11.1, fov: 30, lens: 0.025 }], [101.2, { tgt: [X0 + 0.5, 2.9, -0.4], az: -0.5, el: 11.5, view: 11, fov: 30, lens: 0.025 }],
  [102.35, { tgt: [X1 + 0.7, 3.5, 0], az: -3, el: 7, view: 8.9, fov: 30, lens: 0.03 }], [102.85, { tgt: [X1 + 0.5, 4.1, 0], az: -2, el: 6.5, view: 8.0, fov: 30, lens: 0.03 }],
  [103.72, { tgt: [X1, 6.82, -0.3], az: 0, el: 5, view: 2.6, fov: 30, lens: 0.02 }], [104.47, { tgt: [X1, 6.82, -0.3], az: 0.6, el: 5, view: 2.45, fov: 30, lens: 0.02 }],
  [105.3, { tgt: [X1 - 2.35, 3.15, 0], az: -3, el: 7, view: 7.2, fov: 30, lens: 0.02 }], [106.45, { tgt: [X1 - 2.35, 3.1, 0], az: 0, el: 7, view: 6.8, fov: 30, lens: 0.02 }],
  [107.15, { tgt: [X1 + 0.59, 1.82, 0], az: 0, el: 5, view: 2.9, fov: 30, lens: 0.012 }], [108.45, { tgt: [X1 + 0.59, 1.82, 0], az: 0.6, el: 5, view: 2.65, fov: 30, lens: 0.012 }],
  [109.3, { tgt: [X1 + 0.75, 3.38, 0], az: -2.5, el: 7, view: 7.9, fov: 30, lens: 0.03 }], [110.2, { tgt: [X1 + 0.75, 3.4, 0], az: -1.5, el: 7, view: 7.8, fov: 30, lens: 0.03 }],
  [111.4, { tgt: [X1 + 0.5, 4.4, 0], az: 0, el: 9, view: 13, fov: 30, lens: 0.03 }], [112.4, { tgt: [X1 + 0.2, 7, -6], az: 0, el: 9, view: 21, fov: 30, lens: 0.03 }]]);
const own: Rig = (t) => { const c = own9(t); return [...c.pos, ...c.tgt, 0, 1, 0, c.fov, c.lens ?? 0]; };
/** the lens in stage space: part 8's own at the seam, eased into this part's */
export const cam9: Rig = blendRig(mapRig(cam8, INV), smooth(own, 84.9, 112.6, 0.055), (t) => ease(t, 85.1, 86.3, "smoother"));
export const eye9 = (t: number) => cam9(t).slice(0, 3) as V3;
const elev = (t: number) => { const v = cam9(t), d = [v[0] - v[3], v[1] - v[4], v[2] - v[5]]; return Math.atan2(d[1], Math.hypot(d[0], d[2])); };
const fz = keys([[85.6, 0.4], [86.6, 0.6], [87.5, 1.7], [88.8, 1.7], [90, 0.2], [91.6, 0.2], [92.5, 0.8], [99.6, 0.8], [100.6, 0.6], [101.2, 0.6], [102.3, 0.3], [112, 0.3]]);
const f8 = toStage(camOf(T1).focus!);
/** ready for the engine, in part 8's phone space */
export const worldCam = (t: number): Cam => { const v = cam9(t), f = mix3(f8, [v[3], v[4], fz(t)], ease(t, 85.1, 85.7)); const c = toCam(v, f); return { ...c, pos: toWorld(c.pos), tgt: toWorld(c.tgt), focus: toWorld(f) }; };

/* ── the phone ── */
const px = keys([[88.95, 0], [90.25, X0 - 3.3], [93.9, X0 - 3.3], [94.72, X0 + 3.3], [101.12, X0 + 3.3], [102.3, X1]]), pz = keys([[88.7, 0], [89.32, -4.2], [101.62, -4.2], [102.35, 0]]);
const S = Object.values(SPIN);
export const phoneAt = (t: number) => {
  let spin = 0, hop = 0; S.forEach((s, i) => { spin += (i % 2 ? -1 : 1) * 2 * Math.PI * ease(t, s.a, s.b, "smoother"); const q = clamp((t - s.a) / (s.b - s.a)); hop += 4 * 0.42 * q * (1 - q); });
  const v = (px(t + 0.02) - px(t - 0.02)) / 0.04, tap = t > PICK ? Math.exp(-(t - PICK) * 7) * Math.sin((t - PICK) * 26) * 0.018 : 0;
  return { p: [px(t), hop, pz(t)] as V3, spin, lean: -v * 0.0045, tilt: mix(phone8At(t).tilt, -0.72 * Math.min(elev(t), 0.24), ease(t, 85.1, 85.9)) + tap };
};
/** a point on the phone, given as x from its middle, y from its foot, z in front of the glass (phone not turning) */
export const onPhone = (t: number, x: number, y: number, z: number): V3 => { const q = phoneAt(t), c = Math.cos(q.tilt), s = Math.sin(q.tilt), Z = z + 0.21; return [q.p[0] + x, q.p[1] + y * c - Z * s, q.p[2] + y * s + Z * c]; };
/** how far the nine other phones have slid aside along their arc (radians) */
export const aside = (t: number) => (8.6 / 34) * ease(t, 85.1, 86.0, "smoother");

/* ── the Orb ── */
const P = Math.PI, OZ = 2.85;
export const LAND: V3 = [X0 - P - 3 * P, 0.5, OZ], O1: V3 = [X0 - P, 0.5, 1.7], O2: V3 = [X0 + P, 0.5, 1.7], O3: V3 = [X0 + P + 5 * P, 0.5, OZ];
export const DISC: V3 = [X1 - 4.75, 0, 0.5], DR = 2.3;
const HID: V3 = [DISC[0] + 0.1, 0.5, -1.35], LAST: V3 = [X1 + 3.0, 0.5, 1.1];
type Move = { a: number; b: number; to: (t: number) => V3; h?: number };
const at = (p: V3) => () => p, s8 = (t: number) => toStage(orb8(t));
const TOP = (t: number) => onPhone(t, 0, H + 0.49, -0.21);
const MOVES: Move[] = [
  { a: 85.2, b: PICK, to: (t) => onPhone(t, 1.505, 5.95, 0.5), h: 0.9 }, { a: PICK, b: 86.16, to: at(LAND), h: 0.35 }, { a: 86.16, b: 86.4, to: at(LAND), h: 0.24 }, { a: 86.4, b: 86.54, to: at(LAND), h: 0.07 },
  { a: 88.0, b: 88.34, to: at(LAND), h: 0.55 }, { a: 88.92, b: 90.35, to: at(O1) }, { a: 93.3, b: 93.62, to: at(O1), h: 0.45 }, { a: 93.88, b: 94.72, to: at(O2) }, { a: 95.0, b: 95.3, to: at(O2), h: 0.4 },
  { a: 101.1, b: 102.36, to: at(O3) }, { a: 102.58, b: 103.1, to: TOP, h: 2.7 }, { a: 103.1, b: 103.24, to: TOP, h: 0.08 }, { a: 104.44, b: 105.0, to: at(HID), h: 2.9 }, { a: 105.98, b: 106.5, to: at(HID), h: 2.15 }, { a: 107.5, b: 107.51, to: at([LAST[0] + P, 0.5, LAST[2]]) }, { a: 108.35, b: 109.2, to: at(LAST) }, { a: 109.7, b: 109.98, to: at(LAST), h: 0.3 }];
export const orbAt = (t: number): V3 => {
  let p = s8(Math.min(t, 85.2));
  for (const m of MOVES) { if (t < m.a) break; const q = m.to(t); if (t >= m.b) { p = q; continue; } const x = m.h !== undefined ? clamp((t - m.a) / (m.b - m.a)) : ease(t, m.a, m.b), from = p; p = mix3(from, q, x); if (m.h === undefined && m.b - m.a > 0.1 && t < 103) { const a = ease(x, 0, 0.09), b = ease(x, 0.86, 1); p[2] = from[2] + (OZ - from[2]) * a + (q[2] - OZ) * b; } if (m.h !== undefined) p[1] += 4 * m.h * x * (1 - x); }
  return p;
};
const UP: V3 = [0, 1, 0], tmp = new THREE.Quaternion(), ax = new THREE.Vector3();
const aimX = keys([[85.1, 0], [86.3, -0.1], [86.9, -0.45], [87.9, -0.5], [88.3, -0.15], [88.8, 0.1], [90.4, -0.1], [91.7, -0.15], [92.1, -0.45], [93.3, -0.4], [93.7, 0], [94.7, -0.1], [95, -0.45], [96.9, -0.4], [97.4, 0.35], [100.6, 0.25], [101, 0], [103.2, 0], [105, 0], [109.3, -0.35], [110.5, -0.12]]);
export const turnOrb = (t: number, q: THREE.Quaternion) => {
  const p = orbAt(t); faceTo(p, eye9(t), UP, 0.05 * Math.sin((t - 85) * 2.1) * ease(t, 86, 87), q); q.premultiply(tmp.setFromAxisAngle(ax.set(0, 1, 0), aimX(t)));
  if (t < 86) { const o = turn8(Math.min(t, 85.4), new THREE.Quaternion()).premultiply(QI); q.copy(o.slerp(q, ease(t, 85.15, 85.5))); }
  if (t > PICK && t < 86.16) q.premultiply(tmp.setFromAxisAngle(ax.set(1, 0, 0), 2 * P * ease(t, PICK, 86.16, "smooth")));
  for (const m of MOVES) if (m.h === undefined && t > m.a && t < m.b && m.b - m.a > 0.1) q.premultiply(tmp.setFromAxisAngle(ax.set(0, 0, 1), (m.to(t)[0] - p[0]) / 0.5));
  return q;
};
const lx = keys([[85.1, 0.9], [85.3, 0], [86.2, 0], [86.5, -0.7], [87.2, -0.9], [87.95, -0.7], [88.3, 0], [88.7, 0.8], [90.2, 0.2], [91.4, 0], [91.8, -0.8], [93.3, -0.7], [93.8, 0.6], [94.6, 0.2], [94.9, -0.8], [96.9, -0.7], [97.3, 0.7], [98.8, 0.6], [101.1, 0], [102.3, -0.6], [102.6, -0.5], [103.2, 0], [104.5, 0], [104.8, -0.6], [105.3, 0], [109.0, -0.4], [109.4, -0.8], [110.1, -0.6], [110.5, 0]]);
const ly = keys([[85.1, 0.4], [86.4, 0.6], [86.8, 0.4], [87.3, 0], [88.5, 0.1], [91.7, 0.3], [92.0, 0.8], [92.9, 0.6], [94, 0.3], [94.9, 0.5], [97.3, 0.7], [98.8, 0.3], [101.1, 0.2], [102.4, 0.7], [102.8, 0.6], [103.25, -0.9], [104.5, -0.95], [104.8, 0], [109.0, 0.6], [110.1, 0.4], [110.5, 0.15]]);
const HAPPY: [number, number][] = [[87.96, 88.72], [93.31, 93.8], [95.0, 95.55], [101.08, 102.3], [104.36, 104.75], [105.95, 106.9], [109.68, 110.32]];
/** eyes shut: the quiet garden */
export const CALM: [number, number] = [99.25, 100.95];
export const faceOrb = (t: number): Face => {
  const happy = HAPPY.some(([a, b]) => t >= a && t < b); let w = 0; for (const [a, b, k] of [[85.5, 86.1, 0.9], [91.9, 92.5, 0.6], [97.35, 97.9, 0.5], [102.6, 103.05, 0.7], [104.12, 104.34, 0.7]]) w = Math.max(w, k * ease(t, a, a + 0.08) * (1 - ease(t, b - 0.12, b)));
  return { look: [lx(t), ly(t)], happy, wide: happy ? 0 : w, open: Math.min(blinks(t, [...HAPPY.flat(), 86.7, 90.6, 96.4, 98.3, 103.6, 109.35]), 1 - ease(t, CALM[0], CALM[0] + 0.35) * (1 - ease(t, CALM[1] - 0.12, CALM[1]))) };
};

/* ── the paper wall comes nearer while nobody can tell (plain paper in a fast pan): the shelf of part 10 can stand behind it ── */
export const wallShift = (t: number) => 30 * ease(t, 89.0, 90.2, "smoother");
/** where the shelf of 32 globes can stand (stage space): just behind the wall */
export const SHELF9: V3 = [X1, 0, -34];
/** an offer for part 10: the wall sinks into the floor, 1 = up, 0 = gone */
export const wallUp = (t: number) => 1 - ease(t, 110.62, 111.2, "smoother");
