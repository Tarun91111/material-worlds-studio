// Where each fish-marble is: a school that crosses in front of the lens and opens round the Orb. Pure numbers.
import type { V3 } from "../kit/engine";
import type { App } from "../kit/assets";
import { camTank, orbTank } from "./moves";
export type Fish = { app: App; fin: string; dir: 1 | -1; x: number; y: number; z: number; v: number; ph: number; s: number };
const F = (app: App, fin: string, dir: 1 | -1, x: number, y: number, z: number, v: number, s = 1): Fish => ({ app, fin, dir, x, y, z, v, ph: x * 1.7 + y, s });
/** x, y, z = place at 38.4 s */
export const FISH: Fish[] = [
  F("chrome", "#F4B62B", 1, -3.0, 5.7, 1.5, 2.5), F("whatsapp", "#55C878", 1, -4.4, 4.3, 1.2, 2.5), F("messages", "#5BB3F2", 1, -1.6, 3.3, 1.2, 2.3), F("instagram", "#F2A03A", 1, -5.2, 6.2, 0.2, 2.6),
  F("telegram", "#57B8E8", 1, 1.5, 6.1, 0.4, 2.4), F("spotify", "#49D17C", 1, 2.9, 3.6, 0.6, 2.5), F("gmail", "#F7C948", 1, 4.1, 5.0, 1.2, 2.6), F("maps", "#6BCB77", 1, -7.0, 4.9, -0.6, 2.7),
  F("claude", "#EFA27C", -1, 6.2, 2.7, -1.8, 1.6), F("photos", "#F6C343", -1, 3.6, 7.2, -2.6, 1.5), F("calendar", "#3FBFAD", -1, 7.8, 4.4, -3.2, 1.7), F("clock", "#9CC7E8", 1, -3.4, 2.4, -2.4, 1.6), F("phone", "#5AD08A", 1, -6.4, 3.0, -3.6, 1.5), F("play", "#54C6EB", 1, -0.4, 7.4, -3.4, 1.4),
];
export const fishAt = (f: Fish, t: number): V3 => {
  let p: V3 = [f.x + f.dir * f.v * (t - 38.4), f.y + 0.16 * Math.sin(t * 1.9 + f.ph), f.z + 0.2 * Math.sin(t * 1.3 + f.ph)];
  // it makes room for the Orb, and never comes between the Orb and the lens
  const o = orbTank(t), c = camTank(t), push = (q: V3, r: number, w: number) => { const dx = (p[0] - q[0]) / r, dz = (p[2] - q[2]) / w, up = f.y > 4.55 ? 1 : -1, lack = r * Math.exp(-dx * dx * 1.6) * Math.exp(-dz * dz) - up * (p[1] - q[1]); p = [p[0], p[1] + up * 0.18 * Math.log(1 + Math.exp(lack / 0.18)), p[2]]; };
  push(o, 2.15, 1.7); for (const u of [0.35, 0.6, 0.8]) push([o[0] + (c[0] - o[0]) * u, o[1] + (c[1] - o[1]) * u, o[2] + (c[2] - o[2]) * u], 1.75, 1.2); return p;
};
