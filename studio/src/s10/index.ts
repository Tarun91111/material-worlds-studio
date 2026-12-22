import type { Segment } from "../film/segment";
import X from "../film/times.json";
import { PIX } from "../s8/screen"; import { PIX9 } from "../s9/screen";
import { run10 } from "./run";
const fast: [number, number, number][] = [[110.6, 112.4, 72], [112.6, 113.4, 60], [114.1, 114.6, 60], [115.4, 115.95, 60], [116.2, 118.6, 84]];
const samples = (t: number) => Math.max(48, ...fast.map(([a, b, n]) => (t > a && t < b ? n : 0)));
export const S10: Segment[] = [{ id: "10_end", from: X["10_end"][0], to: X["10_end"][1], samples, assets: { ...PIX, ...PIX9 }, build: run10 }];
