// Rods between two points, cords with a soft bend, balloons, small real bulbs, colours that change with time.
import * as THREE from "three";
import type { App } from "../kit/assets";
import type { V3 } from "../kit/engine";
import { appMarble, ballGeo, group, lathe, mat, mesh } from "../kit/parts";

const UP = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4();
/** a thin rod: set(a, b) puts it between two points */
export const bar = (r: number, m: THREE.Material, shadow = true) => { const o = mesh(new THREE.CylinderGeometry(r, r, 1, 10), m, [0, 0, 0], shadow); return { o, set: (a: V3, b: V3) => { A.set(...a); B.set(...b); o.position.copy(A).add(B).multiplyScalar(0.5); B.sub(A); const L = B.length(); o.quaternion.setFromUnitVectors(UP, B.multiplyScalar(1 / (L || 1))); o.scale.set(1, Math.max(1e-4, L), 1); } }; };
/** a rod that never moves */
export const rod = (a: V3, b: V3, r: number, m: THREE.Material) => { const x = bar(r, m); x.set(a, b); return x.o; };
/** a cord of n short pieces along points */
export const cord = (n: number, r: number, m: THREE.Material) => { const o = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, 1, 7), m, n); o.frustumCulled = false; o.castShadow = o.receiveShadow = false;
  return { o, set: (f: (k: number) => V3) => { let a = f(0); for (let i = 0; i < n; i++) { const b = f((i + 1) / n); A.set(...a); B.set(...b).sub(A); const L = B.length() || 1e-5; Q.setFromUnitVectors(UP, B.multiplyScalar(1 / L)); M.compose(A.addScaledVector(B, L / 2), Q, S.set(1, L * 1.06, 1)); o.setMatrixAt(i, M); a = b; } o.instanceMatrix.needsUpdate = true; } }; };
/** colour between two, at time-dependent k, as the moods want it */
const C1 = new THREE.Color(), C2 = new THREE.Color();
export const blend = (a: string, b: string, k: number) => "#" + C1.set(a).lerp(C2.set(b), k).getHexString();
/** tied end of a balloon, hangs from the origin */
export const knot = (color: string, k = 1) => { const g = mesh(lathe([[0.001, 0.035], [0.05, 0.02], [0.045, -0.015], [0.03, -0.035], [0.062, -0.095], [0.075, -0.115], [0.055, -0.112], [0.001, -0.07]].map(([x, y]) => [x * k, y * k]), 32), mat(color, { roughness: 0.4, clearcoat: 0.5, side: THREE.DoubleSide })); g.castShadow = false; return g; };
export const TINT: Partial<Record<App, string>> = { chrome: "#f4f2ee", maps: "#f4f2ee", photos: "#f4f2ee", gmail: "#f4f2ee", messages: "#1c86ea", whatsapp: "#25b85a", calendar: "#93d8d2", telegram: "#eef3f6", claude: "#cf6a48", clock: "#c4c7ca", play: "#f4f2ee", spotify: "#15161a", youtube: "#f4f2ee", phone: "#12b454", camera: "#c3c6ce", firefox: "#f4f2ee", settings: "#26272f", calculator: "#d5d9e2" };
/** an app marble blown up into a balloon: slightly egg-shaped, tied at the bottom, short string. Radius 0.5 before `size` */
export const balloon = (app: App, size = 1, str = 1.5) => {
  const m = appMarble(app, { roughness: 0.32, specularIntensity: 0.5, clearcoat: 0.9, clearcoatRoughness: 0.06, sheen: 0.4, sheenColor: new THREE.Color("#ffffff"), sheenRoughness: 0.5 }), k = knot(TINT[app] ?? "#eeeeee"), body = group(m), c = cord(14, 0.011 * Math.max(1, size * 0.8), mat("#f7f3ea", { roughness: 0.8 })), obj = group(body, k, c.o);
  body.scale.set(size, size * 1.12, size); k.scale.setScalar(size); k.position.y = -0.5 * 1.12 * size;
  /** ph: its own rhythm; the string trails and curls */
  const sway = (t: number, ph: number) => { const y0 = -0.5 * 1.12 * size - 0.1 * size; c.set((u) => [0.09 * size * u * Math.sin(u * 5.5 - t * 3 + ph), y0 - u * str, 0.07 * size * u * Math.cos(u * 4.5 - t * 2.4 + ph)]); };
  return { obj, ball: m, sway };
};
/** small glass bulbs with a hot heart, all in one mesh */
export const bulbs = (at: V3[], r = 0.055, c = "#ffd08a", k = 2.1) => { const o = new THREE.InstancedMesh(ballGeo(1, 2, 1, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false }), at.length); at.forEach((p, i) => o.setMatrixAt(i, M.makeScale(r, r, r).setPosition(...p))); o.castShadow = false; o.frustumCulled = false; return o; };
