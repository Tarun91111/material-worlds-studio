// R6, in motion: the Orb comes through the wax overhead, hangs on a long thread, lets go and sinks, slow and drowsy. At the end a blob of warm wax rises across the lens.
import * as THREE from "three";
import type { V3, World } from "../kit/engine";
import { mesh } from "../kit/parts";
import { blobs, sdfMesh, smin, smoothNormals } from "../kit/sdf";
import { lampWall, wax } from "../a/lava";
import { scene } from "../a/common";
import { ease, keys } from "../film/anim";
import { blinks, orbActor, type Face } from "../film/orb";
import { add3, rig, toCam, unit } from "../s2/rig";
export const L0 = 17.7, SNAP = 18.72, WIPE = 19.6;
export const orbLava = (t: number): V3 => { const x = t - L0; return [-0.25 + 0.1 * Math.sin(x * 1.6), 5.2 - 2.35 * x - 1.1 * (1 - Math.exp(-x / 0.4)), 0.9 + 0.06 * Math.sin(x * 1.1)]; };
const CEIL = 6.35;
/** length of the thread above the Orb */
export const stretch = (t: number) => { if (t < SNAP) return Math.min(2.35, Math.max(0, CEIL + 0.35 - orbLava(t)[1] - 0.5)); const x = t - SNAP, s0 = 2.35; return s0 * Math.exp(-x / 0.3) * (0.62 + 0.38 * Math.cos(x * 11)); };
const up = (d: number): V3 => [Math.sin(d), Math.cos(d), 0];
export const camLava = rig([
  { t: 17.6, off: [0.2, 1.5, 0.75], look: [0, 0, 0], up: [0, 0.5, -1], fov: 58, lens: 0.03 },
  { t: 17.8, off: [0.35, 1.35, 1.6], look: [0.05, 0.1, 0], up: [0, 1, -0.4], fov: 59, lens: 0.035 },
  { t: 18.2, off: [0.6, 0.55, 3.05], look: [0.34, 0.6, -0.4], up: up(-0.09), fov: 60, lens: 0.04 },
  { t: 18.8, off: [0.35, 0.3, 3.0], look: [0.25, 0.6, -0.4], up: up(-0.05), fov: 60, lens: 0.04 },
  { t: 19.35, off: [-0.1, 0.12, 2.85], look: [0.05, 0.2, 0], up: up(0.04), fov: 59, lens: 0.04 },
  { t: 19.8, off: [-0.25, 0.05, 2.8], look: [0, 0.05, 0], up: up(0.06), fov: 58, lens: 0.03 },
], orbLava);
const lx = keys([[17.7, 0], [18.3, 0.1], [18.75, 0.05], [19.0, -0.35], [19.4, 0.1]]), ly = keys([[17.7, 0.4], [18.5, -0.3], [18.72, 0.5], [18.95, 0.3], [19.4, -0.2]]);
export const faceLava = (t: number): Face => ({ look: [lx(t), ly(t)], smile: 1, wide: 0, open: Math.min(blinks(t, [18.12, 19.12, 19.6]), 0.8 + 0.2 * ease(t, SNAP - 0.03, SNAP + 0.06) - 0.2 * ease(t, 19.0, 19.3)) });
export const makeLava = () => {
  const o = orbActor(), g = o.obj.geometry, pos = g.getAttribute("position") as THREE.BufferAttribute, p0 = (pos.array as Float32Array).slice(); let last = -9;
  for (const m of o.obj.material as THREE.MeshPhysicalMaterial[]) { m.roughness = 0.22; m.emissive.set("#ff3a1c"); m.emissiveIntensity = 0.13; }
  const shape = (S: number) => { S = Math.round(S * 150) / 150; if (S === last) return; last = S; const k0 = Math.min(1, S / 0.8); for (let i = 0; i < pos.count; i++) { const y = p0[i * 3 + 1], t = Math.max(0, (y - 0.2) / 0.3), k = 1 - 0.3 * k0 * Math.pow(t, 1.2); pos.setXYZ(i, p0[i * 3] * k, y + S * Math.pow(t, 2.1), p0[i * 3 + 2] * k); } pos.needsUpdate = true; smoothNormals(g); };
  o.obj.frustumCulled = false;
  const W = wax(), blob = (l: { at: V3; r: number; sy?: number }[], lo: V3, hi: V3, k = 1.1, st = 0.075) => mesh(sdfMesh(blobs(l, k), lo, hi, st), W);
  const hills = blobs([{ at: [-1.9, -3.5, -0.9], r: 1.25 }, { at: [2.2, -3.3, -1.2], r: 1.5, sy: 1.25 }, { at: [2.45, -1.6, -1.35], r: 0.75, sy: 1.3 }, { at: [2.55, -0.35, -1.4], r: 0.42 }, { at: [0.2, -3.6, -2.2], r: 1.1 }], 1.5);
  const roof = blobs([{ at: [-0.25, 7.55, 0.9], r: 1.2 }, { at: [1.5, 7.9, -0.8], r: 1.3 }, { at: [-1.9, 7.8, -0.9], r: 1.3 }], 1.2);
  // [blob, speed of rising]
  const free: [THREE.Mesh, number][] = [
    [blob([{ at: [2.7, 2.0, -1.5], r: 1.02, sy: 1.12 }, { at: [2.45, 3.1, -1.4], r: 0.6 }], [1, 0.4, -3.2], [4.4, 4.6, 0.2]), 0.35],
    [blob([{ at: [-2.6, 1.05, -0.9], r: 0.92, sy: 1.3 }, { at: [-2.45, -0.5, -0.9], r: 0.36, sy: 1.6 }], [-4.2, -2, -2.4], [-1, 3, 0.6]), 0.6],
    [blob([{ at: [-1.5, 4.3, -1.9], r: 0.8, sy: 1.15 }], [-3, 2.8, -3.4], [0, 6, -0.6]), 0.4], [blob([{ at: [0.95, 0.75, -3.0], r: 0.55, sy: 1.15 }], [0, -0.4, -4], [2, 2, -2]), 0.8],
    [blob([{ at: [1.75, -0.6, 0.0], r: 0.26, sy: 1.1 }], [1.2, -1.2, -0.5], [2.3, 0, 0.5], 0.5, 0.04), 1.1], [blob([{ at: [-1.45, 2.2, -2.4], r: 0.34 }], [-2.1, 1.6, -3], [-0.7, 2.8, -1.8], 0.5, 0.05), 0.9],
    [blob([{ at: [1.5, 3.4, -0.7], r: 0.3, sy: 1.2 }], [1, 2.8, -1.2], [2, 4, -0.2], 0.5, 0.04), 0.7],
  ];
  const big = mesh(new THREE.SphereGeometry(1, 96, 64), W); big.castShadow = false;
  const s = scene(lampWall(), o.obj, big, mesh(sdfMesh((x, y, z) => smin(y + 3.05 + 0.14 * Math.sin(x * 1.3) * Math.cos(z), hills(x, y, z), 1.3), [-5.4, -4.4, -5.4], [5.4, 1, 3.6], 0.1), W),
    mesh(sdfMesh((x, y, z) => smin(7.55 - y, roof(x, y, z), 1.2), [-4.2, 5.4, -4], [4.2, 8.4, 4], 0.1), W), ...free.map((f) => f[0]));
  const world: World = { scene: s, probe: { at: [0, 1.6, 1.6], hide: [o.obj, big] }, cam: { pos: [0, 0, 5], tgt: [0, 0, 0], fov: 60 }, mood: {
    bg: "#1c0905", env: { top: "#5a1a08", mid: "#e0701c", bot: "#ffd27a", i: 0.9, panels: [{ dir: [-1, 0.5, 0.8], w: 3, h: 12, c: "#ffe9c4", i: 5 }, { dir: [0.1, -1, 0.3], w: 16, h: 16, c: "#ffc45e", i: 3 }] },
    key: { c: "#ffc27a", i: 1.5, dir: [-0.5, 0.35, 1], soft: 0.2 }, dome: { top: "#a8401a", side: "#f0893a", i: 0.5 }, bounce: { c: "#ffb347", i: 1.9 }, rim: { c: "#ffd9a0", i: 1.3, dir: [0.5, -0.5, -1] }, shadow: { at: [0, 0, 0], area: 6 }, vignette: 0.4 } };
  const update = (t: number): World => {
    const c = camLava(t), p = orbLava(t), x = t - 18.2; shape(stretch(t)); o.face(faceLava(t));
    o.obj.position.set(...p); o.obj.rotation.set(0.75 * (1 - ease(t, 17.7, 18.15)) * -1 * 0.6, Math.atan2(c[0] - p[0], c[2] - p[2]) * 0.8, -0.1 * ease(t, 17.8, 18.3) * Math.cos(x * 1.3), "YXZ");
    free.forEach(([m, v]) => (m.position.y = v * x));
    // the wipe: wax rising between the lens and the Orb, filling the frame at 19.6
    const f = unit(add3([c[3], c[4], c[5]], [c[0], c[1], c[2]], -1)), h = (t - WIPE) * 11; big.visible = t > 19.2;
    big.position.set(c[0] + f[0] * 1.3, c[1] + f[1] * 1.3 + h, c[2] + f[2] * 1.3); big.scale.set(1.55, 1.35 + 0.15 * Math.sin(t * 5), 0.85);
    world.mood.shadow = { at: [0, p[1], 0], area: 6 }; world.mood.vignette = 0.4; world.mood.exposure = 1;
    world.cam = toCam(c, add3(p, [0, 0, 0.45])); return world;
  };
  return { world, update };
};
