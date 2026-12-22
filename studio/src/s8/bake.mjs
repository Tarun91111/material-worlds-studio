// The rack is knocked away and rolls off to the left, as on the screen. npx esbuild src/s8/bake.mjs --bundle --platform=node --format=esm --external:three --external:remotion --outfile=out/bake8.mjs && node out/bake8.mjs
import { writeFileSync } from "node:fs"; import { simulate, plane, box, save, report, seeded } from "../../scripts/lib/physics.mjs"; import { RACK, FLICK, SHOTDIR } from "./moves.ts";
const r = seeded(Number(process.argv[2] ?? 5)), balls = []; for (let i = 0; i < 5; i++) for (let j = 0; j <= i; j++) balls.push({ p: [RACK[0] + (j - i / 2) * 1.006 + 0.001 * r(), 0.5, RACK[2] + (i - 2) * 0.872 + 0.001 * r()] });
const log = [], hit = 30; balls[14].v = SHOTDIR.map((x) => x * hit); // the corner ball takes the Orb's push
const s = simulate({ t0: FLICK, t1: 82.6, balls, colliders: [plane([0, 0, 0], [0, 1, 0]), box([0, 3.5, -0.6], [1.75, 3.5, 0.9])], e: 0.9, mu: 0.15, roll: 0.1, force: (i, b, t) => (t > FLICK + 0.07 ? { a: [-75, 0, 0] } : {}), onHit: (t, i, j, v) => log.push([+t.toFixed(3), i, j, +v.toFixed(1)]) });
console.log(report(s)); save("src/s8/break.json", s); writeFileSync("src/s8/break_hits.json", JSON.stringify(log)); console.log(log.length, log.slice(0, 5));
for (const t of [81.27, 81.4, 81.6, 81.8]) { const f = s.frames[Math.round((t - s.t0) * s.fps)]; console.log(t, balls.map((_, i) => `${f[i * 7].toFixed(1)},${f[i * 7 + 2].toFixed(1)}`).join(" ")); }
