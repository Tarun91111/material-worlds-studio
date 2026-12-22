// Joins the short's 12 segments with its mix. usage (from studio/): node scripts/short_join.mjs [folder of the segments, default ../out/seg_short] [out file]
// All segments come from the same encoder settings, so the picture is copied, not encoded again. Checks the frame count of every part and of the result.
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
const dir = process.argv[2] ?? "../out/seg_short", out = process.argv[3] ?? "../out/short/RollingVerse-0.2.0-short-1080x1920.mp4", CUT = JSON.parse(fs.readFileSync("src/short/cut.json", "utf8")), mix = process.env.MIX ?? "../audio/mix_short/mix.wav";
const count = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-count_packets", "-select_streams", "v", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", f]).toString().trim());
for (const s of CUT.scenes) { const n = count(path.join(dir, `${s.id}.mp4`)); if (n !== s.frames) { console.log(`${s.id}: ${n} frames, wanted ${s.frames}`); process.exit(1); } }
fs.mkdirSync(path.dirname(out), { recursive: true }); const list = `${out}.txt`; fs.writeFileSync(list, CUT.scenes.map((s) => `file '${path.resolve(dir, s.id + ".mp4").replaceAll("\\", "/")}'`).join("\n"));
execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-i", mix, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", out], { stdio: "inherit" }); fs.rmSync(list);
console.log(out, count(out), "frames, wanted", CUT.frames);
