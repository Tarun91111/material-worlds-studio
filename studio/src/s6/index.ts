import type { Segment } from "../film/segment";
import X from "../film/times.json";
import { PAPER_MOOD } from "../kit/moods"; import { scene } from "../a/common"; import { paperSweep } from "../kit/parts";
import { miniBalloons, miniCradle, miniFerris, miniVinyl } from "./minis";
import { run6 } from "./worlds";
/** test sheet: the four worlds at globe size, on paper */
const minis = () => { const M = [miniVinyl(), miniCradle(), miniBalloons(), miniFerris()], s = scene(paperSweep()); M.forEach((m, i) => { m.obj.position.set((i - 1.5) * 2.2, 1.1, 0); s.add(m.obj); }); const world = { scene: s, cam: { pos: [0, 2.2, 9] as [number, number, number], tgt: [0, 1.0, 0] as [number, number, number], fov: 32 }, mood: { ...PAPER_MOOD } }; return { update: (t: number) => { M.forEach((m) => m.update(t, [0, 2, 9])); return world; } }; };
export const S6: Segment[] = [{ id: "6_worlds", from: X["6_worlds"][0], to: X["6_worlds"][1], samples: (t) => (t < 43.95 ? 72 : t < 45.9 ? 64 : 52), build: run6 }, { id: "6_minis", from: 0, to: 1, samples: 24, build: minis }];
