/**
 * The joins of part 7, as code. Times are on the video's clock.
 *
 * In, 49.30 s: part 6's own makeFerris(), its lens exact at the seam (camF through F_TO_K) and eased into this part's from 49.34 to 49.72.
 * Out, 64.40 s (part 8 starts here). Easiest: `const live = run7(); live.update(t, d)` keeps going after 64.4 s: everything rests, the lens drifts on until 65.6.
 * Lighter, without the shelf and the fair: `const s = makeStage(); s.update(t)` gives the same picture from 52.8 s on, with s.orb, s.marbles (42, each { id, obj, face(seconds since it landed) }) and s.apps
 * (the four app marbles, hidden and far away by then). The floor is y = 0, clean paper from z = -24 forward; the ring of marbles lies round MID = (6.35, 0, 0), about 6.8 wide each way.
 * The Orb sits in the middle, PROUD = 1.45 times its normal size (it puffs up in its last hop: ease that back to 1 when it moves on), its face to the lens.
 *
 * The shelf, for the ending (part 10): `const S = makeShelf(); S.obj.position.set(...); S.update(t, eye)` with `eye` = the lens in the shelf's own space (it keeps every world moving).
 *   S.globes = the 32 in reading order (top left first), each { id, at, light(k), glass(k) }; S.byId("Aquarium"). light(1) = as here; dim the others with light(0.35), let one shine with light(1.6): its sky brightens and
 *   the brass ring at its foot glows. Things inside keep their own light, so for a strong effect add one PointLight at globe.at. globeAt(row from the bottom, column) and boardY(row) say where the Orb can roll: z = 1.35 in front of the globes, between two of them,
 *   or on z = 1.75 past them (a ball of radius 0.5 fits on the board, which ends at z = 2).
 *   Whole shelf in the picture: tgt (0, 8.2, 1), view 18.9, fov 30, el 3 (SHELF_VIEW).
 */
import { toCam } from "../s2/rig"; import type { V3 } from "../kit/engine";
import { camK, MID, orbK, orbS7, place, PROUD, SHELF, T1 } from "./moves";
export { run7, makeStage, paper7, MOOD7 } from "./company"; export { makeShelf, type Shelf } from "./shelf"; export { GLOBES, makeGlobe } from "./globes"; export { functionMarble, KINDS, FR } from "./icons";
export { BOARD, boardY, COLS, G, globeAt, LAYOUT, ROWS } from "./layout"; export { camK, faceK, marbleAt, MID, orbK, place, PROUD, SHELF, turnK } from "./moves";
export const SHELF_VIEW = { tgt: [0, 8.2, 1] as V3, az: 0, el: 3, view: 18.9, fov: 30 };
export const COMPANY_END = { t: T1, orb: orbK(T1), orbSize: orbS7(T1), middle: MID, marbles: Array.from({ length: 42 }, (_, k) => place(k)), cam: toCam(camK(T1)), camNext: toCam(camK(T1 + 1 / 30)), vignette: 0.14 }; void PROUD; void SHELF;
