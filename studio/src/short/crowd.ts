// The letter, upright: the seven Cs and the Orb line up in 2 rows in front of the phone, the front row in the gaps of the back one. Pure data, shared by the bake and the scene (stage space of part 9).
import type { V3 } from "../kit/engine";
export const slot = (j: number): V3 => (j < 4 ? [-2.35 + 1.16 * j, 0.5, 2.5] : [-1.77 + 1.16 * (j - 4), 0.5, 4.3]);
/** the Orb's place: last of the front row */
export const LAND: V3 = [1.71, 0.5, 4.3];
/** loose places before the letter is picked: first the seven, then the others */
export const HOME: [number, number][] = [[-2.55, 1.35], [-1.4, 1.75], [-0.25, 1.45], [-2.75, 0.1], [0.9, 1.8], [2.15, 1.55], [2.75, 0.3],
  [-5.2, 0.9], [-4.1, 0.75], [3.95, 0.5], [-3.95, -0.45], [5.0, 0.1], [-5.3, -0.95], [-3.3, -1.25], [-2.3, -1.45], [6.6, 0.6], [5.95, -0.9], [-6.3, 0.2], [2.5, -1.4], [3.4, -0.75], [4.7, -1.35], [3.6, -1.9], [-6.5, -1.3]];
/** the lens, as far as the balls need it: their pictures turn to it */
export const EYE: V3 = [-0.1, 9.2, 19.9];
