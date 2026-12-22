// The scenes that use the film's own worlds: the hook, the Run, the jar, the worlds, the drawers, the letter. Only the lens, the Orb's place beside the phone and the marbles in front of it are new.
import * as THREE from "three";
import type { Cam, V3, World } from "../kit/engine";
import type { Live } from "../film/segment";
import { clamp, ease, keys, mix, mix3, orbitCam } from "../film/anim";
import { add3, blendRig, reface, toCam, type Rig } from "../s2/rig";
import { orbAt as orbOpen } from "../s1/open"; import { open, jar, orbLanding } from "../s1/seams"; import { shake } from "../s1/hook"; import { phoneIn, PHONE_AT } from "../s1/moves";
import { run as run2, type Alt } from "../s2/run"; import { orbFall } from "../s2/moves"; import { orbTable } from "../s2/table_path";
import { makeIce, camIce, orbIce } from "../s3/ice"; import { makeSilence, camJar as camHush } from "../s3/silence";
import { worlds } from "../s5/worlds"; import { camJar, camRoom, camTank, camSpace, orbRoom, orbSpace, orbTank, X_ROOM, X_SPACE, X_TANK } from "../s5/moves";
import { run8 } from "../s8/run"; import { orbAt as orb8, orbSize } from "../s8/moves";
import { run9 } from "../s9/run"; import { onPhone } from "../s9/moves";
import CROWD from "./crowd.json"; import { LAND } from "./crowd";
import { Portal } from "../film/portal"; import { filmClock } from "./clock";
import { aim, ASP, hold, holdKeys } from "./lens";

/** runs a film scene on the short's clock */
const clocked = (id: string, live: Live): Live => { const f = filmClock(id); return { ...live, update: (s, d) => live.update(f(s), d) }; };

/* ── 1. The hook. The paper phone has the shape of the picture: it fills it ── */
const PHONE: V3 = [-0.75, -0.1, 1.1];
export const camHook = orbitCam([
  [0, { tgt: [-0.02, 0.9, 0], az: -10, el: 23, view: 2.95, fov: 46, lens: 0.03 }], [0.32, { tgt: [0, 0.42, 0], az: -11, el: 33, view: 3.0, fov: 46, lens: 0.03 }],
  [0.62, { tgt: [-0.12, 0.25, 0.05], az: -13, el: 43, view: 4.3, fov: 46, lens: 0.03 }], [1.22, { tgt: [-0.35, 0.1, 0.35], az: -13, el: 53, view: 8.0, fov: 42, lens: 0.03 }],
  [1.82, { tgt: [-0.65, 0, 0.8], az: -10, el: 60, view: 12.0, fov: 38, lens: 0.02 }], [2.42, { tgt: [-0.7, 0, 1.2], az: -5, el: 65, view: 14.4, fov: 33 }],
  [3.02, { tgt: [-0.7, 0.2, 1.0], az: 4, el: 63, view: 13.6, fov: 30 }], [3.92, { tgt: [-0.7, 0.1, 1.05], az: 7, el: 68, view: 13.7, fov: 26 }],
  [4.7, { tgt: [-0.7, -0.1, 1.15], az: 0, el: 90, view: 14.6, fov: 20 }], [4.93, { tgt: [-0.7, -0.1, 1.15], az: 0, el: 90, view: 14.6, fov: 20 }],
  [5.92, { tgt: [-0.25, 0, 0], az: 1, el: 86, view: 5.6, fov: 27, lens: 0.01 }], [6.72, { tgt: [0.06, 0.1, 0.25], az: 7, el: 66, view: 4.0, fov: 36, lens: 0.03 }],
  [7.08, { tgt: [0.1, 0.25, 0.35], az: 11, el: 54, view: 3.9, fov: 38, roll: -0.01, lens: 0.04 }], [7.56, { tgt: [0.12, 0.42, 0.5], az: 16, el: 25, view: 3.5, fov: 40, roll: -0.02, lens: 0.045 }],
  [8.06, { tgt: [0.08, 0.48, 0.5], az: 11, el: 23, view: 3.0, fov: 41, roll: -0.01, lens: 0.045 }], [8.62, { tgt: [0.02, 0, 0.1], az: 4, el: 68, view: 3.7, fov: 45, lens: 0.03 }], [9.1, { tgt: [0, -1, 0], az: 0, el: 86, view: 3.7, fov: 48, lens: 0.03 }]]);
/** same light table as the film: only fog and focus follow the new lens */
export const hook = (): Live => {
  const live = open(); return clocked("short_01_hook", { update: (t, d) => {
    const W = live.update(t, d), c = camHook(t), D = Math.hypot(...add3(c.pos, c.tgt, -1)); if (t > 6.2) { const o = orbOpen(t); c.focus = mix3(c.tgt, [0, o.y, o.z], ease(t, 6.2, 6.8)); }
    const f = W.scene.fog as THREE.Fog; f.near = Math.max(8, D * 1.4); f.far = f.near + 14;
    if (t < 4.95) { const [x, y] = shake(t), k = 0.0032 * D * Math.tan((c.fov * Math.PI) / 360) * 2; for (const v of [c.pos, c.tgt]) { v[0] += x * k; v[1] += y * k * 0.7; v[2] -= y * k * 0.7; } W.mood.shadow!.area = Math.max(W.mood.shadow!.area, 6.5 * ease(t, 0.3, 0.9)); }
    W.cam = c; return W;
  } });
};

/* ── 2. The Run: grid, pinball, break ── */
const hookRig: Rig = (t) => { const c = camHook(t); return [...c.pos, ...c.tgt, 0, 1, 0, c.fov, c.lens ?? 0]; };
const kGrid = holdKeys([[8.6, { k: 1.25, fov: 58, v: 0 }], [9.0, { k: 1.2, fov: 68, v: -0.12 }], [9.27, { k: 1.24, fov: 72, v: -0.2 }], [9.44, { k: 0.2, fov: 72, v: 0 }]]);
const kPin = holdKeys([[10.24, { k: 0.3, fov: 70, v: 0 }], [10.42, { k: 0.95, fov: 72, v: 0.02 }], [10.72, { k: 1.1, fov: 73, v: 0.02 }], [11.02, { k: 1.1, fov: 73, v: 0.02 }], [11.1, { k: 0.85, fov: 73, v: 0 }], [11.2, { k: 0.2, fov: 73, v: 0 }]]);
const kBreak = holdKeys([[14.18, { k: 0.2, fov: 70 }], [14.36, { k: 0.95, fov: 70, v: 0.02 }], [14.61, { k: 1.02, fov: 72, v: 0.0 }], [14.9, { k: 1.12, fov: 74, u: 0.05, v: 0.0 }], [15.5, { k: 1.15, fov: 74, u: 0, v: 0.0 }]]);
const alt2: Alt = { asp: ASP, cam: (c, t, space) => {
  if (space === "fall" && t < 9.8) return blendRig(hookRig, () => hold(c, orbFall(t), kGrid(t)), (x) => ease(x, 8.6, 8.95, "smoother"))(t);
  if (space === "fall") return hold(c, orbFall(t), kPin(t)); if (space === "table") return hold(c, orbTable(t), kBreak(t)); return c;
} };
export const theRun = (): Live => {
  const live = run2(alt2); return clocked("short_02_run", { ...live, bake: [{ t: 8.59, world: live.bake![0].world }, live.bake![1], live.bake![3]] });
};

/* ── 3. Ice ── */
const kIce = holdKeys([[16.55, { k: 0.95, fov: 70, v: -0.05 }], [17.0, { k: 0.95, fov: 70, v: -0.05 }], [17.45, { k: 0.8, fov: 72, v: 0 }]]);
export const ice = (): Live => { const I = makeIce(); return clocked("short_03_ice", { bake: [{ t: 16.7, world: I.world }], update: (t) => { const W = I.update(t), p = orbIce(t); W.cam = toCam(hold(camIce(t), p, kIce(t)), p); return W; } }); };

/* ── 4. Silence, the jar, the phone behind it ── */
export const PH_X = 2.05, PH_UP = 2.0, PH_Z = -1.9;
/** the phone stands behind the jar on a tall block, so that both are large */
const lift = (W: World, t: number, rock = true) => { const stand = W.scene.children[4], ph = W.scene.children[5], dx = PH_X - PHONE_AT[0]; void rock; stand.scale.y = (0.4 + PH_UP) / 0.4; stand.position.y = 0; stand.position.x = phoneIn(t).x + dx; stand.position.z = PH_Z; ph.position.x += dx; ph.position.y += PH_UP; ph.position.z = PH_Z; };
const jarLens = orbitCam([[23.16, { tgt: [0, 1.55, 0], az: 10, el: 11, view: 9.3, fov: 25 }], [23.9, { tgt: [0.05, 1.6, 0], az: 9.5, el: 10.5, view: 9.2, fov: 25 }], [25.3, { tgt: [0.85, 2.6, -0.4], az: 6, el: 9.5, view: 10.9, fov: 25 }], [26.6, { tgt: [0.8, 2.85, -0.4], az: 4, el: 8.5, view: 11.4, fov: 25 }], [28.2, { tgt: [0.6, 2.3, -0.2], az: 3, el: 8.5, view: 9.8, fov: 25 }]]);
const jarRig: Rig = (t) => { const c = jarLens(t); return [...c.pos, ...c.tgt, 0, 1, 0, c.fov, 0]; };
export const jarScene = (): Live => {
  const S = makeSilence(), hush: Rig = (t) => { const c = camHush(t), k = mix(1.0, 1.58, ease(t, 22.42, 23.1, "smoother")), g = c.slice(3, 6) as V3; return [...add3(g, add3(c.slice(0, 3) as V3, g, -1), k), ...c.slice(3, 9), c[9] + 6 * (1 - ease(t, 22.42, 23.1)), c[10]]; }, all = blendRig(hush, jarRig, (t) => ease(t, 22.6, 23.2, "smoother"));
  return clocked("short_04_jar", { bake: [{ t: 21.8, world: S.empty }, { t: 26.2, world: S.world }], update: (t, d) => { const W = S.update(t, d); if (t >= 23.59) lift(W, t); W.cam = toCam(all(t), t < 22.42 ? orbLanding(22.37).p : undefined); return W; } });
};

/* ── 5. Into the marble; teddies, aquarium, solar system. Near the three windows the lens stands exactly where the film's does ── */
const spaceLens = orbitCam([[39.7, { tgt: [0.3, 0.4, 1.2], az: -4, el: 22, view: 8.5, fov: 48 }], [40.35, { tgt: [0, -0.4, 0.4], az: -10, el: 37, view: 16.4, fov: 46 }], [40.7, { tgt: [0, -0.4, 0], az: -14, el: 38, view: 17.2, fov: 46 }], [41.9, { tgt: [0, -0.3, 0], az: -18, el: 36, view: 18.4, fov: 46 }]]);
export const spaceRig: Rig = (t) => { const c = spaceLens(t); return [...c.pos, ...c.tgt, 0, 1, 0, c.fov, 0.02]; };
const re = (c: number[], P: V3, k: number, fov: number, u: number, v: number, w: number): number[] => { const h = hold(c, P, { k, fov, u, v }); return c.map((x, i) => (i === 9 ? fov : mix(x, h[i], w))); };
const fovJar = keys([[33.0, 46], [33.7, 40], [34.3, 44], [34.7, 56]]), fovRoom = keys([[34.6, 56], [35.4, 60], [36.4, 60], [37.3, 58], [37.95, 66]]), fovTank = keys([[37.85, 66], [38.5, 66], [39.2, 64], [39.9, 62]]);
export const space5 = (t: number) => blendRig((x) => { const c = camSpace(x); return [...c.slice(0, 9), fovTank(39.9), c[10]]; }, spaceRig, (x) => ease(x, X_SPACE, 40.45, "smoother"))(t);
export const worldsUp = (): Live => {
  const live = worlds(); return clocked("short_05_worlds", { ...live, update: (t, d) => {
    const W = live.update(t, d);
    if (t < X_ROOM) { const c = camJar(t), k = 1 - ease(t, 33.3, 34.2, "smoother"); if (W.scene.children[5]) lift(W, 33); const e = add3([0, 2.1, 0], add3(c.slice(0, 3) as V3, [1.2, 2.1, 0], -1), 1.18); const own = [...mix3(c.slice(0, 3) as V3, e, k), ...mix3(c.slice(3, 6) as V3, [0.02, 1.75, 0], k), ...c.slice(6, 9), mix(fovJar(t), 32, k), c[10]]; W.cam = toCam(own); return W; }
    { const eye = W.portals?.[0] as Portal | undefined, bub = eye?.world.portals?.[0] as Portal | undefined; if (t < X_TANK && bub) bub.mesh.visible = bub.on = false; } // the bubble with the sun in it is not there yet: the taller picture would show it
    if (t < X_TANK) { const c = camRoom(t), p = orbRoom(t), on = ease(t, 34.75, 35.3) * (1 - ease(t, 37.1, 37.55)); const P: V3 = mix3([p[0] + 0.7, Math.min(p[1], 4.2) * 0.35 + 1.9, 0], [p[0] + 0.5, p[1] - 1.6, 0], ease(t, 35.7, 36.5)); W.cam = toCam(re(c, P, 1, fovRoom(t), -0.05, 0.05, on)); return W; }
    if (t < X_SPACE) { const c = camTank(t), p = orbTank(t), on = ease(t, 38.0, 38.4) * (1 - ease(t, 39.4, 39.75)); W.cam = toCam(re(c, p, mix(1, 1.12, on), fovTank(t), -0.03, 0.12, on), p); return W; }
    const c = space5(t), p = orbSpace(t), o = W.scene.children[0]; reface(o.quaternion, p, camSpace(t).slice(0, 3) as V3, p, c.slice(0, 3) as V3); W.cam = toCam(c, p); return W;
  } });
};

/* ── 7. The version beat and the drawers. Phone space ── */
const lens8 = orbitCam([
  [64.7, { tgt: [0, 3.0, 0], az: 5, el: 24, view: 12.5, fov: 30, lens: 0.03 }], [65.5, { tgt: [0.05, 2.55, 0], az: 3, el: 14, view: 11.4, fov: 30, lens: 0.04 }], [67.3, { tgt: [0.05, 2.6, 0], az: -2, el: 11, view: 11.1, fov: 30, lens: 0.04 }],
  [68.5, { tgt: [0.05, 2.6, 0], az: -3, el: 10, view: 10.9, fov: 30, lens: 0.04 }], [70.2, { tgt: [0, 2.6, 0], az: 2, el: 9, view: 11.0, fov: 30, lens: 0.04 }], [71.0, { tgt: [0, 2.6, 0], az: 3, el: 8, view: 11.8, fov: 31, lens: 0.04 }],
  [72.1, { tgt: [0, 2.6, 0], az: 2, el: 8, view: 12.9, fov: 31, lens: 0.04 }], [73.6, { tgt: [0, 2.6, 0], az: -3, el: 9, view: 12.4, fov: 31, lens: 0.04 }], [74.6, { tgt: [0, 2.45, 0], az: -3, el: 14, view: 13.4, fov: 34, lens: 0.035 }],
  [75.9, { tgt: [0, 2.4, 0], az: 3, el: 15, view: 13.0, fov: 34, lens: 0.035 }], [76.6, { tgt: [0, 1.75, 0], az: 0, el: 12, view: 14.0, fov: 44, lens: 0.03 }], [78.0, { tgt: [0, 1.8, 0], az: -1.5, el: 11, view: 13.8, fov: 48, lens: 0.03 }],
  [79.4, { tgt: [0, 1.9, 0], az: 0, el: 10, view: 13.4, fov: 40, lens: 0.03 }]]);
const near = (t: number) => ease(t, 70.35, 70.9) * (1 - ease(t, 71.5, 71.95)), orbit = (t: number) => ease(t, 73.76, 74.2) * (1 - ease(t, 75.96, 76.4)), road = (t: number) => ease(t, 76.05, 76.5);
/** the film's Orb stands wide of the phone, out of an upright picture: it comes in, in front of the phone's lower corner */
export const orbUp8 = (t: number, p: V3): V3 => {
  const w = clamp((p[0] - 0.62) / 2.2), q: V3 = [p[0] > 0.62 ? 0.62 + (p[0] - 0.62) * 0.36 : p[0], p[1], p[2] + 0.6 * w * w * (3 - 2 * w)], a = near(t), b = orbit(t);
  let r = mix3(q, [1.35 + 0.08 * Math.sin(t * 2), 1.1 + 0.16 * Math.sin(t * 2.6), 2.3], a); r = mix3(r, [1.45 * Math.cos((t - 74.2) * 0.55), 0.7 + 0.2 * Math.sin(t * 2.1), 2.5], b); return mix3(r, p, road(t));
};
export const camUp8 = (t: number): Cam => {
  const c = lens8(t), z = orbSize(t), p = add3(orbUp8(t, orb8(t)), [0, 0.5 * (z - 1), 0]), k = 1 - ease(t, 64.77, 65.45, "smoother"); const o: Cam = { ...c, focus: [0, 3.5, 0.3] }; if (k <= 0) return o;
  // out of the Orb's red
  const e = add3(p, add3(c.pos, p, -1), Math.exp(mix(0, Math.log((0.64 * z) / Math.hypot(...add3(c.pos, p, -1))), k))), f = mix(c.fov, 60, k); return { pos: e, tgt: mix3(c.tgt, add3(e, add3(p, e, -1), 4), ease(k, 0, 0.6)), fov: f, lens: 0.04 * (1 - k), focus: mix3([0, 3.5, 0.3], p, ease(k, 0, 0.5)) };
};
export const drawers = (): Live => clocked("short_07_drawers", run8(64.76, 79.3, { cam: camUp8, orb: orbUp8 }));

/* ── 9. Pick a letter. Stage space of part 9 ── */
export const LETTER0 = { tgt: [0, 3.45, 0] as V3, az: 0, el: 7, view: 6.0, fov: 30, lens: 0.035 };
const lens9 = orbitCam([[85.3, LETTER0], [85.42, LETTER0], [85.95, { tgt: [0.02, 2.6, 0.2], az: 0.4, el: 9, view: 11.3, fov: 30, lens: 0.035 }], [87.0, { tgt: [0.05, 1.75, 0.6], az: 0, el: 18, view: 12.8, fov: 30, lens: 0.03 }], [88.4, { tgt: [0.05, 1.7, 0.6], az: -1, el: 19, view: 12.5, fov: 30, lens: 0.03 }]]);
/** the whip over empty paper that joins the letter to the jars */
export const whip = (x: number) => 17 * x * x * x;
const camUp9 = (t: number): Cam => { const c = lens9(t), w = whip(clamp((t - 88.2) / 0.24)); return { ...c, pos: [c.pos[0] + w, c.pos[1], c.pos[2]], tgt: [c.tgt[0] + w, c.tgt[1], c.tgt[2]], focus: [c.tgt[0] + w, 3.2, 0.9 + 1.5 * ease(t, 86.9, 87.6)] }; };
const orbUp9 = (t: number, p: V3): V3 => { const s = onPhone(t, 1.505, 5.95, 0.5); if (t < 85.75) return mix3([1.3, 0.5, 3.0], s, clamp((t - 85.36) / 0.39)).map((v, i) => v + (i === 1 ? 4 * 0.5 * clamp((t - 85.36) / 0.39) * (1 - clamp((t - 85.36) / 0.39)) : 0)) as V3; return add3(p, add3(LAND, [17 - 4 * Math.PI, 0.5, 2.85], -1), clamp((t - 85.75) / 0.41)); };
export const letter = (): Live => clocked("short_09_letter", run9(85.35, 88.5, false, { cam: camUp9, orb: orbUp9, crowd: CROWD }));
void jar;
