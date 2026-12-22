import * as THREE from "three";
import { App, APP_LIST } from "../kit/assets";
import { fibre } from "../kit/tex";
import { appTile, group, mat, mesh, roundRect } from "../kit/parts";
import { rng } from "../kit/noise";
import type { V3 } from "../kit/engine";

export const scene = (...o: THREE.Object3D[]) => { const s = new THREE.Scene(); if (o.length) s.add(...o); return s; };
export const deg = Math.PI / 180;
export const PITCH = 1.5, WALL_H = 0.3;
/** colours well spread, so neighbours never match */
export const ORDER: App[] = ["chrome", "whatsapp", "clock", "messages", "reddit", "gmail", "spotify", "calendar", "gallery", "youtube", "phone", "claude", "maps", "telegram", "settings", "photos", "brave", "camera", "firefox", "calculator", "ytmusic", "play", "instagram"];
if (new Set(ORDER).size !== APP_LIST.length) throw new Error("ORDER must list every app once");
/** Paper tray with one square cell per icon. Cell (c, r) is centred on ((c - (cols-1)/2) * PITCH, 0, (r - (rows-1)/2) * PITCH). */
export const cellAt = (cols: number, rows: number, c: number, r: number): V3 => [(c - (cols - 1) / 2) * PITCH, 0, (r - (rows - 1) / 2) * PITCH];
export const lattice = (cols: number, rows: number, color = "#ECE7DD", margin = 0.15) => {
  const sh = roundRect(cols * PITCH + margin * 2, rows * PITCH + margin * 2, 0.3);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const [x, , z] = cellAt(cols, rows, c, r); sh.holes.push(roundRect(1.24, 1.24, 0.3, x, z, THREE.Path) as unknown as THREE.Path); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: WALL_H - 0.05, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelOffset: -0.025, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, 0.025); g.rotateX(-Math.PI / 2);
  const f = fibre("tray"), m = mat(color, { roughness: 1, bumpMap: f, bumpScale: 0.7, envMapIntensity: 0.25 });
  const base = mesh(new THREE.BoxGeometry(cols * PITCH + margin * 1.6, 0.1, rows * PITCH + margin * 1.6), mat("#E2DCCF", { roughness: 1, envMapIntensity: 0.25 }), [0, -0.05, 0]);
  return group(mesh(g, m), base);
};
export const appFor = (c: number, r: number) => ORDER[(c + r * 9 + 230) % ORDER.length];
export const tiles = (cols: number, rows: number, skip: (c: number, r: number) => boolean = () => false, orbAt?: [number, number], shift = 0) => {
  const g = group();
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { if (skip(c, r)) continue; const isOrb = orbAt && orbAt[0] === c && orbAt[1] === r, t = appTile(isOrb ? "orb" : appFor(c + shift, r)), p = cellAt(cols, rows, c, r); t.position.set(p[0], 0.062, p[2]); g.add(t); }
  return g;
};
/** push balls apart until none overlap; `lock` balls stay */
export const relax = (p: V3[], d = 1.01, lock: number[] = [], minY = -1e9, it = 200) => {
  for (let k = 0; k < it; k++) { let moved = false; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) { const v = [0, 1, 2].map((q) => p[j][q] - p[i][q]), L = Math.hypot(...v) || 1e-6; if (L >= d) continue; moved = true; const li = lock.includes(i), lj = lock.includes(j), w = li || lj ? 1 : 0.5; for (let q = 0; q < 3; q++) { if (!li) p[i][q] -= (v[q] / L) * (d - L) * w; if (!lj) p[j][q] += (v[q] / L) * (d - L) * w; } }
    for (const q of p) if (q[1] < minY) q[1] = minY; if (!moved) break; }
  return p;
};
export const seeded = (s: string) => { const r = rng(s); return { r, range: (a: number, b: number) => a + (b - a) * r(), pick: <T,>(l: readonly T[]) => l[Math.floor(r() * l.length)] }; };
/** turn a ball's icon to the camera, then tip it a little, the way a rolling ball would be caught */
export const face = (m: THREE.Object3D, to: V3, tip: V3 = [0, 0, 0]) => { m.lookAt(...to); m.rotateY(tip[1]); m.rotateX(tip[0]); m.rotateZ(tip[2]); return m; };
