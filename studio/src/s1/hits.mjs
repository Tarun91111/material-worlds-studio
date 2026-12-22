// Writes ../out/review/1_hits.json for the sound part: replays the film's own physics (bake.mjs, seed 24) with a microphone. Run (from studio/): node src/s1/hits.mjs. Changes no picture file.
import { readFileSync, writeFileSync } from "node:fs";
import { simulate, vessel, save, report, seeded, qmul, qrot, v3 } from "../../scripts/lib/physics.mjs";
import { jarPose, orbLanding, JAR_Y, EYE } from "./moves.ts";
import { FLAT, GRID, landRound, ORB_HIT, PRESSES, SINGLES, SLAP, STRAIGHT, TURN_FOR, TURNS, TWITCH } from "./hook_times.ts";
const { sub, dot, len, cross } = v3, T0 = 23.59, T1 = 33.6;
const arc = (cx, cy, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const q = a + ((b - a) * i) / n; return [cx + Math.cos(q) * r, cy + Math.sin(q) * r]; });
const prof = [[0, 0.17], ...arc(1.1, 0.59, 0.42, -Math.PI / 2, 0, 7), ...arc(1.11, 2.9, 0.41, 0, Math.PI * 0.3, 5), [1.23, 3.48], [1.23, 4.0]];
const jar = vessel(prof, { e: 0.3, mu: 0.3, pose: (t) => { const { p, a } = jarPose(t); return { p, q: [0, 0, Math.sin(a / 2), Math.cos(a / 2)] }; } });
const inv = (q) => [-q[0], -q[1], -q[2], q[3]];
/** turn that points +z at `to` with the head up */
export const face = (p, to, roll = 0) => { const z = sub(to, p).map((x) => x / len(sub(to, p))), x0 = cross([0, 1, 0], z), x = x0.map((v) => v / len(x0)), y = cross(z, x), m = [x, y, z], t = m[0][0] + m[1][1] + m[2][2]; // columns x, y, z
  const w = Math.sqrt(Math.max(0, 1 + t)) / 2, q = [(y[2] - z[1]) / (4 * w), (z[0] - x[2]) / (4 * w), (x[1] - y[0]) / (4 * w), w]; return qmul(q, [0, 0, Math.sin(roll / 2), Math.cos(roll / 2)]); };
const wake = (t) => (t < 28.45 ? 1 : t < 30.5 ? 0.12 : Math.min(1, (t - 30.5) / 0.5)), climb = (t) => (t < 27.3 ? 0 : t < 28.45 ? Math.min(1, (t - 27.3) / 0.5) : t < 30.35 ? 0.25 : t < 31.9 ? 1 : Math.max(0, 1 - (t - 31.9) / 0.5));
const K = [];
const run = (seed) => {
  const r = seeded(seed), start = orbLanding(T0), balls = [{ p: start.p, v: start.v, q: face(start.p, EYE), e: 0.26, m: 1 }];
  for (let i = 0; i < 14; i++) { const a = i * 2.094 + 0.4 + r() * 0.25, R = 1.9 + r() * 0.5; balls.push({ p: [Math.cos(a) * R, 9.3 + r() * 0.15, Math.sin(a) * R * 0.7], v: [0, -5.6, 0], w: [r() * 5 - 2.5, r() * 4 - 2, r() * 5 - 2.5], born: 26.42 + i * 0.07, lane: [Math.cos(a) * 0.6, Math.sin(a) * 0.6], e: 0.36, mu: 0.2 }); }
  const sim = simulate({ balls, colliders: [jar], t0: T0, t1: T1, e: 0.3, onHit: (t, i, j, v) => K.push({ t, i, j, v }), force: (i, b, t) => {
    if (i > 0) { if (b.p[1] < 4.7) return; const u = Math.max(0.12, (b.p[1] - 4.6) / 5.6); return { a: [((b.lane[0] - b.p[0]) / u - b.v[0]) * 9, (-5.8 - b.v[1]) * 6 + 18, ((b.lane[1] - b.p[2]) / u - b.v[2]) * 9] }; }
    const k = climb(t), c = jarPose(t), up = [0.25 + c.p[0], 2.55 + JAR_Y, 0.98], a = [0, 0, 0]; if (k) { const d = sub(up, b.p); for (let q = 0; q < 3; q++) a[q] = Math.max(-42, Math.min(42, d[q] * 70 - b.v[q] * 6)) * k; }
    const kp = wake(t), want = face(b.p, EYE); let e = qmul(want, inv(b.q)); if (e[3] < 0) e = e.map((x) => -x); return { a, alpha: [0, 1, 2].map((q) => (e[q] * 2 * 160 - b.w[q] * 18) * kp) };
  } });
  return sim;
};

const sim = run(24), film = JSON.parse(readFileSync("src/s1/jar.json", "utf8")), raw = new Int16Array(new Uint8Array(Buffer.from(film.data, "base64")).buffer);
// is this the same run as in the film? (positions are stored first, before the pictures were turned)
let worst = 0; const st = raw.length / sim.frames.length; for (let f = 0; f < sim.frames.length; f += 60) for (let i = 0; i < 15; i++) { const o = f * st + i * 7, P = sim.frames[f].slice(i * 7, i * 7 + 3); for (let q = 0; q < 3; q++) worst = Math.max(worst, Math.abs((raw[o + q] / 32767) * film.scale - P[q])); }
console.log("values per frame", st, "largest difference to jar.json", worst.toFixed(4));
const H = [], r3 = (x) => +x.toFixed(3), add = (t, kind, strength, note, x = {}) => H.push({ t: r3(t), ...x, kind, strength: +strength.toFixed(2), note });
// the hook, 0 to 5 s: 100 BPM, beats at 0.02 + n * 0.6; every time below comes from hook_times.ts, the same numbers the picture uses
add(0, "orb-fall", 0.4, "the red Orb falls towards an empty paper cell, wide-eyed; already in the air in the first picture", { end: r3(ORB_HIT) });
add(ORB_HIT, "stamp-orb", 1, "SMACK: it is squashed flat into a square tile; paper dust. The first accent of the film", { x: 0 });
SINGLES.forEach(([c, r, t], i) => add(t, "stamp", 0.55 + 0.02 * i, `marble ${i + 1} of ${SINGLES.length} is stamped into a square tile`, { x: r3((c - 2) * 0.3) }));
for (const [r] of PRESSES) for (let c = 0; c < 4; c++) add(landRound(c, r), "marble-in-cell", 0.18, "a round marble drops into its cell and hops once", { x: r3((c - 1.5) * 0.12) });
for (const [T, n] of [[FLAT, "one"], [GRID, "two"]]) { add(T - 0.4, "block-in", 0.25, `${n} wooden block(s) sweep in from the right`, { end: r3(T - 0.1) }); add(T, "press-row", T === FLAT ? 0.95 : 1, T === FLAT ? "the block presses a whole row flat at once (on: flat)" : "two blocks press the last two rows at once (on: grid)"); add(T + 0.09, "block-out", 0.2, "and is flicked away to the right", { end: r3(T + 0.36) }); }
add(STRAIGHT, "tiles-straight", 0.6, "all 24 crooked tiles click straight together (on: icons)");
["a thick old phone with an aerial", "a folding phone", "the first big screen with a round button", "a slim phone", "today's phone. FULL STOP: after this nothing moves (on: phone)"].forEach((n, i) => { add(TURNS[i] - TURN_FOR[i], "phone-turn", 0.35, "the phone turns over like a card", { end: r3(TURNS[i]) }); add(TURNS[i], "phone-land", i === 4 ? 1 : [0.95, 0.75, 0.75, 0.7][i], "it lands as " + n); if (i < 4) add(TURNS[i] + SLAP, "grid-slap", 0.55, "24 tiles that had puffed up are slapped flat again"); });
add(TWITCH, "tile-twitch", 0.12, "silence, and one tiny twitch of the sleeping red tile");
// 1_open from 5 s: times read from open.ts
add(5.1, "dive", 0.3, "the lens dives to the sleeping tile", { end: 6.0 });
add(5.55, "tile-tremble", 0.35, "the red tile shivers in its paper cell, about 14 light touches a second, strongest 6.25 to 6.6", { end: 6.78 });
add(6.22, "tile-swell", 0.4, "it swells from a flat tile into a ball", { end: 6.72 }); add(6.72, "tile-round", 0.5, "and is round: small soft pop, the eyes open");
add(7.09, "orb-climb", 0.4, "it rolls up over the edge of the cell", { end: 7.57 }); add(7.44, "orb-on-edge", 0.3, "paper edge gives under it"); add(7.57, "orb-on-edge", 0.4, "it stands on top"); add(7.72, "orb-on-edge", 0.2, "and rocks back");
add(8.0, "orb-tip", 0.3, "it loses its hold", { end: 8.2 }); add(8.13, "orb-drop", 0.6, "it falls back through its own cell, wide-eyed", { end: 8.59 });
// 1_jar: moves.ts and the physics
add(24.25, "phone-in", 0.4, "the phone glides in on its stand from the right", { end: 25.3 }); add(25.3, "phone-set", 0.35, "and stops: rocks a little");
for (let i = 0; i < 14; i++) add(26.42 + i * 0.07, "tile-fall", 0.2, "app tile " + (i + 1) + " of 14 falls in from above and turns into a marble");
add(28.42, "tilt", 0.3, "phone and jar lean over, the marbles slide", { end: 28.98 }); add(29.14, "tilt-back", 0.3, "and come upright", { end: 29.5 });
add(29.56, "shake", 0.8, "phone and jar are shaken, 4.7 times a second", { end: 30.36 }); add(30.36, "tumble", 0.5, "the marbles tumble and settle", { end: 31.9 });
add(32.3, "push-in", 0.3, "the lens moves to the Spotify marble; goes on in part 5", { end: 33.07 });
// every real knock; the same pair again within 40 ms counts once, at its loudest
const last = new Map(), out = []; for (const k of K.sort((a, b) => a.t - b.t)) { const id = [k.i, k.j].sort().join("/"), p = last.get(id); if (p && k.t - p.at < 0.04) { p.at = k.t; if (k.v > p.v) p.v = k.v; } else { const n = { t: k.t, at: k.t, i: k.i, j: k.j, v: k.v }; last.set(id, n); out.push(n); } }
for (const k of out) { if (k.v < 1.2 || k.t < 23.7) continue; const f = sim.frames[Math.round((k.t - T0) * sim.fps)], x = f[k.i * 7]; add(k.t, k.j < 0 ? "marble-on-glass" : "marble-on-marble", Math.min(1, k.v / 12), k.j < 0 ? "a marble hits the jar" : "marble on marble", { x: +Math.max(-1, Math.min(1, (x - 1.6) / 6)).toFixed(2) }); }
H.sort((a, b) => a.t - b.t); console.log(H.length, "hits; knocks", H.filter((h) => h.kind.startsWith("marble-on")).length);
writeFileSync("../out/review/1_hits.json", JSON.stringify({ clock: "seconds on the video's clock; 1_open is 0 to 8.6, 1_jar is 23.6 to 33.07", strength: "0..1; `end` = a sound that lasts; x = place on screen, -1 left to 1 right", hits: H }, null, 1));
