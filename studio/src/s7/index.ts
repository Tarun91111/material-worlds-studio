import type { Segment } from "../film/segment";
import { PAPER_MOOD } from "../kit/moods"; import { scene } from "../a/common"; import { paperSweep } from "../kit/parts";
import X from "../film/times.json";
import { run7 } from "./company";
import { makeShelf } from "./shelf";
/** test sheet: the shelf alone */
const shelfTest = () => { const S = makeShelf(), s = scene(paperSweep(undefined, 20, 60)); s.add(S.obj); const world = { scene: s, cam: { pos: [0, 10, 34] as [number, number, number], tgt: [0, 8.5, 0] as [number, number, number], fov: 30 }, mood: { ...PAPER_MOOD, shadow: { at: [0, 8, 0] as [number, number, number], area: 18 } } }; return { update: (t: number) => { S.update(t, world.cam.pos); const c = Math.round(t * 30) % 5; if (c) { const x = (c % 2 ? -1 : 1) * 7, y = c < 3 ? 12.8 : 4.9; Object.assign(world.cam, { pos: [x, y + 0.8, 18], tgt: [x, y, 0] }); } else Object.assign(world.cam, { pos: [0, 10, 34], tgt: [0, 8.4, 0] }); return world; } }; };
export const S7: Segment[] = [{ id: "7_company", from: X["7_company"][0], to: X["7_company"][1], samples: (t) => (t < 49.5 ? 60 : t < 50.55 ? 84 : t < 52.6 ? 56 : t > 61.6 && t < 63.7 ? 64 : 40), build: run7 }, { id: "7_shelf", from: 0, to: 1, samples: 24, build: shelfTest }];
