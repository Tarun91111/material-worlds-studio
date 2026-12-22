// Contact sheet (24 frames, in order) and half-size film with the voice. usage: node scripts/review.mjs <id> [file.mp4] [first frame on the video's clock]
import { execFileSync } from "node:child_process"; import fs from "node:fs";
const [, , id, src = `../out/seg/${id}.mp4`, firstS] = process.argv, ff = (...x) => execFileSync("ffmpeg", ["-v", "error", "-y", ...x], { stdio: "inherit" });
const seg = JSON.parse(fs.readFileSync("src/film/times.json"))[id], first = Number(firstS ?? Math.round(seg[0] * 30)), n = Number(execFileSync("ffprobe", ["-v", "error", "-count_frames", "-select_streams", "v", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", src]).toString());
fs.mkdirSync("../out/review", { recursive: true }); const pick = Array.from({ length: 24 }, (_, i) => Math.round((i * (n - 1)) / 23));
ff("-i", src, "-vf", `select='${pick.map((f) => `eq(n,${f})`).join("+")}',scale=640:-1:in_color_matrix=bt709:out_color_matrix=bt601:out_range=full,tile=4x6:padding=6:color=gray`, "-fps_mode", "vfr", "-frames:v", "1", "-q:v", "3", `../out/review/${id}.jpg`);
ff("-i", src, "-ss", String(first / 30), "-t", String(n / 30), "-i", "../audio/vo_timeline.wav", "-map", "0:v", "-map", "1:a", "-vf", "scale=960:-2", "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-shortest", `../out/review/${id}_audio.mp4`);
console.log(`out/review/${id}.jpg and _audio.mp4,`, n, "frames from", first);
