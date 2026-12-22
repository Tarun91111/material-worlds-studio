// usage: node scripts/stills.mjs <outDir> <scale> <samples|0> <id,id,...|all>     (GPU, port 3260). BENCH=16,32,64 logs the time per pass count
import { bundle } from "@remotion/bundler";
import { getCompositions, renderStill, openBrowser } from "@remotion/renderer";
import path from "node:path"; import fs from "node:fs";
const [, , out, scaleS, samplesS, idsS = "all"] = process.argv, port = Number(process.env.PORT ?? 3260);
fs.mkdirSync(out, { recursive: true });
const chromiumOptions = { gl: "angle" }, timeoutInMilliseconds = 240000;
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const puppeteerInstance = await openBrowser("chrome", { chromiumOptions });
const inputProps = { ...(Number(samplesS) ? { samples: Number(samplesS) } : {}), ...(process.env.BENCH ? { bench: process.env.BENCH.split(",").map(Number) } : {}) };
const comps = await getCompositions(serveUrl, { chromiumOptions, port, puppeteerInstance, inputProps });
const ids = idsS === "all" ? comps.map((c) => c.id) : idsS.split(",");
for (const id of ids) {
  const composition = comps.find((c) => c.id === id || c.id.startsWith(id + "-")); if (!composition) { console.log("no such still:", id); continue; }
  const output = path.join(out, composition.id.replace("-", "_").replaceAll("-", "_") + ".png");
  try { const t = Date.now(); await renderStill({ serveUrl, composition, output, scale: Number(scaleS), imageFormat: "png", chromiumOptions, port, puppeteerInstance, inputProps, timeoutInMilliseconds, onBrowserLog: (l) => { if ((l.type === "error" || /^frame/.test(l.text)) && !/X4122|X4008/.test(l.text)) console.log("  ", l.type, l.text.slice(0, 900)); } }); console.log("ok", output, ((Date.now() - t) / 1000).toFixed(1) + " s"); }
  catch (e) { console.log("FAILED", id, String(e.message).slice(0, 1200)); }
}
await puppeteerInstance.close({ silent: true });
