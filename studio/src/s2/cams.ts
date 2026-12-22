// The one camera of part 2, in three spaces. The keys say where it rides, seen from the Orb.
import type { V3 } from "../kit/engine";
import { ease, mix } from "../film/anim";
import { add3, blendRig, D, mapRig, Rig, rig, smooth, unit } from "./rig";
import { LENS, L0, orbFall, orbGear, T, T2G, toWorld } from "./moves";
import { orbTable } from "./table_path";

/* ── grid and pinball ── */
const FROM = { t: 8.59, pos: [0.1351444, 3.0873455, 1.4516315] as V3, tgt: [0.0337079, 0.0423178, 0.1111969] as V3, fov: 44.79, v: [-0.605, -0.347, -3.657] as V3, w: [-0.121, -1.411, -0.367] as V3 };
const part1: Rig = (t) => { const h = Math.min(0.5, t - FROM.t); return [...add3(FROM.pos, FROM.v, h), ...add3(FROM.tgt, FROM.w, h), 0, 1, 0, FROM.fov + 6.9 * h, 0.03]; };
const up = (deg: number): V3 => [Math.sin(deg * D), Math.cos(deg * D), 0];
const drop: Rig = rig([
  { t: 8.62, off: [0.02, 3.3, 0.45], look: [0, 0, 0], up: up(0), fov: 48 },
  { t: 8.87, off: [0.0, 2.25, 0.1], look: [0, 0.1, 0], up: up(0), fov: 58 },
  { t: 9.06, off: [0.15, 0.55, 2.25], look: [0, 0.1, 0], up: up(5), fov: 62 },
  { t: 9.3, off: [0.6, -0.85, 2.55], look: [-0.1, 0.75, -0.6], up: up(14), fov: 62 },
  { t: 9.56, off: [0.45, -1.7, 2.35], look: [0, 0.9, -0.5], up: up(9), fov: 62 },
  { t: 9.86, off: [0.0, -1.5, 2.55], look: [0, 0.35, -0.3], up: up(-4), fov: 60 },
  { t: 10.12, off: [0.1, 0.95, 3.2], look: [0, 0.05, -0.6], up: up(-6), fov: 60 },
  { t: 10.4, off: [0.1, 1.0, 3.2], look: [0, 0.05, -0.6], up: up(-6), fov: 60 },
], orbFall);
const tb = (p: V3) => p, W = (p: V3) => toWorld(p);
const soft = smooth((t) => orbFall(t), 10.0, 12.3, 0.05);
const cruise: Rig = (() => { const k = rig([
  { t: 10.0, off: W(tb([-0.9, 1.75, 4.9])), look: [0, 0, 0], up: up(-6), fov: 60 },
  { t: 10.42, off: W(tb([0.1, 1.6, 2.75])), look: [0, 0, 0], up: up(13), fov: 60 },
  { t: 10.72, off: W(tb([-0.15, 1.7, 1.0])), look: [0, 0, 0], up: up(-14), fov: 60 },
  { t: 11.02, off: W(tb([-0.35, 1.8, -0.7])), look: [0, 0, 0], up: up(12), fov: 60 },
  { t: 11.24, off: W(tb([-0.95, 2.0, -1.25])), look: [0, 0, 0], up: up(3), fov: 60 },
  { t: 11.5, off: W(tb([-0.8, 1.45, 0.4])), look: [0, 0.1, 0], up: up(-8), fov: 60 },
  { t: 11.64, off: W(tb([-0.76, 1.5, 0.3])), look: [0, 0.1, 0], up: up(-6), fov: 60 },
  { t: 12.0, off: W(LENS), look: [0, 0, 0], up: up(-6), fov: 60 },
  { t: 12.3, off: W(LENS), look: [0, 0, 0], up: up(-6), fov: 60 },
], () => [0, 0, 0], (t) => soft(t) as V3); return k; })();
const fall = smooth(blendRig(blendRig(part1, drop, (t) => ease(t, 8.59, 8.8, "smoother")), cruise, (t) => ease(t, 10.06, 10.34, "smoother")), 8.59, 12.3, 0.0);
const fallS = smooth(blendRig(blendRig(part1, drop, (t) => ease(t, 8.59, 8.8, "smoother")), cruise, (t) => ease(t, 10.06, 10.34, "smoother")), 8.59, 12.3, 0.035);
export const camFall: Rig = (t) => { const k = Math.min(ease(t, 8.62, 8.75), 1 - ease(t, 11.9, 12.0)); if (k >= 1) return fallS(t); const a = fall(t), b = fallS(t); return a.map((v, i) => mix(v, b[i], k)); };

/* ── gears ── */
const gSoft = smooth((t) => orbGear(Math.max(T.red, t)), 12.0, 14.0, 0.04);
const near = (t: number): V3 => (t < 12.2 ? orbGear(Math.max(T.red, t)) : t < 12.3 ? (gSoft(t) as V3).map((v, i) => mix(orbGear(t)[i], v, ease(t, 12.2, 12.3))) as V3 : (gSoft(t) as V3));
const ang = (a: number): V3 => [Math.cos(a * D), Math.sin(a * D), 0];
const wheelCam = rig([
  { t: T.red, off: [L0[0] * 0.58, L0[1] * 0.58, L0[2] * 0.58], look: [0, 0, 0], up: ang(96), fov: 60 },
  { t: 12.44, off: [0.95, 0.75, 3.1], look: [0.15, -0.1, 0], up: ang(88), fov: 60, lens: 0.035 },
  { t: 12.8, off: [1.15, 0.2, 3.2], look: [0.15, 0, 0], up: ang(45), fov: 60, lens: 0.035 },
  { t: 13.13, off: [0.4, -0.7, 3.4], look: [0.15, -0.1, 0], up: ang(-22), fov: 61, lens: 0.035 },
  { t: 13.4, off: [-0.5, -0.8, 3.4], look: [0.1, 0, 0], up: ang(-80), fov: 61, lens: 0.035 },
  { t: 13.75, off: [-0.4, -0.6, 3.2], look: [0.1, 0.1, 0], up: ang(-118), fov: 62, lens: 0.03 },
  { t: 14.0, off: [0.45, 0.65, 3.0], look: [0, 0, -0.4], up: ang(-125), fov: 63 },
], near, near);

/* ── billiards ── */
const back = unit([-4.2, 0, 9.2]), tSoft = smooth((t) => orbTable(t), 13.6, 16.7, 0.05);
const cue = rig([
  { t: 13.8, off: [0, -0.75, 3.2], look: [0, -0.3, -0.6], up: up(0), fov: 63 },
  { t: 14.02, off: [0, -0.6, 3.2], look: [0, -0.3, -0.6], up: up(0), fov: 63 },
  { t: 14.24, off: [0.0, 0.45, 3.2], look: [0, 0.1, -0.8], up: up(2), fov: 64 },
  { t: 14.45, off: [-0.5, 0.75, 2.9], look: [0.1, 0.25, -1.2], up: up(6), fov: 64 },
  { t: 14.66, off: [-1.35, 0.5, 2.35], look: [0.25, 0.3, -0.7], up: up(-6), fov: 63, lens: 0.028 },
  { t: 14.88, off: [-2.4, 0.3, 1.75], look: [0.15, 0.35, -0.75], up: up(-14), fov: 62, lens: 0.028 },
  { t: 15.15, off: [-2.8, 0.35, 1.2], look: [0.15, 0.32, -0.65], up: up(-13), fov: 62, lens: 0.028 },
  { t: 15.44, off: [back[0] * 3.1 - 0.5, 0.95, back[2] * 3.1 - 0.2], look: [0.3, 0.05, -0.8], up: up(5), fov: 64 },
  { t: 15.7, off: [back[0] * 2.9, 1.35, back[2] * 2.9], look: [0.1, 0, -0.3], up: up(3), fov: 62 },
  { t: 15.9, off: [back[0] * 1.5, 2.3, back[2] * 1.5], look: [0, 0, 0], up: up(0), fov: 58 },
  { t: 16.1, off: [back[0] * 0.5, 2.35, back[2] * 0.5], look: [0, 0, 0], up: up(0), fov: 56 },
], (t) => tSoft(t) as V3, (t) => tSoft(t) as V3);
export const camTable: Rig = smooth(cue, 13.7, 16.6, 0.03);
const gearAll = smooth(blendRig(wheelCam, mapRig(camTable, T2G), (t) => ease(t, 13.84, 14.02, "smoother")), 12.05, 14.6, 0.03);
/** exact on the seam in the red, soft after it */
export const camGear: Rig = (t) => { const k = ease(t, 12.12, 12.24); if (k >= 1) return gearAll(t); const a = wheelCam(Math.max(T.red, t)), b = gearAll(t); return a.map((v, i) => mix(v, b[i], k)); };

