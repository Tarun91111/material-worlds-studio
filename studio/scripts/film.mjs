// Renders a segment. Finished frames are kept until the film is joined, so running the same line again goes on where it stopped.
// usage (from studio/):  node scripts/film.mjs <id> [--preview] [--range 6.5-7.5 | --frames 200-240] [--passes n] [--scale 0.5] [--every n] [--out file] [--fresh] [--tabs n]
//   Times and frame numbers are on the video's clock (end not included). --preview = half size, 10 passes.
//   --list 290,306,331 = just these frames, on one sheet.
//   --every n = every nth frame as pictures on one sheet, no film. If your source changed since the last run, old frames are thrown away.
import { bundle } from "@remotion/bundler"; import { getCompositions, renderFrames, openBrowser } from "@remotion/renderer";
import path from "node:path"; import fs from "node:fs"; import { createHash } from "node:crypto"; import { execFileSync } from "node:child_process";
const a = process.argv.slice(2), id = a[0], has = (k) => a.includes("--" + k), opt = (k, d) => { const i = a.indexOf("--" + k); return i < 0 ? d : a[i + 1]; };
const prev = has("preview"), px = Number(opt("scale", prev ? 0.5 : 1)), passes = Number(opt("passes", prev ? 10 : 0)), list = has("list") ? opt("list").split(",").map(Number) : null, every = list ? 2 : Number(opt("every", 0)), port = Number(process.env.PORT ?? 3260), tabs = Number(opt("tabs", 1)), CHUNK = 90;
const chromiumOptions = { gl: "angle" }, inputProps = { px, ...(passes ? { samples: passes } : {}) }, timeoutInMilliseconds = 240000;
// what the pictures depend on: kit, film and this part's folder
const h = createHash("sha1"), walk = (d) => fs.readdirSync(d, { withFileTypes: true }).sort((x, y) => (x.name < y.name ? -1 : 1)).forEach((f) => { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (!/README|\.mjs$/.test(f.name)) { h.update(p); h.update(fs.readFileSync(p)); } });
(id.startsWith("short") ? ["src"] : ["src/kit", "src/film", `src/s${id.split("_")[0]}`]).forEach((d) => fs.existsSync(d) && walk(d));
const stamp = h.digest("hex"), work = path.resolve(`out/work/${id}_${px}_${passes || "std"}`), sf = path.join(work, "stamp");
if (has("fresh") || (fs.existsSync(work) && (!fs.existsSync(sf) || fs.readFileSync(sf, "utf8") !== stamp))) fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(work, { recursive: true }); fs.writeFileSync(sf, stamp);
const file = (f) => path.join(work, `${String(f).padStart(5, "0")}.png`), done = (f) => fs.existsSync(file(f)) && fs.statSync(file(f)).size > 1000;
const t0 = Date.now(), serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") }); let browser = await openBrowser("chrome", { chromiumOptions });
const composition = (await getCompositions(serveUrl, { chromiumOptions, port, puppeteerInstance: browser, inputProps })).find((c) => c.id === id.replaceAll("_", "-"));
if (!composition) { console.log("no such segment:", id); process.exit(1); }
const first = composition.props.first, end = first + composition.durationInFrames;
let lo = first, hi = end; if (opt("range")) [lo, hi] = opt("range").split("-").map((s) => Math.round(Number(s) * 30)); if (opt("frames")) [lo, hi] = opt("frames").split("-").map(Number); lo = Math.max(lo, first); hi = Math.min(hi, end);
const all = list ?? []; if (!list) for (let f = lo; f < hi; f += every || 1) all.push(f);
let tries = 0;
for (;;) {
  const todo = all.filter((f) => !done(f)); if (!todo.length) break;
  let run; if (every > 1) run = todo.slice(0, 1); else { run = [todo[0]]; while (run.length < CHUNK && todo.includes(run[run.length - 1] + 1)) run.push(run[run.length - 1] + 1); }
  // stills far apart are rendered one by one with everyNthFrame, so the scene is still built once
  const range = list ? [todo[0] - first, todo[0] - first] : every > 1 ? [todo[0] - first, todo[todo.length - 1] - first] : [run[0] - first, run[run.length - 1] - first], s = Date.now(); let n = 0, gpu = 0;
  try {
    await renderFrames({ serveUrl, composition, inputProps, frameRange: range, everyNthFrame: every || 1, concurrency: tabs, imageFormat: "png", outputDir: null, chromiumOptions, port, puppeteerInstance: browser, timeoutInMilliseconds, muted: true, logLevel: "error",
      onStart: () => {}, onFrameUpdate: () => {}, onFrameBuffer: (b, f) => { const p = file(f + first); fs.writeFileSync(p + ".tmp", b); fs.renameSync(p + ".tmp", p); n++; },
      onBrowserLog: (l) => { const m = /^film \d+ passes \d+ ms (\d+)/.exec(l.text); if (m) gpu += Number(m[1]); else if (l.type === "error" && !/X4122|X4008/.test(l.text)) console.log("  ", l.text.slice(0, 700)); } });
    console.log(`${id}: ${all.filter(done).length}/${all.length} frames, ${((Date.now() - s) / 1000 / n).toFixed(2)} s each (${(gpu / 1000 / n).toFixed(2)} drawing), ${((Date.now() - t0) / 60000).toFixed(1)} min`); tries = 0;
  } catch (e) { console.log("retry:", String(e.message).slice(0, 700)); if (++tries > 2) process.exit(1); await browser.close({ silent: true }).catch(() => {}); browser = await openBrowser("chrome", { chromiumOptions }); }
}
await browser.close({ silent: true });
if (every) { const o = opt("out", "out/v.jpg"), w = Number(opt("width", 640)); execFileSync("python", ["scripts/view.py", o, opt("cols", "4"), String(w), ...all.map(file)], { stdio: "inherit" }); console.log(o, all.length, "frames from", lo); }
else {
  const std = !passes && px === 1 && lo === first && hi === end, o = opt("out", std ? `../out/${id.startsWith("short") ? "seg_short" : "seg"}/${id}.mp4` : `out/${id}${prev ? "_preview" : ""}.mp4`); fs.mkdirSync(path.dirname(o), { recursive: true });
  execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", "30", "-start_number", String(lo), "-i", path.join(work, "%05d.png"), "-frames:v", String(hi - lo), "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "11", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-movflags", "+faststart", o], { stdio: "inherit" });
  const c = execFileSync("ffprobe", ["-v", "error", "-count_frames", "-select_streams", "v", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", o]).toString().trim(); console.log(`${o}: ${c} frames (wanted ${hi - lo})`);
}
