/**
 * The joins of part 8, as code. Times are on the video's clock.
 *
 * In, 64.40 s: part 7's own makeStage(), its lens exact at the seam and eased into this part's until 65.0.
 * Out, 85.10 s (part 9 starts here): ten phones on one arc on clean paper, the lens moving in on the Candy gumballs phone. Easiest: `const live = run8(84, 87); live.update(t, d)` goes on after 85.1:
 *   the lens reaches that phone at 85.7 (it then fills about 84% of the height, 7 units in a view of 8.3) and drifts until 87.5. Pass the pictures: `assets: PIX`.
 * To play `letter.mp4` on it: `const T = makeTen(); T.phones[CLOUD].p.show(["letter", s], d)` AFTER T.update(t) in the same pass (update sets the still, which is also the clip's first picture).
 *   makeTen() has nine phones; the one at ANCHOR (the billiard one) is phone8(), posed with .pose(t, d, [0,0,0]), and the Orb is separate too: see run.ts, `set`.
 * Space: the foot of the ANCHOR phone is the origin, y up, floor y = 0, phones H = 7 tall and W = 3.36 wide. GUMBALLS = where the gumball phone stands: foot p, turned by yaw round y, tilted back by `tilt` round its foot.
 * The Orb (radius 0.5, normal size) is in front at the right and leaves the picture at about 85.1 as the lens moves in: bring it back beside the gumball phone. orbAt(t), turnOrb(t, q), faceOrb(t).
 */
import { camOf, CLOUD, faceOrb, HALF, orbAt, phoneAt, T1, tenAt } from "./moves";
export { run8 } from "./run"; export { makeTen } from "./stage"; export { phone8, PIX } from "./screen"; export { iris } from "./iris";
export { ANCHOR, cam8, camOf, CLOUD, eye8, faceOrb, H, HALF, orbAt, orbSize, phoneAt, T1, TEN, tenAt, turnOrb, W } from "./moves";
export const GUMBALLS = { ...tenAt(CLOUD, T1), tilt: phoneAt(T1).tilt, middle: HALF };
export const DRAWERS_END = { t: T1, cam: camOf(T1), camNext: camOf(T1 + 1 / 30), orb: orbAt(T1), face: faceOrb(T1), phone: GUMBALLS, vignette: 0.14 };
