// First and last place: the paper stage. In: part 7's 42 marbles make room, a slot opens, the phone rises. Out: ten phones on one arc.
import * as THREE from "three";
import type { V3, World } from "../kit/engine";
import { mat, mesh, paperSweep, roundRect } from "../kit/parts";
import { PAPER_MOOD } from "../kit/moods";
import { rollBy } from "../film/anim";
import { relax, scene } from "../a/common";
import { FR, makeStage } from "../s7/seams";
import { MID, place } from "../s7/moves";
import { ANCHOR, ease, FAN, mix, phoneAt, TEN, tenAt } from "./moves";
import { phone8 } from "./screen";
/** where the 42 go: two wings, left and right of the phone (phone space) */
export const WINGS = (() => { const p = Array.from({ length: 42 }, (_, k): V3 => { const q = place(k), x = q[0] - MID[0], z = q[2] - MID[2], r = Math.hypot(x, z), f = Math.atan2(x, z), s = f < 0 ? -1 : 1, a = s * (1.0 + (Math.abs(f) / Math.PI) * 1.35), R = 5.2 + r * 0.72; return [Math.sin(a) * R, FR, Math.cos(a) * R - 0.8]; }); return relax(p, FR * 2 * 1.08, [], -1e9, 600).map((q) => [q[0], FR, q[2]] as V3); })();
export const goAt = (k: number) => { const q = place(k); return 64.52 + 0.012 * Math.hypot(q[0] - MID[0], q[2]) + 0.02 * ((k * 7) % 5); };
export const makeStage8 = () => {
  const K = makeStage(), W = K.world, slot = mesh(new THREE.ShapeGeometry(roundRect(1, 1, 0.12)).rotateX(-Math.PI / 2), mat("#1c1a1c", { roughness: 1, envMapIntensity: 0 }), [MID[0], 0.006, MID[2]], false), lip = mesh(new THREE.ShapeGeometry(roundRect(1, 1, 0.12)).rotateX(-Math.PI / 2), mat("#CFC8BA", { roughness: 1, envMapIntensity: 0.2 }), [MID[0], 0.003, MID[2]], false); slot.receiveShadow = lip.receiveShadow = true; W.scene.add(slot, lip); K.apps.forEach((a) => (a.visible = false));
  const update = (t: number) => {
    K.update(Math.min(t, 65.6)); K.orb.obj.visible = false; K.apps.forEach((a) => (a.visible = false));
    if (t > 64.5) K.marbles.forEach((m, k) => { const a = place(k), b = WINGS[k], g = goAt(k), x = ease(t, g, g + 0.85, "out") * 0.5 + 0.5 * ease(t, g, g + 0.95), dx = (b[0] - (a[0] - MID[0])) * x, dz = (b[2] - (a[2] - MID[2])) * x; m.obj.position.set(a[0] + dx, FR, a[2] + dz); rollBy(m.obj.quaternion, dx, dz, FR); });
    const o = ease(t, 64.62, 64.86, "out"), hug = ease(t, 65.5, 65.95), shut = ease(t, 70.34, 70.5), w = 3.36 + 0.3 - 0.22 * hug, d = (0.38 + 0.36 - 0.3 * hug) * (1 - shut); slot.visible = lip.visible = o > 0 && shut < 1; slot.scale.set(w * o, 1, d * Math.max(0.05, o)); lip.scale.set(w * o + 0.14, 1, d * Math.max(0.05, o) + 0.14);
    const k = ease(t, 64.5, 65.4); W.mood.shadow = { at: [MID[0], 1.5 * k, 0], area: mix(12, 10.5, k) }; W.mood.vignette = 0.14; void phoneAt;
  };
  return { world: W, update };
};
export const makeTen = () => {
  const s = scene(paperSweep(undefined, 60, 60)), ph = TEN.map((n, i) => { if (i === ANCHOR) return null; const p = phone8(); s.add(p.obj); return { p, i, n }; }), world: World = { scene: s, cam: { pos: [0, 5, 14], tgt: [0, 3, 0], fov: 30 }, mood: { ...PAPER_MOOD, shadow: { at: [2, 1.5, 3], area: 22 } } };
  if (ph.length !== 10 || new Set(TEN).size !== 10) throw new Error("ten different drawers");
  const update = (t: number) => { const tilt = phoneAt(t).tilt; for (const q of ph) { if (!q) continue; const a = tenAt(q.i, t); q.p.obj.position.set(...a.p); q.p.obj.rotation.y = a.yaw; q.p.tip.rotation.x = tilt; q.p.show(`drawer_${q.n}`, 0); } const k = ease(t, 82.5, 83.2); world.mood.shadow = { at: [2 * k, 1.5, 6 * k], area: mix(12, 23, k) }; void FAN; };
  return { world, update, phones: ph };
};
