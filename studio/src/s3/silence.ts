// R8 and R9: white paper, silence, then the fall into the jar. The silence is a set of its own (light straight from above, so the shadow lies under the Orb);
// in the middle of the fall it dissolves into part 1's own jar scene, with the Orb and the camera in the same place in both.
import * as THREE from "three";
import type { V3, World } from "../kit/engine";
import { jar, makeCam, orbLanding } from "../s1/seams";
import { ease, mix, mix3 } from "../film/anim";
import { blinks, orbActor, type Face } from "../film/orb";
import { paperSweep } from "../kit/parts";
import { PAPER_MOOD } from "../kit/moods";
import { scene } from "../a/common";
import { add3, arr, faceTo, path, toCam, unit, vec } from "../s2/rig";
import { camCandy, CROSS, MOUTH, MOUTH_D, MOUTH_P, orbCandy, timeAt } from "./candy";

/** the Orb hangs where part 1's fall has its highest point */
export const APEX = 22.37, HANG = orbLanding(APEX).p;
const FLY = unit([-0.176, -0.03, -0.98]), STOP = 0.36, SPEED = 14.6, BACK = 6.2, FLOOR = HANG[1] - 4.7;
/** the still camera of the silence */
export const EYE = add3(HANG, FLY, -BACK);
const MJ = add3(EYE, FLY, -(SPEED * STOP) / 3);
const basis = (d: V3, p: V3) => { const x = vec(d), z = x.clone().cross(new THREE.Vector3(0, 1, 0)).normalize(), y = z.clone().cross(x); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(...p); };
/** candy machine to jar scene, mouth on mouth */
export const TO_JAR = basis(FLY, MJ).multiply(basis(MOUTH_D, MOUTH_P).invert());
const P = (v: V3): V3 => arr(vec(v).applyMatrix4(TO_JAR)), Dr = (v: V3): V3 => arr(vec(v).transformDirection(TO_JAR));
export const OUT = timeAt(MOUTH), REST = 22.0;
const vel = (f: (t: number) => V3, t: number): V3 => add3(f(t), f(t - 2e-3), -1).map((v) => v / 2e-3) as V3;
const mapped = (t: number) => P(orbCandy(t)), brake = path([{ t: OUT, p: mapped(OUT), v: vel(mapped, OUT) }, { t: REST, p: HANG, v: [0, 0, 0] }]);
export const orbJar = (t: number): V3 => (t < OUT ? mapped(t) : t < REST ? brake(t) : t < APEX ? add3(HANG, [0, 1, 0], 0.035 * Math.sin((Math.PI * (t - REST)) / (APEX - REST)) ** 2) : orbLanding(t).p);
/* the camera: out of the pipe with its own speed, stops dead soft, stays still, then swings down with the fall to part 1's camera */
const camB = (t: number): V3 => P(camCandy(t).slice(0, 3) as V3), slow = path([{ t: CROSS, p: camB(CROSS), v: vel(camB, CROSS) }, { t: CROSS + STOP + 0.06, p: EYE, v: [0, 0, 0] }]);
const J = makeCam([0, 1, 1])(23.59), SHADOW: V3 = [HANG[0], FLOOR, HANG[2]], LOOK = add3(EYE, unit(add3(unit(add3(HANG, EYE, -1)), unit(add3(SHADOW, EYE, -1)))), 5), SW0 = 22.42, SW1 = 23.16;
const cc = camCandy(CROSS), up0 = Dr([cc[6], cc[7], cc[8]]), aim0 = add3(P([cc[3], cc[4], cc[5]]), orbCandy(CROSS) && orbJar(CROSS), -1);
const polar = (p: V3) => ({ a: Math.atan2(p[0], p[2]), r: Math.hypot(p[0], p[2]), y: p[1] }), pE = polar(EYE), pJ = polar(J.pos);
export const camJar = (t: number): number[] => {
  if (t < SW0) {
    const k = ease(t, CROSS, 21.62, "smoother"), tgt = mix3(add3(orbJar(t), aim0, 1 - k), LOOK, k);
    return [...slow(Math.min(t, CROSS + STOP + 0.06)), ...tgt, ...mix3(up0, [0, 1, 0], ease(t, CROSS, 21.5)), mix(66, 54, k), 0.004];
  }
  const k = ease(t, SW0, SW1, "smoother"), a = mix(pE.a, pJ.a, k), r = Math.exp(mix(Math.log(pE.r), Math.log(pJ.r), k)), y = mix(pE.y, pJ.y, k);
  const follow = mix3(LOOK, orbJar(t), ease(t, SW0, 22.8) * 0.8), tgt = mix3(follow, J.tgt, ease(t, 22.62, SW1, "smoother"));
  return [Math.sin(a) * r, y, Math.cos(a) * r, ...tgt, 0, 1, 0, mix(54, J.fov, k), 0.004 * (1 - k)];
};
const face = (t: number): Face => {
  if (t < 23.19) return { look: [0, -0.75 * ease(t, 22.36, 22.5) * (1 - ease(t, 22.95, 23.1))], wide: 1, open: blinks(t, [20.93, 22.16]) * (1 - ease(t, 23.14, 23.19)) };
  if (t < 23.46) return { look: [0, -0.2], happy: true, smile: 1, open: t < 23.235 ? 0 : blinks(t, [23.46]) };
  return { look: [0, -0.3], smile: 1, wide: 0, open: blinks(t, [23.46]) };
};
/** 0 the white set, 1 part 1's jar scene */
export const jarIn = (t: number) => ease(t, 22.52, 22.65);
export const makeSilence = () => {
  const live = jar(), world = live.update(23.59, 0), ch = world.scene.children, u = world.scene.userData as { orb: THREE.Mesh; face: (f: Face) => void }, stand = ch[4], ph = ch[5], q = new THREE.Quaternion(), own = new THREE.Quaternion();
  if (ch[3] !== u.orb) throw new Error("part 1's jar scene has another order now");
  const o = orbActor(), sweep = paperSweep("#F6F4EF", 26, 40, 18); sweep.position.y = FLOOR; { const m = sweep.material as THREE.MeshPhysicalMaterial; m.emissive.set("#F6F4EF"); m.emissiveIntensity = 0.12; }
  const empty: World = { scene: scene(sweep, o.obj), cam: world.cam, mood: { ...PAPER_MOOD, bg: "#F6F4EF", key: { c: "#fffaf2", i: 1.8, dir: [-0.12, 1, 0.1], soft: 0.055 }, dome: { top: "#ffffff", side: "#fbf8f2", i: 1.5 }, bounce: { c: "#efebe3", i: 0.7 }, shadow: { at: [0, FLOOR + 2.4, 0], area: 6 }, vignette: 0.1 } };
  const update = (t: number, d: number): World => {
    live.update(t, d); const mine = t < 23.59; stand.visible = ph.visible = !mine; if (!mine) return world;
    const c = camJar(t), p = orbJar(t), k = jarIn(t); own.copy(u.orb.quaternion); faceTo(p, [c[0], c[1], c[2]], [c[6], c[7], c[8]], 0.06 * ease(t, 21.3, 21.8) * (1 - ease(t, 22.6, 23)), q); q.slerp(own, ease(t, 22.75, 23.12));
    for (const b of [u.orb, o.obj]) { b.position.set(...p); b.quaternion.copy(q); } u.face(face(t)); o.face(face(t));
    const W = d < k ? world : empty; world.mood.vignette = empty.mood.vignette = mix(0.1, 0.17, k); W.mood.exposure = 1; W.cam = t < SW1 ? toCam(c, t < SW0 ? p : undefined) : J; return W;
  };
  return { world, empty, update };
};
