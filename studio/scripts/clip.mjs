// Cuts a capture into pictures for film/clip.ts. usage (from studio/): node scripts/clip.mjs <name> [fps] [height]
// 30 = the real frames. 60 or 120 adds in-between frames for slow motion: look at them first, text can warp.
import { execFileSync } from "node:child_process"; import fs from "node:fs";
const [, , name, fpsS = "30", h = "2400"] = process.argv, fps = Number(fpsS), dir = `public/clips/${name}`;
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const vf = (fps > 30 ? `minterpolate=fps=${fps}:mi_mode=mci:mc_mode=aobmc:vsbmc=1,` : "") + `scale=-2:${h}:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt601:out_range=full`;
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", `../captures/${name}.mp4`, "-vf", vf, "-pix_fmt", "yuvj444p", "-start_number", "0", "-q:v", "2", `${dir}/%04d.jpg`], { stdio: "inherit" });
const f = "src/film/clips.json", info = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : {}; info[name] = { fps, count: fs.readdirSync(dir).length }; fs.writeFileSync(f, JSON.stringify(info, null, 1) + "\n"); console.log(name, info[name]);
