// The Orb on the billiard table: baked physics up to the pocket, then a hand-made dive over the lip.
import * as THREE from "three";
import type { V3 } from "../kit/engine";
import { BakeFile, readBake } from "../film/bake";
import DATA from "./break.json";
import { add3, path, unit } from "./rig";
import { POCKET, SHOT, story, T } from "./moves";
export const RACK = readBake(DATA as BakeFile);
const o = new THREE.Object3D(), sim = (t: number): V3 => { RACK.at(0, story(t), o); return o.position.toArray() as V3; };
const TK = 15.54, a = sim(TK), b = sim(TK - 1 / 60), v = a.map((x, i) => (x - b[i]) * 60) as V3, d = unit([POCKET[0] - a[0], 0, POCKET[2] - a[2]]);
const lip = add3([POCKET[0], 0.5, POCKET[2]], d, -1.0), sp = Math.hypot(lip[0] - a[0], lip[2] - a[2]) / (T.lip - TK);
/** the way into the pocket */
export const INTO = d;
const dive = path([{ t: TK, p: a, v: [v[0], 0, v[2]] }, { t: T.lip, p: lip, v: [d[0] * sp, 0, d[2] * sp] }, { t: T.lip + 0.1, p: [POCKET[0] - d[0] * 0.05, -0.35, POCKET[2] - d[2] * 0.05], v: [d[0] * 2.5, -12, d[2] * 2.5] }, { t: 16.1, p: [POCKET[0], -3.7, POCKET[2]], v: [0, -15, 0] }]);
export const orbTable = (t: number): V3 => (t <= 14 ? add3(SHOT.p, SHOT.v, t - 14) : t < TK ? sim(t) : dive(t));
