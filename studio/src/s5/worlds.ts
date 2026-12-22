// Beats 6 and 7a: through a marble into the bears' room, through a button eye into the water, through a bubble into space. One lens, no cuts.
import * as THREE from "three";
import type { World } from "../kit/engine";
import type { Live } from "../film/segment";
import { ease, mix } from "../film/anim";
import { Portal } from "../film/portal";
import { ballGeo, mesh } from "../kit/parts";
import { jar } from "../s1/seams";
import { toCam } from "../s2/rig";
import { MARBLE_I } from "./marble";
import { bubAt, bubS, camJar, EYE, JAR_TO_ROOM, ROOM_TO_TANK, T_EYE, tankToSpace, X_ROOM, X_SPACE, X_TANK } from "./moves";
import { makeRoom } from "./room";
import { PANE } from "./shape";
import { makeSpace } from "./space";
import { makeTank } from "./tank";
import { ballWindow, filmMat, waterWindow } from "./window";
export const VIG = { jar: 0.17, room: 0.26, tank: 0.26, space: 0.3 };
export const worlds = (): Live => {
  const A = jar(), room = makeRoom(), tank = makeTank(), space = makeSpace(), jarWorld = A.update(33.07, 0), U = jarWorld.scene.userData as { apps: { obj: THREE.Object3D }[]; glass: THREE.Object3D; portal: THREE.Vector3 };
  // 1. the marble
  const w1 = new Portal(room.world, ballGeo(0.5, 2, 1, 128), JAR_TO_ROOM), u1 = ballWindow(w1), film = mesh(ballGeo(0.503, 2, 1, 96), filmMat("#eafff2", 0.9), [0, 0, 0], false), spot = U.apps[MARBLE_I].obj;
  w1.mesh.position.copy(U.portal); film.position.copy(U.portal); jarWorld.scene.add(w1.mesh, film); jarWorld.portals = [w1];
  // 2. the button eye
  const w2 = new Portal(tank.world, new THREE.CircleGeometry(PANE + 0.012, 96), ROOM_TO_TANK), u2 = waterWindow(w2, PANE), dark = room.hero.btn[0].face;
  w2.mesh.applyMatrix4(EYE.m); w2.mesh.translateZ(0.012); room.world.scene.add(w2.mesh); room.world.portals = [w2];
  // 3. the bubble
  const w3 = new Portal(space.world, ballGeo(1, 2, 1, 128)), u3 = ballWindow(w3, "#7fc9cf"); tank.world.scene.add(w3.mesh); tank.world.portals = [w3];
  const eye = (t: number) => { const on = t > T_EYE - 0.02; w2.on = w2.mesh.visible = on; dark.visible = t < T_EYE + 0.3; const x = t - T_EYE; u2.open.value = 1.02 * ease(t, T_EYE - 0.02, T_EYE + 0.24, "lin"); u2.age.value = x; u2.amp.value = Math.exp(-Math.max(0, x) / 0.2) * (1 - ease(t, X_TANK - 0.14, X_TANK - 0.02)); };
  const ball = (t: number, d: number) => { const k = ease(t, 39.2, 39.5), on = t > 39.2; w3.on = on; w3.mesh.visible = on && d < k; w3.toB.copy(tankToSpace(t)); w3.mesh.position.set(...bubAt(t)); w3.mesh.scale.set(...bubS(t)).multiplyScalar(0.99); const s = 1 - ease(t, 39.55, X_SPACE - 0.05); u3.bend.value = 0.05 * s; u3.edge.value = 0.7 * s; };
  const vig = (W: World, t: number) => { W.mood.vignette = mix(mix(VIG.jar, VIG.room, ease(t, 34.2, 35)), VIG.space, ease(t, 39.4, 40.2)); return W; };
  const inRoom = (t: number, d: number) => { eye(t); if (w2.on) tank.update(t); const W = room.update(t, d); dark.visible = t < T_EYE + 0.3; return W; };
  const inTank = (t: number, d: number) => { ball(t, d); if (w3.on) space.update(t); return tank.update(t); };
  /** on the fast ring the shutter closes sooner, so the Orb keeps its face */
  const crisp = (t: number) => { const f = Math.round(t * 30) / 30; return f + (t - f) * (1 - 0.6 * ease(f, 39.95, 40.25)); };
  const update = (t0: number, d: number): World => {
    const t = crisp(t0);
    if (t < X_ROOM) {
      const W = A.update(t, d), k = ease(t, 33.45, 34.0), s = 1 - ease(t, 34.3, X_ROOM - 0.02), on = t > 33.45; w1.on = on; w1.mesh.visible = on && d < k; spot.visible = !(on && d < k); film.visible = on && d < k; u1.bend.value = 0.2 * s; u1.edge.value = 0.75 * s; (film.material as THREE.ShaderMaterial).uniforms.k.value = 0.9 * (1 - ease(t, 34.45, 34.62));
      // the lens goes through the wall of the jar: the glass clears just before
      U.glass.visible = d >= ease(t, 33.75, 34.15); if (on) inRoom(t, d); W.cam = toCam(camJar(t)); return vig(W, t);
    }
    if (t < X_TANK) return vig(inRoom(t, d), t);
    if (t < X_SPACE) return vig(inTank(t, d), t);
    return vig(space.update(t), t);
  };
  return { update, bake: [{ t: 26.2, world: jarWorld }, { t: 36.4, world: room.world }, { t: 38.3, world: tank.world }, { t: 40.4, world: space.world }] };
};
