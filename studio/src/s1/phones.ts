// The paper phones of the hook: four from the past, nobody's in particular. Foot at y = 0, seen from above, top towards -z.
// Every one carries the same grid, 4 x 6 cells, at its own scale `s` with its middle at `gz`.
import * as THREE from "three";
import { group, mat, mesh, rbox, roundRect } from "../kit/parts";
import { fibre } from "../kit/tex";
import { PITCH, WALL_H } from "../a/common";

export type Shell = { obj: THREE.Group; W: number; H: number; T: number; s: number; gz: number; /** height of the cells' floor */ floor: number };
const card = (color: string) => mat(color, { roughness: 1, bumpMap: fibre("tray"), bumpScale: 0.7, envMapIntensity: 0.25 });
const hole = (w: number, h: number, r: number, cx: number, cz: number) => roundRect(w, h, r, cx, -cz, THREE.Path) as unknown as THREE.Path;
const slab = (sh: THREE.Shape, y0: number, y1: number, color: string, b = 0.03) => {
  const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0 - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 16 }); g.translate(0, 0, b); g.rotateX(-Math.PI / 2);
  return mesh(g, card(color), [0, y0, 0]);
};
type Spec = { W: number; H: number; T: number; r: number; body: string; paper?: string; s: number; gz: number; sw: number; sh: number; sz: number; sr: number; cz?: number; more?: (T: number) => THREE.Object3D[] };
const make = (p: Spec): Shell => {
  const top = p.T - 0.07, floor = top - WALL_H * p.s, cz = p.cz ?? 0, body = roundRect(p.W, p.H, p.r, 0, -cz); body.holes.push(hole(p.sw, p.sh, p.sr, 0, p.sz));
  const screen = roundRect(p.sw - 0.03, p.sh - 0.03, p.sr, 0, -p.sz); for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) screen.holes.push(hole(1.24 * p.s, 1.24 * p.s, 0.3 * p.s, (c - 1.5) * PITCH * p.s, p.gz + (r - 2.5) * PITCH * p.s));
  const under = roundRect(p.sw + 0.1, p.sh + 0.1, p.sr, 0, -p.sz), low = roundRect(p.W, p.H, p.r, 0, -cz);
  const obj = group(slab(low, 0, 0.12, p.body), slab(body, 0.1, p.T, p.body), slab(under, 0.05, floor, p.paper ?? "#DDD6C8", 0.01), slab(screen, floor - 0.02, top, p.paper ?? "#ECE7DD", 0.02 * p.s), ...(p.more?.(p.T) ?? []));
  return { obj, W: p.W, H: p.H, T: p.T, s: p.s, gz: p.gz, floor };
};
/** a block of keys, 3 across */
const keypad = (rows: number, w: number, d: number, px: number, pz: number, z: number, y: number, color: string, r: number) => Array.from({ length: rows * 3 }, (_, i) => mesh(rbox(w, 0.3, d, r), card(color), [((i % 3) - 1) * px, y + 0.02, z + Math.floor(i / 3) * pz]));
const slot = (w: number, z: number, y: number, color: string) => mesh(rbox(w, 0.06, 0.15, 0.03), card(color), [0, y, z]);
const round = (r: number, z: number, y: number, color: string, h = 0.16) => { const g = new THREE.CylinderGeometry(r, r, h, 64); return mesh(g, card(color), [0, y, z]); };

/** thick, small screen, big keys, a stub of an aerial */
export const brick = () => make({ W: 4.6, H: 11.4, T: 1.9, r: 0.55, cz: 0.85, body: "#5C5850", s: 0.42, gz: -2.35, sw: 2.8, sh: 4.05, sz: -2.35, sr: 0.12, more: (T) => {
  const a = mesh(new THREE.CapsuleGeometry(0.36, 1.7, 12, 32), card("#4A463F"), [1.55, 0.9, -5.55]); a.rotation.x = Math.PI / 2;
  return [a, ...[-0.7, -0.35, 0, 0.35, 0.7].map((x) => { const m = slot(0.16, -4.55, T, "#2c2926"); m.position.x = x; return m; }), ...keypad(5, 1.0, 0.72, 1.24, 1.0, 1.0, T, "#EFE8D8", 0.13)];
} });
/** two halves and a hinge */
export const folder = () => make({ W: 5.3, H: 6.0, T: 1.15, r: 1.0, cz: -3.1, body: "#7F9AA3", s: 0.5, gz: -3.1, sw: 3.5, sh: 4.75, sz: -3.1, sr: 0.2, more: () => {
  const hinge = mesh(new THREE.CylinderGeometry(0.5, 0.5, 4.3, 48), card("#647D86"), [0, 0.62, 0.1]); hinge.rotation.z = Math.PI / 2;
  return [hinge, slab(roundRect(5.3, 5.9, 1.0, 0, -3.25), 0, 0.95, "#7F9AA3"), round(0.78, 1.55, 0.98, "#EFE8D8"), round(0.32, 1.55, 1.08, "#7F9AA3"), ...keypad(4, 1.2, 0.58, 1.42, 0.8, 2.85, 0.92, "#EFE8D8", 0.14)];
} });
/** the first big screen: wide borders, one round button */
export const button = () => make({ W: 6.3, H: 11.9, T: 0.8, r: 1.05, body: "#37343A", s: 0.86, gz: -0.25, sw: 5.35, sh: 7.95, sz: -0.25, sr: 0.1, more: (T) => [slot(1.3, -5.05, T, "#8d877c"), round(0.62, 4.85, T, "#4b474f", 0.1), mesh(new THREE.TorusGeometry(0.62, 0.035, 16, 64).rotateX(Math.PI / 2), card("#a59e92"), [0, T + 0.05, 4.85])] });
/** taller and thinner, thin borders, still a chin */
export const slim = () => make({ W: 6.75, H: 13.1, T: 0.58, r: 0.8, body: "#D8B98A", s: 0.98, gz: -0.1, sw: 6.2, sh: 11.1, sz: -0.05, sr: 0.3, more: (T) => [slot(1.1, -6.08, T, "#8a6f49"), slot(1.7, 6.05, T, "#8a6f49")] });
