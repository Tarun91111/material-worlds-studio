/**
 * The joins of part 9, as code. Times are on the video's clock.
 *
 * In, 85.10 s: part 8's own ten phones and its lens, exact at the seam, eased into this part's lens until 86.3.
 * Out, 110.60 s (part 10 starts here): the phone with the open Settings sheet at X1 = 33, the Orb beside it at LAST, content; the lens has just started to pull back and up. Its keys go on to 112.4 s.
 * "Stage space": the foot of the Candy gumballs phone of part 8 is the origin (toWorld / toStage go to part 8's phone space, which the scene uses). Floor y = 0, phone 7 high, Orb radius 0.5.
 *
 * Easiest for part 10: `const live = run9(110.6, 114, true); live.update(t, d)`. The `true` puts the shelf of 32 globes at SHELF9, right behind the paper wall, and lets that wall sink into the floor between 110.62 and 111.2 (wallUp).
 *   The wall came near in the pan at 89 to 90.2 s (wallShift), unseen, just for this. Tested with stills: `node scripts/film.mjs 9_shelf --preview --every 12`. Pass the pictures: `assets: { ...PIX, ...PIX9 }`.
 *   To light one globe or move the shelf, use makeShelf() yourself, the way run.ts does it. Once the wall is down, hide the flat sweep: its far edge leaves a thin line on the floor in the wide view.
 *   The Orb and the phone stand still after 110.6 (orbAt, phoneAt, faceOrb hold); move the Orb with your own path from ORB_END on.
 */
import { faceOrb, orbAt, phoneAt, SHELF9, worldCam, END } from "./moves";
export { run9 } from "./run"; export { PIX9, phone9 } from "./screen"; export { PIX } from "../s8/screen";
export { cam9, eye9, faceOrb, orbAt, phoneAt, SHELF9, STAGE, toStage, toWorld, turnOrb, wallShift, wallUp, worldCam, X1 } from "./moves";
export const ORB_END = orbAt(END);
export const SMALL_END = { t: END, cam: worldCam(END), camNext: worldCam(END + 1 / 30), orb: ORB_END, face: faceOrb(END), phone: phoneAt(END), shelf: SHELF9, vignette: 0.14 };
