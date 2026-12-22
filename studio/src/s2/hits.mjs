// Writes ../out/review/2_hits.json for the sound part. run (from studio/): npx esbuild src/s2/hits.mjs --bundle --platform=node --format=esm --external:three --outfile=out/hits2.mjs && node out/hits2.mjs
import fs from "node:fs";
import { T, story, orbFall, PY, SLAB } from "./moves.ts";
import { camFall, camTable } from "./cams.ts";
import { dist3 } from "./rig.ts";
import { RACK, orbTable } from "./table_path.ts";
import { readBake } from "../film/bake.ts";
import { TILES } from "./pour.ts";
import * as THREE from "three";
import LOG from "./break_hits.json";
const POUR = readBake(JSON.parse(fs.readFileSync("src/s2/pour.json"))), o = new THREE.Object3D(), r = (x, n = 3) => +x.toFixed(n), H = [], add = (t, kind, strength, note) => H.push({ t: r(t), kind, strength: r(Math.min(1, strength), 2), ...(note ? { note } : {}) });
add(8.7, "paper-flap", 0.35, "the trapdoor lets go"); add(9.5, "door-slam", 0.9, "the paper trapdoor hits its stop");
TILES.forEach((q, i) => i % 6 === 0 && add(q.t0 + 0.05, "paper-pop", 0.25, "tiles pop out of their cells"));
add(9.86, "skylight", 0.4, "whoosh through the giant cell"); add(T.land, "wood", 0.8, "the Orb lands on the pinball table"); add(10.3, "wood", 0.25, "small second bounce");
add(T.b1, "bumper", 0.9); add(T.b2, "bumper", 0.95); add(T.b3, "bumper", 1);
add(T.catch, "rubber", 0.35, "caught by the flipper"); add(T.flip, "flipper", 1); add(T.lens, "lens", 0.9, "the Orb bumps into the lens");
// marbles that follow it onto the table
for (let i = 0; i < TILES.length; i++) { let v0 = null, p0 = null; for (let t = 9.9; t < 11.95; t += 1 / 60) { POUR.at(i, t, o); const p = o.position.clone(); if (p0) { const v = (p.y - p0.y) * 60; if (v0 !== null && v0 < -3 && v > v0 + 3 && p.y < PY - SLAB - 1 && p.y > -25) { const d = dist3(camFall(t).slice(0, 3), p.toArray()); if (d < 11) add(t, "wood", (-v0 / 22) * 0.6 * Math.min(1, 4 / d), "app marble on the table"); } v0 = v; } p0 = p; } }
add(T.tooth, "tooth", 0.9, "lands in wheel A"); for (const k of [-1, 1]) add(T.mesh + k * (22.5 / 122), "tooth", 0.35, "wheels A and B mesh"); add(T.mesh, "tooth", 0.75, "a tooth of B closes on the Orb");
add(T.catchB, "tooth", 0.85, "caught by wheel B"); add(T.squeeze, "tooth", 0.8, "a tooth of C closes on the Orb"); add(T.fling, "fling", 0.9, "shot out through the brass port"); 
for (let t = 14.05, was = false; t < 14.6; t += 1 / 480) { const y = orbTable(t)[1], on = y < 0.515; if (on && !was) { add(t, "cloth", 0.45, "lands on the baize"); break; } was = on; }
// the break: table time to video time
const video = (s) => { let a = 14, b = 16.4; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (story(m) < s) a = m; else b = m; } return a; };
let first = true; const last = {}; for (const [s, i, j, v] of LOG) { const t = video(s); if (t > 15.95 || i < 0) continue; if (first && i === 0 && j > 0) { add(t, "break", 1, "the Orb hits the rack; slow motion from about 14.72 to 15.18"); first = false; continue; } if (first || (i === 0 && t > 15.54) || v < 2.5) continue; const key = `${i}-${j}`; if (last[key] && t - last[key] < 0.06) continue; last[key] = t; RACK.at(i, s, o); const d = dist3(camTable(t).slice(0, 3), o.position.toArray()); add(t, j > 0 ? "ball-ball" : o.position.y < 0.56 ? "cloth" : "cushion", (v / 20) * Math.min(1, 5 / d) * (j > 0 ? 1 : 0.6)); }
add(T.lip, "pocket", 0.8, "over the lip, then falling in the dark");
H.sort((a, b) => a.t - b.t); fs.writeFileSync("../out/review/2_hits.json", JSON.stringify({ clock: "seconds on the video's clock; segment 2_run starts at 8.6 (frame 258)", strength: "0..1", hits: H }, null, 1)); console.log(H.length, "hits", H.filter((h) => h.strength > 0.6).map((h) => `${h.t} ${h.kind}`).join(", "));
