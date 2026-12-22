// Part 7 as pure functions of time: where the Orb, the marbles and the lens are. Seconds on the video's clock.
// One space, K: the floor is y = 0. The shelf stands at SHELF; the clean stage where the marbles arrive lies in front of it, along x.
import * as THREE from "three";
import type { V3 } from "../kit/engine";
import { blinks, type Face } from "../film/orb";
import { clamp, drop, ease, keys, keys3, mix, mix3, orbitCam } from "../film/anim";
import { add3, blendRig, D, dist3, faceTo, mapRig, smooth, type Rig } from "../s2/rig";
import { camF, orbF } from "../s6/moves";
import { BOARD, boardY, FERRIS_CELL, G, globeAt } from "./layout";
/** the ball that holds the fair (s6/minis.ts) */
const FAIR = { mid: [0, 4.3, 0] as V3, r: 8.4 };
export const T0 = 49.3, T1 = 64.4, FR = 0.72, OR = 0.5;

/* ── the shelf, and the fair inside its globe ── */
export const SHELF: V3 = [-1.5, 0, -18];
export const C_GLOBE = add3(SHELF, globeAt(...FERRIS_CELL)), S = G / FAIR.r;
export const F_TO_K = new THREE.Matrix4().makeTranslation(...C_GLOBE).multiply(new THREE.Matrix4().makeScale(S, S, S)).multiply(new THREE.Matrix4().makeTranslation(-FAIR.mid[0], -FAIR.mid[1], -FAIR.mid[2])), K_TO_F = F_TO_K.clone().invert();
const toK = (p: V3): V3 => new THREE.Vector3(...p).applyMatrix4(F_TO_K).toArray() as V3;
/** the glass comes up over the lens; the picture in the globe changes from the full-size fair to the small one */
export const GLASS = { a: 49.36, b: 49.8 }, SWAP = { a: 49.98, b: 50.2 };

/* ── when each named marble lands, where it stands in the row ── */
export const WORDS = [54.33, 55.55, 56.29, 57.07, 57.71, 58.41, 60.07, 60.99], LAND = WORDS.map((w) => w - 0.05);
export const PAIR = 56.62; // Bluetooth touches Wi-Fi
const ROW = [0, 1.95, 3.88, 5.4, 7.3, 9.2, 11.3, 13.2], X1 = 1.87, X2 = X1 + 2 * FR;
/** 5 and 7 roll in, the others drop */
export const ROLLS: Record<number, { from: V3; dur: number }> = { 5: { from: [5.2, 0, -12.5], dur: 0.95 }, 7: { from: [9.5, 0, -4.5], dur: 0.95 } };
export const H0 = 5.6, GRAV = 36, BOUNCE = 0.27, FALL = Math.sqrt((2 * H0) / GRAV);
/** before the last pull-back they move over to their places round the Orb */
export const MID: V3 = [6.35, 0, 0], PITCH = 1.75, MOVE = { a: 61.72, b: 62.5 };

/* ── the 42 places: a honeycomb of three rings, and one more on each long side ── */
const hex = (a: number, b: number): V3 => [(a + b / 2) * PITCH, 0, b * (Math.sqrt(3) / 2) * PITCH];
const SLOTS: V3[] = []; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (Math.abs(a + b) <= 3 && (a || b)) SLOTS.push(hex(a, b));
for (const [a, b] of [[2, 2], [-2, 4], [-4, 2], [-2, -2], [2, -4], [4, -2]]) SLOTS.push(hex(a, b));
/** a clear ring of paper round the Orb: everything moves out by this much */
const CLEAR = 1.0, open = (p: V3): V3 => { const r = Math.hypot(p[0], p[2]), k = (r + CLEAR) / r; return [p[0] * k, 0, p[2] * k]; };
const jit = (i: number, k: number) => 0.055 * Math.sin(i * 12.9 + k * 78.2);
const near = (p: V3) => SLOTS.reduce((m, q, i) => (dist3(p, q) < dist3(p, SLOTS[m]) ? i : m), 0);
const NAMED_AT: V3[] = [[-3 * PITCH, 0, 0], [-2.5 * PITCH, 0, 0.866 * PITCH], [-2 * PITCH, 0, 0], [-PITCH, 0, 0], [PITCH, 0, 0], [2 * PITCH, 0, 0], [2.5 * PITCH, 0, -0.866 * PITCH], [3 * PITCH, 0, 0]], namedSlot = NAMED_AT.map(near);
/** kinds 0..7 are the named ones, 8..41 the others; the coloured ones are spread out */
const COLOURED = [29, 31, 34, 36, 37, 39, 41]; // indices in KINDS: contact, qr_pass, quote, capsule, calendar, task, counter
const slotOf: number[] = [...namedSlot]; { const free = SLOTS.map((_, i) => i).filter((i) => !namedSlot.includes(i)), col = [namedSlot[3], namedSlot[4], namedSlot[5]];
  for (const k of COLOURED) { let best = free[0], v = -1; for (const f of free) { const d = Math.min(...col.map((c) => dist3(SLOTS[c], SLOTS[f]))) - 0.02 * Math.abs(Math.hypot(...SLOTS[f]) - 4); if (d > v) { v = d; best = f; } } slotOf[k] = best; col.push(best); free.splice(free.indexOf(best), 1); }
  let n = 0; for (let k = 8; k < 42; k++) if (slotOf[k] === undefined) slotOf[k] = free[(n++ * 1) % free.length]; }
/** where marble k rests in the end */
export const place = (k: number): V3 => { const s = open(SLOTS[slotOf[k]]); return [MID[0] + s[0] + jit(k, 1), FR, MID[2] + s[2] + jit(k, 2)]; };
export const COUNT = SLOTS.length; if (COUNT !== 42 || new Set(slotOf).size !== 42) throw new Error("42 places, one marble each");

/* ── the named ones ── */
const rowX = (i: number, t: number) => {
  const push = (u: number) => X1 + (ROW[1] - X1) * Math.exp(-u * 12) - 0.02 * Math.exp(-u * 6) * Math.sin(u * 14), u = t - PAIR;
  if (i === 2) { const a = LAND[2] + 0.2, x = clamp((t - a) / (PAIR - a)); return u < 0 ? mix(ROW[2], ROW[1] + 2 * FR, x * x) : push(u) + 2 * FR + 0.03 * Math.exp(-u * 5) * Math.sin(u * 11) ** 2; }
  if (i === 1) return u < 0 ? ROW[1] : push(u);
  return ROW[i];
};
const named = (i: number, t: number): V3 => {
  const w = [0, 0, 0.16, 0.12, 0, 0.04, 0, 0.12][i], e = ease(t, MOVE.a + w, MOVE.b + w), q = place(i); if (e >= 1) return q;
  const r = ROLLS[i]; let p: V3 = [rowX(i, Math.min(t, MOVE.a)), FR, 0];
  if (r) { const x = clamp((t - (LAND[i] - r.dur + 0.06)) / r.dur), k = (1 - x) ** 2; p = [p[0] + r.from[0] * k, FR, r.from[2] * k]; } else p[1] = FR + drop(t, LAND[i] - FALL, H0, GRAV, BOUNCE);
  return e > 0 ? mix3(p, q, e) : p;
};
export const bornAt = (k: number) => (k < 8 ? (ROLLS[k] ? LAND[k] - ROLLS[k].dur + 0.06 : LAND[k] - FALL) : LATE[k - 8].t - DUR);

/* ── the Orb ── */
const GL = 0.5, cab = (t: number) => toK(orbF(t));
export const JUMP = { a: 50.36, b: 50.8 }, STAND: V3 = [SHELF[0], boardY(0) + OR, SHELF[2] + 1.35], OFF = { a: 51.12, b: 51.56 }, TOUCH: V3 = [-1.5, OR, -10], REST: V3 = [-1.62, OR, 0.72], T_REST = 52.9;
type Hop = { a: number; b: number; to: V3; h: number };
const LX = [-1.08, 0.98, 2.62, 4.4, 6.35, 8.25, 10.25, 12.25], LZ = 1.72;
export const HOPS: Hop[] = [...LX.map((x, i) => ({ a: LAND[i] - (i === 6 ? 0.78 : 0.46), b: LAND[i] - (i === 6 ? 0.45 : 0.13), to: [x, OR, LZ] as V3, h: 0.3 })), { a: 61.6, b: 61.93, to: [9.5, OR, 1.75], h: 0.42 }, { a: 61.95, b: 62.28, to: [6.75, OR, 1.7], h: 0.5 }, { a: 62.3, b: 62.66, to: [MID[0], OR, 0], h: 0.6 }];
/** small jumps for joy, on the spot */
const JOY: [number, number][] = [[LAND[0] + 0.04, 0.16], [LAND[3] + 0.06, 0.1], [LAND[5] + 0.12, 0.14], [59.02, 0.12], [LAND[7] + 0.1, 0.16], [61.28, 0.12], [63.56, 0.14]];
const hopY = (x: number, h: number) => 4 * h * x * (1 - x);
const settle = (t: number, b: number, h: number) => { const x = t - b, d = 0.17; return x > 0 && x < d ? hopY(x / d, h) : 0; };
/** the Orb's size: tiny in its cabin, itself on the shelf */
/** the last hop makes it puff up with pride to the size of the marbles round it, so its face reads from high above */
export const PROUD = 1.45;
export const orbS7 = (t: number) => mix(S, 1, ease(t, JUMP.a + 0.03, JUMP.b - 0.04)) + (PROUD - 1) * ease(t, 62.34, 62.9, "back");
export const orbK = (t: number): V3 => {
  if (t < JUMP.a) return cab(t);
  if (t < JUMP.b) { const x = (t - JUMP.a) / (JUMP.b - JUMP.a), a = cab(JUMP.a), z = 1 - (1 - x) ** 1.6; return [mix(a[0], STAND[0], x), mix(a[1], STAND[1], x) + hopY(x, 0.95), mix(a[2], STAND[2], z)]; }
  if (t < OFF.a) return [STAND[0], STAND[1] + settle(t, JUMP.b, 0.14), STAND[2]];
  if (t < OFF.b) { const x = (t - OFF.a) / (OFF.b - OFF.a); return [mix(STAND[0], TOUCH[0], x), mix(STAND[1], TOUCH[1], x) + hopY(x, 0.62), mix(STAND[2], TOUCH[2], x)]; }
  if (t < HOPS[0].a) { const x = clamp((t - OFF.b) / (T_REST - OFF.b)), k = (1 - x) ** 2; return [mix(REST[0], TOUCH[0], k), OR + settle(t, OFF.b, 0.13), mix(REST[2], TOUCH[2], k)]; }
  let from = REST, p = REST; for (const h of HOPS) { if (t < h.a) break; const x = clamp((t - h.a) / (h.b - h.a)), e = x * (1 + 0.0 * x); p = mix3(from, h.to, e); p[1] = OR + (t < h.b ? hopY(x, h.h) : settle(t, h.b, 0.06)); from = h.to; }
  if (t > 62.3) p[1] += OR * (orbS7(t) - 1);
  for (const [a, h] of JOY) if (t > a && t < a + 0.26) p = [p[0], p[1] + hopY((t - a) / 0.26, h), p[2]];
  return p;
};
void GL;

/* ── the 34 others: each finds a free way in from outside ── */
export const DUR = 1.2, FAR = 16.5;
export type In = { t: number; ang: number };
const inAt = (k: number, q: In, t: number): V3 => { const p = place(k), x = clamp((t - q.t + DUR) / DUR), r = FAR * (1 - x) ** 2; return [p[0] + Math.cos(q.ang) * r, FR, p[2] + Math.sin(q.ang) * r]; };
export const LATE: In[] = (() => {
  const out: In[] = [], ids = Array.from({ length: 34 }, (_, i) => i + 8).sort((a, b) => Math.hypot(place(a)[0] - MID[0], place(a)[2]) - Math.hypot(place(b)[0] - MID[0], place(b)[2])), done: number[] = [];
  ids.forEach((k, n) => {
    const p = place(k), a0 = Math.atan2(p[2] - MID[2], p[0] - MID[0]), t = 62.74 + 0.94 * Math.pow(n / 33, 0.85); let pick: In | null = null, bestGap = -9;
    for (let j = 0; j < 73 && !(bestGap > 0.02); j++) for (const late of [0, 0.03]) { const q = { t: Math.min(63.7, t + late), ang: a0 + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 0.035 }; let gap = 9; for (let x = q.t - 0.95; x < q.t + 0.05; x += 1 / 120) { const m = inAt(k, q, x); for (let i = 0; i < 8; i++) gap = Math.min(gap, dist3(m, named(i, x)) - 2 * FR); for (const d of done) gap = Math.min(gap, dist3(m, inAt(d, out[d - 8], x)) - 2 * FR); gap = Math.min(gap, dist3(m, orbK(x)) - FR - OR * orbS7(x)); } if (gap > bestGap) { bestGap = gap; pick = q; } }
    out[k - 8] = pick!; done.push(k);
  }); return out;
})();
/** middle of marble k at time t */
export const marbleAt = (k: number, t: number): V3 => (k < 8 ? named(k, t) : inAt(k, LATE[k - 8], t));

/* ── the app marbles that keep it company at first ── */
export const APPS7 = [{ app: "whatsapp", p: [-3.35, 0.35] }, { app: "photos", p: [-4.35, -0.75] }, { app: "chrome", p: [-3.05, -1.35] }, { app: "messages", p: [-4.75, 0.75] }] as const;
export const LEAVE = 60.6;
export const appAt = (i: number, t: number): V3 => { const a = APPS7[i], x = Math.max(0, t - LEAVE); return [a.p[0] - Math.min(16, 5 * x * x), OR, a.p[1]]; };

/* ── the lens ── */
const cg = C_GLOBE, kLens = orbitCam([
  [49.2, { tgt: [cg[0], cg[1] + 3.0 * S, cg[2]], az: -3, el: 2.5, view: 6.9 * S, fov: 40, lens: 0.004 }],
  [49.6, { tgt: [cg[0], cg[1] + 0.9 * S, cg[2]], az: 0, el: 4, view: 2.5, fov: 39, lens: 0.006 }],
  [49.98, { tgt: [cg[0] - 0.2, cg[1] + 0.8, cg[2]], az: 1.5, el: 4.5, view: 6.3, fov: 36, lens: 0.02 }],
  [50.3, { tgt: [SHELF[0] + 0.3, 6.6, cg[2]], az: 1, el: 3.5, view: 14.4, fov: 32.5, lens: 0.035 }],
  [50.54, { tgt: [SHELF[0], 8.1, cg[2] + 0.6], az: 0, el: 3, view: 18.3, fov: 31, lens: 0.04 }],
  [51.08, { tgt: [SHELF[0], 8.2, cg[2] + 1], az: -1, el: 3, view: 18.9, fov: 30, lens: 0.04 }],
  [51.5, { tgt: [-1.5, 5.0, -12.5], az: -2, el: 9, view: 12.6, fov: 30, lens: 0.04 }],
  [52.0, { tgt: [-1.6, 1.5, -3.6], az: -4, el: 20, view: 7.0, fov: 30, lens: 0.04 }],
  [52.65, { tgt: [-2.05, 0.7, 0.1], az: -6, el: 28, view: 4.9, fov: 30, lens: 0.04 }],
  [53.7, { tgt: [-1.75, 0.75, 0.2], az: -5, el: 28, view: 4.75, fov: 30, lens: 0.04 }],
  [54.32, { tgt: [-0.5, 0.72, 0.3], az: -4, el: 28, view: 4.5, fov: 30, lens: 0.04 }],
  [55.4, { tgt: [1.35, 0.72, 0.3], az: -3, el: 28, view: 4.4, fov: 30, lens: 0.04 }],
  [56.35, { tgt: [2.95, 0.72, 0.3], az: -2, el: 28, view: 4.4, fov: 30, lens: 0.04 }],
  [57.1, { tgt: [4.85, 0.72, 0.3], az: -1, el: 28, view: 4.4, fov: 30, lens: 0.04 }],
  [57.75, { tgt: [6.8, 0.72, 0.3], az: 0, el: 28, view: 4.4, fov: 30, lens: 0.04 }],
  [58.5, { tgt: [8.75, 0.72, 0.3], az: 1, el: 28, view: 4.35, fov: 30, lens: 0.04 }],
  [59.3, { tgt: [9.6, 0.72, 0.3], az: 1.6, el: 28, view: 4.35, fov: 30, lens: 0.04 }],
  [60.05, { tgt: [10.9, 0.72, 0.3], az: 2.3, el: 28, view: 4.4, fov: 30, lens: 0.04 }],
  [61.0, { tgt: [12.65, 0.72, 0.3], az: 3, el: 28, view: 4.5, fov: 30, lens: 0.04 }],
  [61.45, { tgt: [12.6, 0.72, 0.3], az: 2.8, el: 29, view: 4.7, fov: 30, lens: 0.04 }],
  [62.25, { tgt: [9.2, 0.6, 0.1], az: 1.4, el: 45, view: 9.2, fov: 30, lens: 0.05 }],
  [63.0, { tgt: [6.7, 0.4, 0], az: 0.3, el: 62, view: 16.0, fov: 30, lens: 0.05 }],
  [63.75, { tgt: [6.35, 0.3, 0], az: 0, el: 67, view: 19.0, fov: 30, lens: 0.05 }],
  [64.4, { tgt: [6.35, 0.3, 0], az: 0, el: 68, view: 19.4, fov: 30, lens: 0.05 }],
  [65.6, { tgt: [6.35, 0.3, 0], az: 0, el: 68.5, view: 19.7, fov: 30, lens: 0.05 }]]);
const kRig: Rig = (t) => { const c = kLens(t); return [...c.pos, ...c.tgt, 0, 1, 0, c.fov, c.lens ?? 0]; };
const fair: Rig = (t) => { const v = mapRig(camF, F_TO_K)(t); v[10] *= S; return v; };
const soft = smooth(kRig, 49.0, 66, 0.045);
/** exact part 6 at the seam, then this part's own path */
export const camK: Rig = blendRig(fair, soft, (t) => ease(t, 49.34, 49.72, "smoother"));

/* ── turns ── */
const eyeAt = (t: number) => camK(t).slice(0, 3) as V3, UP: V3 = [0, 1, 0], AX = new THREE.Vector3(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion();
const roll = (q: THREE.Quaternion, dx: number, dz: number, ang: number) => { const L = Math.hypot(dx, dz) || 1; return q.premultiply(QA.setFromAxisAngle(AX.set(dz / L, 0, -dx / L), ang)); };
const lookTo = keys3([[49, [0, 0, 0]], [52.9, [0, 0, 0]], [53.2, [-1.6, 0, 0]], [53.6, [1.7, 0, 0]], [54.0, [1.9, 1.2, 0]], [54.6, [2.4, -0.4, 0]], [60.6, [2.4, 0, 0]], [61.5, [1.2, 0, 0]], [62.6, [0, 0, 0]]]);
export const turnK = (t: number, q: THREE.Quaternion) => {
  const p = orbK(t), e = eyeAt(t), d = dist3(p, e), l = lookTo(t), lean = 0.05 * Math.sin((t - 52) * 2.3) * ease(t, 52.6, 53.2);
  faceTo(p, add3(e, [(l[0] * d) / 6, (l[1] * d) / 6, 0]), [0.0, 1, 0], lean, q);
  if (t > OFF.a && t < T_REST) { const L = dist3(TOUCH, REST) / OR, turns = Math.ceil(L / (2 * Math.PI) + 0.2) * 2 * Math.PI, x = clamp((t - OFF.b) / (T_REST - OFF.b)), a = t < OFF.b ? -turns + (turns - L) * ((t - OFF.a) / (OFF.b - OFF.a)) : -L * (1 - x) ** 2; roll(q, 0, 1, a); }
  return q;
};
/** the lens a marble's face is turned to while it rests in the row, and at the very end */
const faceRow = LAND.map((l, i) => { const t = l + 0.35; return faceTo([ROW[i], FR, 0], eyeAt(t), UP, [0.05, -0.05, 0.0, 0.05, -0.04, 0.05, -0.05, 0.04][i]); });
const faceEnd = Array.from({ length: 42 }, (_, k) => faceTo(place(k), eyeAt(T1), UP, 0.16 * Math.sin(k * 7.3)));
export const turnMarble = (k: number, t: number, q: THREE.Quaternion) => {
  const p = marbleAt(k, t);
  if (k > 7) { const w = LATE[k - 8], x = clamp((t - w.t + DUR) / DUR); q.copy(faceEnd[k]); return roll(q, Math.cos(w.ang), Math.sin(w.ang), (FAR * (1 - x) ** 2) / FR); }
  if (t > MOVE.a) { const a = named(k, MOVE.a), b = place(k), s = dist3(a, p), r = dist3(p, b), dx = b[0] - a[0], dz = b[2] - a[2]; QB.copy(faceEnd[k]); roll(QB, dx, dz, -r / FR); q.copy(faceRow[k]); roll(q, dx, dz, s / FR); return q.slerp(QB, ease(t, MOVE.a, MOVE.b + 0.1)); }
  q.copy(faceRow[k]); const R = ROLLS[k];
  if (R) { const L = Math.hypot(p[0] - ROW[k], p[2]); if (L > 1e-5) roll(q, p[0] - ROW[k], p[2], L / FR); const s = t - LAND[k]; if (s > 0) roll(q, 1, 0.3, 0.07 * Math.exp(-s * 4) * Math.sin(s * 11)); }
  else { const s = t - LAND[k]; roll(q, 0.3, 1, s < 0 ? s * 0.9 : 0.12 * Math.exp(-s * 5) * Math.sin(s * 12)); if (k === 1 || k === 2) { const x0 = k === 1 ? ROW[1] : X2; roll(q, 1, 0, (p[0] - x0) / FR); } }
  return q;
};
export const turnApp = (i: number, t: number, q: THREE.Quaternion) => { const a = APPS7[i], p0: V3 = [a.p[0], OR, a.p[1]], p = appAt(i, t); faceTo(p0, eyeAt(53.4), UP, 0.22 * Math.sin(i * 4 + 1), q); return roll(q, -1, 0, (p0[0] - p[0]) / OR); };

/* ── the Orb's face ── */
const lx = keys([[49.3, 0], [52.8, 0], [53.0, -0.9], [53.3, -0.9], [53.5, 0.8], [53.75, 0.8], [53.95, 0.35], [54.5, 0.7], [55.1, 0.4], [55.35, 0.5], [55.7, 0.8], [60.9, 0.75], [61.5, 0.5], [62.0, -0.5], [62.4, -0.4], [62.75, 0.7], [63.05, 0.7], [63.3, -0.6], [63.5, -0.5], [63.75, 0], [65, 0]]);
const ly = (t: number) => { let v = 0; for (const l of LAND) v = Math.max(v, ease(t, l - 0.5, l - 0.3) * (1 - ease(t, l - 0.05, l + 0.12))); return 0.95 * v - 0.25 * ease(t, 53.6, 53.75) * (1 - ease(t, 53.8, 53.95)) + 0.25 * ease(t, 63.7, 63.9); };
const HAPPY: [number, number][] = [[49.0, 50.36], [50.86, 51.62], [54.62, 54.98], [56.66, 56.96], [58.62, 59.2], [60.24, 60.46], [61.2, 61.95], [62.7, 63.0], [63.5, 63.92]];
export const faceK = (t: number): Face => {
  const happy = HAPPY.some(([a, b]) => t >= a && t < b); let w = 0.8 * ease(t, 50.36, 50.42) * (1 - ease(t, 50.8, 50.86)); for (const l of [LAND[0], LAND[2], LAND[5], LAND[7]]) w = Math.max(w, 0.85 * ease(t, l - 0.12, l - 0.03) * (1 - ease(t, l + 0.16, l + 0.32)));
  return { look: [lx(t), ly(t)], happy, wide: happy ? 0 : w, smile: 1 - 0.9 * ease(t, 52.7, 53.0) * (1 - ease(t, 54.3, 54.45)), open: blinks(t, [...HAPPY.flat(), 53.4, 55.25, 57.4, 58.05, 59.75, 64.16]) };
};
export { dist3, add3, BOARD, D };
