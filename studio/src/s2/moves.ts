// Where the Orb, the trapdoor, the gears and the camera are at every moment of "The Run", first half. Plain functions of time; the bake uses them too.
// Three spaces. FALL: part 1's space (the Orb's cell is the origin), holds the paper grid and the pinball table. GEAR: wheel A is the origin, wheels lie in x, y. TABLE: billiards, cloth at y = 0, rack at the origin.
import * as THREE from "three";
import type { V3 } from "../kit/engine";
import { clamp, ease, keys, mix } from "../film/anim";
import { add3, arr, D, dist3, Knot, path, smooth, unit, vec } from "./rig";

/* ── times ── */
export const T = { cell: 8.87, land: 10.1, b1: 10.42, b2: 10.72, b3: 11.02, catch: 11.42, flip: 11.6, lens: 12.02, red: 12.07, tooth: 12.42, mesh: 12.797, hop: 13.02, catchB: 13.25, squeeze: 13.75, fling: 13.84, port: 14.0, hit: 14.61, lip: 15.78, end: 16.1 };

/* ── the paper grid ── */
export const HINGE = -8.25, PY = -9.6, SLAB = 0.5, SKY = { x: 0, z: 1.1, w: 6.4, d: 6.6, r: 1.3 };
/** the trapdoor's angle: falls open, slams against its stop, rebounds */
export const tilt = (t: number) => { const a = 8.66, b = 9.5; if (t < a) return 0; if (t < b) return 62 * D * ((t - a) / (b - a)) ** 1.9; const s = t - b; return (62 - 7 * Math.abs(Math.sin(s * 9)) * Math.exp(-s * 6)) * D; };
/** a point of the closed grid, after the door has turned */
export const onDoor = (p: V3, t: number): V3 => { const a = tilt(t), z = p[2] - HINGE, c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - z * s, HINGE + p[1] * s + z * c]; };

/* ── the pinball table: its own level space (cloth y = 0), leaning 6 degrees, far end up ── */
export const SLOPE = 6 * D, LAND: V3 = [-1.2, 0.5, 1.5];
const LANDW: V3 = [0, -14.1, 0.5];
export const TBL = new THREE.Matrix4().makeRotationX(SLOPE); { const l = vec(LAND).applyMatrix4(TBL), p = vec(LANDW).sub(l); TBL.setPosition(p); }
export const toWorld = (p: V3): V3 => arr(vec(p).applyMatrix4(TBL));
const TINV = TBL.clone().invert(); export const toTable = (p: V3): V3 => arr(vec(p).applyMatrix4(TINV));
/** the Orb's place at the deepest point of each hit; the bumper stands 1.6 further along the push */
export const C1: V3 = [1.35, 0.5, -0.1], C2: V3 = [-1.35, 0.5, -1.9], C3: V3 = [1.35, 0.5, -3.7];
export const FLIP = { L: [-3.05, 0, 5.2] as V3, R: [3.05, 0, 5.2] as V3 };
/** the Orb on the left flipper, u along it, for flipper angle a (down-table positive) */
export const onFlip = (u: number, a: number): V3 => { const w = 0.42 - 0.08 * u + 0.09 + 0.5, c = Math.cos(a), s = Math.sin(a); return [FLIP.L[0] + u * c + w * s, 0.5, FLIP.L[2] + u * s - w * c]; };
const REST = 26 * D, UP = -30 * D;
export const flipAngle = (t: number) => (t < T.flip ? REST : t < T.flip + 0.07 ? mix(REST, UP, ((t - T.flip) / 0.07) ** 1.4) : mix(UP, REST, ease(t, T.flip + 0.3, T.flip + 0.45)));
export const CATCH = onFlip(0.75, REST), GO = onFlip(1.9, REST);
/** the lens at the moment the Orb hits it, in table space */
export const LENS: V3 = [-0.75, 1.55, -0.55];
const dir = (a: V3, b: V3, s: number): V3 => { const u = unit(add3(b, a, -1)); return [u[0] * s, u[1] * s, u[2] * s]; };
const nrm = (a: V3, c: V3, b: V3): V3 => unit(add3(unit(add3(a, c, -1)), unit(add3(b, c, -1))));
export const N1 = nrm(LAND, C1, C2), N2 = nrm(C1, C2, C3), N3 = nrm(C2, C3, CATCH);
export const BUMPERS: V3[] = [[C1, N1], [C2, N2], [C3, N3]].map(([c, n]) => { const p = add3(c as V3, n as V3, -1.6); return [p[0], 0, p[2]]; });
export const LE = add3(LENS, dir(LENS, GO, 0.58)), leg = (a: V3, b: V3, t: number, k: number) => dir(a, b, (dist3(a, b) / t) * k);
const flat: Knot[] = [
  { t: T.land, p: LAND, o: leg(LAND, C1, 0.32, 1.02) },
  { t: T.b1, p: C1, i: leg(LAND, C1, 0.32, 0.85), o: leg(C1, C2, 0.3, 1.15) },
  { t: T.b2, p: C2, i: leg(C1, C2, 0.3, 0.8), o: leg(C2, C3, 0.3, 1.15) },
  { t: T.b3, p: C3, i: leg(C2, C3, 0.3, 0.8), o: leg(C3, CATCH, 0.4, 1.25) },
  { t: T.catch, p: CATCH, i: leg(C3, CATCH, 0.4, 0.72), o: leg(CATCH, GO, 0.18, 2.1) },
  { t: T.flip, p: GO, i: leg(CATCH, GO, 0.18, 0.25), o: add3(leg(GO, LE, T.lens - T.flip, 1.05), [0, 1.4, 0]) },
  { t: T.lens, p: LE, i: add3(leg(GO, LE, T.lens - T.flip, 1.0), [0, -1.2, 0]), o: [0, 0, 0] }, { t: T.red + 0.2, p: LE },
];
const onTable = path(flat);
const hop = (t: number) => { const x = clamp((t - T.land) / 0.2); return 0.24 * 4 * x * (1 - x); };
const fallY = path([{ t: 8.59, p: [0, -0.6828, 0.12], v: [0, -6.447, 0] }, { t: 8.95, p: [0, -3.35, 0.13], v: [0, -7.6, 0.1] }, { t: 9.25, p: [0.02, -5.45, 0.2], v: [0.05, -6, 0.3] }, { t: 9.55, p: [0.03, -7.1, 0.32], v: [0, -6, 0.3] }, { t: 9.83, p: [0.01, -9.7, 0.43], v: [-0.05, -13.5, 0.3] }, { t: T.land, p: LANDW, v: [0, -19, 0.2] }]);
/** the Orb in FALL space, 8.59 to 12.2 s */
export const orbFall = (t: number): V3 => { if (t < T.land) return fallY(t); const p = onTable(t); return toWorld([p[0], p[1] + hop(t), p[2]]); };

/* ── the gears ── */
export const G = { root: 5, tip: 6.5, teeth: 16, d: 12.54, seat: 5.52, a1: 40, a2: 325 };
const seatZ = 0.12, polar = (c: V3, a: number, r: number, z = 0): V3 => [c[0] + r * Math.cos(a * D), c[1] + r * Math.sin(a * D), z];
export const GA: V3 = [0, 0, 0], GB = polar(GA, G.a1, G.d), GC = polar(GB, G.a2, G.d);
/** degrees past the moment the Orb sits between A and B */
export const phase = (t: number) => (t - T.mesh) * 122;
/** turn of the three wheels, radians: a gap of A holds the Orb, a tooth of B closes on it, a tooth of C closes on it again */
export const turns = (t: number) => { const f = phase(t); return { a: (G.a1 - f + 11.25) * D, b: (G.a1 + 180 + f) * D, c: (G.a2 + 180 - (G.a1 + 180 + f - 11.25 - G.a2)) * D }; };
export const seatA = (t: number, r = G.seat) => polar(GA, G.a1 - phase(t), r, seatZ), seatB = (t: number, r = G.seat) => polar(GB, G.a1 + 180 + phase(t) - 11.25, r, seatZ);
const slope = (f: (t: number) => V3, t: number): V3 => { const a = f(t - 1e-3), b = f(t + 1e-3); return [(b[0] - a[0]) * 500, (b[1] - a[1]) * 500, (b[2] - a[2]) * 500]; };
const tang = (G.a2 + 90) * D;
/** the round port in the back plate */
export const PORT: V3 = [GB[0] + 6.27 * Math.cos(G.a2 * D) + 3.9 * Math.cos(tang), GB[1] + 6.27 * Math.sin(G.a2 * D) + 3.9 * Math.sin(tang), -3.2], PORT_R = 2.1;
/** GEAR to TABLE: the way out of the gears is "down" on the billiard table, so the upside-down camera is upright there */
export const HOLE: V3 = [0, 2.6, 12];
export const G2T = new THREE.Matrix4().makeTranslation(...HOLE).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 2 - tang)).multiply(new THREE.Matrix4().makeTranslation(-PORT[0], -PORT[1], -PORT[2]));
export const T2G = G2T.clone().invert();
/** place and speed on the billiard side at T.port */
export const SHOT = { p: [0.1, 3.2, 12] as V3, v: [0, -5, -20.6] as V3 };
const shotG = arr(vec(SHOT.p).applyMatrix4(T2G)), shotV = arr(vec(SHOT.v).applyMatrix4(new THREE.Matrix4().extractRotation(T2G)));
/** the side of the lens the Orb hangs on when the gears begin */
export const L0 = unit([0.34, -0.42, 0.84]), START: V3 = [-1.7, 9.3, -1.9];
const outA = seatA(T.hop), vA = slope(seatA, T.hop), inB = seatB(T.catchB), vB = slope(seatB, T.catchB), radA = unit(outA), radB = unit(add3(inB, [GB[0], GB[1], seatZ], -1));
const gearPath = path([{ t: T.red, p: START, v: [L0[0] * 6, L0[1] * 6, L0[2] * 6] }, { t: T.tooth, p: seatA(T.tooth), i: [10.5, -12, 0.5], o: slope(seatA, T.tooth) }]);
const hopPath = path([{ t: T.hop, p: outA, v: add3(vA, [radA[0], radA[1], 0], 24) }, { t: T.catchB, p: inB, v: add3(vB, [radB[0], radB[1], 0], -13) }]);
const flingPath = path([{ t: T.fling, p: seatB(T.fling), v: add3(slope(seatB, T.fling), [0, 0, -17]) }, { t: T.port, p: shotG, v: shotV }]);
/** the Orb in GEAR space, 12.07 to 14.0 s */
export const orbGear = (t: number): V3 => (t < T.tooth ? gearPath(t) : t < T.hop ? seatA(t) : t < T.catchB ? hopPath(t) : t < T.fling ? seatB(t) : flingPath(t));

/* ── billiards ── */
export const POCKET: V3 = [4.0, 0, -8.8], POCKET_R = 1.05;
/** table time: full speed, a held breath, the break in slow motion, full speed again */
const RATE = keys([[14, 1], [14.42, 1], [14.55, 0.62], [14.61, 0.7], [14.68, 0.95], [14.79, 0.13], [15.12, 0.1], [15.24, 1], [17, 1]]);
const STORY = smooth((() => { let s = 14, u = 14; return (t: number) => { if (t < u) { s = 14; u = 14; } while (u < t - 1e-9) { const h = Math.min(1 / 960, t - u); s += RATE(u + h / 2) * h; u += h; } return [s + Math.min(0, t - 14)]; }; })(), 14, 16.6, 0, 480);
export const story = (t: number) => (t < 14 ? t : STORY(t)[0]);

