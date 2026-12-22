// The four worlds of part 6 at globe size. Each fits in a ball of radius 1 round the origin; `update(t)` keeps it doing its verb for as long as you like.
import * as THREE from "three";
import type { App } from "../kit/assets";
import type { V3 } from "../kit/engine";
import { group, mat } from "../kit/parts";
import { AMP, cabin, P, SPIN, T_TOP, W45, WHEEL } from "./moves";
import { cradle } from "./cradle";
import { ferris } from "./ferris";
import { balloon } from "./util";
import { turntable, type RIDERS } from "./vinyl";
export type Mini = { obj: THREE.Group; update: (t: number, eye?: V3) => void; /** height of its ground, so a shelf or a globe's foot can meet it */ foot: number };
const fit = (o: THREE.Object3D, mid: V3, r: number) => { o.scale.setScalar(1 / r); o.position.set(-mid[0] / r, -mid[1] / r, -mid[2] / r); return group(o); };
export const miniVinyl = (riders?: typeof RIDERS): Mini => { const T = turntable(riders, "globe"); return { obj: fit(T.obj, [0.4, -0.3, 0], 9.6), update: (t) => T.turn(W45 * t), foot: -1.52 / 9.6 }; };
/** `first` is the app in the Orb's place */
export const miniCradle = (first: App = "maps"): Mini => { const C = cradle(first); return { obj: fit(C.obj, [0, 1.7, 0], 8.1), foot: -3.45 / 8.1, update: (t) => { const n = Math.floor(t / P), a = AMP * Math.sin((Math.PI * (t - n * P)) / P); for (let i = 0; i < 5; i++) C.pose(i, n % 2 === 0 && i === 4 ? a : n % 2 && i === 0 ? -a : 0); } }; };
const BUNCH: [App, number, number, number][] = [["maps", -1.5, 0.5, 0.3], ["whatsapp", -0.4, 1.5, -0.6], ["photos", 0.95, 1.0, 0.35], ["messages", 1.75, -0.2, -0.4], ["claude", -0.3, 0.0, 1.0], ["chrome", 0.65, -0.35, -1.1], ["gmail", -1.55, -0.9, -0.7]];
export const miniBalloons = (): Mini => { const g = group(), b = BUNCH.map(([a, x, y, z], i) => { const q = balloon(a, 1.15, 1.3); g.add(q.obj); return { q, x, y, z, ph: i * 1.7 }; }); return { obj: fit(g, [0, 0, 0], 3.2), foot: -0.85, update: (t, eye = [0, 0, 9]) => b.forEach(({ q, x, y, z, ph }) => { q.obj.position.set(x, y + 0.13 * Math.sin(t * 1.4 + ph), z); q.obj.rotation.z = 0.08 * Math.sin(t * 1.2 + ph); q.ball.rotation.y = Math.atan2(eye[0], eye[2]); q.sway(t, ph); }) }; };
/** the sphere that holds the whole fair, in the wheel's own space */
export const FAIR = { mid: [0, 4.3, 0] as V3, r: 8.4 };
export const miniFerris = (first: App = "spotify"): Mini => { const F = ferris(first), L: THREE.Object3D[] = []; F.obj.traverse((o) => { if ((o as THREE.PointLight).isPointLight) L.push(o); }); L.forEach((l) => l.removeFromParent()); /* its lamps are set for full size: at this scale they would burn everything white */ return { obj: fit(F.obj, FAIR.mid, FAIR.r), foot: (-0.75 - FAIR.mid[1]) / FAIR.r, update: (t, eye) => F.pose(-SPIN * (t - T_TOP), eye, t) }; };
export { cabin, WHEEL, mat };
