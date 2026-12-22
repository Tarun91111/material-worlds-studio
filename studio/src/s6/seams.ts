/**
 * The joins of part 6, as code. Times are on the video's clock.
 *
 * In, 41.70 s: part 5's own makeSpace(), its camera exact at the seam and eased into this part's from 41.78 s.
 * Out, 49.30 s (part 7 starts here). Easiest: `const live = run6(); live.update(t, d)` keeps going until about 50.6 s: the wheel turns on at SPIN rad/s, the Orb goes over the top
 * and down the right side, the camera's keys go on pulling back (view 13 at 49.8, 19 at 50.6). Only the fair: `const f = makeFerris(); f.update(t)` with f.ferris.obj (the round island with
 * everything on it), f.orb, and f.evening (sky, hills, ground, town lights: hide or dissolve these when it turns out to stand in a glass globe).
 * The globe: a ball of radius FAIR.r = 8.4 round FAIR.mid = (0, 4.3, 0) holds everything. At 49.30 s the lens is 11 from that middle, so 2.6 outside the skin already: let the glass come up softly (its edge is still out of the picture then), or give the globe a radius over 11.
 * Globe sizes: miniVinyl(), miniCradle(), miniBalloons(), miniFerris() in minis.ts, each in a ball of radius 1 with update(t). Test sheet: node scripts/film.mjs 6_minis --preview --every 8
 */
import { toCam } from "../s2/rig";
import { camF, orbF, SPIN, T1, wheelTurn } from "./moves";
export { run6 } from "./worlds"; export { makeFerris, ferris, DUSK_MOOD } from "./ferris"; export { makeVinyl, turntable } from "./vinyl"; export { makeCradle, cradle } from "./cradle";
export { balloon, bulbs, cord, knot } from "./util"; export { FAIR, miniBalloons, miniCradle, miniFerris, miniVinyl, type Mini } from "./minis"; export { cabin, camF, faceAt, orbF, SPIN, turnF, WHEEL, wheelTurn } from "./moves";
export const FERRIS_END = { t: T1, orb: orbF(T1), turn: wheelTurn(T1), omega: -SPIN, cam: toCam(camF(T1)), camNext: toCam(camF(T1 + 1 / 30)), vignette: 0.24 };
