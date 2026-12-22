// Flicker and strobing test: R4's billiard break set moving for 2 s (balls up to 22 units/s, a drifting camera, dust). Not part of the film.
import * as THREE from "three";
import { billiard } from "../a/billiard";
import { gears } from "../a/gears";
import { scene } from "../a/common";
import { PAPER_MOOD } from "../kit/moods";
import { ballGeo, paperSweep } from "../kit/parts";
import type { World } from "../kit/engine";
import { ease } from "./anim";
import { Portal } from "./portal";
import type { Segment } from "./segment";
export const TEST: Segment = { id: "0_test", from: 0, to: 2, samples: 48, build: () => {
  const w = billiard(), pos = w.cam.pos, balls: { o: THREE.Object3D; p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion }[] = [];
  w.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m.geometry.type !== "BufferGeometry") return; m.geometry.computeBoundingSphere(); if (Math.abs(m.geometry.boundingSphere!.radius - 0.5) > 0.02) return; if (!m.castShadow) { o.position.y = -50; return; } const i = balls.length, a = i * 2.4; balls.push({ o, p: o.position.clone(), q: o.quaternion.clone(), v: new THREE.Vector3(Math.cos(a), 0, Math.sin(a) * 0.5).multiplyScalar(4 + (i % 7) * 3) }); });
  const ghosts: THREE.Object3D[] = []; w.scene.traverse((o) => { if (o.position.y === -50) ghosts.push(o); });
  return { update: (t, d) => { w.shutter!(d); ghosts.forEach((g) => (g.visible = false)); for (const b of balls) { const s = t - 1; b.o.position.copy(b.p).addScaledVector(b.v, s * 0.6); const L = b.v.length(); b.o.quaternion.setFromAxisAngle(new THREE.Vector3(b.v.z / L, 0, -b.v.x / L), (L * s * 0.6) / 0.5).multiply(b.q); } w.cam = { ...w.cam, pos: [pos[0] + (t - 1) * 0.8, pos[1] + (t - 1) * 0.2, pos[2]] }; return w; } };
} };

/** the portal: a marble on paper that shows the gear world; we push in until it fills the frame and carry on inside */
export const PORTAL_TEST: Segment = { id: "0_portal", from: 0, to: 2, samples: 32, build: () => {
  const B = gears(), eye = new THREE.Vector3(...B.cam.pos), A: World = { scene: scene(paperSweep()), cam: B.cam, mood: { ...PAPER_MOOD } };
  // in A the marble is at (0, 1, 0) and we come in along -z; toB puts the camera in B at its own view when we get there
  const pB = new THREE.PerspectiveCamera(); pB.position.copy(eye); pB.lookAt(...B.cam.tgt); pB.updateMatrixWorld(); const pA = new THREE.PerspectiveCamera(); pA.position.set(0, 1, 0.6); pA.updateMatrixWorld();
  const p = new Portal(B, ballGeo(0.5), pB.matrixWorld.clone().multiply(pA.matrixWorld.clone().invert()), 0.3, 0.5); p.mesh.position.set(0, 1, 0); A.scene.add(p.mesh); A.portals = [p];
  return { bake: [{ t: 0, world: A }, { t: 0, world: B }], update: (t) => { const z = 0.6 + 6 * (1 - ease(t, 0, 1.8)) ** 2, k = ease(t, 0.9, 1.4); p.refract = 0.3 * (1 - k); p.edge = 0.5 * (1 - k); A.cam = { pos: [0, 1, z], tgt: [0, 1, z - 1], fov: B.cam.fov }; if (z < 0.72) { B.cam = p.camB(A.cam); return B; } return A; } };
} };
