// Part 10, the ending, in part 9's "stage space" (foot of the gumball phone = origin, y up). Pure numbers and movement; times are on the video's clock.
import * as THREE from "three";
import type { Cam, V3 } from "../kit/engine";
import { blinks, type Face } from "../film/orb";
import { clamp, ease, keys, mix, mix3, orbitCam } from "../film/anim";
import { cam9, orbAt as orb9, turnOrb as turn9, faceOrb as face9, toWorld, X1 } from "../s9/moves";
import { boardY, globeAt } from "../s7/layout";
import { arr, blendRig, faceTo, path, smooth, toCam, type Rig } from "../s2/rig";
export { clamp, ease, keys, mix };

export const A = 110.6, Z = 122.15, STILL = 121.7, OR = 0.5;
/** foot of the shelf */
export const SH: V3 = [X1, 0, -41];
/* ── words ── */
export const RV = 111.27, WORLD = 113.13, APPS = 114.57, RULES = 115.91, JOIN = 117.06, BELOW = 118.76;

/* ── the last picture: it lies on the floor, seen from above; up in the picture is -z ── */
export const MID: V3 = [X1, 0, -5.5];
/** world units per pixel of the 512 px icon: the icon's ball (21.5 px) is exactly the Orb */
export const PX = OR / 21.5, ICON: V3 = [MID[0], 0, MID[2] - 4.75], TILE_H = 0.5;
/** a point of the icon, in its own pixels, on the floor */
export const onIcon = (x: number, y: number, h: number): V3 => [ICON[0] + (x - 256) * PX, h, ICON[2] + (y - 256) * PX];
/** the app's own vector drawing of the R uses a 1260 grid: this puts it over the 512 px picture */
export const GX = (x: number) => 31.7 + x * 0.359, GY = (y: number) => 26.6 + y * 0.3615;
export const TILE = { a: 117.08, b: 117.42 }, R_UP = { a: 118.14, b: 118.5 }, NAME = { a: 118.3, b: 119.02 }, ARROW = { a: 118.5, b: 118.74 };
/** height of the tile's top above the floor */
export const tileTop = (t: number) => mix(-0.03, TILE_H, ease(t, TILE.a, TILE.b, "back"));

/* the orbit: middle line and width, from the tail behind the R, round the right, through the notch in the stem, to the ball */
const bz = (a: number[], b: number[], c: number[], d: number[], u: number) => [0, 1].map((k) => (1 - u) ** 3 * a[k] + 3 * (1 - u) ** 2 * u * b[k] + 3 * (1 - u) * u * u * c[k] + u ** 3 * d[k]);
export const RIB = (() => {
  const p: { x: number; y: number; w: number }[] = [];
  for (let i = 0; i <= 60; i++) { const u = i / 60, o = bz([928, 457], [1226, 431], [1179, 549], [856, 756], u), n = bz([928, 457], [1152, 469], [1099, 548], [828, 728], u); p.push({ x: (o[0] + n[0]) / 2, y: (o[1] + n[1]) / 2, w: Math.max(2, Math.hypot(o[0] - n[0], o[1] - n[1])) }); }
  // under the R and out through the notch: a smooth curve on to the ball
  const k = [[842, 742, 31], [700, 798, 36], [590, 816, 40], [450, 846, 44], [330, 884, 40], [262, 922, 34], [205, 952, 20]], T = k.map((_, i) => i), f = [0, 1, 2].map((c) => keys(k.map((v, i) => [T[i], v[c]] as [number, number])));
  for (let i = 3; i <= 180; i++) { const u = (i / 180) * 6; p.push({ x: f[0](u), y: f[1](u), w: f[2](u) }); }
  // rounded off, then spread evenly
  let q = p.map((v) => [onIcon(GX(v.x), GY(v.y), 0)[0], onIcon(GX(v.x), GY(v.y), 0)[2], v.w * 0.36 * PX]); const L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const N = 480, at = (s: number) => { let i = 0; while (i < L.length - 2 && L[i + 1] < s) i++; const h = clamp((s - L[i]) / (L[i + 1] - L[i] || 1)); return q[i].map((v, c) => v + (q[i + 1][c] - v) * h); }; let e = Array.from({ length: N + 1 }, (_, i) => at((i / N) * L[L.length - 1]));
  for (let r = 0; r < 40; r++) e = e.map((v, i) => (i === 0 || i === N ? v : v.map((x, c) => (e[i - 1][c] + 2 * x + e[i + 1][c]) / 4)));
  const len = [0]; for (let i = 1; i <= N; i++) len.push(len[i - 1] + Math.hypot(e[i][0] - e[i - 1][0], e[i][1] - e[i - 1][1]));
  return { N, x: e.map((v) => v[0]), z: e.map((v) => v[1]), w: e.map((v) => v[2]), len };
})();
/** how much of the orbit the Orb has drawn, 0..1 of its length */
export const RIDE = { a: 117.4, b: 118.5 };
export const ride = (t: number) => { const x = clamp((t - RIDE.a) / (RIDE.b - RIDE.a)), u = 0.3, w = 1 - u, f = x < u ? (x * x) / (2 * u) : u / 2 + (w * (1 - (1 - (x - u) / w) ** 2.2)) / 2.2; return f / (u / 2 + w / 2.2); };
const ribI = (k: number) => { const s = clamp(k) * RIB.len[RIB.N]; let a = 0, b = RIB.N; while (b - a > 1) { const m = (a + b) >> 1; if (RIB.len[m] <= s) a = m; else b = m; } return a + (s - RIB.len[a]) / (RIB.len[b] - RIB.len[a]); };
export const ribAt = (k: number): [number, number] => { const i = ribI(k), a = Math.min(RIB.N - 1, Math.floor(i)), h = i - a; return [mix(RIB.x[a], RIB.x[a + 1], h), mix(RIB.z[a], RIB.z[a + 1], h)]; };

/* ── the Orb ── */
const S0 = orb9(A), row = (r: number, x: number): V3 => [SH[0] + x, boardY(r) + OR, SH[2] + 1.9], P0 = ribAt(0);
export const W1 = row(0, -7), W1b = row(0, 3.5), W2 = row(1, 7), W2b = row(1, 3.5), W3 = row(2, 0), RUN_END: V3 = [27.4, OR, SH[2] + 7.5], LANDING: V3 = [P0[0], OR, P0[1]];
type Seg = { a: number; b: number; p: V3; q: V3; /** hop height */ h?: number; /** how far a hop swings out in front of the boards */ out?: number; roll?: boolean; e?: "smooth" | "inn" | "out" };
export const SEGS: Seg[] = [
  { a: 110.78, b: 111.06, p: S0, q: S0, h: 0.55 }, { a: 111.08, b: 112.7, p: S0, q: RUN_END, roll: true }, { a: 112.7, b: 113.1, p: RUN_END, q: W1, h: 1.5 }, { a: 113.1, b: 113.3, p: W1, q: W1, h: 0.2 },
  { a: 113.32, b: 114.14, p: W1, q: W1b, roll: true }, { a: 114.14, b: 114.54, p: W1b, q: W2, h: 1.6, out: 1.6 }, { a: 114.54, b: 114.74, p: W2, q: W2, h: 0.2 },
  { a: 114.76, b: 115.46, p: W2, q: W2b, roll: true }, { a: 115.46, b: 115.88, p: W2b, q: W3, h: 1.6, out: 1.6 }, { a: 115.88, b: 116.1, p: W3, q: W3, h: 0.28 },
  { a: 116.3, b: 117.04, p: W3, q: LANDING, h: 2.6 }];
export const LANDS: [number, number][] = [[111.06, 0.5], [113.1, 0.9], [113.3, 0.3], [114.54, 0.9], [114.74, 0.3], [115.88, 1], [116.1, 0.35], [117.04, 1.4]];
export const orbAt = (t: number): V3 => {
  if (t >= RIDE.a) { const [x, z] = ribAt(ride(t)); return [x, tileTop(t) + OR, z]; }
  let p = S0; for (const s of SEGS) { if (t < s.a) break; if (t >= s.b) { p = s.q; continue; } const x = s.h === undefined ? ease(t, s.a, s.b) : clamp((t - s.a) / (s.b - s.a)); p = mix3(s.p, s.q, x); if (s.h !== undefined) p[1] += 4 * s.h * x * (1 - x); if (s.out) p[2] += s.out * Math.sin(Math.PI * x) ** 0.7; }
  if (t >= 117.04) p = [p[0], Math.max(0, tileTop(t)) + OR, p[2]]; return p;
};
/** it swells a little for the wide shot, so that it still leads there */
export const size = (t: number) => 1 + 0.3 * ease(t, 111.4, 112.6) * (1 - ease(t, 116.45, 117.0));
/** squash: x and z grow a little when it lands, then settle; a crouch before the leaps */
export const squash = (t: number) => { let s = 0; for (const [a, k] of LANDS) if (t > a) s += 0.09 * k * Math.exp(-(t - a) * 16) * Math.cos((t - a) * 32); for (const [a, b, k] of [[110.7, 110.78, 0.06], [116.14, 116.3, 0.12]]) s += k * Math.sin(Math.PI * clamp((t - a) / (b - a))) ** 2; return s; };

/* ── the lens ── */
const az = orbitCam([
  [110.3, { tgt: [34.6, -0.2, SH[2] + 1], az: -1.3, el: 7, view: 29, fov: 30, lens: 0.05 }], [110.6, { tgt: [34.6, 0.2, SH[2] + 1], az: -1.2, el: 7, view: 29.4, fov: 30, lens: 0.05 }],
  [111.05, { tgt: [34.2, -1.2, SH[2] + 1], az: -1, el: 7.6, view: 33, fov: 29, lens: 0.05 }], [111.5, { tgt: [33.6, 1.3, SH[2] + 1], az: -0.6, el: 7.6, view: 34.5, fov: 27, lens: 0.05 }], [112.5, { tgt: [33, 7.3, SH[2] + 1], az: 0, el: 4.5, view: 22.4, fov: 21.5, lens: 0.05 }],
  [113.4, { tgt: [33, 8.25, SH[2] + 1], az: 0, el: 3.4, view: 19.9, fov: 20, lens: 0.05 }], [116.15, { tgt: [33, 8.25, SH[2] + 1], az: 0, el: 3, view: 18.7, fov: 20, lens: 0.05 }],
  [116.95, { tgt: [33.9, 2.2, -13], az: 0, el: 33, view: 14, fov: 20, lens: 0.04 }], [117.3, { tgt: [33.4, 0.4, ICON[2] + 0.2], az: 0, el: 58, view: 16.5, fov: 20, lens: 0.03 }],
  [118.75, { tgt: [MID[0], 0, MID[2] - 0.35], az: 0, el: 83, view: 27.6, fov: 20, lens: 0.02 }], [121.5, { tgt: MID, az: 0, el: 84, view: 26, fov: 20, lens: 0.02 }]]);
const own: Rig = (t) => { const c = az(t); return [...c.pos, ...c.tgt, 0, 1, 0, c.fov, c.lens ?? 0]; };
export const cam10: Rig = blendRig(cam9, smooth(own, 110.4, 122.6, 0.07), (t) => ease(t, 110.62, 111.3, "smoother"));
export const eye = (t: number) => cam10(Math.min(t, STILL)).slice(0, 3) as V3;
export const worldCam = (t: number): Cam => {
  const v = cam10(Math.min(t, STILL)), o = orbAt(t), f0: V3 = [v[3], v[4], 0.3], f = mix3(mix3(f0, [X1, 8, SH[2] + 1.2], ease(t, 110.9, 112.2)), mix3([o[0], o[1], o[2]], [MID[0], 0.4, MID[2]], ease(t, 117.6, 118.6)), ease(t, 116.3, 116.8)), c = toCam(v, f); return { ...c, pos: toWorld(c.pos), tgt: toWorld(c.tgt), focus: toWorld(f) };
};

/* ── turning ── */
const Q = () => new THREE.Quaternion(), V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), UP: V3 = [0, 1, 0], P2 = Math.PI * 2;
/** how it lies at the end: face to the lens */
const END_Q = faceTo(orbAt(STILL), eye(STILL), UP);
/** rolled backwards along the orbit from there: one turn for every point of the line */
const RIBQ = (() => { const a: THREE.Quaternion[] = []; let q = END_Q.clone(); a[RIB.N] = q; for (let i = RIB.N; i > 0; i--) { const dx = RIB.x[i] - RIB.x[i - 1], dz = RIB.z[i] - RIB.z[i - 1], L = Math.hypot(dx, dz) || 1e-9; q = Q().setFromAxisAngle(V(dz / L, 0, -dx / L), -L / OR).multiply(q).normalize(); a[i - 1] = q; } return a; })();
export const turnOrb = (t: number, q: THREE.Quaternion) => {
  if (t >= RIDE.a) { const i = ribI(ride(t)), a = Math.min(RIB.N - 1, Math.floor(i)); return q.copy(RIBQ[a]).slerp(RIBQ[a + 1], i - a); }
  if (t < 110.75) return turn9(A, q);
  const p = orbAt(t); faceTo(p, eye(t), UP, 0.05 * Math.sin((t - 111) * 2.1) * (1 - ease(t, 116, 116.3)), q); if (t < 111.2) q.copy(turn9(A, Q()).slerp(q, ease(t, 110.78, 111.1)));
  // it looks over its shoulder at what stands there, then goes
  q.premultiply(Q().setFromAxisAngle(V(0, 1, 0), 2.6 * ease(t, 110.8, 111.05) * (1 - ease(t, 111.3, 111.9))));
  for (const s of SEGS) if (s.roll && t > s.a && t < s.b) { const d = V(s.q[0] - s.p[0], 0, s.q[2] - s.p[2]), L = d.length(), rad = Math.abs(d.z) > 0.7 * d.length() ? OR * 1.1 : OR * 1.3, turns = Math.round(L / rad / P2) * P2; d.normalize(); const left = V(s.q[0] - p[0], 0, s.q[2] - p[2]).length() / L; if (Math.abs(d.z) > 0.7) q.premultiply(Q().setFromAxisAngle(V(d.z, 0, -d.x), -turns * left)); else { const k = L / rad, w = k * left; q.premultiply(Q().setFromAxisAngle(V(0, 0, 1), Math.sign(d.x) * (w - (k - turns) * left ** 3))); } }
  if (t > 116.3 && t < 117.04) q.premultiply(Q().setFromAxisAngle(V(1, 0, 0), P2 * ease(t, 116.36, 116.98)));
  if (t > 117.1) q.slerp(RIBQ[0], ease(t, 117.12, RIDE.a)); return q;
};

/* ── its face ── */
const lx = keys([[110.6, 0], [111.0, 0], [112.7, 0], [113.2, 0.3], [113.4, 0.7], [114.1, 0.5], [114.6, 0], [114.8, -0.7], [115.4, -0.5], [115.9, 0], [118.5, 0], [118.72, 0.1], [118.95, 0.35], [119.25, 0.3], [119.45, 0]]);
const ly = keys([[110.6, 0.15], [112.7, 0.6], [113.2, 0.7], [114.6, 0.7], [115.9, 0.3], [116.2, 0], [118.5, 0], [118.72, -0.8], [119.2, -0.9], [119.45, 0]]);
const HAPPY: [number, number][] = [[115.86, 117.5]];
/** the last blink: it shuts its eyes and is the icon's orange ball */
export const LAST = 120.1;
export const orange = (t: number) => ease(t, LAST + 0.02, LAST + 0.42);
export const faceOrb = (t: number): Face => {
  if (t < 110.7) return face9(Math.min(t, 110.62)); const happy = HAPPY.some(([a, b]) => t >= a && t < b), w = Math.max(0.9 * ease(t, 110.76, 110.84) * (1 - ease(t, 111.9, 112.3)), 0.5 * ease(t, 113.06, 113.14) * (1 - ease(t, 113.5, 113.7)), 0.5 * ease(t, 114.5, 114.58) * (1 - ease(t, 114.9, 115.1)));
  return { look: [lx(t), ly(t)], happy, wide: happy ? 0 : w, open: Math.min(blinks(t, [110.72, 112.5, ...HAPPY.flat(), 119.55]), 1 - ease(t, LAST - 0.08, LAST)) };
};

/* ── the globes light up in three waves, each from where the Orb lands ── */
export const WAVES = [{ t: 113.1, at: W1, n: 10, v: 26 }, { t: 114.54, at: W2, n: 21, v: 26 }, { t: 115.86, at: W3, n: 32, v: 48 }];
/** reading order, as shelf.globes: when each one comes on */
export const LIT = (() => {
  const c = Array.from({ length: 32 }, (_, i) => globeAt(3 - Math.floor(i / 8), i % 8)), on: number[] = new Array(32).fill(0); let done = 0;
  for (const w of WAVES) { const o = c.map((p, i) => ({ i, d: Math.hypot(p[0] + SH[0] - w.at[0], p[1] - w.at[1]) })).filter((x) => !on[x.i]).sort((a, b) => a.d - b.d).slice(0, w.n - done); o.forEach((x) => (on[x.i] = w.t + Math.max(0, x.d - 1.5) / w.v)); done = w.n; } return on;
})();
/** 1 = the room's light as before, 0 = turned down for the shelf */
export const room = (t: number) => 1 - ease(t, 112.35, 113.05) * (1 - ease(t, 116.35, 117.15));
export const glow = (i: number, t: number) => { const x = t - LIT[i]; return x <= 0 ? 0 : ease(x, 0, 0.14) * (1 + 0.45 * Math.exp(-Math.max(0, x - 0.14) * 5)); };
/** each globe's own clock: it stands still until it is lit */
export const clock = (i: number, t: number) => { const x = Math.max(0, t - LIT[i]); return 50.9 + (x < 0.5 ? x * x : x - 0.25); };

/* ── phone, wall ── */
export const phoneAway = (t: number) => { const x = clamp((t - 110.95) / 0.95); return { x: -27 * x * x * (1.6 - 0.6 * x), lean: 0.07 * ease(t, 110.95, 111.25) }; };
export const wallUp = (t: number) => 1 - ease(t, 110.6, 111.1, "smoother");

/* ── name and arrow ── */
/** the arrow's own movement: comes down, then nods, slower and smaller, still from STILL on */
export const arrow = (t: number) => { const k = ease(t, ARROW.a, ARROW.b, "out"), s = t - 118.95, a = 0.34 * ease(t, 118.95, 119.3) * (1 - ease(t, 119.8, 121.55)); return { k, dz: -4.5 * (1 - k) + a * Math.sin(s * Math.PI * 2 * 0.95), y: 3.2 * (1 - k) }; };
export const letterUp = (i: number, t: number) => { const a = NAME.a + (i / 19) * (NAME.b - NAME.a - 0.26); return ease(t, a, a + 0.26, "back"); };
void arr; void path;
