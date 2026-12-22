// The teddy drawer in 3D: two oak shelves; twelve bears drop into line one after another, each with its app marble in its lap.
import * as THREE from "three";
import type { App } from "../kit/assets";
import type { World } from "../kit/engine";
import { appMarble, group, mat, mesh, rbox } from "../kit/parts";
import { fibre, wood } from "../kit/tex";
import { scene } from "../a/common";
import { paper } from "../s5/room";
import { teddy } from "../s5/teddy";
import { ease } from "./moves";
const COL = [["#B5702F", "#F1D7AC", "#1F8F84"], ["#E8D8BC", "#FFF6E6", "#D99A2B"], ["#8CA6B4", "#F2EEE4", "#F4EBDD"], ["#6E4630", "#D9B48C", "#F0C75E"], ["#F0B9A0", "#FFF0E4", "#5A8F5C"], ["#D9A066", "#FBE7C6", "#33658A"]];
const A: App[] = ["brave", "calculator", "calendar", "camera", "chrome", "claude", "clock", "firefox", "gmail", "instagram", "maps", "spotify"], X = [-7.45, -5.15, -2.9, 2.9, 5.15, 7.45], S = 0.37;
export const UPPER = 3.72;
/** when each bear lands: along the upper board, then along the lower one; the last on "shelves" */
export const LANDS = Array.from({ length: 12 }, (_, i) => 72.1 + (72.98 - 72.1) * (i / 11));
const G = 34;
export const makeShelf8 = () => {
  const s = scene(), oak = wood("oak5", "#C98B4E", "#7F4A22"), oakM = mat("#ffffff", { map: oak, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 });
  const board = (w: number, h: number, d: number, y: number, z: number, x = 0) => { const g = rbox(d, h, w, 0.07), p = g.getAttribute("position"), uv = g.getAttribute("uv"); for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + p.getY(i)) / 5 + y, p.getZ(i) / 23 + 0.5); g.rotateY(Math.PI / 2); s.add(mesh(g, oakM, [x, y, z])); };
  board(44, 0.5, 8, -0.25, 0.9); board(44, 0.32, 2.5, UPPER - 0.16, -1.85); board(44, 0.25, 0.25, UPPER - 0.4, -2.9);
  const w = paper(); w.repeat.set(9, 5); s.add(mesh(new THREE.PlaneGeometry(70, 39), mat("#ffffff", { map: w, roughness: 1, envMapIntensity: 0.3, bumpMap: fibre("wall"), bumpScale: 0.4 }), [0, 11, -3.1]));
  for (const x of [-9.4, 9.4]) { const g = rbox(0.4, 12, 3, 0.07); s.add(mesh(g, oakM, [x, 5.5, -1.6])); }
  const bears = LANDS.map((land, i) => {
    const up = i < 6, x = X[i % 6], c = COL[(i * 5 + (up ? 0 : 2)) % 6], b = teddy({ at: [0, 0, 0], s: S, yaw: 0, tilt: 0.06, roll: 0.09 * Math.sin(i * 2.3), base: c[0], light: c[1], bow: c[2], shells: 9, eyes: 0.72 }), m = appMarble(A[i], "gloss", [0, 0.5, 0.98]); m.scale.setScalar(1.0);
    const o = group(b.obj, m); o.position.set(x, up ? UPPER : 0, up ? -1.75 : -0.75); o.rotation.y = -x * 0.035; s.add(o); return { o, m, b, land, x, y: o.position.y, z: o.position.z, i };
  });
  const world: World = { scene: s, cam: { pos: [0, 5, 14], tgt: [0, 4, 0], fov: 30 }, probe: { at: [0, 3.5, 4] }, mood: {
    bg: "#E9C9A4", env: { top: "#fff3e0", mid: "#c9a27c", bot: "#7a5232", i: 0.75, panels: [{ dir: [-1, 0.7, 0.9], w: 8, h: 11, c: "#fff0d6", i: 6 }, { dir: [1, 0.3, 0.7], w: 4, h: 12, c: "#dfeaff", i: 1.6 }] },
    key: { c: "#ffe6c0", i: 2.9, dir: [-0.5, 0.8, 0.95], soft: 0.05 }, dome: { top: "#fff1e0", side: "#ffdcb8", i: 1.05 }, bounce: { c: "#d99a5c", i: 0.9 }, shadow: { at: [0, 3.4, 0], area: 11 }, vignette: 0.24 } };
  const T1 = 0.17, up1 = 0.5 * G * (T1 / 2) ** 2;
  const update = (t: number) => bears.forEach(({ o, m, b, land, y, z, i }) => {
    const a = t - land; o.visible = a > -0.75;
    let h = 0, sq = 0; if (a < 0) h = Math.min(0.5 * G * a * a, 9.5); else if (a < T1) h = Math.max(0, up1 * 4 * (a / T1) * (1 - a / T1)); if (a > 0) sq = 0.2 * Math.exp(-a * 9) * Math.cos(a * 30); else sq = -0.06 * ease(a, -0.4, 0);
    o.position.y = y + h; o.position.z = z + (i > 5 ? 1.6 * ease(-a, 0.05, 0.4) : 0.5 * ease(-a, 0.05, 0.4)); o.scale.set(1 + sq * 0.45, 1 - sq, 1 + sq * 0.45); o.rotation.z = a < 0 ? 0.25 * Math.sin(i * 3) * Math.min(1, -a * 2.5) : 0;
    b.head.rotation.z = 0.09 * Math.sin(i * 2.3) + 0.06 * Math.sin(t * 2.2 + i) + (a > 0 ? 0.16 * Math.exp(-a * 5) * Math.sin(a * 20 + i) : 0); m.rotation.y = 0.04 * Math.sin(t * 2 + i);
  });
  return { world, update };
};
