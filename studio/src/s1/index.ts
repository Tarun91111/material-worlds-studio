import type { Segment } from "../film/segment";
import T from "../film/times.json";
import { open } from "./open";
import { jar } from "./jar";
export const S1: Segment[] = [
  { id: "1_open", from: T["1_open"][0], to: T["1_open"][1], samples: (t) => (t < 4.75 ? 72 : t < 4.9 ? 40 : 48), build: open },
  { id: "1_jar", from: T["1_jar"][0], to: T["1_jar"][1], samples: (t) => ((t > 26.5 && t < 31.6) || t > 32.4 ? 48 : 36), build: jar },
];
