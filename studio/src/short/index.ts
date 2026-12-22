// The upright short: 12 segments, 1080 x 1920, on the short's own clock (cut.json). Render: node scripts/film.mjs short_01_hook [--scale 2]
import type { Segment } from "../film/segment";
import { PIX } from "../s8/screen"; import { PIX9 } from "../s9/screen";
import { span } from "./clock";
import { drawers, hook, ice, jarScene, letter, theRun, worldsUp } from "./film";
import { endUp, jarsUp, lightsUp, shelfUp, tenUp } from "./own";
const size: [number, number] = [1080, 1920], assets = { ...PIX, ...PIX9 };
const fast = (base: number, ...l: [number, number, number][]) => (s: number) => Math.max(base, ...l.map(([a, b, n]) => (s >= a && s < b ? n : 0)));
export const SHORT: Segment[] = [
  { id: "short_01_hook", ...span("short_01_hook"), size, build: hook, samples: fast(48, [0, 4.75, 72], [4.9, 5.6, 72]) },
  { id: "short_02_run", ...span("short_02_run"), size, build: theRun, samples: fast(80, [7.9, 8.75, 64]) },
  { id: "short_03_ice", ...span("short_03_ice"), size, build: ice, samples: 96 },
  { id: "short_04_jar", ...span("short_04_jar"), size, build: jarScene, samples: fast(40, [11.8, 13, 64], [15.9, 17.9, 56]) },
  { id: "short_05_worlds", ...span("short_05_worlds"), size, build: worldsUp, samples: fast(48, [18.5, 20.2, 64], [21.6, 22.8, 60], [24, 24.9, 64]) },
  { id: "short_06_shelf", ...span("short_06_shelf"), size, build: shelfUp, samples: 84 },
  { id: "short_07_drawers", ...span("short_07_drawers"), size, assets, build: drawers, samples: fast(48, [26.7, 27.6, 80], [31.7, 33, 72], [34.8, 39.2, 80]) },
  { id: "short_08_ten", ...span("short_08_ten"), size, assets, build: tenUp, samples: fast(56, [39, 39.7, 84], [40.3, 41, 72]) },
  { id: "short_09_letter", ...span("short_09_letter"), size, assets, build: letter, samples: fast(48, [40.9, 41.7, 72], [42.3, 43.3, 64], [43.4, 43.8, 84]) },
  { id: "short_10_jars", ...span("short_10_jars"), size, assets, build: jarsUp, samples: fast(60, [43.6, 44.1, 84]) },
  { id: "short_11_lights", ...span("short_11_lights"), size, build: lightsUp, samples: fast(60, [50.6, 51.1, 84]) },
  { id: "short_12_end", ...span("short_12_end"), size, build: endUp, samples: fast(52, [50.9, 52.6, 80], [54.4, 55, 80]) },
];
