// Part 8 in one take. Every world is a scene of its own; the phone, the Orb and the lens are at the same place in all of them.
import type { Cam, V3, World } from "../kit/engine";
import type { Live } from "../film/segment";
import { orbActor } from "../film/orb";
import { makeTank } from "../s5/tank";
import { MID } from "../s7/moves";
import { reface } from "../s2/rig";
import { camOf, eye8, faceOrb, orbAt, orbSize, turnOrb, TURN } from "./moves";
import { iris, type Kind } from "./iris";
import { makeShelf8 } from "./room"; import { makeSun } from "./space"; import { makeRoad } from "./road"; import { makeTable8 } from "./table"; import { makeStage8, makeTen } from "./stage";
import { phone8 } from "./screen";
import * as THREE from "three";
type Place = { world: World; update: (t: number) => void; off: V3 };
const Z: V3 = [0, 0, 0];
const tank = (): Place => { const T = makeTank(), W = T.world, own = W.probe!.hide![0], bub = W.probe!.hide![2]; W.mood = { ...W.mood, fog: undefined, shadow: { at: [0.5, 3, 2.3], area: 12 }, vignette: 0.2 }; W.scene.fog = new THREE.Fog("#2B8E9B", 15, 46); return { world: W, off: [0.4, 0.1, 3.3], update: (t) => { T.update(36.1 + (t - 70.5)); own.visible = false; T.big.visible = false; void bub; } }; };
const MAKE: Record<string, () => Place> = { stage: () => ({ ...makeStage8(), off: MID }), tank, room: () => ({ ...makeShelf8(), off: Z }), space: () => ({ ...makeSun(), off: Z }), road: () => ({ ...makeRoad(), off: Z }), table: () => ({ ...makeTable8(), off: Z }), ten: () => ({ ...makeTen(), off: Z }) };
const ORDER = ["stage", "tank", "room", "space", "road", "table", "ten"] as const, KIND: Kind[] = ["ball", "screen", "ball", "screen", "rack", "ball"];
/** moment each world's reflections are taken */
const BAKE = [64.4, 71.1, 73.2, 75, 77.6, 80.6, 84];
/** only for other cuts of the film (src/short): another lens and another place for the Orb, both in phone space */
export type Alt8 = { cam: (t: number, film: Cam) => Cam; orb: (t: number, film: V3) => V3 };
/** builds only the worlds from..to need */
export const run8 = (from: number, to: number, alt?: Alt8): Live => {
  const start = (i: number) => (i ? TURN[ORDER[i] as keyof typeof TURN].g : 0), end = (i: number) => (i < 6 ? TURN[ORDER[i + 1] as keyof typeof TURN].e : 1e9), used = ORDER.map((_, i) => i).filter((i) => start(i) < to + 0.05 && end(i) > from - 0.05);
  const P = used.map((i) => { const p = MAKE[ORDER[i]](), ph = phone8(), orb = orbActor(); p.world.scene.add(ph.obj, orb.obj); if (p.world.probe) (p.world.probe.hide ??= []).push(ph.obj, orb.obj); return { ...p, i, ph, orb }; });
  const I = P.slice(0, -1).map((p, k) => { const n = P[k + 1], g = TURN[ORDER[n.i] as keyof typeof TURN]; return iris(p.world, n.world, KIND[p.i], p.off, n.off, g.g, g.e); });
  const set = (p: (typeof P)[number], t: number, d: number) => { p.update(t); p.ph.pose(t, d, p.off); const o0 = orbAt(t), o = alt ? alt.orb(t, o0) : o0; p.orb.obj.position.set(o[0] + p.off[0], o[1] + p.off[1], o[2] + p.off[2]); p.orb.obj.scale.setScalar(orbSize(t)); if (orbSize(t) > 1) p.orb.obj.position.y += 0.5 * (orbSize(t) - 1); turnOrb(t, p.orb.obj.quaternion); if (alt) reface(p.orb.obj.quaternion, o0, eye8(t), o, alt.cam(t, camOf(t)).pos); p.orb.face(faceOrb(t)); };
  const bake = P.map((p) => ({ t: Math.min(Math.max(BAKE[p.i], 0), 1e9), world: p.world }));
  const update = (t: number, d: number): World => {
    // while reflections are taken every world is set to its own moment
    let n = 0; for (let k = 0; k < I.length; k++) if (I[k].update(t)) n = k + 1; const p = P[n]; set(p, t, d); if (n < I.length && I[n].portal.on) set(P[n + 1], t, d);
    const c = alt ? alt.cam(t, camOf(t)) : camOf(t), m = (v: V3): V3 => [v[0] + p.off[0], v[1] + p.off[1], v[2] + p.off[2]]; p.world.cam = { ...c, pos: m(c.pos), tgt: m(c.tgt), focus: c.focus && m(c.focus) }; return p.world;
  };
  return { update, bake };
};
