import type { Segment } from "../film/segment";
import X from "../film/times.json";
import { run } from "./run";
export const S2: Segment[] = [{ id: "2_run", from: X["2_run"][0], to: X["2_run"][1], samples: (t) => (t < 8.75 ? 48 : t > 14.55 && t < 15.35 ? 96 : t > 15.95 ? 48 : 72), build: run }];
