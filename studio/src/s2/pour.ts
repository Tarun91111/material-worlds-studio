// Which tiles leave the trapdoor, and when. Shared by the scene and the bake. Cells are counted from the hinge: row 0 is far, row 5 holds the Orb's empty cell (column 4).
import * as THREE from "three";
import type { V3 } from "../kit/engine";
import { clamp } from "../film/anim";
 
import { onDoor, tilt } from "./moves";
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export type Tile = { c: number; r: number; at: V3; t0: number; t1: number };
export const TILES: Tile[] = [];
for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++) { if (r === 5 && c === 4) continue; const t0 = 8.88 + (5 - r) * 0.085 + hash(r * 9 + c) * 0.09 + Math.abs(c - 4) * 0.012; TILES.push({ c, r, at: [(c - 4) * 1.5, 0, (r - 5) * 1.5], t0, t1: t0 + 0.2 }); }
/** while it still belongs to the door: k = tile to ball, h = height of its middle above the cell floor */
export const lift = (q: Tile, t: number) => { const x = clamp((t - q.t0) / (q.t1 - q.t0)); return { k: x, h: 0.062 + 0.86 * x * x }; };
export const tilePos = (q: Tile, t: number): V3 => onDoor([q.at[0], lift(q, t).h, q.at[2]], t);
/** face up on the door; a ball's face is its +z */
export const tileTurn = (t: number, out = new THREE.Quaternion()) => out.setFromAxisAngle(new THREE.Vector3(1, 0, 0), tilt(t) - Math.PI / 2);
export const birth = (q: Tile) => { const e = 1e-3, a = tilePos(q, q.t1 - 2 * e), b = tilePos(q, q.t1 - e), i = q.r * 9 + q.c, R = (k: number, s: number) => (hash(i * 3.7 + k) - 0.5) * s, w = (tilt(q.t1) - tilt(q.t1 - e)) / e; return { p: tilePos(q, q.t1), v: [0, 1, 2].map((n) => (b[n] - a[n]) / e * 0.8 + R(n, 1.4)) as V3, w: [w * 0.5 + R(4, 5), R(5, 5), R(6, 5)] as V3, q: tileTurn(q.t1).toArray() }; };

