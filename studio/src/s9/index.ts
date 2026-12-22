import type { Segment } from "../film/segment";
import X from "../film/times.json";
import { PIX } from "../s8/screen";
import { run9 } from "./run";
import { PIX9 } from "./screen";
const fast: [number, number, number][] = [[85.1, 86.3, 64], [86.9, 88, 64], [88.9, 90.3, 80], [91.6, 93.3, 60], [93.8, 94.9, 72], [97.1, 99.1, 60], [99.7, 100.7, 60], [101.1, 102.6, 80], [102.8, 103.8, 64], [104.5, 105.4, 80], [105.45, 106.45, 64], [106.45, 107.2, 72], [107.45, 108.1, 72], [108.4, 109.3, 64]];
const samples = (t: number) => Math.max(44, ...fast.map(([a, b, n]) => (t > a && t < b ? n : 0)));
export const S9: Segment[] = (["9a_letter", "9b_jars", "9c_small"] as const).map((id) => ({ id, from: X[id][0], to: X[id][1], samples, assets: { ...PIX, ...PIX9 }, build: () => run9(X[id][0], X[id][1]) }));
/** a test for part 10, not in the film: the paper wall sinks and the shelf stands behind it */
S9.push({ id: "9_shelf", from: 110.4, to: 112.4, samples: 24, assets: { ...PIX, ...PIX9 }, build: () => run9(110.4, 112.4, true) });
