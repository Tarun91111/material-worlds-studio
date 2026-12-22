/**
 * The joins of part 1, as code. All times are on the video's clock.
 *
 * Out, 8.59 s (part 2 starts here). Easiest: `const live = open(); const world = live.update(t, d)` also works after 8.59 s: the Orb keeps falling, the trapdoor
 * keeps swinging and the camera keeps going (its keys end at 9.1 s). `world.scene.userData` = { orb, face, endless, door, below }. Take over from there.
 * In, 23.59 s (part 3 must end here). `jar()` also works before 23.59 s: the camera stands still and the Orb follows orbLanding(t), hitting the glass at 23.2 s
 * with 15 units/s downwards, then two small bounces. Out of R9, use this World from about 23.0 s on and the join is exact.
 * Out, 33.07 s (part 5 starts here). `jar()` works on: marbles at rest, the camera pushes on towards the portal marble until 34.2 s. `userData` = { orb, face, glass, apps, portal }.
 */
import type { V3 } from "../kit/engine";
import { camOrbit, open, orbAt } from "./open";
import { jar } from "./jar";
import { CLINK, G, jarPose, makeCam, orbLanding, PORTAL } from "./moves";
export { open, jar, orbAt, orbLanding, jarPose, makeCam, CLINK, G, PORTAL };
const e = 1e-3;
/** the Orb at 8.59 s, in the space where its cell is the origin and the cells' floor is y = 0 */
export const OPEN_END = (() => { const t = 8.59, a = orbAt(t), b = orbAt(t + e); return { t, orb: [0, a.y, a.z] as V3, orbVel: [0, (b.y - a.y) / e, (b.z - a.z) / e] as V3, roll: a.phi, cam: camOrbit(t), camNext: camOrbit(t + 1 / 30) }; })();
export const JAR_START = { t: 23.59, orb: orbLanding(23.59).p, orbVel: orbLanding(23.59).v, cam: makeCam([0, 1, 1])(23.59) };
