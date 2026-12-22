import type { Segment } from "../film/segment";
import X from "../film/times.json";
import { TURN } from "./moves";
import { run8 } from "./run";
import { PIX } from "./screen";
const fast = Object.values(TURN).map((q) => [Math.max(64, (q.a || q.g) - 0.03), q.e + 0.03]);
const samples = (t: number) => (t > 76.4 && t < 79.4 ? 84 : fast.some(([a, b]) => t > a && t < b) ? 64 : t < 65.8 ? 60 : (t > 80.8 && t < 82.4) || (t > 71.9 && t < 73.2) || (t > 82.4 && t < 83.4) ? 64 : 44);
export const S8: Segment[] = (["8a_drawers", "8b_drawers", "8c_drawers"] as const).map((id) => ({ id, from: X[id][0], to: X[id][1], samples, assets: PIX, build: () => run8(X[id][0], X[id][1]) }));
