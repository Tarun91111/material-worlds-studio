// The app icon, the name and the arrow as solid things lying on the paper. The icon follows public/app-icon.png; the R is the app's own vector drawing.
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { group, mat, mesh, roundRect } from "../kit/parts";
import { INK, RED } from "../kit/palette";
import { canvasTex } from "../kit/tex";
import { arrow, clamp, ease, GX, GY, ICON, LANDING, letterUp, MID, mix, PX, R_UP, RIB, ride, tileTop, TILE, TILE_H } from "./moves";
import NAME from "./name.json";

const R = "M319,296 Q319,268 346,268 L465,268 C550,268 577,252 654,252 C821,252 927,370 927,521 C927,620 879,689 785,739 C838,772 905,881 970,986 Q978,998 960,998 L785,998 C737,998 722,973 702,943 L630,832 C597,782 545,763 486,766 L486,972 Q486,998 459,998 L346,998 Q319,998 319,971 L319,938 C372,940 412,914 412,876 C412,838 376,818 319,818 Z M478,535 A136,137 0,1 0,750 535 A136,137 0,1 0,478 535 Z";
/** outlines of an SVG path as shapes, every point put through `f`; picture up = +y */
export const shapes = (d: string, f: (x: number, y: number) => [number, number], seg = 40) => {
  const svg = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`), out: THREE.Shape[] = [];
  const go = (p: THREE.Vector2[]) => { const q: THREE.Vector2[] = []; for (const v of p) { const w = new THREE.Vector2(...f(v.x, v.y)); if (!q.length || w.distanceTo(q[q.length - 1]) > 1e-4) q.push(w); } if (q[0].distanceTo(q[q.length - 1]) < 1e-4) q.pop(); return q; };
  for (const p of svg.paths) for (const s of SVGLoader.createShapes(p)) { const e = s.extractPoints(seg), h = new THREE.Shape(go(e.shape)); h.holes = e.holes.map((x) => new THREE.Path(go(x))); out.push(h); } return out;
};
/** an outline made solid and laid flat: its face looks up, its foot is at y = 0 */
export const solid = (s: THREE.Shape[], h: number, bevel: number, m: THREE.Material | THREE.Material[]) => { const g = new THREE.ExtrudeGeometry(s, { depth: h - bevel, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: 40 }); g.rotateX(-Math.PI / 2); return mesh(g, m); };

export const makeIcon = () => {
  const W = 512 * PX, face = canvasTex("icon10", 1024, 1024, (g) => { const q = g.createRadialGradient(512, 505, 0, 512, 505, 700); for (const [k, c] of [[0, "#02945a"], [0.2, "#027648"], [0.42, "#014a32"], [0.62, "#002e21"], [0.85, "#001f16"], [1, "#001912"]] as [number, string][]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, 1024, 1024); }, true, false);
  // flat pictures on an extruded face use x and y as they are: stretch them over the tile
  face.repeat.set(1 / W, 1 / W); face.offset.set(0.5, 0.5);
  const top = mat("#ffffff", { map: face, roughness: 0.75, specularIntensity: 0.12, envMapIntensity: 0.08 }), side = mat("#013326", { roughness: 0.75, specularIntensity: 0.12, envMapIntensity: 0.08 });
  const tile = solid([roundRect(W, W, W * 0.225)], TILE_H, 0.12, [top, side]), white = mat("#f4f3f0", { roughness: 0.45, clearcoat: 0.2, clearcoatRoughness: 0.4 }), r = solid(shapes(R, (x, y) => [(GX(x) - 256) * PX, -(GY(y) - 256) * PX]), 0.62, 0.13, white);
  // the orbit: a low rounded band that is laid down behind the Orb
  const M = 9, pos: number[] = [], col: number[] = [], ix: number[] = [], a = new THREE.Color("#5dfbb0"), b = new THREE.Color("#27e07f"), c = new THREE.Color();
  for (let i = 0; i <= RIB.N; i++) {
    const p = Math.max(0, i - 1), n = Math.min(RIB.N, i + 1), dx = RIB.x[n] - RIB.x[p], dz = RIB.z[n] - RIB.z[p], L = Math.hypot(dx, dz), u = i / RIB.N; c.copy(a).lerp(b, ease(u, 0.25, 0.55) * (1 - ease(u, 0.8, 0.95)));
    for (let j = 0; j < M; j++) { const s = (j / (M - 1)) * 2 - 1, w = RIB.w[i] / 2; pos.push(RIB.x[i] - ICON[0] - (dz / L) * s * w, 0.012 + Math.min(0.11, w * 0.8) * (1 - s ** 4) ** 0.5, RIB.z[i] - ICON[2] + (dx / L) * s * w); col.push(c.r, c.g, c.b); if (i && j) { const q = i * M + j; ix.push(q, q - M, q - 1, q - 1, q - M, q - M - 1); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals();
  const band = mesh(g, mat("#ffffff", { vertexColors: true, roughness: 0.4, clearcoat: 0.3, side: THREE.DoubleSide, emissive: "#1fae66", emissiveIntensity: 0.25 })); band.frustumCulled = false;
  const obj = group(tile, r, band); obj.position.set(...ICON); const each = (M - 1) * 6;
  return { obj, update: (t: number) => { const h = tileTop(t); obj.visible = h > -0.02; const g0 = mix(0.06, 1, ease(t, TILE.a - 0.01, TILE.b - 0.04, "out")); tile.scale.set(g0, 1, g0); /* it spreads out from under the Orb */ tile.position.set((LANDING[0] - ICON[0]) * (1 - g0), h - TILE_H, (LANDING[2] - ICON[2]) * (1 - g0)); band.position.y = r.position.y = h; const k = ease(t, R_UP.a, R_UP.b, "back"); r.visible = t > R_UP.a; r.position.y = h - 0.64 * (1 - k); g.setDrawRange(0, Math.floor(lenAt(ride(t)) * RIB.N) * each); band.visible = ride(t) > 0.004; } };
};
const lenAt = (k: number) => { const s = clamp(k) * RIB.len[RIB.N]; let i = 0; while (i < RIB.N && RIB.len[i + 1] <= s) i++; return i / RIB.N; };

export const NAME_W = 34.5, NAME_Z = MID[2] + 5.45;
export const makeName = () => {
  const m = mat(INK, { roughness: 0.8, specularIntensity: 0.2, envMapIntensity: 0.12 }), all = NAME.letters.map((d) => shapes(d, (x, y) => [x, -y], 14)), xs = all.flatMap((s) => s.flatMap((q) => q.getPoints().map((p) => p.x))), lo = Math.min(...xs), hi = Math.max(...xs), k = NAME_W / (hi - lo), o = group();
  const L = all.map((s) => { const f = (p: THREE.Vector2) => new THREE.Vector2((p.x - (lo + hi) / 2) * k, p.y * k), g = solid(s.map((q) => { const n = new THREE.Shape(q.getPoints().map(f)); n.holes = q.holes.map((x) => new THREE.Path(x.getPoints().map(f))); return n; }), 0.26, 0.05, m); o.add(g); return g; });
  o.position.set(MID[0], 0, NAME_Z);
  return { obj: o, update: (t: number) => L.forEach((g, i) => { const u = letterUp(i, t); g.visible = u > 0.01; g.position.y = -0.3 * (1 - u); }) };
};
export const makeArrow = () => {
  const s = new THREE.Shape(), w = 0.36, h = 1.55, W = 1.3, y = 0.1; ([[-w, h], [w, h], [w, y], [W, y], [0, -1.55], [-W, y], [-w, y]] as [number, number][]).forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p)));
  const m = solid([s], 0.42, 0.13, mat("#c8241d", { roughness: 0.6, specularIntensity: 0.3, envMapIntensity: 0.15 }));
  return { obj: m, update: (t: number) => { const a = arrow(t); m.visible = a.k > 0; m.scale.setScalar(mix(0.6, 1, a.k)); m.position.set(MID[0], 0.12 + a.y, MID[2] + 8.85 + a.dz); } };
};
