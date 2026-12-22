// The shelf with its 32 globes: 4 rows of 8. Origin: on the floor under the middle of the shelf; the globes look along +z.
import * as THREE from "three";
import type { V3 } from "../kit/engine";
import { group, mat, mesh, rbox } from "../kit/parts";
import { wood } from "../kit/tex";
import { GLOBES, makeGlobe } from "./globes";
import { BOARD, boardY, COLS, G, globeAt, LAYOUT, ROWS, Y0 } from "./layout";
export * from "./layout";
export const makeShelf = () => {
  const oak = wood("shelf7", "#d9ab74", "#a06d3b"), ends = oak.clone(); ends.needsUpdate = true; const along = oak.clone(); along.needsUpdate = true; along.rotation = Math.PI / 2; along.repeat.set(0.12, 0.5);
  const wm = mat("#ffffff", { map: along, roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.4 }), em = mat("#ffffff", { map: ends, roughness: 0.55, clearcoat: 0.15 }), foot = mat("#ffffff", { map: wood("foot7", "#7d4c2b", "#3e2413"), roughness: 0.35, clearcoat: 0.5 }), obj = group(), D = BOARD.front - BOARD.back, z = (BOARD.front + BOARD.back) / 2;
  for (let r = 0; r < ROWS; r++) obj.add(mesh(rbox(BOARD.w, BOARD.t, D, 0.05), wm, [0, boardY(r) - BOARD.t / 2, z]));
  const H = boardY(3) + 1.1; for (const s of [-1, 1]) obj.add(mesh(rbox(0.26, H, D, 0.05), em, [s * (BOARD.w / 2 + 0.12), H / 2, z]));
  const globes = LAYOUT.flatMap((row, i) => row.map((id, c) => { const d = GLOBES.find((g) => g.id === id); if (!d) throw new Error(`no world called ${id}`); const g = makeGlobe(d, foot), at = globeAt(ROWS - 1 - i, c); g.obj.scale.setScalar(G); g.obj.position.set(...at); obj.add(g.obj); return { ...g, at }; }));
  if (globes.length !== 32 || new Set(globes.map((g) => g.id)).size !== 32) throw new Error("the shelf holds 32 different globes");
  /** eye: the lens in the shelf's own space */
  const update = (t: number, eye: V3) => globes.forEach((g) => g.update(t, [(eye[0] - g.at[0]) / G, (eye[1] - g.at[1]) / G, (eye[2] - g.at[2]) / G]));
  return { obj, globes, update, byId: (id: string) => globes.find((g) => g.id === id)! };
};
export type Shelf = ReturnType<typeof makeShelf>; void THREE; void COLS; void Y0;
