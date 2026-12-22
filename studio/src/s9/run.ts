// Part 9 in one take: one paper stage, one phone, one Orb, one lens. The letter, three jars, three small settings.
import * as THREE from "three";
import type { Cam, V3, World } from "../kit/engine";
import type { Live } from "../film/segment";
import type { App } from "../kit/assets";
import { PAPER_MOOD } from "../kit/moods";
import { appMarble, glassJar, group, paperSweep, plinth, PLINTH_H } from "../kit/parts";
import { orbActor } from "../film/orb";
import { type BakeFile, readBake } from "../film/bake";
import { scene } from "../a/common";
import { makeTen } from "../s8/stage";
import { phone8 } from "../s8/screen";
import { ANCHOR, CLOUD, phoneAt as phone8At, R0, tenAt } from "../s8/moves";
import CROWD from "./crowd.json";
import { OTHERS, SEVEN } from "./crowd";
import { reface } from "../s2/rig";
import { aside, cam9, ease, eye9, faceOrb, JARS, mix, orbAt, PLINTH, STAGE, toWorld, turnOrb, SHELF9, wallShift, wallUp, worldCam } from "./moves";
import { makeShelf } from "../s7/shelf";
import { coin, phone9 } from "./screen";
import { makeAquarium } from "./tank"; import { makeWorks9 } from "./works"; import { makeSand } from "./sand"; import { makeDisc } from "./disc";

/** which pictures the marbles wear: the seven must be the ones on the screen */
const own: Record<string, string> = { calendar: "calendar9", camera: "camera9", clock: "clock9", contacts: "contacts9" };
/** only for other cuts of the film (src/short): another lens and place for the Orb (stage space), another crowd, and only the phone with its crowd is built */
export type Alt9 = { cam: (t: number) => Cam; orb: (t: number, film: V3) => V3; crowd: BakeFile };
/** with `shelf`: the 32 globes stand behind the paper wall, which sinks after 110.62 s (for part 10) */
export const run9 = (from: number, to: number, shelf = false, alt?: Alt9): Live => {
  const need = (a: number, b: number) => a < to + 0.05 && b > from - 0.05, stage = group(); stage.applyMatrix4(STAGE);
  // the nine other phones of part 8, sliding aside
  const T = need(0, 86.1) && !alt ? makeTen() : null, first = T ? phone8() : null;
  let world: World, sweep: THREE.Object3D;
  if (T) { world = T.world; sweep = world.scene.children[0]; world.scene.add(first!.obj); T.phones[CLOUD]!.p.obj.removeFromParent(); }
  else { sweep = paperSweep(undefined, 60, 60); world = { scene: scene(sweep), cam: worldCam(from), mood: { ...PAPER_MOOD, shadow: { at: [0, 1.5, 0], area: 12 } } }; }
  world.scene.add(stage);
  const ph = phone9(), orb = orbActor(); stage.add(ph.obj, orb.obj); const flip = need(107, 109) ? coin() : null; if (flip) ph.body.add(flip.obj);
  const crowd = need(0, 90.3) ? [...SEVEN, ...OTHERS].map((a) => appMarble((own[a] ?? a) as App)) : [], bake = readBake(alt?.crowd ?? CROWD); if (crowd.length) stage.add(...crowd);
  const J = need(86.4, 103) && !alt ? JARS.map((x) => { const g = group(plinth(PLINTH)), glass = glassJar(); glass.position.y = PLINTH_H; g.add(glass); g.position.x = x; stage.add(g); return g; }) : [];
  const fill = J.length ? [[makeAquarium, 91, 103], [makeWorks9, 93, 103], [makeSand, 96, 103]].map(([f, a, b], i) => { if (!need(a as number, b as number)) return null; const q = (f as typeof makeSand)(); q.obj.position.y = PLINTH_H; J[i].add(q.obj); return q; }) : [];
  const disc = need(104, 107.3) ? makeDisc() : null; if (disc) stage.add(disc.obj);
  const S = shelf ? makeShelf() : null; if (S) { S.obj.position.set(...SHELF9); stage.add(S.obj); const far = paperSweep(undefined, 60, 60); far.position.set(40, -0.02, -14); world.scene.add(far); }
  const update = (t: number, d: number): World => {
    if (T) { T.update(Math.min(t, 87)); const s = aside(t), on = t < 86.05, tilt = phone8At(Math.min(t, 87)).tilt; for (const [i, p] of [...T.phones.map((q) => [q?.i ?? -1, q?.p] as const), [ANCHOR, first] as const]) { if (!p || i < 0 || i === CLOUD) continue; const a = tenAt(i, t), th = -a.yaw + (i < CLOUD ? -s : s); p.obj.visible = on; if (i === ANCHOR) p.pose(Math.min(t, 85.4), d, [0, 0, 0]); p.obj.position.set(R0 * Math.sin(th), 0, R0 - R0 * Math.cos(th)); p.obj.rotation.y = -th; p.tip.rotation.x = tilt; } }
    sweep.position.z = wallShift(t); if (S) { sweep.scale.y = Math.max(1e-3, wallUp(t)); const e = cam9(t); S.obj.visible = t > 110.6; S.update(t, [e[0] - SHELF9[0], e[1] - SHELF9[1], e[2] - SHELF9[2]]); }
    ph.pose(t, d); flip?.update(t); const o0 = orbAt(t), o = alt ? alt.orb(t, o0) : o0; orb.obj.position.set(...o); turnOrb(t, orb.obj.quaternion); if (alt) reface(orb.obj.quaternion, o0, eye9(t), o, alt.cam(t).pos); orb.face(faceOrb(t));
    crowd.forEach((m, i) => { m.visible = t < 90.3; bake.at(i, t, m); });
    J.forEach((g) => { g.visible = t > 86.4 && t < 103; }); fill.forEach((f, i) => f?.update(i === 2 ? t : t)); disc?.update(t, d);
    const v = cam9(t), k = ease(t, 85.1, 86.0), at = toWorld([v[3] + 0.3, 1.5, -0.3]), view = Math.hypot(v[0] - v[3], v[1] - v[4], v[2] - v[5]) * 0.536;
    world.mood.shadow = { at: [mix(2, at[0], k), 1.5, mix(6, at[2], k)], area: mix(23, Math.max(8.5, Math.min(14, view * 1.22)), k) }; world.mood.vignette = 0.14; world.cam = worldCam(t); if (alt) { const c = alt.cam(t); world.cam = { ...c, pos: toWorld(c.pos), tgt: toWorld(c.tgt), focus: c.focus && toWorld(c.focus) }; } return world;
  };
  return { update };
};
