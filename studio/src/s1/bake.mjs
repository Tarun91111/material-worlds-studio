// The jar of 1_jar: the Orb lands, 14 apps pour in, a tilt, a shake, a rest. usage (from studio/): node src/s1/bake.mjs [first seed] [how many]   seed 24 is the film; writes src/s1/jar.json
import { readFileSync, writeFileSync } from "node:fs";
import { simulate, vessel, save, report, seeded, qmul, qrot, v3 } from "../../scripts/lib/physics.mjs";
import { jarPose, orbLanding, JAR_Y, EYE } from "./moves.ts";
const { sub, dot, len, cross } = v3, T0 = 23.59, T1 = 33.6;
const arc = (cx, cy, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const q = a + ((b - a) * i) / n; return [cx + Math.cos(q) * r, cy + Math.sin(q) * r]; });
const prof = [[0, 0.17], ...arc(1.1, 0.59, 0.42, -Math.PI / 2, 0, 7), ...arc(1.11, 2.9, 0.41, 0, Math.PI * 0.3, 5), [1.23, 3.48], [1.23, 4.0]];
const jar = vessel(prof, { e: 0.3, mu: 0.3, pose: (t) => { const { p, a } = jarPose(t); return { p, q: [0, 0, Math.sin(a / 2), Math.cos(a / 2)] }; } });
const inv = (q) => [-q[0], -q[1], -q[2], q[3]];
/** turn that points +z at `to` with the head up */
export const face = (p, to, roll = 0) => { const z = sub(to, p).map((x) => x / len(sub(to, p))), x0 = cross([0, 1, 0], z), x = x0.map((v) => v / len(x0)), y = cross(z, x), m = [x, y, z], t = m[0][0] + m[1][1] + m[2][2]; // columns x, y, z
  const w = Math.sqrt(Math.max(0, 1 + t)) / 2, q = [(y[2] - z[1]) / (4 * w), (z[0] - x[2]) / (4 * w), (x[1] - y[0]) / (4 * w), w]; return qmul(q, [0, 0, Math.sin(roll / 2), Math.cos(roll / 2)]); };
const wake = (t) => (t < 28.45 ? 1 : t < 30.5 ? 0.12 : Math.min(1, (t - 30.5) / 0.5)), climb = (t) => (t < 27.3 ? 0 : t < 28.45 ? Math.min(1, (t - 27.3) / 0.5) : t < 30.35 ? 0.25 : t < 31.9 ? 1 : Math.max(0, 1 - (t - 31.9) / 0.5));
const run = (seed) => {
  const r = seeded(seed), start = orbLanding(T0), balls = [{ p: start.p, v: start.v, q: face(start.p, EYE), e: 0.26, m: 1 }];
  for (let i = 0; i < 14; i++) { const a = i * 2.094 + 0.4 + r() * 0.25, R = 1.9 + r() * 0.5; balls.push({ p: [Math.cos(a) * R, 9.3 + r() * 0.15, Math.sin(a) * R * 0.7], v: [0, -5.6, 0], w: [r() * 5 - 2.5, r() * 4 - 2, r() * 5 - 2.5], born: 26.42 + i * 0.07, lane: [Math.cos(a) * 0.6, Math.sin(a) * 0.6], e: 0.36, mu: 0.2 }); }
  const sim = simulate({ balls, colliders: [jar], t0: T0, t1: T1, e: 0.3, force: (i, b, t) => {
    if (i > 0) { if (b.p[1] < 4.7) return; const u = Math.max(0.12, (b.p[1] - 4.6) / 5.6); return { a: [((b.lane[0] - b.p[0]) / u - b.v[0]) * 9, (-5.8 - b.v[1]) * 6 + 18, ((b.lane[1] - b.p[2]) / u - b.v[2]) * 9] }; }
    const k = climb(t), c = jarPose(t), up = [0.25 + c.p[0], 2.55 + JAR_Y, 0.98], a = [0, 0, 0]; if (k) { const d = sub(up, b.p); for (let q = 0; q < 3; q++) a[q] = Math.max(-42, Math.min(42, d[q] * 70 - b.v[q] * 6)) * k; }
    const kp = wake(t), want = face(b.p, EYE); let e = qmul(want, inv(b.q)); if (e[3] < 0) e = e.map((x) => -x); return { a, alpha: [0, 1, 2].map((q) => (e[q] * 2 * 160 - b.w[q] * 18) * kp) };
  } });
  return sim;
};
const at = (s, i, t) => { const f = s.frames[Math.round((t - T0) * s.fps)]; return { p: [...f.slice(i * 7, i * 7 + 3)], q: [...f.slice(i * 7 + 3, i * 7 + 7)] }; };
const score = (s) => { let k = 0; for (const t of [28.4, 32.6, 33.07]) { const o = at(s, 0, t).p, d = sub(EYE, o), L = len(d), u = d.map((x) => x / L); let hid = 0; for (let i = 1; i < 15; i++) { const v = sub(at(s, i, t).p, o), a = dot(v, u); if (a > 0) hid += Math.max(0, 1 - Math.sqrt(Math.max(0, dot(v, v) - a * a))); } k += 2 - 4 * hid + Math.min(1.2, (o[1] - 1.1) * 1.2); } for (let i = 0; i < 15; i++) if (s.frames.some((f, n) => n / s.fps + T0 > 28.6 && f[i * 7 + 1] > 4.35)) k -= 20; for (let i = 1; i < 15; i++) k += Math.min(1.5, len(sub(at(s, i, 32.6).p, at(s, i, 28.45).p))) * 0.35; return k; };
let best = null, bs = -1e9; const from = Number(process.argv[2] ?? 24), n = Number(process.argv[3] ?? 1);
for (let q = from; q < from + n; q++) { const s = run(q), k = score(s); if (k > bs) { bs = k; best = s; best.seed = q; } }
console.log("seed", best.seed, "score", bs.toFixed(2), report(best), "Orb", [28.4, 32.6, 33.07].map((t) => at(best, 0, t).p.map((x) => x.toFixed(2)).join(",")).join(" | "));
// a ball looks the same however it is turned, so each one's picture may be set once, freely: pick the turn that is readable at both rests
const r = seeded(5), rq = () => { const u = r(), a = r() * 6.283, b = r() * 6.283; return [Math.sqrt(1 - u) * Math.sin(a), Math.sqrt(1 - u) * Math.cos(a), Math.sqrt(u) * Math.sin(b), Math.sqrt(u) * Math.cos(b)]; };
for (let i = 1; i < 15; i++) {
  const w = [28.45, 32.7].map((t) => { const { p, q } = at(best, i, t); return { q, want: face(p, EYE) }; }); let bc = null, b = -9;
  const val = (c) => Math.min(...(i === 2 ? w.slice(1) : w).map(({ q, want }) => { const o = qmul(q, c), z = qrot(o, [0, 0, 1]), y = qrot(o, [0, 1, 0]), Z = qrot(want, [0, 0, 1]), Y = qrot(want, [0, 1, 0]), f = Math.abs(dot(z, Z)); return f + 0.45 * dot(y, Y); }));
  for (let k = 0; k < 5000; k++) { const c = rq(), v = val(c); if (v > b) { b = v; bc = c; } }
  for (const f of best.frames) { const q = qmul([...f.slice(i * 7 + 3, i * 7 + 7)], bc); for (let k = 0; k < 4; k++) f[i * 7 + 3 + k] = q[k]; }
}
save("src/s1/jar.json", best);
console.log("front balls at 33.07 (i, x y z):", Array.from({ length: 15 }, (_, i) => [i, ...at(best, i, 33.07).p.map((x) => +x.toFixed(2))]).sort((a, b) => b[3] - a[3]).slice(0, 8).map((x) => x.join(" ")).join(" | "));
