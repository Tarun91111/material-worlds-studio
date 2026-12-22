import type { Segment } from "../film/segment";
import X from "../film/times.json";
import { run } from "./run";
export const S3: Segment[] = [{ id: "3_run", from: X["3_run"][0], to: X["3_run"][1], samples: (t) => (t < 16.35 ? 48 : t < 17.7 ? 96 : t < 19.5 ? 48 : t < 21.35 ? 80 : t < 22.4 ? 36 : 64), build: run }];
