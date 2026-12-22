// "The Run", second half: black ice, lava lamp, gumball machine, silence, the jar. One shot: the wax fills the frame twice, and the chute's mouth is a real opening.
import * as THREE from "three";
import type { World } from "../kit/engine";
import type { Live } from "../film/segment";
import { ease, mix } from "../film/anim";
import { Portal } from "../film/portal";
import { CH } from "../a/gumballs";
import { vec } from "../s2/rig";
import { run as part2 } from "../s2/seams";
import { makeIce } from "./ice";
import { makeLava } from "./lava";
import { CROSS, makeCandy, MOUTH_D, MOUTH_P } from "./candy";
import { makeSilence, TO_JAR } from "./silence";
export const run = (): Live => {
  const before = part2(), table = before.bake!.find((b) => b.t === 14.45)!, ice = makeIce(), lava = makeLava(), candy = makeCandy(), still = makeSilence();
  const mouth = new Portal(still.empty, new THREE.CircleGeometry(CH + 0.06, 96), TO_JAR); mouth.material.side = THREE.DoubleSide; mouth.mesh.castShadow = false; mouth.mesh.position.set(...MOUTH_P); mouth.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), vec(MOUTH_D)); candy.world.scene.add(mouth.mesh); candy.world.portals = [mouth];
  /** dissolve while something fills the frame; light and vignette belong to the whole frame, so both sides get the same */
  const join = (A: () => World, B: () => World, k: number, d: number, vg: [number, number], ex: [number, number] = [1, 1]) => { const W = d < k ? B() : A(); W.mood.vignette = mix(vg[0], vg[1], k); W.mood.exposure = mix(ex[0], ex[1], k); return W; };
  const update = (t: number, d: number): World => {
    if (t < 17.64) return join(() => before.update(t, d), () => ice.update(t), ease(t, 16.12, 16.3), d, [0.75, 0.35], [1.02, 1.05]);
    if (t < 18.5) return join(() => ice.update(t), () => lava.update(t), ease(t, 17.65, 17.735), d, [0.35, 0.4], [1.05, 1]);
    if (t < 20) return join(() => lava.update(t), () => candy.update(t), ease(t, 19.575, 19.635), d, [0.4, 0.28]);
    if (t < CROSS) { mouth.on = mouth.mesh.visible = t > 20.3; if (mouth.on) still.update(t, d); const W = candy.update(t); W.mood.vignette = mix(0.28, 0.1, ease(t, 20.9, CROSS)); return W; }
    return still.update(t, d);
  };
  return { update, bake: [table, { t: 16.7, world: ice.world }, { t: 18.4, world: lava.world }, { t: 20.1, world: candy.world }, { t: 21.8, world: still.empty }, { t: 26.2, world: still.world }] };
};
