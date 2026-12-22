import type { Segment } from "../film/segment";
import X from "../film/times.json";
import { worlds } from "./worlds";
export const S5: Segment[] = [{ id: "5_worlds", from: X["5_worlds"][0], to: X["5_worlds"][1], samples: (t) => (t < 33.6 ? 48 : t < 39.4 ? 56 : 64), build: worlds }];
