// Physics of part 2: the pour (53 marbles off the trapdoor, some through the skylight onto the pinball table) and the break.
// usage (from studio/): npx esbuild src/s2/bake.mjs --bundle --platform=node --format=cjs --outfile=out/bake2.cjs && node out/bake2.cjs [pour|break] [seed] [n]
import { simulate, plane, box, post, save, report, seeded, v3 } from "../../scripts/lib/physics.mjs";
import { writeFileSync } from "node:fs";
import * as M from "./moves.ts";
import { TILES, birth } from "./pour.ts";
import { toWorld, TBL, SLOPE, PY, SLAB, SKY, tilt, HINGE, orbFall, BUMPERS, T, SHOT, story, POCKET } from "./moves.ts";
const { sub, len, dot } = v3, what = process.argv[2] ?? "both";
const ball = (at, r, o = {}) => ({ near: (p) => [[len(p) - r, len(p) > 1e-6 ? p.map((x) => x / len(p)) : [0, 1, 0]]], pose: (t) => ({ p: at(t), q: [0, 0, 0, 1] }), ...o });
if (what !== "break") {
  const t0 = 8.9, t1 = 12.2, qx = (a) => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)];
  const door = box([0, 0.0, -3.75 - HINGE], [6.9, 0.29, 4.6], { pose: (t) => ({ p: [0, 0, HINGE], q: qx(tilt(t)) }), e: 0.15, mu: 0.2 });
  const hx = SKY.w / 2, hz = SKY.d / 2;
  const sheet = { e: 0.35, near: (p) => { const dx = Math.abs(p[0] - SKY.x) - hx, dz = Math.abs(p[2] - SKY.z) - hz; if (p[1] < PY - SLAB - 0.5) return []; if (dx < 0 && dz < 0) { const y = Math.max(PY - SLAB, Math.min(PY, p[1])), dy = p[1] - y, x = dx > dz; const d = x ? -dx : -dz, L = Math.hypot(d, dy); return [[L, x ? [(-Math.sign(p[0] - SKY.x) * d) / L, dy / L, 0] : [0, dy / L, (-Math.sign(p[2] - SKY.z) * d) / L]]]; } return [[p[1] - PY, [0, 1, 0]]]; } };
  const P0 = [TBL.elements[12], TBL.elements[13], TBL.elements[14]], tp = { p: P0, q: qx(SLOPE) }, on = (c) => ({ ...c, pose: () => tp });
  const low = (c) => ({ ...c, near: (p, r) => (p[1] > 2.5 ? [] : c.near(p, r)) }); // walls end where the glass would be; outside stays outside
  const parts = [on(plane([0, 0, 0], [0, 1, 0], { e: 0.42 })), ...BUMPERS.map((b) => on(post(b, 1.2, 0, 1.2, { e: 0.7, kick: 3 }))), on(low(plane([-7, 0, 0], [1, 0, 0]))), on(low(plane([7, 0, 0], [-1, 0, 0]))), on(low(plane([0, 0, 8.6], [0, 0, -1]))), on(low(plane([0, 0, -10.6], [0, 0, 1])))];
  const { camFall } = await import("./cams.ts");
  const eye = ball((t) => camFall(t).slice(0, 3), 0.75, { e: 0.2, mu: 0 }), hero = ball(orbFall, 0.53, { e: 0.35 });
  const balls = TILES.map((q) => ({ ...birth(q), born: q.t1, e: 0.4, mu: 0.25 }));
  // marbles below the skylight stay only if they never get between the lens and the Orb; the others leave as soon as the camera looks away
  const inView = (p, t) => { const c = camFall(t), z = sub([c[3], c[4], c[5]], c.slice(0, 3)), d = sub(p, c.slice(0, 3)); return dot(z, d) / len(z) / len(d) > 0.6; };
  const run = (keep) => { const gone = new Set(); return simulate({ balls: balls.map((b) => ({ ...b })), colliders: [door, sheet, ...parts, eye, hero], t0, t1, gravity: (t) => [0, t < 9.85 ? -13 : -20, 0], fps: 60, sub: 14, iters: 10, force: (i, b, t) => { if (keep && !keep.has(i) && !gone.has(i) && t > 10 && !inView(b.p, t)) gone.add(i); if (gone.has(i)) { b.p = [i * 1.2 - 31, -30, 0]; b.v = [0, 0, 0]; b.w = [0, 0, 0]; return; } if (keep && !keep.has(i) && b.p[1] < PY + 3.2 && b.p[1] > PY - 1) { const v = -Math.max(0, b.p[1] - PY - 0.75) * 5; if (b.v[1] < v) return { a: [0, Math.min(90, (v - b.v[1]) * 30 + 20), 0] }; } } }); };
  const nuisance = (s, i) => { let k = 0, below = 0; s.frames.forEach((f, n) => { const t = t0 + n / s.fps, p = [...f.slice(i * 7, i * 7 + 3)]; if (p[1] > PY - 1 || p[1] < -25 || t > 12) return; below = 1; const c = camFall(t).slice(0, 3), d = sub(p, c), L = len(d), o = sub(orbFall(t), c), M = len(o), a = Math.acos(Math.min(1, dot(d, o) / L / M)), ra = 0.5 / L, rb = 0.5 / M; if (a < (ra + rb) * 1.15) k += L < M ? 6 : 0.7; if (L < 2.6 && a < 1) k += 3; if (L < M + 0.6 && a < 0.5) k += 2; if (len(sub(p, orbFall(t))) < 1.15) k += 3; }); return below ? k : -1; };
  let s = run(null), keep = null, bk = -1e9; const good = TILES.map((_, i) => [i, nuisance(s, i)]).filter(([, k]) => k >= 0 && k < 30).map(([i]) => i), rnd = seeded(11);
  for (let n = 0; n < 26; n++) { const set = new Set(good.map((i) => [rnd(), i]).sort((a, b) => a[0] - b[0]).slice(0, 6).map((x) => x[1])), q = run(set), k = TILES.map((_, i) => nuisance(q, i)).filter((x) => x >= 0), v = k.length * 4 - k.reduce((a, b) => a + b, 0); if (v > bk) { bk = v; keep = set; console.log("try", n, "score", v.toFixed(1), "marbles on the table", k.length); } }
  s = run(keep); { let w = 0, m = ""; s.frames.forEach((f, n) => { for (let i = 0; i < s.n; i++) for (let j = i + 1; j < s.n; j++) { const t = t0 + n / s.fps; if (t < s.born[i] || t < s.born[j]) continue; const o = 1 - len(sub([...f.slice(i * 7, i * 7 + 3)], [...f.slice(j * 7, j * 7 + 3)])); if (o > w) { w = o; m = `${i} ${j} y ${f[i * 7 + 1].toFixed(1)} ${t.toFixed(2)}`; } } }); console.log("worst pair", m); }
  console.log("pour", report(s), "kept", [...keep].join(" ")); save("src/s2/pour.json", s);
}
if (what !== "pour") {
  const from = Number(process.argv[3] ?? 7), many = Number(process.argv[4] ?? 1); let best = null, bs = -1e9;
  for (let seed = from; seed < from + many; seed++) {
    const r = seeded(seed), balls = [{ p: SHOT.p, v: SHOT.v, m: 5, e: 0.1, mu: 0.12 }]; let hit = 0; const log = [];
    for (let k = 0; k < 5; k++) for (let j = 0; j <= k; j++) balls.push({ p: [(j - k / 2) * 1.006 + (r() - 0.5) * 0.002, 0.5, -k * 0.873], e: 0.93, mu: 0.12, up: 3 + r() * 9, side: [(r() - 0.5) * 3, (r() - 0.5) * 3] });
    const goal = [POCKET[0] - 0.42 * 1.4, 0.5, POCKET[2] + 0.9 * 1.4];
    const s = simulate({ balls, t0: 14, t1: 16.2, roll: 0.3, colliders: [plane([0, 0, 0], [0, 1, 0], { e: 0.3 }), plane([0, 0, POCKET[2] - 0.35], [0, 0, 1], { e: 0.7 }), plane([POCKET[0] + 0.35, 0, 0], [-1, 0, 0], { e: 0.7 }), ball(() => [-3.3, 1.35, 0.6], 1.0, { e: 0.4 })], fps: 240, sub: 8, iters: 16,
      onHit: (t, i, j, v) => log.push([+t.toFixed(4), i, j, +v.toFixed(2)]),
      force: (i, b, t) => {
        if (!hit) { if (i === 0) { const o = log.find((l) => l[1] === 0 && l[2] > 0); if (o) hit = o[0]; } return; }
        const s0 = t - hit; if (i > 0) { if (!b.pop && len(b.v) > 2) { b.pop = 1; const k = Math.min(1, len(b.v) / 9); return { a: [b.side[0] * k * 1920, (balls[i].p[2] > -3 ? 1 : 0.5) * b.up * k * 1920, b.side[1] * k * 1920] }; } return; }
        if (s0 < 0.15) return; const d = sub(goal, b.p), L = Math.hypot(d[0], d[2]), v = 21, k = Math.min(1, (s0 - 0.15) / 0.05) * 22; return { a: [((d[0] / L) * v - b.v[0]) * k, b.p[1] > 0.6 ? -25 : 0, ((d[2] / L) * v - b.v[2]) * k] };
      } });
    const at = (i, t) => { const f = s.frames[Math.min(s.frames.length - 1, Math.round((t - 14) * 240))]; return [f[i * 7], f[i * 7 + 1], f[i * 7 + 2]]; };
    let up = 0; for (let i = 1; i < 16; i++) up += Math.min(1.2, at(i, hit + 0.17)[1] - 0.5); const e = report(s).overlap, near = len(sub(at(0, story(15.6)), goal)), sc = up * 0.6 - e * 60 - Math.max(0, near - 1.5);
    if (sc > bs) { bs = sc; best = { s, hit, log, seed, at }; }
  }
  const { s, hit, log, seed, at } = best; let v = 14.4; while (story(v) < hit) v += 0.0005;
  console.log("break seed", seed, bs.toFixed(2), report(s), "hit at table time", hit, "= video", v.toFixed(3)); for (const t of [14.6, 14.8, 15.1, 15.3, 15.5, 15.62, 15.7]) console.log(t, story(t).toFixed(3), at(0, story(t)).map((x) => x.toFixed(2)).join(" "));
  save("src/s2/break.json", s); writeFileSync("src/s2/break_hits.json", JSON.stringify(log));
}
if (what !== "pour") {
  // a ball looks the same however it is turned: pick the turn that is readable in the slow motion and still fine in the rack
  const { readFileSync } = await import("node:fs"), { qmul, qrot } = await import("../../scripts/lib/physics.mjs"), D = JSON.parse(readFileSync("src/s2/break.json")), d = new Int16Array(new Uint8Array(Buffer.from(D.data, "base64")).buffer), r = seeded(3);
  const face = (p, to) => { const z0 = sub(to, p), z = z0.map((x) => x / len(z0)), x0 = v3.cross([0, 1, 0], z), x = x0.map((v) => v / len(x0)); return { z, y: v3.cross(z, x) }; };
  const rq = () => { const u = r(), a = r() * 6.283, b = r() * 6.283; return [Math.sqrt(1 - u) * Math.sin(a), Math.sqrt(1 - u) * Math.cos(a), Math.sqrt(u) * Math.sin(b), Math.sqrt(u) * Math.cos(b)]; }, out = [];
  for (let i = 1; i < 16; i++) {
    const w = [[14.45, [-0.3, 1.3, 6]], [14.88, [-2.2, 1.5, 2.3]], [15.1, [-2.5, 1.55, 1.7]]].map(([t, eye]) => { const k = Math.round((story(t) - 14) * D.fps) * D.n * 7 + i * 7, p = [0, 1, 2].map((q) => (d[k + q] * D.scale) / 32767); return { q: [3, 4, 5, 6].map((q) => d[k + q] / 32767), ...face(p, eye) }; }); let bc = [0, 0, 0, 1], b = -9;
    for (let n = 0; n < 6000; n++) { const c = rq(), v = Math.min(...w.map(({ q, z, y }, j) => { const o = qmul(q, c), Z = qrot(o, [0, 0, 1]), Y = qrot(o, [0, 1, 0]); return Math.abs(dot(z, Z)) + 0.45 * dot(y, Y) + (j ? 0 : 0.8); })); if (v > b) { b = v; bc = c; } }
    out.push(bc.map((x) => +x.toFixed(4)));
  }
  writeFileSync("src/s2/rack_turns.json", JSON.stringify(out));
}
