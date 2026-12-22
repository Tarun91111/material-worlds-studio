/**
 * The joins of part 2, as code. All times are on the video's clock.
 *
 * In, 8.59 s: part 1's own World (`open()` of s1), so the join is exact.
 * Out, 16.10 s (part 3 starts here): the Orb falls down the billiard pocket; the frame is nearly black, the Orb is lit from above in the middle, the camera falls with it, above and a little behind.
 *   `const live = run(); live.update(t, d)` also works from 16.1 to about 16.5 s: same darkness, same camera offset, the Orb falling at a steady 15 units/s.
 *   To take over in your own space, put the Orb anywhere and use DARK: camera = Orb + DARK.cam, looking at the Orb, `up` and `fov` as given; the Orb's face looks at the camera, head up along `up`, leaned by `lean`.
 */
import type { V3 } from "../kit/engine";
import { camTable } from "./cams";
import { add3 } from "./rig";
import { INTO, orbTable } from "./table_path";
export { run, stateAt } from "./run";
const t = 16.1, e = 1 / 120, p = orbTable(t), c = camTable(t), n = camTable(t + e), at = (v: number[]): V3 => [v[0], v[1], v[2]];
export const DARK = {
  t, orb: p, orbVel: add3(orbTable(t + e), p, -1).map((v) => v / e) as V3,
  /** camera seen from the Orb, its aim seen from the Orb, its up, its view angle, its lens radius, its speed */
  cam: add3(at(c), p, -1), aim: add3([c[3], c[4], c[5]], p, -1), up: [c[6], c[7], c[8]] as V3, fov: c[9], lens: c[10], camVel: add3(at(n), at(c), -1).map((v) => v / e) as V3,
  /** level direction the Orb was rolling in when it dropped: "forward" */
  forward: INTO,
  /** face at the seam: eyes wide, looking up */
  face: { wide: 1, look: [0, 0.6] as [number, number], open: 1 }, lean: 0.12,
  /** the only light left: a warm lamp from this direction (seen from the Orb), black #07100c behind, vignette 0.75, no key light */
  light: { dir: [INTO[0] * 3.4 - 0.9, 6.5, INTO[2] * 3.4] as V3, c: "#ffeccb", i: 5.6 }, bg: "#07100c", exposure: 1.02,
};
