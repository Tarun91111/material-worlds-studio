// The next world grows out of the phone: an opening (Portal) that swells from the phone's middle until it fills the picture. The phone and the Orb stand at the same place on both sides.
import * as THREE from "three";
import type { V3, World } from "../kit/engine";
import { Portal } from "../film/portal";
import { ballGeo, glassFilm, group, mat, roundRect } from "../kit/parts";
import { wood } from "../kit/tex";
import { cam8, clamp, ease, H, HALF, mix, phoneAt, W } from "./moves";
export type Kind = "ball" | "screen" | "rack";
const tri = (s: number, S: typeof THREE.Shape | typeof THREE.Path = THREE.Shape) => { const g = new S() as THREE.Shape, r = 0.16 * s, P = [0, 1, 2].map((i) => { const a = Math.PI / 2 + (i * 2 * Math.PI) / 3; return new THREE.Vector2(Math.cos(a) * s, Math.sin(a) * s); }); P.forEach((p, i) => { const a = P[(i + 2) % 3].clone().sub(p).normalize(), b = P[(i + 1) % 3].clone().sub(p).normalize(), u = p.clone().addScaledVector(a, r), v = p.clone().addScaledVector(b, r); if (i) g.lineTo(u.x, u.y); else g.moveTo(u.x, u.y); g.quadraticCurveTo(p.x, p.y, v.x, v.y); }); g.closePath(); return g; };
const ring = (o: THREE.Shape, h: THREE.Path, m: THREE.Material) => { o.holes.push(h); const x = new THREE.Mesh(new THREE.ShapeGeometry(o, 24), m); return x; };
export const iris = (from: World, to: World, kind: Kind, offA: V3, offB: V3, g: number, e: number) => {
  const geo = kind === "ball" ? ballGeo(1, 2, 1, 128) : kind === "screen" ? new THREE.ShapeGeometry(roundRect(W, H, 0.42), 24) : new THREE.ShapeGeometry(tri(1), 24);
  const p = new Portal(to, geo, new THREE.Matrix4().makeTranslation(offB[0] - offA[0], offB[1] - offA[1], offB[2] - offA[2]), kind === "ball" ? 0.05 : 0, kind === "ball" ? 0.4 : 0), top = (m: THREE.Mesh, o: number) => { const x = m.material as THREE.Material; x.depthTest = false; x.depthWrite = false; x.transparent = true; m.renderOrder = o; m.castShadow = m.receiveShadow = false; m.frustumCulled = false; return m; };
  const obj = group(top(p.mesh, 900)); const film = glassFilm(THREE.FrontSide, 0.55); film.specularIntensity = 0.4; if (kind === "ball") obj.add(top(new THREE.Mesh(geo, film), 901));
  if (kind === "screen") obj.add(top(ring(roundRect(W + 0.16, H + 0.16, 0.5), roundRect(W, H, 0.42, 0, 0, THREE.Path) as unknown as THREE.Path, mat("#17171b", { roughness: 0.3, clearcoat: 1 })), 901));
  if (kind === "rack") obj.add(top(ring(tri(1.1), tri(1, THREE.Path) as unknown as THREE.Path, mat("#ffffff", { map: wood("rackrim", "#B8742F", "#6B3A1F"), roughness: 0.4, clearcoat: 0.7 })), 901));
  obj.visible = false; from.scene.add(obj); (from.portals ??= []).push(p);
  const C = new THREE.PerspectiveCamera();
  return { g, e, obj, portal: p, /** true once B fills the picture */ update: (t: number) => {
    const x = clamp((t - g) / (e - g)), on = x > 0 && x < 1; p.on = on; obj.visible = on; if (!on) return x >= 1;
    const q = phoneAt(t), v = cam8(t); C.position.set(v[0], v[1], v[2]); C.lookAt(v[3], v[4], v[5]); obj.position.set(q.p[0] + offA[0], q.p[1] + HALF + offA[1], q.p[2] + offA[2]); obj.quaternion.copy(C.quaternion);
    const k = x * x * (1.6 - 0.6 * x); obj.scale.setScalar(kind === "ball" ? 0.02 + k * 11.5 : kind === "screen" ? mix(0.02, 6.4, k) : 0.02 + k * 24); if (kind === "ball") { p.refract = 0.05 * (1 - 0.7 * x); const f = 1 - ease(x, 0.25, 0.6); film.envMapIntensity = 0.2 * f; film.specularIntensity = 0.4 * f; } return false;
  } };
};
