// Checks of the hand-made paths: distance from the Orb and the camera to teeth, bumpers, flippers. usage: npx esbuild src/s2/check.ts --bundle --platform=node --format=esm --external:three --outfile=out/check2.mjs && node out/check2.mjs
import type { V3 } from "../kit/engine";
import * as M from "./moves";
import { camFall, camGear, camTable } from "./cams";

import { dist3 } from "./rig";
const { G, GA, GB, GC, T } = M;
/** distance from a point to the metal of a wheel, seen flat (teeth as straight-sided wedges) */
const gap = (c: V3, turn: number, p: V3) => { const x = p[0] - c[0], y = p[1] - c[1], r = Math.hypot(x, y), pa = (Math.PI * 2) / G.teeth; let a = Math.atan2(y, x) - turn; a -= Math.round(a / pa) * pa; const d = 1.15 / 2 / 5, q = 0.75 / 2 / 6.2; // half width of a tooth at root and tip, as an angle
  let best = 1e9; for (let k = -1; k <= 1; k++) for (let i = 0; i <= 60; i++) { const f = i / 60, R = G.root + (G.tip - G.root) * f, w = d + (q - d) * f; for (const s of [-1, 1]) { const b = k * pa + s * w; best = Math.min(best, Math.hypot(r * Math.cos(a) - R * Math.cos(b), r * Math.sin(a) - R * Math.sin(b))); } const b = k * pa + (f * 2 - 1) * q; best = Math.min(best, Math.hypot(r * Math.cos(a) - G.tip * Math.cos(b), r * Math.sin(a) - G.tip * Math.sin(b))); }
  best = Math.min(best, Math.abs(r - G.root)); const f = (r - G.root) / (G.tip - G.root), inside = f < 0 ? r > 4.05 : f < 1 && Math.abs(a) < d + (q - d) * f; return inside ? -best : best; };
const out: string[] = [];
for (let t = T.red; t <= 14.0; t += 1 / 60) { const p = M.orbGear(t), n = M.turns(t), g = [gap(GA, n.a, p), gap(GB, n.b, p), gap(GC, n.c, p)].map((v) => v.toFixed(2)); out.push(`${t.toFixed(3)} z ${p[2].toFixed(2)} A ${g[0]} B ${g[1]} C ${g[2]}`); }
console.log("Orb too near the teeth: " + out.filter((l) => { const m = l.match(/-?\d+\.\d+/g)!.map(Number); return Math.abs(m[1]) < 0.9 && Math.min(m[2], m[3], m[4]) < 0.49; }).join(" | "));
console.log("camera in gears: " + Array.from({ length: 40 }, (_, i) => { const t = 13.8 + i / 90, c = camGear(t).slice(0, 3) as V3, n = M.turns(t); return `${t.toFixed(3)} (${c.map((v) => v.toFixed(1))}) ${Math.min(gap(GA, n.a, c), gap(GB, n.b, c), gap(GC, n.c, c)).toFixed(1)} port ${Math.hypot(c[0] - M.PORT[0], c[1] - M.PORT[1]).toFixed(1)}`; }).join(" | "));
const bump = Array.from({ length: 62 }, (_, i) => { const t = 10.08 + i / 30, p = M.toTable(M.orbFall(t)), c = M.toTable(camFall(t).slice(0, 3) as V3), b = M.BUMPERS.map((q) => Math.hypot(p[0] - q[0], p[2] - q[2])), e = M.BUMPERS.map((q) => Math.hypot(c[0] - q[0], c[2] - q[2])); return `${t.toFixed(2)} orb ${p.map((v) => v.toFixed(1))} b ${Math.min(...b).toFixed(2)} cam ${c.map((v) => v.toFixed(1))} b ${Math.min(...e).toFixed(1)} d ${dist3(p, c).toFixed(1)}`; });

console.log("camera jumps (biggest change of its speed between frames, units/s and deg/s): " + [["fall", camFall, 8.6, 12.05], ["gear", camGear, 12.1, 14.1], ["table", camTable, 14.1, 16.1]].map(([n, f, a, b]) => { const F = f as (t: number) => number[]; let w = 0, wt = 0; for (let t = a as number; t < (b as number); t += 1 / 30) { const q = [0, 1, 2].map((k) => { const v = F(t + (k - 1) / 30); return v; }), acc = Math.hypot(...[0, 1, 2].map((i) => q[2][i] - 2 * q[1][i] + q[0][i])) * 30; if (acc > w) { w = acc; wt = t; } } return `${n} ${w.toFixed(1)} at ${wt.toFixed(2)}`; }).join(", "));

import { orbTable, RACK } from "./table_path";
import * as THREE from "three";
{ const o = new THREE.Object3D(), bad: string[] = []; let w = 9, c0 = 9, c0t = 0; for (let t = 14.61; t < 15.95; t += 1 / 60) { const p = orbTable(t), c = camTable(t).slice(0, 3) as V3; for (let i = 1; i < 16; i++) { RACK.at(i, M.story(t), o); const q = o.position.toArray() as V3, d = dist3(p, q), h = Math.hypot(q[0] - M.POCKET[0], q[2] - M.POCKET[2]), dc = dist3(c, q); w = Math.min(w, d); if (dc < c0) { c0 = dc; c0t = t; } if (d < 0.97) bad.push(`ball ${i} in the Orb at ${t.toFixed(2)}: ${d.toFixed(2)}`); if (h < 1 && q[1] < 1) bad.push(`ball ${i} over the hole at ${t.toFixed(2)}`); } if (t < M.T.lip && p[1] < 0.49) bad.push(`Orb under the cloth ${t.toFixed(2)}`); } console.log("break: nearest ball to the Orb", w.toFixed(2), ", to the lens", c0.toFixed(2), "at", c0t.toFixed(2), bad.join(" | ")); }
