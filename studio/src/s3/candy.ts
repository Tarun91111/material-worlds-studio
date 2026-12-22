// R7, in motion: a burst of gumballs, the Orb lands on the spiral chute and races down it, into a pipe whose mouth opens onto white paper (a portal into part 1's jar scene).
import * as THREE from "three";
import type { V3, World } from "../kit/engine";
import { appMarble, ballGeo, glassFilm, inkMat, lathe, mat, mesh, SKINS } from "../kit/parts";
import { BOWL_SETTLED } from "../kit/settled";
import { BRASS, CANDY } from "../kit/palette";
import { CH, chute, CY, GR, helix, HR, TURN } from "../a/gumballs";
import { face as turnTo, ORDER, scene } from "../a/common";
import { ease, keys } from "../film/anim";
import { blinks, orbActor, type Face } from "../film/orb";
import STORM from "./storm.json";
import { add3, arr, faceTo, path, smooth, toCam, unit, vec } from "../s2/rig";
import { dist, frameRig, type Frame, G, put, rand, spin, turn } from "./util";

export const C0 = 19.6, LANDS = 19.8, CROSS = 21.12;
const AL = 0.15, LAG = 0.65; export const PIPE = 6.5, MOUTH = 7.4;
const RAD_LEN = Math.hypot(HR, TURN / (Math.PI * 2)), ACC = 5, T1 = CROSS - LANDS, V0 = (RAD_LEN * (MOUTH + LAG - AL) - 0.5 * ACC * T1 * T1) / T1;
/** place on the chute, as an angle, and speed along it */
export const aAt = (t: number) => { const x = t - LANDS; return AL + (V0 * x + 0.5 * ACC * x * x) / RAD_LEN; };
export const vAt = (t: number) => V0 + ACC * (t - LANDS);
export const timeAt = (a: number) => { const s = (a - AL) * RAD_LEN; return LANDS + (-V0 + Math.sqrt(V0 * V0 + 2 * ACC * s)) / ACC; };
const out = (a: number): V3 => [Math.cos(a), 0, Math.sin(a)];
export const tangent = (a: number): V3 => unit([-Math.sin(a) * HR, -TURN / (Math.PI * 2), Math.cos(a) * HR]);
/** speed pushes the Orb up the outer wall of the gutter: tan(bank) = v^2 / (g r) */
const ride = (t: number): V3 => { const a = aAt(t), v = vAt(t), b = Math.atan((v * v) / (G * HR)) * ease(t, LANDS - 0.02, LANDS + 0.2), k = CH - 0.5, r = out(a); return add3(add3(helix(a), r, Math.sin(b) * k), [0, 1, 0], -Math.cos(b) * k); };
const pL = ride(LANDS), vL = add3(ride(LANDS + 1e-3), pL, -1).map((v) => v * 1000) as V3;
const air = path([{ t: C0 - 0.1, p: add3(add3(pL, vL, -0.3), [0.1, 1.5, 0]), v: [vL[0], -2.2, vL[2]] }, { t: LANDS, p: pL, v: [vL[0], -5.8, vL[2]] }]);
export const orbCandy = (t: number): V3 => (t < LANDS ? air(t) : ride(t));
const frame = (t: number): Frame => { const a = aAt(Math.max(t, LANDS - 0.1)), T = tangent(a), h = unit([T[0], 0, T[2]]); return { f: h, r: out(a), u: [0, 1, 0] }; };
const chase = frameRig([
  { t: 19.5, off: [2.3, 0.7, 0.9], look: [0, 0, 0], up: [0, 0, 1], fov: 60, lens: 0.02 },
  { t: 19.8, off: [2.1, 1.35, 1.15], look: [0, 0, 0], up: [0, -0.1, 1], fov: 60, lens: 0.03 },
  { t: 20.15, off: [1.3, 1.95, 1.3], look: [-0.1, -0.2, -0.05], up: [0.2, 0, 1], fov: 60, lens: 0.035 },
  { t: 20.42, off: [0.7, 1.75, 1.35], look: [0, -0.1, 0], up: [0.15, 0, 1], fov: 61, lens: 0.03 },
  { t: 20.65, off: [-0.9, 0.9, 1.15], look: [0.2, 0, 0], up: [0, 0, 1], fov: 63, lens: 0.02 },
  { t: 20.85, off: [-1.5, 0.1, 0.7], look: [0.2, 0, 0], up: [0, 0, 1], fov: 66, lens: 0.01 },
], orbCandy, frame);
const tail = (t: number): number[] => { const a = aAt(t) - LAG, p = add3(helix(a), [0, 1, 0], 0.08), o = orbCandy(t), l = helix(aAt(t) + 0.1); return [...p, (o[0] + l[0]) / 2, (o[1] + l[1]) / 2, (o[2] + l[2]) / 2, 0, 1, 0, 66, 0.004]; };
const both = (t: number) => { const k = ease(t, 20.55, 20.88, "smoother"), a = chase(t), b = tail(t); return a.map((v, i) => v + (b[i] - v) * k); };
export const camCandy = smooth(both, 19.4, 21.4, 0.018);

const lx = keys([[19.6, 0], [20, 0.2], [20.4, -0.3], [20.8, 0]]);
export const faceCandy = (t: number): Face => (t < 20.93 ? { look: [lx(t), 0], happy: true, open: blinks(t, [20.93]) } : { look: [0, 0.1], wide: 1, open: blinks(t, [20.93]) });
const SPINS = [spin(orbCandy, 19.84, 20.12, out(1.4).map((v) => -v) as V3), spin(orbCandy, 20.36, 20.66, out(4.4).map((v) => -v) as V3)];

/** nothing may come nearer than `d` to the chute, the pipe or the pole */
const clear = (p: V3, d = 0.55) => { const r = Math.hypot(p[0], p[2]); if (r < 0.32 + d) return false; const a = Math.atan2(p[2], p[0]); for (let k = -1; k < 4; k++) { const b = a + k * Math.PI * 2; if (b < -1.7 || b > MOUTH + 0.5) continue; if (Math.hypot(r - HR, p[1] - helix(b)[1]) < CH + 0.09 + d) return false; } return true; };
type Fly = { p: V3; v: V3; app: boolean; c: number };
export const flyAt = (f: Fly, t: number): V3 => { const x = t - C0, g = 2.6; return [f.p[0] + f.v[0] * x, f.p[1] + f.v[1] * x - 0.5 * g * x * x, f.p[2] + f.v[2] * x]; };
export const T_STORM: [number, number] = [19.55, 21.0];
export const PILE = (BOWL_SETTLED as V3[]).filter((p) => p[1] < 3.1 && clear(p, 0.52));
/** the burst: every ball flies its own arc, tried against every other ball, the glass, the chute, the Orb and the lens over the whole scene */
export const makeStorm = (tries: number, want: number, seed: number): Fly[] => {
  const n = 50, R = rand(seed), ts = Array.from({ length: n }, (_, i) => T_STORM[0] + ((T_STORM[1] - T_STORM[0]) * i) / (n - 1)), orb = ts.map(orbCandy), cam = ts.map((t) => camCandy(t).slice(0, 3) as V3), B = orbCandy(C0), list: Fly[] = [], way: V3[][] = [], r3 = (v: number) => Math.round(v * 1e3) / 1e3;
  for (let k = 0; k < tries && list.length < want; k++) {
    const p: V3 = [(R() - 0.5) * 9, 3.3 + R() * 5, (R() - 0.5) * 9]; if (Math.hypot(p[0], p[1] - CY, p[2]) > GR - 0.52) continue;
    const d = unit(add3(p, B, -1)), sp = 0.3 + 2.8 * R() ** 1.5, f: Fly = { p: p.map(r3) as V3, v: [d[0] * sp, d[1] * sp + 0.3 + 2 * R(), d[2] * sp].map(r3) as V3, app: R() < 0.16, c: Math.floor(R() * CANDY.length) }, w: V3[] = [];
    let ok = true;
    for (let i = 0; ok && i < n; i++) {
      const q = flyAt(f, ts[i]); w.push(q); if (Math.hypot(q[0], q[1] - CY, q[2]) > GR - 0.52 || q[1] > 8.0 || !clear(q, 0.52) || dist(q, orb[i]) < 1.06 || dist(q, cam[i]) < 0.78) { ok = false; break; }
      const a = add3(orb[i], cam[i], -1), L = Math.hypot(...a), e = add3(q, cam[i], -1), h = (e[0] * a[0] + e[1] * a[1] + e[2] * a[2]) / L; if (h > 0 && h < L && dist(e, a.map((x) => (x / L) * h) as V3) < 0.5 + 0.45 * (h / L)) { ok = false; break; } // never in front of the Orb
      if (PILE.some((b) => dist(b, q) < 1.01) || way.some((o) => dist(o[i], q) < 1.02)) ok = false;
    }
    if (ok) { list.push(f); way.push(w); }
  }
  return list;
};
export const storm = STORM as unknown as Fly[]; // made by bake.sh

/* the pipe's mouth */
export const MOUTH_P = helix(MOUTH), MOUTH_D = tangent(MOUTH);
export const makeCandy = () => {
  const s = scene(), B = ballGeo(0.5, 2, 1, 40), M = CANDY.map((c) => mat(c, { ...SKINS.gloss })), o = orbActor(), R = rand(3), eye = camCandy(20.2).slice(0, 3) as V3; s.add(o.obj);
  PILE.forEach((p, i) => { const m = i % 9 === 4 ? turnTo(appMarble(ORDER[i % ORDER.length], "gloss", p), eye) : mesh(B, M[Math.floor(R() * M.length)], p); s.add(m); });
  const fly = storm.map((f, i) => { const m = f.app ? turnTo(appMarble(ORDER[(i * 5) % ORDER.length], "gloss", f.p), eye) : mesh(B, M[f.c]), q = m.quaternion.clone(), ax = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), w = (R() - 0.5) * 5; s.add(m); return { m, f, q, ax, w }; });
  // the piece of wax that was in front of the lens is an orange gumball on this side
  const gum = mesh(B, M[4]); gum.castShadow = false; s.add(gum);
  const white = mat("#FFFDF7", { roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.1, envMapIntensity: 0.35, emissive: "#fff4e4", emissiveIntensity: 0.12, side: THREE.DoubleSide }), chrome = mat("#e2e2e2", { metalness: 1, roughness: 0.1 });
  s.add(mesh(chute(-1.4, PIPE), white), mesh(new THREE.CylinderGeometry(0.3, 0.3, 12, 64), chrome, [0, 4, 0]));
  class Way extends THREE.CatmullRomCurve3 { getPoint(u: number, v = new THREE.Vector3()) { return v.set(...helix(PIPE + (MOUTH - PIPE) * u)); } }
  const shell = mat("#FFFDF7", { roughness: 0.45, clearcoat: 0.4, envMapIntensity: 0.3, emissive: "#fff0d8", emissiveIntensity: 0.22, side: THREE.DoubleSide });
  s.add(mesh(new THREE.TubeGeometry(new Way(), 60, CH, 64), shell), mesh(new THREE.TubeGeometry(new Way(), 60, CH + 0.08, 64), shell));
  const lip = (a: number) => { const m = mesh(new THREE.TorusGeometry(CH + 0.04, 0.055, 20, 80), white, helix(a)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), vec(tangent(a))); s.add(m); }; lip(PIPE); lip(MOUTH);
  // brackets from the pole: the chute's joints, one click each
  JOINTS.forEach((a) => { const q = helix(a), l = HR - CH - 0.05, m = mesh(new THREE.CylinderGeometry(0.05, 0.05, l, 20), chrome, [(Math.cos(a) * l) / 2, q[1] - 0.08, (Math.sin(a) * l) / 2]); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vec(out(a))); s.add(m); });
  const glass = mesh(new THREE.SphereGeometry(GR, 128, 96), glassFilm(THREE.BackSide, 1.3), [0, CY, 0], false); s.add(glass);
  s.add(mesh(lathe([[0, 9.3], [2.2, 9.1], [2.62, 8.8], [2.62, 8.42], [2.5, 8.3], [2.1, 8.45], [0, 8.6]], 128), mat(BRASS, { metalness: 1, roughness: 0.22, side: THREE.DoubleSide })), mesh(lathe([[3.3, -0.6], [3.3, 0.3], [3.1, -0.02], [0, -0.02]], 128), inkMat()));
  const world: World = { scene: s, probe: { at: [1.2, 5.3, 2.4], hide: [o.obj, gum, glass] }, cam: { pos: [0, 5, 5], tgt: [0, 4, 0], fov: 60 }, mood: {
    bg: "#fdf3e0", bg2: "#e9c79b", env: { top: "#fff6e6", mid: "#cbb79c", bot: "#8a6f52", i: 0.8, panels: [{ dir: [-0.8, 0.8, 0.5], w: 9, h: 11, c: "#fff7ea", i: 5 }, { dir: [1, 0.3, 0.5], w: 3, h: 12, c: "#d9efff", i: 3 }, { dir: [0.1, 0.5, 1], w: 4, h: 4, i: 1.5 }] },
    key: { c: "#fff0d8", i: 3.1, dir: [-0.35, 0.95, 0.75], soft: 0.09 }, dome: { top: "#f4f8ff", side: "#ffe6c6", i: 1.7 }, bounce: { c: "#f0c48c", i: 1.3 }, shadow: { at: [0, 4, 0], area: 7.5 }, vignette: 0.28 } };
  const q = new THREE.Quaternion(), qa = new THREE.Quaternion();
  const c0 = camCandy(C0), e0 = c0.slice(0, 3) as V3, f0 = unit(add3(c0.slice(3, 6) as V3, e0, -1)), s0 = unit(arr(vec(f0).cross(new THREE.Vector3(0, 1, 0))));
  const update = (t: number): World => {
    const c = camCandy(t), p = orbCandy(t); faceTo(p, [c[0], c[1], c[2]], [c[6], c[7], c[8]], 0.24 * ease(t, 19.7, 20) * (1 - ease(t, 20.5, 20.9)), q); turn(q, t, SPINS);
    put(o.obj, p, q); o.obj.visible = aAt(t) < MOUTH + 0.35; o.face(faceCandy(t));
    fly.forEach(({ m, f, q: q0, ax, w }) => { m.position.set(...flyAt(f, t)); m.quaternion.copy(q0).premultiply(qa.setFromAxisAngle(ax, w * (t - 20.2))); });
    const x = Math.max(0, t - C0 + 0.02); gum.visible = t < 20.2; gum.position.set(...add3(add3(add3(e0, f0, 0.56 + 1.0 * x), s0, 6.5 * x), [0, 1, 0], 3.2 * x - 9 * x * x)); if (Math.hypot(gum.position.x, gum.position.y - CY, gum.position.z) > GR - 0.5) gum.visible = false;
    world.mood.vignette = 0.28; world.mood.exposure = 1; world.cam = toCam(c, p); return world;
  };
  return { world, update };
};
/** joints of the chute, as angles */
export const JOINTS = [0.9, 2.0, 3.1, 4.2, 5.3];
