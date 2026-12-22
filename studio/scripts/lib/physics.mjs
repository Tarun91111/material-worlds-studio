// Small ball physics for baking: gravity, bounces, friction with real spin, containers that move. Same input, same output.
// See src/film/README.md. Everything is in seconds and scene units; a marble has r 0.5.
import fs from "node:fs";
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(a[0], a[1], a[2]);
export const v3 = { dot, sub, add, cross, len };
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qrot = (q, v) => { const u = [q[0], q[1], q[2]], t = cross(u, v).map((x) => 2 * x); return add(add(v, t, q[3]), cross(u, t)); };
export const qaxis = (ax, an) => { const L = len(ax) || 1, s = Math.sin(an / 2); return [(ax[0] / L) * s, (ax[1] / L) * s, (ax[2] / L) * s, Math.cos(an / 2)]; };
const qinv = (q) => [-q[0], -q[1], -q[2], q[3]];
export const seeded = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ── colliders: { near(p, r) -> [[distance, normal]...] in the collider's own space, pose?(t) -> { p, q }, e?, mu? } ── */
/** everything on the side the normal points to is free */
export const plane = (point, normal, o = {}) => { const L = len(normal), n = normal.map((x) => x / L); return { near: (p) => [[dot(sub(p, point), n), n]], ...o }; };
/** solid box; h = half sizes */
export const box = (c, h, o = {}) => ({ near: (p) => { const d = sub(p, c), q = d.map((x, i) => Math.max(-h[i], Math.min(h[i], x))), v = sub(d, q), L = len(v); if (L > 1e-9) return [[L, v.map((x) => x / L)]]; let b = 0, m = 1e9; for (let i = 0; i < 3; i++) if (h[i] - Math.abs(d[i]) < m) { m = h[i] - Math.abs(d[i]); b = i; } const n = [0, 0, 0]; n[b] = Math.sign(d[b]) || 1; return [[-m, n]]; }, ...o });
/** solid upright cylinder or a bumper: axis y through c, radius R, from y0 to y1 */
export const post = (c, R, y0, y1, o = {}) => ({ near: (p) => { const x = p[0] - c[0], z = p[2] - c[2], h = Math.hypot(x, z) || 1e-9, y = Math.max(y0, Math.min(y1, p[1])); if (y !== p[1] && h < R) return [[Math.abs(p[1] - y), [0, Math.sign(p[1] - y), 0]]]; const dx = h - R, dy = p[1] - y, L = Math.hypot(dx, dy); return [[dx > 0 ? L : dx, dx > 0 ? [((x / h) * dx) / L, dy / L, ((z / h) * dx) / L] : [x / h, 0, z / h]]]; }, ...o });
/** hollow vessel round the y axis (jar, bowl): `prof` = inner outline as [radius, y] points from the middle of the floor, up the wall, to the mouth */
export const vessel = (prof, o = {}) => ({ near: (p, r) => {
  const h = Math.hypot(p[0], p[2]), ux = h > 1e-6 ? p[0] / h : 1, uz = h > 1e-6 ? p[2] / h : 0, out = [], top = prof[prof.length - 1][1]; if (p[1] > top + r) return out;
  for (let i = 0; i + 1 < prof.length; i++) {
    const [ax, ay] = prof[i], [bx, by] = prof[i + 1], ex = bx - ax, ey = by - ay, k = Math.max(0, Math.min(1, ((h - ax) * ex + (p[1] - ay) * ey) / (ex * ex + ey * ey))), dx = h - ax - ex * k, dy = p[1] - ay - ey * k, E = Math.hypot(ex, ey);
    const ix = -ey / E, iy = ex / E; let d = Math.hypot(dx, dy); if (d > r + 0.1) continue; // (ix, iy) points inside
    const side = dx * ix + dy * iy; let nx, ny; if (side < 0) { nx = ix; ny = iy; d = side; } else if (d < 1e-7) { nx = ix; ny = iy; } else { nx = dx / d; ny = dy / d; }
    const n = [nx * ux, ny, nx * uz], same = out.find((c) => dot(c[1], n) > 0.97); if (!same) out.push([d, n]); else if (d < same[0]) { same[0] = d; same[1] = n; }
  } return out; }, ...o });

/**
 * balls: [{ p, v?, w?, q?, r?, m?, born?, e?, mu? }]; colliders; t0..t1.
 * gravity: [x,y,z] or (t) => [x,y,z]. force(i, ball, t) -> { a?, alpha? }: extra acceleration and spin acceleration (a character that moves itself).
 * onHit(t, i, j, speed): called for every knock faster than 1 (j = -1: a collider), for the sound part.
 * e = bounce 0..1, mu = friction, roll = how fast slow rolling dies, air = drag per second.
 * Returns { t0, fps, n, frames: Float64Array[pos3 + quat4 per ball] } for save().
 */
export const simulate = ({ balls, colliders = [], t0 = 0, t1, gravity = [0, -18, 0], e = 0.35, mu = 0.35, roll = 1.2, air = 0.05, force, onHit, fps = 120, sub: S = 8, iters = 14 }) => {
  const B = balls.map((b) => ({ r: 0.5, m: 1, born: -1e9, v: [0, 0, 0], w: [0, 0, 0], q: [0, 0, 0, 1], e, mu, ...b })), dt = 1 / (fps * S), n = B.length, F = Math.round((t1 - t0) * fps), frames = [];
  const poseAt = (c, t) => (c.pose ? c.pose(t) : null);
  for (let f = 0; f <= F; f++) {
    frames.push(Float64Array.from(B.flatMap((b) => [...b.p, ...b.q])));
    for (let s = 0; s < S; s++) {
      const t = t0 + f / fps + s * dt, G = typeof gravity === "function" ? gravity(t) : gravity, C = [];
      for (let i = 0; i < n; i++) { const b = B[i]; if (t < b.born) continue; b.v = add(b.v, G, dt); const x = force?.(i, b, t); if (x?.a) b.v = add(b.v, x.a, dt); if (x?.alpha) b.w = add(b.w, x.alpha, dt); b.v = b.v.map((k) => k * (1 - air * dt)); }
      for (let i = 0; i < n; i++) { const a = B[i]; if (t < a.born) continue;
        for (let j = i + 1; j < n; j++) { const b = B[j]; if (t < b.born) continue; const d = sub(a.p, b.p), L = len(d) || 1e-9, g = L - a.r - b.r; if (g < 0.004) C.push({ a, b, n: d.map((x) => x / L), g, e: Math.max(a.e, b.e), mu: Math.sqrt(a.mu * b.mu) }); }
        for (const c of colliders) { const P = poseAt(c, t), p = P ? qrot(qinv(P.q), sub(a.p, P.p)) : a.p; for (const [D, N] of c.near(p, a.r)) { const g = D - a.r; if (g > 0.004) continue; const nn = P ? qrot(P.q, N) : N; let sv = [0, 0, 0]; if (P) { const l = add(p, N, -D), Q = poseAt(c, t + 1e-3); sv = sub(add(Q.p, qrot(Q.q, l)), add(P.p, qrot(P.q, l))).map((x) => x / 1e-3); } if (c.vel) sv = add(sv, c.vel(a.p, t)); C.push({ a, n: nn, g, sv, e: c.e ?? a.e, mu: c.mu ?? a.mu, kick: c.kick }); } } }
      const rel = (c) => { let u = add(c.a.v, cross(c.a.w, c.n), -c.a.r); if (c.b) u = sub(u, add(c.b.v, cross(c.b.w, c.n), c.b.r)); else u = sub(u, c.sv); return u; };
      for (const c of C) { const vn = dot(rel(c), c.n); c.goal = vn < -0.6 ? -vn * c.e + (c.kick && vn < -1 ? c.kick : 0) : 0; c.jn = 0; c.jt = [0, 0, 0]; if (onHit && vn < -1) onHit(t, B.indexOf(c.a), c.b ? B.indexOf(c.b) : -1, -vn); }
      for (let it = 0; it < iters; it++) for (const c of C) {
        const ia = 1 / c.a.m, ib = c.b ? 1 / c.b.m : 0; let u = rel(c); const vn = dot(u, c.n), near = c.g > 0 ? c.g / dt : 0;
        const j0 = c.jn; c.jn = Math.max(0, j0 + (c.goal - vn - (c.goal ? 0 : near)) / (ia + ib)); let J = c.n.map((x) => x * (c.jn - j0)); c.a.v = add(c.a.v, J, ia); if (c.b) c.b.v = add(c.b.v, J, -ib);
        u = rel(c); const ut = add(u, c.n, -dot(u, c.n)), kt = 3.5 * (ia + ib), o = c.jt; let jt = add(o, ut, -1 / kt); const L = len(jt), M = c.mu * c.jn; if (L > M) jt = jt.map((x) => (x * M) / (L || 1)); const dj = sub(jt, o); c.jt = jt;
        c.a.v = add(c.a.v, dj, ia); c.a.w = add(c.a.w, cross(c.n, dj), (-c.a.r * 2.5 * ia) / c.a.r ** 2); if (c.b) { c.b.v = add(c.b.v, dj, -ib); c.b.w = add(c.b.w, cross(c.n, dj), (-c.b.r * 2.5 * ib) / c.b.r ** 2); }
      }
      const touch = new Set(); for (const c of C) { touch.add(c.a); if (c.b) touch.add(c.b); }
      for (const b of B) { if (t < b.born) continue; if (touch.has(b)) { b.w = b.w.map((x) => x * (1 - roll * dt)); if (len(b.v) < 0.25) { b.v = b.v.map((x) => x * (1 - 2 * roll * dt)); b.w = b.w.map((x) => x * (1 - 3 * roll * dt)); } } b.p = add(b.p, b.v, dt); const W = len(b.w); if (W > 1e-6) { b.q = qmul(qaxis(b.w, W * dt), b.q); const L = Math.hypot(...b.q); b.q = b.q.map((x) => x / L); } }
      // push what still overlaps apart, gently
      for (const c of C) { const g = c.b ? len(sub(c.a.p, c.b.p)) - c.a.r - c.b.r : c.g + dot(sub(c.a.v, c.sv), c.n) * dt; if (g < -0.002) { const k = (-g - 0.002) * 0.25; if (c.b) { const s = c.a.m + c.b.m; c.a.p = add(c.a.p, c.n, (k * c.b.m) / s); c.b.p = add(c.b.p, c.n, (-k * c.a.m) / s); } else c.a.p = add(c.a.p, c.n, k); } }
    }
  }
  return { t0, fps, n, r: B.map((b) => b.r), born: B.map((b) => b.born), frames };
};
/** worst overlap and fastest ball in the last 0.2 s: look at this after every bake */
export const report = (s) => { let w = 0, wt = 0; s.frames.forEach((f, k) => { const t = s.t0 + k / s.fps; for (let i = 0; i < s.n; i++) for (let j = i + 1; j < s.n; j++) { if (t < s.born[i] || t < s.born[j]) continue; const o = s.r[i] + s.r[j] - Math.hypot(f[i * 7] - f[j * 7], f[i * 7 + 1] - f[j * 7 + 1], f[i * 7 + 2] - f[j * 7 + 2]); if (o > w) { w = o; wt = t; } } }); const a = s.frames[s.frames.length - 1], b = s.frames[s.frames.length - 25]; let v = 0; for (let i = 0; i < s.n; i++) v = Math.max(v, Math.hypot(a[i * 7] - b[i * 7], a[i * 7 + 1] - b[i * 7 + 1], a[i * 7 + 2] - b[i * 7 + 2]) * (s.fps / 24)); return { overlap: +w.toFixed(3), at: +wt.toFixed(2), endSpeed: +v.toFixed(3) }; };
/** turns are kept as they are; pos is stored to 1/1000 unit steps or finer. Import the .json and read it with film/bake.ts */
export const save = (file, s) => { let m = 1; for (const f of s.frames) for (let i = 0; i < f.length; i++) if (i % 7 < 3) m = Math.max(m, Math.abs(f[i])); const d = new Int16Array(s.frames.length * s.n * 7); s.frames.forEach((f, k) => f.forEach((x, i) => { d[k * s.n * 7 + i] = Math.round((i % 7 < 3 ? x / m : x) * 32767); })); fs.writeFileSync(file, JSON.stringify({ n: s.n, fps: s.fps, t0: s.t0, scale: m, data: Buffer.from(d.buffer).toString("base64") })); return file; };
