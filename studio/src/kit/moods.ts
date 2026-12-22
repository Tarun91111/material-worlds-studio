import type * as THREE from "three";
import type { Cam, Mood, V3 } from "./engine";
import { BONE, PAPER } from "./palette";
/** The film's home light: warm paper, one soft key from the upper left, tall softboxes for the glass. */
export const PAPER_MOOD: Mood = {
  bg: PAPER,
  env: { top: "#fffaf2", mid: "#a8a49c", bot: "#6e6962", i: 0.62, panels: [{ dir: [-1, 0.55, 0.75], w: 9, h: 17, c: "#fff6e8", i: 5 }, { dir: [1, 0.4, 0.25], w: 3.2, h: 18, c: "#eaf2ff", i: 3.2 }, { dir: [0.1, 1, -0.2], w: 16, h: 6, i: 2 }, { dir: [0.7, 0.05, 1], w: 7, h: 22, c: "#3a3732", i: 0.4 }] },
  key: { c: "#fff5e8", i: 2.15, dir: [-0.75, 1, 0.55], soft: 0.13 },
  dome: { top: "#f4f6ff", side: "#fdf6ee", i: 1.2 },
  bounce: { c: BONE, i: 0.5 },
  vignette: 0.14,
};
/** orbit camera: azimuth and elevation in degrees around a target */
export const orbit = (tgt: V3, dist: number, az: number, el: number, fov: number, o: Partial<Cam> = {}): Cam => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; return { pos: [tgt[0] + dist * Math.sin(a) * Math.cos(e), tgt[1] + dist * Math.sin(e), tgt[2] + dist * Math.cos(a) * Math.cos(e)], tgt, fov, ...o }; };
/** a matte copy that casts no shadow: used for smears, where a shiny one would leave a row of dots */
export const dull = <T extends THREE.Object3D>(o: T): T => {
  const c = o.clone() as T, flat = (m: THREE.Material) => { const q = m.clone() as THREE.MeshPhysicalMaterial; q.clearcoat = 0; q.roughness = 1; q.specularIntensity = 0; return q; };
  c.traverse((g) => { g.castShadow = false; const m = g as THREE.Mesh; if (m.material) m.material = Array.isArray(m.material) ? m.material.map(flat) : flat(m.material); }); return c;
};
/** keep a smear behind its ball: same place on screen, never nearer to the lens than `far` */
export const behind = (p: V3, far: number, eye?: V3): V3 => { if (!eye) return p; const d = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]); return d >= far ? p : lerp3(eye, p, far / d); };
/**
 * Motion streak: the thing itself stays solid at `to`; a copy of it smears back towards `from`, for the last (1 - hold) of the exposure.
 * Pass the camera position as `eye`, or a trail that comes from the front hides the ball. Add `ghost` to the scene, call `at(u)` from the World's shutter.
 */
export const streak = (o: THREE.Object3D, from: V3, to: V3, hold = 0.6, eye?: V3) => {
  const far = eye ? Math.hypot(to[0] - eye[0], to[1] - eye[1], to[2] - eye[2]) + 0.12 : 0;
  const ghost = dull(o);
  return { ghost, at: (u: number) => { ghost.visible = u >= hold; const t = 0.97 * curtain(u, hold); ghost.position.set(...behind(lerp3(from, to, t), far, eye)); } };
};
/** Rear-curtain shutter: 1 = where the thing is, 0 = where it came from. `hold` of the exposure is spent sharp at the end. */
export const curtain = (u: number, hold = 0.72) => (u < hold ? 1 : (u - hold) / (1 - hold));
export const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
