// R7: inside a gumball machine. A storm of candy, and the Orb riding the spiral chute.
import * as THREE from "three";
import type { V3, World } from "../kit/engine";
import { appMarble, ballGeo, glassFilm, inkMat, lathe, mat, mesh, orb, SKINS } from "../kit/parts";
import { dull } from "../kit/moods";
import { BOWL_SETTLED } from "../kit/settled";
import { BRASS, CANDY } from "../kit/palette";
import { ORDER, face, relax, scene, seeded } from "./common";

export const CY = 4, GR = 5; // globe centre height and radius (the settled pile was made for this bowl)
export const HR = 1.95, TURN = 2.7, CH = 0.66; // chute: helix radius, drop per turn, channel radius
export const helix = (a: number): V3 => [Math.cos(a) * HR, 5.05 - (a / (Math.PI * 2)) * TURN, Math.sin(a) * HR];
/** an open gutter swept down a helix, with wall thickness and a rolled lip */
export const chute = (a0: number, a1: number) => {
  const prof: [number, number][] = [], t = 0.07, half = (r: number, i: number): [number, number] => { const a = Math.PI + (i / 20) * Math.PI; return [Math.cos(a) * r, Math.sin(a) * r]; };
  for (let i = 0; i <= 20; i++) prof.push(half(CH, i));
  prof.push([CH + 0.02, 0.05], [CH + t, 0.06], [CH + t + 0.02, 0]);
  for (let i = 20; i >= 0; i--) prof.push(half(CH + t, i));
  prof.push([-CH - t - 0.02, 0], [-CH - t, 0.06], [-CH - 0.02, 0.05], [-CH, 0]);
  const N = 420, M = prof.length, pos: number[] = [], ix: number[] = [];
  for (let i = 0; i <= N; i++) { const a = a0 + ((a1 - a0) * i) / N, y = helix(a)[1]; for (const [u, v] of prof) pos.push(Math.cos(a) * (HR + u), y + v, Math.sin(a) * (HR + u)); if (i) for (let j = 0; j < M - 1; j++) { const p = (i - 1) * M + j, q = i * M + j; ix.push(p, p + 1, q, p + 1, q + 1, q); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
};

export const gumballs = (): World => {
  const S = seeded("candy"), oa = 1.02, ride = (a: number): V3 => { const q = helix(a); return [q[0], q[1] - CH + 0.5, q[2]]; }, at = ride(oa);
  const cam: V3 = [0.75, 5.75, 4.15], cv = new THREE.Vector3(...cam), dir = new THREE.Vector3(...at).sub(cv), L = dir.length(); dir.normalize();
  const s = scene(), B = ballGeo(0.5, 2, 1, 40), M = CANDY.map((c) => mat(c, { ...SKINS.gloss }));
  const ball = (p: V3, i: number, apps: number) => { let m: THREE.Object3D; if (S.r() < apps) { m = appMarble(ORDER[i % ORDER.length], "gloss", p); face(m, cam, [S.range(-0.5, 0.4), S.range(-0.5, 0.5), S.range(-0.7, 0.7)]); } else m = mesh(B, S.pick(M), p); s.add(m); return m; };
  const nearChute = (p: V3) => { const r = Math.hypot(p[0], p[2]); if (r < 0.9) return true; const a = Math.atan2(p[2], p[0]); for (let k = -1; k < 4; k++) { const b = a + k * Math.PI * 2; if (b < -1.8 || b > Math.PI * 4.4) continue; if (Math.hypot(r - HR, Math.max(0, Math.abs(p[1] - helix(b)[1] + 0.3) - 0.35)) < CH + 0.6) return true; } return false; };
  BOWL_SETTLED.forEach((p, i) => { if (p[1] < 3.1 && !nearChute(p)) ball(p, i, 0.12); });
  // the storm: nothing touches the chute, crowds the lens or hides the Orb
  const storm: V3[] = [];
  for (let k = 0; k < 6000 && storm.length < 58; k++) {
    const p: V3 = [S.range(-4.4, 4.4), S.range(3.6, 8.4), S.range(-4.4, 4.2)], v = new THREE.Vector3(...p);
    if (Math.hypot(p[0], p[1] - CY, p[2]) > GR - 0.55 || nearChute(p) || v.distanceTo(cv) < 2.1) continue;
    const w = v.clone().sub(cv), t = w.dot(dir); if (t > 0 && t < L && w.addScaledVector(dir, -t).length() < 1.15) continue;
    if (storm.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 1.02)) continue; storm.push(p);
  }
  relax(storm, 1.01);
  const flying = storm.map((p, i) => { const o = ball(p, i, 0.14), an = Math.atan2(p[2], p[0]), sp = (0.10 + S.r() * 0.16) * Math.min(1, Math.hypot(p[0], p[2]) / 3); return { o, p, v: [-Math.sin(an) * sp, S.range(-0.16, 0.1), Math.cos(an) * sp] as V3 }; });
  s.add(mesh(chute(-1.4, Math.PI * 4.2), mat("#FFFDF7", { roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.1, envMapIntensity: 0.35, side: THREE.DoubleSide })), mesh(new THREE.CylinderGeometry(0.3, 0.3, 12, 64), mat("#e2e2e2", { metalness: 1, roughness: 0.1 }), [0, 4, 0]));
  const o = orb({ mood: "happy", at, facing: [cam[0] - 0.1, cam[1] - 0.15, cam[2]], lean: 0.24 }), gh = dull(o); s.add(o, gh);
  // the machine: thin glass, a brass lid above and an ink collar below
  const glass = mesh(new THREE.SphereGeometry(GR, 128, 96), glassFilm(THREE.BackSide, 1.3), [0, CY, 0], false); s.add(glass);
  s.add(mesh(lathe([[0, 9.3], [2.2, 9.1], [2.62, 8.8], [2.62, 8.42], [2.5, 8.3], [2.1, 8.45], [0, 8.6]], 128), mat(BRASS, { metalness: 1, roughness: 0.22, side: THREE.DoubleSide })), mesh(lathe([[3.3, -0.6], [3.3, 0.3], [3.1, -0.02], [0, -0.02]], 128), inkMat()));
  return {
    scene: s, probe: { at: [at[0] * 1.15, at[1] + 0.9, at[2] + 0.7], hide: [o, gh, glass] },
    shutter: (u) => { const t = u < 0.8 ? 0 : -(u - 0.8) / 0.2; flying.forEach((m) => m.o.position.set(m.p[0] + m.v[0] * t, m.p[1] + m.v[1] * t, m.p[2] + m.v[2] * t)); gh.visible = u >= 0.6; gh.position.set(...ride(oa - 0.5 * (1 - Math.max(0, u - 0.6) / 0.4) * 0.97 - 0.015)); },
    cam: { pos: cam, tgt: [0.6, 4.35, 0.3], fov: 57, roll: -0.2, focus: [at[0], at[1], at[2] + 0.4], lens: 0.045 },
    mood: {
      bg: "#fdf3e0", bg2: "#e9c79b",
      env: { top: "#fff6e6", mid: "#cbb79c", bot: "#8a6f52", i: 0.8, panels: [{ dir: [-0.8, 0.8, 0.5], w: 9, h: 11, c: "#fff7ea", i: 5 }, { dir: [1, 0.3, 0.5], w: 3, h: 12, c: "#d9efff", i: 3 }, { dir: [0.1, 0.5, 1], w: 4, h: 4, i: 1.5 }] },
      key: { c: "#fff0d8", i: 3.1, dir: [-0.35, 0.95, 0.75], soft: 0.09 }, dome: { top: "#f4f8ff", side: "#ffe6c6", i: 1.7 }, bounce: { c: "#f0c48c", i: 1.3 },
      shadow: { at: [0, 4, 0], area: 7.5 }, vignette: 0.28,
    },
  };
};
