// Builds src/short/cut.json: how the short's clock runs against the film's clock. usage (from studio/): node scripts/short_cut.mjs
// All offsets are whole frames, so words, movement and hits stay in step. Read by the picture (src/short) and by the sound (audio/build_short.py).
import fs from "node:fs";
const L = JSON.parse(fs.readFileSync("../audio/lines.json", "utf8")).lines, r3 = (x) => Math.round(x * 1e4) / 1e4;
/** [line number, how many frames earlier it plays in the short] */
const VOICE = [[0, 0], [1, 21], [2, 309], [4, 456], [5, 468], [7, 721], [11, 1140], [12, 1162], [13, 1176], [14, 1200], [16, 1318], [17, 1335], [18, 1369], [23, 1952], [24, 1964], [25, 1972]];
export const END = 1647;
const voice = VOICE.map(([i, off]) => { const l = L[i]; return { line: i, text: l.text, film: [l.start, l.end], off, at: [r3(l.start - off / 30), r3(l.end - off / 30)] }; });
/** scenes: [id, first short frame, knots [short frame, film frame]...]. Between two knots the film's clock runs evenly; more than 1 frame per frame = a little faster */
const SCENES = [
  ["short_01_hook", 0, [[0, 0], [147, 147], [165, 186], [237, 258]]],
  ["short_02_run", 237, [[237, 258], [262, 283], "cut", [262, 308], [290, 336], "cut", [290, 426], [329, 465]]],
  ["short_03_ice", 329, [[329, 498], [354, 523]]],
  ["short_04_jar", 354, [[354, 663], [534, 843]]],
  ["short_05_worlds", 534, [[534, 990], [579, 1035], [597, 1065], [753, 1221]]],
  ["short_06_shelf", 753, [[753, 1221], [803, 1271]]],
  ["short_07_drawers", 803, [[803, 1943], [915, 2055], [929, 2091], [965, 2127], [984, 2160], [1065, 2241], [1095, 2295], [1146, 2346], [1173, 2380]]],
  ["short_08_ten", 1173, [[1173, 2491], [1227, 2545]]],
  ["short_09_letter", 1227, [[1227, 2562], [1318, 2653]]],
  ["short_10_jars", 1318, [[1318, 2972], [1382, 3036]]],
  ["short_11_lights", 1382, [[1382, 3334], [1530, 3482]]],
  ["short_12_end", 1530, [[1530, 3502], [1647, 3619]]],
];
const scenes = SCENES.map(([id, first, k], i) => {
  const end = SCENES[i + 1]?.[1] ?? END, parts = [[]]; for (const q of k) q === "cut" ? parts.push([]) : parts[parts.length - 1].push(q);
  if (parts[0][0][0] !== first || parts.at(-1).at(-1)[0] !== end) throw new Error("gap at " + id); return { id, first, frames: end - first, parts };
});
fs.writeFileSync("src/short/cut.json", JSON.stringify({ frames: END, voice, scenes }, null, 1));
let p = null; for (const v of voice) { console.log(`${v.at[0].toFixed(2).padStart(6)} ${v.at[1].toFixed(2).padStart(6)}  breath ${p ? (v.at[0] - p).toFixed(2) : "    "}  ${v.text}`); p = v.at[1]; }
scenes.forEach((s) => console.log(s.id.padEnd(18), String(s.first).padStart(5), String(s.frames).padStart(4))); console.log("total", END, (END / 30).toFixed(2), "s");
