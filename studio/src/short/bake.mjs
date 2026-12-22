// The crowd round the phone for the upright short: s9/bake.mjs with other places. usage (from studio/): npx esbuild src/short/bake.mjs --bundle --platform=node --format=esm --external:three --external:remotion --outfile=out/bake_short.mjs && node out/bake_short.mjs <first seed> <how many>
import fs from "node:fs"; import { simulate, plane, box, post, save, report, seeded, qmul, qrot, v3 } from "../../scripts/lib/physics.mjs";
import { HOME, slot } from "./crowd.ts"; import { SEVEN } from "../s9/crowd.ts"; import { LAND, EYE } from "./crowd.ts";
const { sub, dot, len, cross } = v3, T0 = 85.0, T1 = 90.6, inv = (q) => [-q[0], -q[1], -q[2], q[3]], sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
const face = (p, to) => { const d = sub(to, p), z = d.map((x) => x / len(d)), x0 = cross([0, 1, 0], z), x = x0.map((v) => v / len(x0)), y = cross(z, x), w = Math.sqrt(Math.max(1e-6, 1 + x[0] + y[1] + z[2])) / 2; return [(y[2] - z[1]) / (4 * w), (z[0] - x[2]) / (4 * w), (x[1] - y[0]) / (4 * w), w]; };
/** when marble j of the seven leaves and is home */
const go = (j) => [86.9 + 0.035 * j, 87.48 + 0.072 * j];
const run = (seed) => {
  const r = seeded(seed), hits = [], from = [], balls = HOME.map(([x, z], i) => { const s = Math.sign(x), a = 0.62 + 0.45 * r(); return { p: [i > 3 && i < 7 ? 1.0 + (i - 4) * 1.05 : x + s * (2.5 + r() * 2), 0.5, 13.2 + (z + 2) * 0.8 + r() * 1.5], v: [-s * 3, 0, -13], w: [-26, 0, s * 6], e: 0.35, mu: 0.4, t: a }; });
  for (let k = 0; k < 400; k++) for (let i = 0; i < 23; i++) for (let j = i + 1; j < 23; j++) { const d = sub(balls[j].p, balls[i].p), L = len(d) || 1e-6; if (L < 1.03) for (const c of [0, 2]) { balls[i].p[c] -= (d[c] / L) * (1.03 - L) * 0.5; balls[j].p[c] += (d[c] / L) * (1.03 - L) * 0.5; } }
  const s = simulate({ balls, t0: T0, t1: T1, e: 0.35, roll: 1.6, colliders: [plane([0, 0, 0], [0, 1, 0]), box([0, 3, -0.1], [1.72, 3, 0.36]), post([LAND[0], 0, LAND[2]], 0.52, 0, 3)], onHit: (t, i, j, v) => { if (j !== -1) hits.push([+t.toFixed(3), i, j, +v.toFixed(2)]); },
    force: (i, b, t) => {
      if (i < 7 && t > go(i)[0]) { from[i] ??= [b.p[0], b.p[2]]; const [a, e] = go(i), k = (q) => sm((q - a) / (e - a)), g = slot(i), P = (q) => [from[i][0] + (g[0] - from[i][0]) * k(q), from[i][1] + (g[2] - from[i][1]) * k(q)], p = P(t), h = 2e-3, n = P(t + h), v = [(n[0] - p[0]) / h, (n[1] - p[1]) / h]; return { a: [(p[0] - b.p[0]) * 500 + (v[0] - b.v[0]) * 45, 0, (p[1] - b.p[2]) * 500 + (v[1] - b.v[2]) * 45] }; }
      const [x, z] = HOME[i], stop = sm((t - 85.55) / 0.3); if (t < 86.7) return { a: [(x - b.p[0]) * 15 - b.v[0] * (2 + 4 * stop), 0, (z - b.p[2]) * 15 - b.v[2] * (2 + 4 * stop)] };
      return { a: i < 7 ? [-b.v[0] * 2.5, 0, -b.v[2] * 2.5] : [(x - b.p[0]) * 7 - b.v[0] * 3.2, 0, (Math.min(z, 0.7) - b.p[2]) * 9 - b.v[2] * 3.2] };
    } });
  s.hits = hits; return s;
};
const at = (s, i, t) => { const f = s.frames[Math.round((t - T0) * s.fps)]; return { p: [...f.slice(i * 7, i * 7 + 3)], q: [...f.slice(i * 7 + 3, i * 7 + 7)] }; };
let best = null, bs = -1e9; const a = Number(process.argv[2] ?? 1), n = Number(process.argv[3] ?? 1);
for (let q = a; q < a + n; q++) { const s = run(q); let k = 0; for (let i = 0; i < 7; i++) k -= 6 * len(sub(at(s, i, 88.05).p, slot(i))); for (let i = 7; i < 23; i++) { const e = at(s, i, 88.5).p; k -= Math.max(0, e[2] - 1.3) * 12 + (Math.abs(e[0]) < 2.2 ? 2 : 0); } for (let t = 86.1; t < 87; t += 0.05) for (let i = 0; i < 23; i++) { const e = at(s, i, t).p; if (e[2] > 2.9 && e[0] > 0.4 && e[0] < 2.6) k -= 1; } k -= s.hits.filter((h) => h[0] > 86.9).reduce((c, h) => c + h[3], 0) * 0.02; if (k > bs) { bs = k; best = s; best.seed = q; } }
console.log("seed", best.seed, "score", bs.toFixed(2), report(best), "miss", Array.from({ length: 7 }, (_, i) => len(sub(at(best, i, 88.05).p, slot(i))).toFixed(3)).join(" "));
if (process.argv[4] === "score") process.exit(0);
// every ball's picture may be set once: the seven read exactly in the line, the others where they rest
for (let i = 0; i < 23; i++) { const t = i < 7 ? 88.3 : 87.6, { p, q } = at(best, i, t), e = EYE, tip = i < 7 ? [0, 0, 0, 1] : [0, 0, Math.sin(((i * 37) % 11 - 5) * 0.05), 1], want = qmul(face(p, e), tip.map((v) => v / Math.hypot(...tip))), c = qmul(inv(q), want); for (const f of best.frames) { const o = qmul([...f.slice(i * 7 + 3, i * 7 + 7)], c); for (let k = 0; k < 4; k++) f[i * 7 + 3 + k] = o[k]; } }
save("src/short/crowd.json", best); fs.writeFileSync("src/short/crowd_hits.json", JSON.stringify(best.hits)); console.log(best.hits.length, "knocks"); void SEVEN; void qrot;
