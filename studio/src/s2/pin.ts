// World 2: the pinball table under the skylight. Built level (cloth at y = 0) in a group that leans 6 degrees.
import * as THREE from "three";
import type { V3, World } from "../kit/engine";
import { group, inkMat, lathe, mat, mesh, rbox, roundRect } from "../kit/parts";
import { wood } from "../kit/tex";
import { scene } from "../a/common";
import { bumper, chrome, dent, flipper, IVORY, post, TEAL } from "../a/pinball";
import { BUMPERS, flipAngle, FLIP, N1, N2, N3, orbFall, T, TBL, toTable } from "./moves";
import { rain, slab } from "./grid";

const HITS = [T.b1, T.b2, T.b3], NS = [N1, N2, N3];
/** how deep the rubber is pressed in, 0..1 of 0.17; swings out and back afterwards */
export const press = (i: number, t: number) => { const p = toTable(orbFall(t)), b = BUMPERS[i], d = Math.hypot(p[0] - b[0], p[2] - b[2]), in0 = Math.max(0, 1.7 - d) / 0.17, s = t - HITS[i] - 0.035; return s < 0 || in0 > 0.05 ? in0 : -0.42 * Math.exp(-s * 13) * Math.sin(s * 62); };
export const makePin = (): { world: World; update: (t: number) => void } => {
  const W = 7.4, g = group(); g.matrixAutoUpdate = false; g.matrix.copy(TBL);
  const fl = new THREE.PlaneGeometry(W * 2, 24), uv = fl.getAttribute("uv"); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.2, uv.getY(i) * 2.4);
  const floor = mesh(fl, mat("#ffffff", { map: wood("maple", "#E9C993", "#C79A5E"), roughness: 0.34, clearcoat: 0.75, clearcoatRoughness: 0.08, envMapIntensity: 0.55 })); floor.rotation.x = -Math.PI / 2; g.add(floor);
  // bumpers whose rubber can give way: the dent is a morph target
  const rings = BUMPERS.map((at, i) => {
    const b = bumper(at, 1), ring = b.children.find((o) => ((o as THREE.Mesh).geometry as THREE.BufferGeometry).type === "TorusGeometry") as THREE.Mesh, geo = new THREE.TorusGeometry(1.0, 0.2, 32, 192), hit = geo.clone(), n = NS[i];
    dent(hit, Math.atan2(-n[2], n[0]), 0.17); geo.morphAttributes.position = [hit.getAttribute("position") as THREE.BufferAttribute]; geo.morphAttributes.normal = [hit.getAttribute("normal") as THREE.BufferAttribute]; ring.geometry = geo; ring.updateMorphTargets(); g.add(b); return { ring, b };
  });
  const L = flipper(FLIP.L, 0), R = flipper(FLIP.R, Math.PI); g.add(L, R);
  for (const p of [[-4.9, 0, -4.6], [4.9, 0, -2.4], [5.2, 0, -7.4], [-5.2, 0, -7.2], [-4.6, 0, 1.5], [4.6, 0, 1.5], [0, 0, -7.6]] as V3[]) g.add(post(p));
  const inlay = (q: THREE.BufferGeometry, c: string, p: V3, rz = 0) => { const m = mesh(q, mat(c, { roughness: 0.4, clearcoat: 0.75, clearcoatRoughness: 0.08, envMapIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }), p); m.castShadow = false; m.rotation.set(-Math.PI / 2, 0, rz); g.add(m); };
  for (const p of BUMPERS) { inlay(new THREE.RingGeometry(1.5, 1.6, 128), TEAL, [p[0], 0.003, p[2]]); inlay(new THREE.RingGeometry(1.7, 1.74, 128), "#5a3a20", [p[0], 0.003, p[2]]); }
  const tri = new THREE.Shape(); tri.moveTo(-0.3, -0.2); tri.lineTo(0.3, -0.2); tri.lineTo(0, 0.32); tri.closePath();
  for (let i = 0; i < 7; i++) inlay(new THREE.ShapeGeometry(tri), i % 2 ? "#E3A63C" : TEAL, [0, 0.003, 3.4 - i * 1.15]);
  for (const s of [-1, 1]) inlay(new THREE.RingGeometry(2.5, 2.62, 96, 1, s > 0 ? 0 : Math.PI, Math.PI), "#E3A63C", [0, 0.003, 3.6 - s * 0.0], Math.PI / 2);
  // cabinet
  const wal = () => mat("#ffffff", { map: wood("walnut", "#7A4A2B", "#3A2013"), roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.1 });
  g.add(mesh(rbox(W * 2 + 1.6, 1.9, 0.8, 0.14), wal(), [0, 0.75, -11]), mesh(rbox(0.8, 1.9, 24, 0.14), wal(), [-W, 0.75, 0]), mesh(rbox(0.8, 1.9, 24, 0.14), wal(), [W, 0.75, 0]), mesh(rbox(W * 2 + 1.6, 1.9, 0.8, 0.14), wal(), [0, 0.75, 9.4]));
  const arch = (r: number, y: number) => { const p = Array.from({ length: 41 }, (_, i) => { const a = Math.PI * (i / 40); return new THREE.Vector3(Math.cos(a) * r, y, -4.4 - Math.sin(a) * (r - 0.7)); }); p.unshift(new THREE.Vector3(r, y, 0)); p.push(new THREE.Vector3(-r, y, 0)); return new THREE.CatmullRomCurve3(p, false, "centripetal"); };
  g.add(mesh(new THREE.TubeGeometry(arch(6.3, 0.75), 240, 0.08, 16), chrome()), mesh(new THREE.TubeGeometry(arch(6.55, 0.3), 240, 0.34, 20), inkMat()));
  // the player's end: guide rails into the flippers, and an ivory apron
  const rail = (pts: V3[], r: number, y: number, m: THREE.Material) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], y, p[2])), false, "centripetal"), 80, r, 16), m);
  for (const s of [-1, 1]) { const p: V3[] = [[s * 6.3, 0, 0], [s * 6.3, 0, 2.2], [s * 5.7, 0, 3.4], [s * 3.6, 0, 4.72]]; g.add(rail(p, 0.08, 0.72, chrome()), rail(p.map(([x, y, z]) => [x + s * 0.12, y, z + 0.1] as V3), 0.22, 0.24, inkMat())); }
  const ap = roundRect(9.6, 2.0, 0.4), ag = new THREE.ExtrudeGeometry(ap, { depth: 0.5, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 16 }); ag.rotateX(-Math.PI / 2);
  g.add(mesh(ag, mat(IVORY, { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }), [0, 0.02, 8.0]), mesh(rbox(8.6, 0.05, 0.16, 0.02), mat(TEAL, { roughness: 0.35, clearcoat: 1 }), [0, 0.6, 7.5]), mesh(lathe([[0, 0], [0.3, 0], [0.3, 0.08], [0.2, 0.16], [0, 0.17]], 40), chrome(), [-4.2, 0.57, 8.2]), mesh(lathe([[0, 0], [0.3, 0], [0.3, 0.08], [0.2, 0.16], [0, 0.17]], 40), chrome(), [4.2, 0.57, 8.2]));
  const drops = rain(), s = scene(g, slab(5.6, "#EFE9DD"), ...drops.list);
  const world: World = {
    scene: s, cam: { pos: [0, 0, 0], tgt: [0, 0, 1], fov: 60 }, probe: { at: [TBL.elements[12] + 0.1, TBL.elements[13] + 1.2, TBL.elements[14] - 0.5] },
    mood: {
      bg: "#24160f", bg2: "#3a2416",
      env: { top: "#4a3222", mid: "#2c1c12", bot: "#120b07", i: 1, panels: [{ dir: [-0.6, 1, 0.3], w: 12, h: 5, c: "#ffe3b8", i: 7 }, { dir: [0.9, 0.5, -0.6], w: 3, h: 9, c: "#cfe6ff", i: 3 }, { dir: [0.2, 0.4, 1], w: 14, h: 4, c: "#ffcf95", i: 1.6 }] },
      key: { c: "#ffdfae", i: 2.7, dir: [-0.65, 1, 0.35], soft: 0.09 }, dome: { top: "#ffe9cf", side: "#c98f5e", i: 0.95 }, bounce: { c: "#c9925a", i: 0.9 },
      shadow: { at: [TBL.elements[12], TBL.elements[13], TBL.elements[14]], area: 9 }, vignette: 0.36, exposure: 1.02,
    },
  };
  return { world, update: (t) => {
    rings.forEach((r, i) => { const k = press(i, t); r.ring.morphTargetInfluences![0] = k; r.b.children[3].position.y = r.b.children[4].position.y = r.b.children[5].position.y = -0.12 * Math.max(0, k); });
    L.rotation.y = -flipAngle(t); R.rotation.y = Math.PI + flipAngle(t); drops.at(t);
    const o = orbFall(t); world.mood.shadow!.at = [o[0] * 0.5, TBL.elements[13], TBL.elements[14] + (o[2] - TBL.elements[14]) * 0.6];
  } };
};

