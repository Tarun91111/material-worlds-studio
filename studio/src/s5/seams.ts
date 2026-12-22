/**
 * The joins of part 5, as code. Times are on the video's clock.
 *
 * In, 33.07 s: part 1's own jar() World, its camera exact at the seam.
 * Out, 41.7 s (part 6 starts here). Easiest: `const live = worlds(); live.update(t, d)` keeps going after 41.7 s: the ring turns on at OMEGA = 3.5 rad/s (33 1/3 turns a minute,
 * a record's own speed) with the Orb on it, and the camera's keys go on to 42.6 s, closing in on the ring. Only the space World: `const s = makeSpace(); s.update(t)`.
 * The space: sun at the origin; the ring lies flat round it, centre line RING.r = 3.5, half width RING.w = 0.62, top at y = RING.top; the Orb rests at y = 0.55.
 * `rideA(t)` is the Orb's angle: place = (cos a * 3.5, 0.55, sin a * 3.5), and it falls with time (seen from above it goes anticlockwise).
 */
import { camSpace, OMEGA, orbSpace, rideA, RING, T1 } from "./moves"; import { toCam } from "../s2/rig";
export { worlds } from "./worlds"; export { makeSpace } from "./space"; export { PLANETS, planetAt } from "./planets"; export { camSpace, faceAt, OMEGA, orbSpace, rideA, RING, turnSpace } from "./moves";
export const WORLDS_END = { t: T1, orb: orbSpace(T1), angle: rideA(T1), omega: OMEGA, cam: toCam(camSpace(T1)), camNext: toCam(camSpace(T1 + 1 / 30)), vignette: 0.3 };
