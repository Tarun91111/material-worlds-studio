// Beats 8 and 9 in one take: the fair turns out to stand in a globe, one of 32 on a shelf; the Orb hops out and down to the stage; 42 function marbles come to keep it company.
import * as THREE from "three";
import type { V3, World } from "../kit/engine";
import type { Live } from "../film/segment";
import { clamp, ease, keys, mix } from "../film/anim";
import { orbActor } from "../film/orb";
import { Portal } from "../film/portal";
import { PAPER_MOOD } from "../kit/moods";
import { appMarble, ballGeo, paperSweep } from "../kit/parts";
import type { App } from "../kit/assets";
import { scene } from "../a/common";
import { toCam } from "../s2/rig";
import { makeFerris } from "../s6/seams";
import { functionMarble, KINDS } from "./icons";
import { APPS7, appAt, bornAt, C_GLOBE, camK, faceK, FR, GLASS, K_TO_F, LAND, marbleAt, orbK, orbS7, SHELF, SWAP, turnApp, turnK, turnMarble } from "./moves";
import { G, makeShelf } from "./shelf";

/** paper floor and wall, far enough back for the shelf */
export const paper7 = () => paperSweep(undefined, 40, 60);
export const MOOD7 = (): World["mood"] => ({ ...PAPER_MOOD, shadow: { at: [...SHELF] as V3, area: 18 } });
/** the stage alone: floor, Orb, 42 function marbles, four app marbles */
export const makeStage = () => {
  const s = scene(paper7()), orb = orbActor(), M = KINDS.map(functionMarble), A = APPS7.map((a) => appMarble(a.app as App)); s.add(orb.obj, ...M.map((m) => m.obj), ...A);
  const world: World = { scene: s, cam: { pos: [0, 5, 10], tgt: [0, 0, 0], fov: 30 }, mood: MOOD7() }, ax = keys([[50.9, SHELF[0]], [52.4, -1.5], [54.3, -0.5], [61, 12.4], [62.6, 6.35]]), ay = keys([[50.9, 8], [52.4, 0.5]]), az = keys([[50.9, SHELF[2]], [52.4, 0]]), ar = keys([[50.9, 18], [52.4, 7], [61.4, 7], [62.6, 12]]);
  const update = (t: number): World => {
    const c = camK(t); orb.obj.position.set(...orbK(t)); turnK(t, orb.obj.quaternion); orb.obj.scale.setScalar(orbS7(t)); orb.face(faceK(t));
    M.forEach((m, k) => { m.obj.visible = t >= bornAt(k); if (!m.obj.visible) return; m.obj.position.set(...marbleAt(k, t)); turnMarble(k, t, m.obj.quaternion); if (k < 8) m.face(Math.round(t * 30) / 30 - LAND[k]); /* one picture a frame */ });
    A.forEach((o, i) => { const p = appAt(i, t); o.visible = t > 50.95 && p[0] > -19; o.position.set(...p); turnApp(i, t, o.quaternion); });
    world.mood.shadow = { at: [ax(t), ay(t), az(t)], area: ar(t) }; world.mood.vignette = mix(0.24, 0.14, ease(t, 49.4, 50.3)); world.cam = toCam(c, t > 52.4 ? undefined : undefined); return world;
  };
  return { world, update, orb, marbles: M, apps: A };
};
export const run7 = (): Live => {
  const K = makeStage(), Sh = makeShelf(), F = makeFerris(), fe = Sh.byId("Ferris wheel"); Sh.obj.position.set(...SHELF); K.world.scene.add(Sh.obj);
  // the fair at full size, seen through the globe: same lens, other space
  const w = new Portal(F.world, ballGeo(G * 0.99, 2, 1, 96), K_TO_F); w.mesh.position.set(...C_GLOBE); w.mesh.castShadow = w.mesh.receiveShadow = false; w.mesh.renderOrder = 5; K.world.scene.add(w.mesh); K.world.portals = [w];
  const update = (t: number, d: number): World => {
    const W = K.update(t), small = ease(t, SWAP.a, SWAP.b), g = ease(t, GLASS.a, GLASS.b); w.on = small < 1; w.mesh.visible = d >= small; fe.inside.visible = d < small; fe.glass(g); w.refract = 0.05 * g; w.edge = 0.4 * g;
    if (w.on) F.update(Math.min(t, 50.5)); K.orb.obj.visible = d < small; Sh.obj.visible = t < 52.75; if (Sh.obj.visible) { const e = W.cam.pos; Sh.update(t, [e[0] - SHELF[0], e[1] - SHELF[1], e[2] - SHELF[2]]); }
    return W;
  };
  return { update, bake: [{ t: 49.3, world: F.world }, { t: 50.6, world: K.world }] };
};
void clamp; void FR; void THREE;
