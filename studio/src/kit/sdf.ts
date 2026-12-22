// Smooth blobs: a distance function turned into a mesh (surface nets), normals taken from the function itself.
import * as THREE from "three";
import type { V3 } from "./engine";

export type Sdf = (x: number, y: number, z: number) => number;
export const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const blobs = (l: { at: V3; r: number; sy?: number }[], k = 0.8): Sdf => (x, y, z) =>
  l.reduce((d, b) => smin(d, Math.hypot(x - b.at[0], (y - b.at[1]) / (b.sy ?? 1), z - b.at[2]) - b.r, k), 1e3);

export const sdfMesh = (f: Sdf, lo: V3, hi: V3, step: number) => {
  const [nx, ny, nz] = lo.map((v, i) => Math.ceil((hi[i] - v) / step) + 1);
  const V = new Float32Array(nx * ny * nz), I = (x: number, y: number, z: number) => x + nx * (y + ny * z);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) V[I(x, y, z)] = f(lo[0] + x * step, lo[1] + y * step, lo[2] + z * step);
  const id = new Int32Array(nx * ny * nz).fill(-1), pos: number[] = [], nor: number[] = [], ix: number[] = [], e = step * 0.5;
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    let c = 0, px = 0, py = 0, pz = 0;
    for (let k = 0; k < 8; k++) for (const b of [1, 2, 4]) {
      if (k & b) continue;
      const j = k | b, a0 = [k & 1, (k >> 1) & 1, k >> 2], a1 = [j & 1, (j >> 1) & 1, j >> 2];
      const v0 = V[I(x + a0[0], y + a0[1], z + a0[2])], v1 = V[I(x + a1[0], y + a1[1], z + a1[2])];
      if (v0 < 0 === v1 < 0) continue;
      const t = v0 / (v0 - v1); c++;
      px += a0[0] + (a1[0] - a0[0]) * t; py += a0[1] + (a1[1] - a0[1]) * t; pz += a0[2] + (a1[2] - a0[2]) * t;
    }
    if (!c) continue;
    let q = [lo[0] + (x + px / c) * step, lo[1] + (y + py / c) * step, lo[2] + (z + pz / c) * step], g = [0, 1, 0];
    for (let it = 0; it < 3; it++) {
      g = [f(q[0] + e, q[1], q[2]) - f(q[0] - e, q[1], q[2]), f(q[0], q[1] + e, q[2]) - f(q[0], q[1] - e, q[2]), f(q[0], q[1], q[2] + e) - f(q[0], q[1], q[2] - e)];
      const L = Math.hypot(...g) || 1; g = g.map((v) => v / L);
      if (it < 2) { const d = (f(q[0], q[1], q[2]) * step) / L; q = q.map((v, i) => v - g[i] * d); }
    }
    id[I(x, y, z)] = pos.length / 3; pos.push(...q); nor.push(...g);
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) ix.push(a, c, b, a, d, c); else ix.push(a, b, c, a, c, d); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const s = V[I(x, y, z)] < 0;
    if (s !== V[I(x + 1, y, z)] < 0) quad(id[I(x, y - 1, z - 1)], id[I(x, y, z - 1)], id[I(x, y, z)], id[I(x, y - 1, z)], !s);
    if (s !== V[I(x, y + 1, z)] < 0) quad(id[I(x - 1, y, z - 1)], id[I(x - 1, y, z)], id[I(x, y, z)], id[I(x, y, z - 1)], !s);
    if (s !== V[I(x, y, z + 1)] < 0) quad(id[I(x - 1, y - 1, z)], id[I(x, y - 1, z)], id[I(x, y, z)], id[I(x - 1, y, z)], !s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix);
  return g;
};

/** rebuild normals after bending a ball, without a crease where its halves meet */
export const smoothNormals = (g: THREE.BufferGeometry) => {
  g.computeVertexNormals();
  const p = g.getAttribute("position"), n = g.getAttribute("normal"), m = new Map<string, THREE.Vector3>();
  const key = (i: number) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e4)).join();
  for (let i = 0; i < p.count; i++) { const k = key(i), v = m.get(k) ?? new THREE.Vector3(); v.add(new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i))); m.set(k, v); }
  for (let i = 0; i < p.count; i++) { const v = m.get(key(i))!.clone().normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return g;
};
