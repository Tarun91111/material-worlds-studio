// The shelf for an upright picture: the film's 32 globes as 8 rows of 4. Origin: on the floor under the middle; the globes look along +z.
import type { V3 } from "../kit/engine";
import { group, mat, mesh, rbox } from "../kit/parts";
import { wood } from "../kit/tex";
import { GLOBES, makeGlobe } from "../s7/globes";
import { FOOT, G, LAYOUT, SX } from "../s7/layout";
export { G };
export const ROWS = 8, COLS = 4, SY = 3.78, Y0 = 0.7, FRONT = 2.0, BACK = -1.75, WIDE = SX * COLS + 0.5;
export const boardY = (r: number) => Y0 + r * SY, TOP = boardY(ROWS - 1) + 3.5, MIDY = TOP / 2;
/** row 0 = bottom */
export const globeAt = (r: number, c: number): V3 => [(c - (COLS - 1) / 2) * SX, boardY(r) - FOOT * G, 0];
/** the film's four long rows, each cut in two; the solar system comes one place in from the edge */
export const UP: string[][] = LAYOUT.flatMap((r) => [r.slice(0, 4), r.slice(4)]).map((r) => { const i = r.indexOf("Solar orbit"); if (i >= 0) [r[i], r[2]] = [r[2], r[i]]; return r; });
export const SOLAR = (() => { const i = UP.findIndex((r) => r.includes("Solar orbit")); return globeAt(ROWS - 1 - i, UP[i].indexOf("Solar orbit")); })();
export const makeTall = () => {
  const oak = wood("shelf7", "#d9ab74", "#a06d3b"), ends = oak.clone(); ends.needsUpdate = true; const along = oak.clone(); along.needsUpdate = true; along.rotation = Math.PI / 2; along.repeat.set(0.12, 0.5);
  const wm = mat("#ffffff", { map: along, roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.4 }), em = mat("#ffffff", { map: ends, roughness: 0.55, clearcoat: 0.15 }), foot = mat("#ffffff", { map: wood("foot7", "#7d4c2b", "#3e2413"), roughness: 0.35, clearcoat: 0.5 }), obj = group(), D = FRONT - BACK, z = (FRONT + BACK) / 2;
  for (let r = 0; r < ROWS; r++) obj.add(mesh(rbox(WIDE, 0.2, D, 0.05), wm, [0, boardY(r) - 0.1, z]));
  const H = boardY(ROWS - 1) + 1.1; for (const s of [-1, 1]) obj.add(mesh(rbox(0.26, H, D, 0.05), em, [s * (WIDE / 2 + 0.12), H / 2, z]));
  const globes = UP.flatMap((row, i) => row.map((id, c) => { const d = GLOBES.find((g) => g.id === id); if (!d) throw new Error(`no world called ${id}`); const g = makeGlobe(d, foot), at = globeAt(ROWS - 1 - i, c); g.obj.scale.setScalar(G); g.obj.position.set(...at); obj.add(g.obj); return { ...g, at, row: ROWS - 1 - i }; }));
  if (globes.length !== 32 || new Set(globes.map((g) => g.id)).size !== 32) throw new Error("the shelf holds 32 different globes");
  return { obj, globes, update: (t: number, eye: V3) => globes.forEach((g) => g.update(t, [(eye[0] - g.at[0]) / G, (eye[1] - g.at[1]) / G, (eye[2] - g.at[2]) / G])), byId: (id: string) => globes.find((g) => g.id === id)! };
};
