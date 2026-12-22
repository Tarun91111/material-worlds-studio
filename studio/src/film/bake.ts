// Reads what scripts/lib/physics.mjs saved: place and turn of every ball at any moment.
import * as THREE from "three";
export type BakeFile = { n: number; fps: number; t0: number; scale: number; data: string };
export const readBake = (f: BakeFile) => {
  const s = atob(f.data), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  const d = new Int16Array(u.buffer), W = f.n * 7, count = d.length / W, qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  return {
    n: f.n, t0: f.t0, t1: f.t0 + (count - 1) / f.fps,
    /** puts ball i at its place at time t (video clock); `obj` gets position and quaternion */
    at: (i: number, t: number, obj: THREE.Object3D) => {
      const x = Math.min(count - 1.001, Math.max(0, (t - f.t0) * f.fps)), k = Math.floor(x), h = x - k, a = k * W + i * 7, b = a + W, p = f.scale / 32767;
      obj.position.set((d[a] + (d[b] - d[a]) * h) * p, (d[a + 1] + (d[b + 1] - d[a + 1]) * h) * p, (d[a + 2] + (d[b + 2] - d[a + 2]) * h) * p);
      qa.set(d[a + 3], d[a + 4], d[a + 5], d[a + 6]).normalize(); qb.set(d[b + 3], d[b + 4], d[b + 5], d[b + 6]).normalize(); obj.quaternion.copy(qa).slerp(qb, h);
    },
  };
};
