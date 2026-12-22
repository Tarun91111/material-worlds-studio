// The scenes with a layout of their own: 32 globes as 8 x 4, ten phones as 2 rows of 5, three jars on a stair, the lights, the last picture. Seconds on the short's clock.
import * as THREE from "three";
import type { Cam, V3, World } from "../kit/engine";
import type { Live } from "../film/segment";
import { clamp, ease, keys, mix, mix3, orbitCam, drop } from "../film/anim";
import { blinks, orbActor } from "../film/orb";
import { Portal } from "../film/portal";
import { PAPER_MOOD } from "../kit/moods";
import { INK } from "../kit/palette";
import { ballGeo, glassJar, group, mat, mesh, ORB_SKIN, paperSweep, plinth, PLINTH_H, RAD, rbox } from "../kit/parts";
import { scene } from "../a/common";
import { add3, faceTo, toCam } from "../s2/rig";
import { makeSpace } from "../s5/seams";
import { TEN } from "../s8/moves"; import { phone8 } from "../s8/screen";
import { makeAquarium } from "../s9/tank"; import { makeWorks9 } from "../s9/works"; import { makeSand } from "../s9/sand";
import { makeArrow, makeIcon, shapes, solid } from "../s10/icon"; import { ICON, LANDING, letterUp, MID, orbAt as orb10, RIDE, turnOrb as turn10 } from "../s10/moves";
import NAME from "../s10/name.json";
import { filmClock, said } from "./clock";
import { spaceRig, camHook, LETTER0, whip } from "./film";
import { before } from "./lens";
import { boardY, FRONT, G, makeTall, MIDY, SOLAR } from "./shelf";
const UPV: V3 = [0, 1, 0], v3 = (v: V3) => new THREE.Vector3(...v), Q = () => new THREE.Quaternion(), turnAbout = (q: THREE.Quaternion, ax: V3, a: number) => q.premultiply(Q().setFromAxisAngle(v3(ax).normalize(), a));
/** the lens as close to P as the Orb's red needs to fill the picture, k = 1; 0 = the lens c */
const red = (c: Cam, P: V3, k: number): Cam => { if (k <= 0) return c; const v = add3(c.pos, P, -1), L = Math.hypot(...v), e = add3(P, v, Math.exp(mix(0, Math.log(0.64 / L), k))); return { pos: e, tgt: mix3(c.tgt, add3(e, add3(P, e, -1), 4), ease(k, 0, 0.6)), fov: mix(c.fov, 60, k), lens: (c.lens ?? 0) * (1 - k), focus: mix3(c.focus ?? c.tgt, P, ease(k, 0, 0.5)) }; };
const hopTo = (a: V3, b: V3, x: number, h: number): V3 => { const p = mix3(a, b, x); p[1] += 4 * h * x * (1 - x); return p; };

/* ── 6. The solar system is one of 32 globes ── */
const RS = 10.95, S = (G * 0.99) / RS, DROP: V3 = [0, 0.6, 0]; // the globe holds the space down to its outermost orbit
export const shelfUp = (): Live => {
  const film = filmClock("short_06_shelf"), Sp = makeSpace(), Sh = makeTall(), solar = Sh.byId("Solar orbit"), o = orbActor(), SH: V3 = [0, 0, -18], C = add3(SH, SOLAR), toK = new THREE.Matrix4().makeTranslation(...C).multiply(new THREE.Matrix4().makeScale(S, S, S)).multiply(new THREE.Matrix4().makeTranslation(...add3([0, 0, 0], DROP, -1))), K = (p: V3): V3 => v3(p).applyMatrix4(toK).toArray() as V3;
  const w = new Portal(Sp.world, ballGeo(G * 0.99, 2, 1, 96), toK.clone().invert()); w.mesh.position.set(...C); w.mesh.castShadow = w.mesh.receiveShadow = false; w.mesh.renderOrder = 5;
  const world: World = { scene: scene(paperSweep(undefined, 40, 90), Sh.obj, w.mesh, o.obj), portals: [w], cam: { pos: [0, 15, 40], tgt: [0, 15, 0], fov: 30 }, mood: { ...PAPER_MOOD, shadow: { at: [0, 15, -18], area: 21 }, vignette: 0.24 } }; Sh.obj.position.set(...SH);
  const T0 = 25.1, ALL = 26.33, wide = orbitCam([[T0, { tgt: K([0, -0.35, 0]), az: -15.5, el: 37.5, view: 17.6 * S, fov: 46 }], [25.5, { tgt: add3(C, [0, -0.1, 0]), az: -9, el: 20, view: 7.2, fov: 42 }], [ALL, { tgt: [0, MIDY - 2.3, SH[2]], az: 0, el: 3, view: 47, fov: 32 }], [26.8, { tgt: [0, MIDY - 2.3, SH[2]], az: 0, el: 3, view: 46.2, fov: 32 }]]);
  const J0 = 26.12, J1 = 26.75, start = add3(C, [0, 0.1, G * 0.9]);
  const update = (s: number, d: number): World => {
    const t = film(s), small = ease(s, 25.62, 25.86), g = ease(s, 25.2, 25.55), c0 = wide(s), k0 = 1 - ease(s, T0, 25.42, "smoother"), sp = spaceRig(t), inK = (i: number) => K([sp[i], sp[i + 1], sp[i + 2]]); // starts on the lens of the solar system itself
    let cam: Cam = { ...c0, pos: mix3(c0.pos, inK(0), k0), tgt: mix3(c0.tgt, inK(3), k0), fov: mix(c0.fov, sp[9], k0), lens: 0.02 * S * k0 };
    w.on = small < 1; w.mesh.visible = d >= small; solar.inside.visible = d < small; solar.glass(g); w.refract = 0.05 * g; w.edge = 0.4 * g; if (w.on) Sp.update(t);
    // the Orb shoots out of its globe, at the lens: its red joins the next scene
    const x = clamp((s - J0) / (J1 - J0)), e = 0.35 * x + 0.65 * x * x * x, end = before(cam, 0, 0, 0.64), p = mix3(start, end, 1 - (1 - e) ** (1 + 1.2 * x)); p[1] += 2.2 * Math.sin(Math.PI * x) * (1 - x); o.obj.visible = s > J0; o.obj.position.set(...p); o.obj.scale.setScalar(mix(0.35, 1, ease(x, 0, 0.35)));
    faceTo(p, cam.pos, UPV, 0.12 * Math.sin(x * 5), o.obj.quaternion); turnAbout(o.obj.quaternion, [1, 0, 0], -2 * Math.PI * (1 - ease(x, 0, 0.6))); o.face({ happy: x < 0.75, wide: 1, open: x > 0.7 && x < 0.8 ? 0 : 1 }); cam.focus = s > J0 ? mix3(cam.tgt, p, ease(x, 0.3, 0.8)) : cam.tgt;
    Sh.update(t + 9, [cam.pos[0] - SH[0], cam.pos[1] - SH[1], cam.pos[2] - SH[2]]); world.mood.vignette = mix(0.3, 0.14, ease(s, T0, 25.7)); world.cam = cam; return world;
  };
  return { update, bake: [{ t: 25.0, world: Sp.world }, { t: 26.0, world }] };
};

/* ── 8. Ten drawers ── */
const T10 = 39.1, STEP = 7.55, ZB = -1.6, PX5 = 3.72, NAMES = ["dial", "shelf", "drift", "crate", "rack", "strings", "orbit", "road", "cloud", "magnet"] as const; // back row, then front row
const slot = (i: number): V3 => [((i % 5) - 2) * PX5, i < 5 ? STEP : 0, i < 5 ? ZB : 0], ROAD = 7, CLOUD = 8;
export const tenUp = (): Live => {
  if (NAMES.length !== 10 || new Set(NAMES).size !== 10 || !TEN.every((n) => (NAMES as readonly string[]).includes(n))) throw new Error("ten different drawers");
  const ph = NAMES.map(() => phone8()), o = orbActor(), step = mesh(rbox(PX5 * 5 + 1.2, STEP, 5, 0.12), mat("#E4DDCF", { roughness: 1, envMapIntensity: 0.25 }), [0, STEP / 2, ZB - 1.75]);
  const world: World = { scene: scene(paperSweep(undefined, 60, 60), step, o.obj, ...ph.map((p) => p.obj)), cam: { pos: [0, 5, 30], tgt: [0, 3, 0], fov: 30 }, mood: { ...PAPER_MOOD, shadow: { at: [0, 5, 0], area: 14 } } };
  const lens = orbitCam([[T10, { tgt: [0, 1.9, 0], az: 0, el: 10, view: 13.4, fov: 40, lens: 0.03 }], [39.5, { tgt: [0.9, 5.7, 0], az: -3, el: 7, view: 37.6, fov: 33, lens: 0.02 }], [40.25, { tgt: [0.9, 5.7, 0], az: 2, el: 6.5, view: 37, fov: 32, lens: 0.02 }], [40.86, { ...LETTER0, tgt: add3(slot(CLOUD), LETTER0.tgt) }], [41, { ...LETTER0, tgt: add3(slot(CLOUD), LETTER0.tgt) }]]);
  const A: V3 = [0.1, -1.0, 1.25], B: V3 = [-3.6, 1.1, 7.2], B2: V3 = [2.6, 1.1, 7.2];
  const update = (s: number): World => {
    step.position.y = mix(-STEP / 2 - 0.1, STEP / 2, ease(s, T10 + 0.02, T10 + 0.36, "out"));
    ph.forEach((p, i) => { const k = i === ROAD ? 0 : Math.abs((i % 5) - 2) + (i < 5 ? 1 : 0), a = T10 + 0.03 + 0.022 * k, x = ease(s, a, a + 0.36, "back"), q = slot(i), hid = i !== ROAD && x < 0.02; const from: V3 = i === ROAD ? [0, 0, 0] : [0, 0, -0.42 * (k + (i < 5 ? 0.5 : 0))];
      p.obj.visible = !hid; const at = mix3(from, q, x); if (i < 5) at[1] = Math.max(at[1], step.position.y + STEP / 2 * clamp((x - 0.7) / 0.3)); p.obj.position.set(...at); p.tip.rotation.x = -0.085; p.show(`drawer_${NAMES[i]}`, 0);
      // the first one is still turning when we come in: the road's phone, edge on
      const spin = i === ROAD ? -2 * Math.PI * ease(s, T10 - 0.18, T10 + 0.28, "smoother") : 0; p.body.rotation.set(0, spin, 0); });
    const x = clamp((s - T10) / 0.42), z = mix(1, 2.2, ease(s, T10, T10 + 0.4)), p = s < T10 + 0.42 ? hopTo(A, B, x, 2.4) : mix3(B, B2, ease(s, 39.62, 40.4)); if (s >= T10 + 0.42) p[1] += drop(s, T10 + 0.42 - 0.001, 0.0001) + 0.35 * 4 * clamp((s - 39.52) / 0.16) * (1 - clamp((s - 39.52) / 0.16));
    const c = lens(s); o.obj.position.set(...p); o.obj.scale.setScalar(z); faceTo(p, c.pos, UPV, 0, o.obj.quaternion); turnAbout(o.obj.quaternion, [0, 0, 1], (B2[0] - p[0]) / (0.5 * 2.2) * (s > T10 + 0.42 ? 1 : 0) * ((2 * Math.PI) / ((B2[0] - B[0]) / 1.1)));
    o.face({ look: [0.2 * Math.sin(s * 3), 0.7], happy: s > 40.42, wide: 0.9 * (1 - ease(s, 39.5, 39.6)), open: blinks(s, [39.58, 40.42]) });
    world.mood.shadow = { at: [mix(0, 0, x), mix(1.5, 6, x), 1], area: mix(12, 16, x) - 7 * ease(s, 40.4, 40.86) + 0 }; if (s > 40.4) world.mood.shadow.at = mix3([0, 6, 1], [slot(CLOUD)[0], 2.5, 0], ease(s, 40.4, 40.86)); world.mood.vignette = 0.14; c.focus = mix3([c.tgt[0], 3.5, 0.3], [c.tgt[0], 5, 0], 0); world.cam = c; return world;
  };
  return { update };
};

/* ── 10. Three jars, each its own world, on a paper stair ── */
const J: V3[] = [[-1.35, 0, 3.6], [1.4, 3.0, -3.2], [-1.35, 6.0, -9.7]], T14 = 43.9333;
/** the Orb hops up the stair, one step for each jar */
const OJ: V3[] = [[0.45, 0.5, 6.3], [-0.6, 3.5, -0.35], [-0.95, 6.5, -6.85]], HOPS14: [number, number][] = [[44.56, 44.84], [45.12, 45.4]];
export const jarsUp = (): Live => {
  const fill = [makeAquarium(), makeWorks9(), makeSand()], o = orbActor(), st = mat("#E4DDCF", { roughness: 1, envMapIntensity: 0.25 });
  const jars = J.map((p, i) => { const glass = glassJar(); glass.position.y = PLINTH_H; fill[i].obj.position.y = PLINTH_H; const g = group(plinth(2.05), glass, fill[i].obj); g.position.set(...p); return g; });
  const stair = [1, 2].map((i) => mesh(rbox(70, J[i][1], 26, 0.1), st, [0, J[i][1] / 2, J[i][2] + 4.2 - 13]));
  const world: World = { scene: scene(paperSweep(undefined, 60, 60), ...stair, ...jars, o.obj), cam: { pos: [0, 5, 20], tgt: [0, 3, 0], fov: 30 }, mood: { ...PAPER_MOOD, shadow: { at: [0, 4, -2], area: 12 } } };
  const lens = orbitCam([[43.8, { tgt: [-0.8, 1.35, 3.6], az: -3, el: 11, view: 9.4, fov: 30, lens: 0.03 }], [44.45, { tgt: [-0.7, 1.35, 3.6], az: 0, el: 11, view: 9.0, fov: 30, lens: 0.03 }], [44.93, { tgt: [0.75, 4.75, -3.2], az: 3, el: 12, view: 9.2, fov: 30, lens: 0.03 }], [45.36, { tgt: [-0.7, 7.6, -9.5], az: -1, el: 13, view: 9.6, fov: 30, lens: 0.03 }], [45.74, { tgt: [0.15, 3.6, -3.0], az: 0, el: 13, view: 21.5, fov: 30, lens: 0.02 }], [46.2, { tgt: [0.15, 3.6, -3.0], az: 0, el: 13, view: 21.2, fov: 30, lens: 0.02 }]]);
  const update = (s: number): World => {
    const x = s - T14; fill[0].update(98.6 + x); fill[1].update(97.45 + x * 0.9); fill[2].update(99.15 + x * 0.8);
    let p = OJ[0], roll = 0; HOPS14.forEach(([a, b], i) => { if (s > a) { const k = clamp((s - a) / (b - a)); p = k < 1 ? hopTo(OJ[i], OJ[i + 1], k, 1.6) : OJ[i + 1]; if (k >= 1) { const u = clamp((s - b) / 0.17); p = [p[0], p[1] + 0.6 * u * (1 - u), p[2]]; } if (k < 1) p = [p[0] + (i ? -0.5 : 1.7) * Math.sin(Math.PI * k), p[1], p[2]]; if (k < 1) roll = 2 * Math.PI * ease(k, 0, 1); } });
    const c = lens(s), w = -whip(clamp((44.2 - s) / 0.27)) * 1; c.pos = add3(c.pos, [w, 0, 0]); c.tgt = add3(c.tgt, [w, 0, 0]); c.focus = [c.tgt[0], c.tgt[1], c.tgt[2] + 1.2];
    o.obj.position.set(...p); faceTo(p, c.pos, UPV, 0, o.obj.quaternion); turnAbout(o.obj.quaternion, [1, 0, 0], roll); turnAbout(o.obj.quaternion, UPV, 0.35 * (p[0] > 0 ? -1 : 1) * (1 - ease(s, 45.5, 45.8)));
    o.face({ look: [p[0] > 0 ? -0.6 : 0.6, 0.5], happy: s > 45.55, open: blinks(s, [44.4, 45.55]) }); world.mood.shadow!.at = [0, c.tgt[1], c.tgt[2] - 0.5]; world.mood.shadow!.area = mix(10, 14, ease(s, 45.35, 45.7)); world.cam = c; return world;
  };
  return { update };
};

/* ── 11. The lights: the Orb climbs the eight boards, every landing lights a row ── */
export const T11 = 46.0667, WORLD = said(113.13) - 0.03, APPS = said(114.57) - 0.03, RULES = said(115.91) - 0.03;
/** when it lands on each board: "world" the first, "apps" the fifth, "rules" the last */
export const STEPS = [0, 1, 2, 3, 4].map((i) => mix(WORLD, APPS, i / 4)).concat([1, 2, 3].map((i) => mix(APPS, RULES, i / 3)));
const Z11 = 1.6, SX11 = [-5.1, -1.75, 1.75, 5.1, 1.75, -1.75, -5.1, 0], ZF = FRONT + 0.05, stand = (r: number): V3 => [SX11[r], boardY(r) + 0.5 * Z11, ZF - 0.55], FLOOR11: V3 = [3.6, 0.5 * Z11, 7.5], AIR = 0.27;
export const LEAP = { a: 50.68, b: 51.0 };
const crouch = (s: number) => { let k = 0; for (const T of STEPS) { if (s > T) k += 0.1 * Math.exp(-(s - T) * 18) * Math.cos((s - T) * 34); } return k + 0.13 * Math.sin(Math.PI * clamp((s - 50.55) / 0.13)) ** 2; };
/** each globe: when it comes on. A row starts where the Orb lands and runs outwards */
export const litAt = (row: number, x: number) => STEPS[row] + Math.max(0, Math.abs(x - SX11[row]) - 1.2) / 60;
const orbClimb = (s: number, end: V3): V3 => {
  if (s < STEPS[0] - 0.36) return mix3([-1.5, FLOOR11[1], 13], FLOOR11, ease(s, 46.2, STEPS[0] - 0.4));
  let p = FLOOR11; for (let r = 0; r < 8; r++) { const b = STEPS[r], a = b - (r ? AIR : 0.36); if (s < a) break; const x = clamp((s - a) / (b - a)); if (x >= 1) { p = stand(r); continue; } p = hopTo(p, stand(r), x, r ? 1.25 : 2.0); p[2] += 2.3 * Math.sin(Math.PI * x) ** 0.7; }
  if (s > LEAP.a) { const x = clamp((s - LEAP.a) / (LEAP.b - LEAP.a)); p = mix3(stand(7), end, 1 - (1 - x) ** (1 + 1.6 * x)); p[1] += 1.6 * Math.sin(Math.PI * x) * (1 - x); }
  return p;
};
export const lightsUp = (): Live => {
  const Sh = makeTall(), o = orbActor(), warm = new THREE.PointLight("#fff0dc", 0, 6, 1.5), world: World = { scene: scene(paperSweep(undefined, 26, 90), Sh.obj, o.obj, warm), cam: { pos: [0, 15, 60], tgt: [0, 15, 0], fov: 30 }, mood: { ...PAPER_MOOD, key: { ...PAPER_MOOD.key }, dome: { ...PAPER_MOOD.dome }, shadow: { at: [0, 15, 0], area: 20 } } };
  const lamps = Sh.globes.map((g) => { const m = new Set<THREE.MeshPhysicalMaterial>(); g.inside.traverse((x) => { const q = (x as THREE.Mesh).material; for (const y of (Array.isArray(q) ? q : q ? [q] : []) as THREE.MeshPhysicalMaterial[]) if (y.userData.lamp) m.add(y); }); return [...m].map((x) => ({ x, i: x.emissiveIntensity })); });
  const spill = [0, 1, 2, 3, 4, 5, 6, 7].map((r) => { const l = new THREE.PointLight("#ffd9a0", 0, 13, 1.6); l.position.set(0, boardY(r) + 1.6, 3.6); world.scene.add(l); return l; });
  const glow = (i: number, s: number) => { const g = Sh.globes[i], x = s - litAt(g.row, g.at[0]); return x <= 0 ? 0 : ease(x, 0, 0.12) * (1 + 0.5 * Math.exp(-Math.max(0, x - 0.12) * 5)); };
  const y = keys(STEPS.map((T, r) => [T + 0.05, boardY(r) + 2.2] as [number, number])), lens = orbitCam([[46.0, { tgt: [0, MIDY - 2.3, 0], az: -5, el: 5, view: 47.5, fov: 28 }], [46.75, { tgt: [0, MIDY - 3, 0], az: -4, el: 5, view: 40, fov: 28 }], [47.5, { tgt: [0, 4.2, 0], az: -3, el: 7, view: 21, fov: 28 }], [48.2, { tgt: [0, 6.6, 0], az: -1, el: 6, view: 20.5, fov: 28 }], [49.1, { tgt: [0, boardY(4) + 0.8, 0], az: 2, el: 4, view: 24, fov: 28 }], [49.9, { tgt: [0, MIDY + 1, 0], az: 2, el: 3, view: 35, fov: 28 }], [50.45, { tgt: [0, MIDY - 2.3, 0], az: 0, el: 2.5, view: 47, fov: 28 }], [51.05, { tgt: [0, MIDY - 2.3, 0], az: 0, el: 2.5, view: 46, fov: 28 }]]); void y;
  const update = (s: number): World => {
    const c = lens(s), room = 1 - ease(s, 46.1, 46.85) * 1, dim = 1 - room, p = orbClimb(s, before(c, 0, 0, 0.64 * Z11)), z = Z11, k = crouch(s), run = s < STEPS[0] - 0.36;
    o.obj.position.set(p[0], p[1] - 0.5 * z * k * 1.5, p[2]); o.obj.scale.set(z * (1 + 0.8 * k), z * (1 - 1.6 * k), z * (1 + 0.8 * k)); faceTo(p, c.pos, UPV, 0, o.obj.quaternion); if (run) { const L = ease(s, 46.2, STEPS[0] - 0.4), d = v3(add3(FLOOR11, [-1.5, FLOOR11[1], 13], -1)); turnAbout(o.obj.quaternion, [d.z, 0, -d.x], -2 * Math.PI * (1 - L) * 1); }
    STEPS.forEach((T, r) => { const a = T - (r ? AIR : 0.36); if (r % 2 && s > a && s < T) turnAbout(o.obj.quaternion, [0, 0, 1], -Math.sign(SX11[r] - (r ? SX11[r - 1] : 0)) * 2 * Math.PI * ease(s, a, T)); });
    o.face({ look: [clamp((SX11[Math.min(7, STEPS.filter((T) => T < s).length)] - p[0]) / 3, -0.8, 0.8), 0.7 * (1 - ease(s, 50.5, 50.6))], happy: s > RULES + 0.02, wide: 0.6 * ease(s, 46.3, 46.4) * (1 - ease(s, 47.7, 47.9)), open: blinks(s, [47.0, RULES + 0.02]) });
    warm.position.set(p[0] - 0.9, p[1] + 1.2, p[2] + 2.2); warm.intensity = 7 * dim;
    Sh.update(50.9 + (s - 46) * 0.8, c.pos); Sh.globes.forEach((g, i) => { const l = glow(i, s); g.light(mix(mix(0.9, 0.3, dim), 1.2, l)); for (const m of lamps[i]) m.x.emissiveIntensity = m.i * mix(mix(1, 0.4, dim), 1.75, l); });
    spill.forEach((l, r) => (l.intensity = 11 * ease(s, STEPS[r], STEPS[r] + 0.15)));
    const M = world.mood; M.key.i = PAPER_MOOD.key.i * mix(0.13, 1, room); M.dome.i = PAPER_MOOD.dome.i * mix(0.2, 1, room); world.scene.environmentIntensity = PAPER_MOOD.env.i * mix(0.4, 1, room); M.vignette = mix(0.14, 0.42, dim);
    c.focus = s > LEAP.a ? mix3([c.tgt[0], c.tgt[1], 1], p, ease(s, LEAP.a, LEAP.b)) : [c.tgt[0], c.tgt[1], 1]; world.cam = c; return world;
  };
  return { update, bake: [{ t: 46.0667 }] };
};

/* ── 12. Icon, name in two lines, arrow; then the Orb jumps up at the lens and is where the short began ── */
const T12 = 51.0, LAND12 = 51.3067, KN = 0.0, OFF12 = 1972 / 30; void KN;
const NAMEZ = [MID[2] + 4.4, MID[2] + 7.7], ARROWZ = MID[2] + 11.0, SIZE = 15.6;
const twoLines = () => {
  const m = mat(INK, { roughness: 0.8, specularIntensity: 0.2, envMapIntensity: 0.12 }), all = NAME.letters.map((d) => shapes(d, (x, y) => [x, -y], 14)), ext = (l: THREE.Shape[][]) => { const x = l.flatMap((s) => s.flatMap((q) => q.getPoints().map((p) => p.x))); return [Math.min(...x), Math.max(...x)]; }, L = [all.slice(0, 12), all.slice(12)], k = SIZE / (ext(L[0])[1] - ext(L[0])[0]), obj = group(), each: THREE.Object3D[] = [];
  L.forEach((l, n) => { const [lo, hi] = ext(l), g = group(); l.forEach((s) => { const f = (p: THREE.Vector2) => new THREE.Vector2((p.x - (lo + hi) / 2) * k, p.y * k), q = solid(s.map((a) => { const b = new THREE.Shape(a.getPoints().map(f)); b.holes = a.holes.map((h) => new THREE.Path(h.getPoints().map(f))); return b; }), 0.26, 0.05, m); g.add(q); each.push(q); }); g.position.set(MID[0], 0, NAMEZ[n]); obj.add(g); });
  return { obj, update: (t: number) => each.forEach((g, i) => { const u = letterUp(i, t); g.visible = u > 0.01; g.position.y = -0.3 * (1 - u); }) };
};
export const BACK12 = { orange: 53.86, wake: 54.42, go: 54.5, end: 54.9 };
export const endUp = (): Live => {
  const icon = makeIcon(), name = twoLines(), arrow = makeArrow(), o = orbActor(), ball = new THREE.Mesh(ballGeo(RAD, 2, 1, 128), mat("#ff6c00", { ...ORB_SKIN, clearcoat: 0.5, envMapIntensity: 0.45 })); ball.castShadow = ball.receiveShadow = true;
  const world: World = { scene: scene(paperSweep(undefined, 60, 60), icon.obj, name.obj, arrow.obj, o.obj, ball), cam: { pos: [33, 40, 0], tgt: MID, fov: 20 }, mood: { ...PAPER_MOOD, key: { ...PAPER_MOOD.key, dir: [-0.62, 1, -0.6] }, shadow: { at: [MID[0], 1, MID[2] + 2], area: 19 }, vignette: 0.12 } };
  const midZ = MID[2] + 2.3, lens = orbitCam([[50.9, { tgt: [LANDING[0], 0.6, LANDING[2]], az: 0, el: 52, view: 12, fov: 24, lens: 0.03 }], [51.45, { tgt: [ICON[0] + 0.6, 0.3, ICON[2] + 0.6], az: 0, el: 62, view: 21, fov: 22, lens: 0.03 }], [52.9, { tgt: [MID[0] + 0.3, 0, midZ], az: 0, el: 83, view: 37.4, fov: 20, lens: 0.02 }], [54.5, { tgt: [MID[0] + 0.3, 0, midZ], az: 0, el: 84, view: 36.4, fov: 20, lens: 0.02 }], [55, { tgt: [MID[0] + 0.3, 0, midZ], az: 0, el: 84, view: 36.2, fov: 20, lens: 0.02 }]]);
  // where the Orb stands in the very first picture of the short: same place, same size
  const c0 = camHook(0), O0: V3 = [0, 1.232, 0], f0 = v3(add3(c0.tgt, c0.pos, -1)).normalize(), r0 = f0.clone().cross(v3(UPV)).normalize(), u0 = r0.clone().cross(f0), rel = v3(add3(O0, c0.pos, -1)), D0 = rel.dot(f0), h0 = Math.tan((c0.fov * Math.PI) / 360), first = { u: rel.dot(r0) / (D0 * h0 * (9 / 16)), v: rel.dot(u0) / (D0 * h0), tall: D0 * h0 };
  const q = Q(), lie = Q();
  const update = (s: number, d: number): World => {
    const f = s + OFF12, t = Math.min(f, 119.72), c = lens(s); let p: V3, face: Parameters<typeof o.face>[0], lean = 0;
    if (s < LAND12) { const x = clamp((s - T12) / (LAND12 - T12)); const top = add3(LANDING, [0.5, 5.2, 2.2]); p = [mix(top[0], LANDING[0], x), mix(top[1], 0.5, x * x), mix(top[2], LANDING[2], x)]; faceTo(p, c.pos, UPV, 0, q); face = { happy: true }; }
    else if (f < RIDE.a) { p = orb10(f); turn10(f, q); face = { happy: true }; } else { p = orb10(t); turn10(t, q); face = { happy: f < 117.5, look: [f > 118.7 && f < 119.45 ? 0.3 : 0, f > 118.7 && f < 119.45 ? -0.85 : 0], open: Math.min(blinks(f, [117.5, 118.62, 119.45]), 1 - ease(s, BACK12.orange - 0.08, BACK12.orange)) }; }
    const B = BACK12, wake = s > B.wake, org = ease(s, B.orange, B.orange + 0.2) * (1 - ease(s, B.wake - 0.06, B.wake + 0.02)); let sq = 0;
    if (s > B.orange + 0.1) { lie.copy(q); if (wake) face = { wide: 1, look: [0.15, -0.75 * ease(s, B.go + 0.15, B.end)], open: ease(s, B.wake, B.wake + 0.05) }; sq = 0.16 * Math.sin(Math.PI * clamp((s - B.go + 0.09) / 0.12)); }
    if (s > B.go) { const x = clamp((s - B.go) / (B.end - B.go)), to = before(c, first.u, first.v, first.tall / Math.tan((c.fov * Math.PI) / 360)), e = 1 - (1 - x) ** 2.6; p = mix3(p, to, e); const w = Q(); faceTo(p, c.pos, [0, 0, -1], 0, w); q.copy(lie).slerp(w, ease(x, 0, 0.35)); lean = 0; } void lean;
    const g = [o.obj, ball]; for (const m of g) { m.position.set(p[0], p[1] - 0.5 * sq * 1.4, p[2]); m.quaternion.copy(q); m.scale.set(1 + sq * 0.7, 1 - sq * 1.4, 1 + sq * 0.7); } o.face(face); o.obj.visible = d >= org; ball.visible = d < org;
    icon.update(t); name.update(t); arrow.update(t); arrow.obj.position.z += ARROWZ - (MID[2] + 8.85); arrow.obj.position.x = MID[0]; const red0 = red(c, p, 1 - ease(s, T12, 51.28, "smoother"));
    red0.focus = s < 51.4 ? mix3(p, [MID[0], 0.4, midZ], ease(s, 51.3, 51.9)) : s > B.go ? mix3([MID[0], 0.4, midZ], p, ease(s, B.go, B.go + 0.2)) : [MID[0], 0.4, midZ]; red0.lens = s > B.go ? mix(0.02, 0.12, ease(s, B.go, B.end)) : red0.lens; world.cam = red0; return world;
  };
  return { update, bake: [{ t: 53 }] };
}; void toCam;
