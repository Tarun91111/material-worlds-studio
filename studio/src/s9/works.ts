// Jar 2: the Work jar runs on clockwork. App marbles sit in brass wheels (as in the app), three wheels mesh, small marbles ride round between the teeth of the big one.
import * as THREE from "three";
import type { App } from "../kit/assets";
import { appMarble, group, JAR, lathe, mat, mesh } from "../kit/parts";
import { brass, wheel } from "../a/gears";
import { clamp, ease, keys, RUN } from "./moves";

const K = 0.2, m = 0.088, F0 = JAR.floor;
const AB = 40, BD = 105;
type Gear = { n: number; at: [number, number]; app: App; r: number; col: string; drop: number };
const rp = (n: number) => n * m, dirTo = (a: [number, number], deg: number, d: number): [number, number] => [a[0] + Math.cos((deg * Math.PI) / 180) * d, a[1] + Math.sin((deg * Math.PI) / 180) * d];
const A0: [number, number] = [-0.42, 1.28], B0 = dirTo(A0, AB, rp(10) + rp(6)), D0 = dirTo(B0, BD, rp(6) + rp(5));
export const GEARS: Gear[] = [{ n: 10, at: A0, app: "chrome", r: 0.5, col: "#F0BE62", drop: 94.08 }, { n: 6, at: B0, app: "messages", r: 0.29, col: "#E0956A", drop: 94.2 }, { n: 5, at: D0, app: "claude", r: 0.235, col: "#F6D48A", drop: 94.3 }];
/** how far the big wheel has turned, radians, to the left (its top goes left) */
export const turnAt = keys([[94.42, 0], [94.75, 0.16], [97.0, 1.92], [98.4, 2.52], [99.7, 2.72], [101, 2.74]]);
const pitch = (Math.PI * 2) / 10, RIDE = 0.9, r0 = 0.155;
/** riders: app, when it drops into a gap, which gap */
export const RIDERS: { app: App; t: number; gap: number }[] = [["phone", 94.95], ["clock9", 95.68], ["gmail", 96.45], ["maps", 97.35]].map(([app, t]) => { const want = (97 * Math.PI) / 180, g = Math.round((want - turnAt(t as number) - pitch / 2) / pitch); return { app: app as App, t: t as number, gap: g * pitch + pitch / 2 }; });
const fall = (t: number, land: number, y: number, v = 8) => { const u = t - land; if (u < 0) return y - v * u; return y + 0.12 * Math.abs(Math.sin(u * 16)) * Math.exp(-u * 11); };
export const makeWorks9 = () => {
  const obj = group();
  // the movement: round plate, base, a big slow wheel behind, blued screws, a steel bridge
  const plateM = mat("#4b3420", { metalness: 0.85, roughness: 0.42 }), plate = mesh(new THREE.CylinderGeometry(1.24, 1.24, 0.07, 96).rotateX(Math.PI / 2), plateM, [0, 1.62, -0.78]), rim = mesh(new THREE.TorusGeometry(1.22, 0.035, 14, 120), brass("#D9AE5C", 0.22), [0, 1.62, -0.74]);
  const base = mesh(lathe([[0, F0], [1.12, F0], [1.2, F0 + 0.05], [1.2, F0 + 0.1], [1.12, F0 + 0.14], [0, F0 + 0.14]], 96), brass("#c99a4e", 0.35)), big = wheel({ root: 5.1, tip: 5.8, teeth: 26, th: 0.5, spokes: 6, color: "#c4964c", rough: 0.42, hub: 1.1 }); big.scale.setScalar(0.19); big.position.set(0.12, 1.72, -0.52);
  const blue = mat("#27508f", { metalness: 1, roughness: 0.25 }), mov = group(plate, rim, base, big); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.5, s = mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 24).rotateX(Math.PI / 2), blue, [Math.cos(a) * 1.08, 1.62 + Math.sin(a) * 1.08, -0.72]); mov.add(s); }
  for (const x of [-0.8, 0.8]) mov.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 24), mat("#c4c7ca", { metalness: 1, roughness: 0.2 }), [x, F0 + 0.4, -0.78])); obj.add(mov);
  const gears = GEARS.map((g) => { const w = wheel({ root: (rp(g.n) - 0.16) / K, tip: (rp(g.n) + 0.16) / K, teeth: g.n, th: 0.9, spokes: 0, color: g.col, rough: 0.3, hub: Math.min(1.15, g.r / K - 0.3) }), h = appMarble(g.app, "gloss"); w.traverse((q) => { const x = (q as THREE.Mesh).material as THREE.MeshPhysicalMaterial; if (x?.metalness) { x.metalness = Math.min(x.metalness, 0.86); x.envMapIntensity = 1.75; } }); w.scale.setScalar(K); h.scale.setScalar(g.r / 0.5); const ax = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 20).rotateX(Math.PI / 2), mat("#c4c7ca", { metalness: 1, roughness: 0.2 }), [0, 0, -0.42]), o = group(w, h, ax); obj.add(o); return { ...g, o, w, h }; });
  const riders = RIDERS.map((r) => { const o = appMarble(r.app, "gloss"); o.scale.setScalar(r0 / 0.5); obj.add(o); return { ...r, o }; });
  const update = (t: number) => {
    obj.visible = t > 93.3; mov.visible = t > 93.4; mov.position.y = fall(t, 94.0, 0); const th = turnAt(t); big.rotation.z = -th * 0.6;
    // each wheel turns with the one that drives it; a tooth stands where the other has a gap
    const ang = angs(th);
    gears.forEach((g, i) => { const y = fall(t, g.drop, g.at[1]), hi = clamp((y - 3.0) / 0.6), x = g.at[0] * (1 - hi) - 0.02 * hi; g.o.visible = t > g.drop - 0.75; g.o.position.set(x, y, 0.08); const spin = ang[i] - 5 * Math.min(0, t - g.drop) * (i % 2 ? 1 : -1); g.w.rotation.z = spin; const s = ang[i] - ang0[i] - 5 * Math.min(0, t - g.drop) * (i % 2 ? 1 : -1); g.h.rotation.z = s - rest[i]; });
    riders.forEach((r) => {
      const u = t - r.t, a = r.gap + th, land = r.gap + turnAt(r.t), lx = GEARS[0].at[0] + Math.cos(land) * RIDE, ly = GEARS[0].at[1] + Math.sin(land) * RIDE; r.o.visible = u > -0.8;
      if (u < 0) { const y = ly - 7.5 * u; r.o.position.set(lx + 0.1 * clamp((y - 3.3) / 1), y, 0.1); } else { const b = 0.1 * Math.abs(Math.sin(u * 15)) * Math.exp(-u * 10); r.o.position.set(GEARS[0].at[0] + Math.cos(a) * (RIDE + b), GEARS[0].at[1] + Math.sin(a) * (RIDE + b), 0.1); }
      r.o.rotation.z = (u < 0 ? -u * 6 : 0) + (th - turnAt(97.2)) * 0.45;
    });
  };
  // the pictures stand upright when the works have come to rest in the last wide shot
  const angs = (th: number) => { const a1 = (AB * Math.PI) / 180, a2 = (BD * Math.PI) / 180, b = a1 + Math.PI + Math.PI / 6 + ((a1 - th) * 10) / 6; return [th, b, a2 + Math.PI + Math.PI / 5 + ((a2 - b) * 6) / 5]; };
  const ang0 = angs(0), end = angs(turnAt(101)), rest = end.map((e, i) => e - ang0[i]); void ease; void RUN;
  return { obj, update };
};
