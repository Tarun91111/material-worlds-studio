// World 1: part 1's endless paper grid. The 9 x 6 cells above the Orb's cell fall open like a trapdoor and every icon pours off as a marble. Below: a paper sheet with one giant empty cell, the skylight.
import * as THREE from "three";
import type { World } from "../kit/engine";
import { group, mat, mesh, roundRect } from "../kit/parts";
import { appMorph } from "../film/morph";
import { readBake, BakeFile } from "../film/bake";
import { ease, mix, mix3 } from "../film/anim";
import { appFor } from "../a/common";
import { fibre } from "../kit/tex";
import { appMarble } from "../kit/parts";
import { open } from "../s1/seams";
import DATA from "./pour.json";
import { HINGE, PY, SKY, SLAB, tilt } from "./moves";
import { lift, tilePos, TILES, tileTurn } from "./pour";
export const POUR = readBake(DATA as BakeFile);
/** app of a trapdoor cell, as part 1 lays them out */
export const appOf = (c: number, r: number) => appFor(c + 6 + 4, r + 6);

/** the sheet with the giant cell; `half` = half its size */
export const slab = (half: number, color = "#E6DFD2") => {
  const sh = roundRect(half * 2, half * 2, 1.2, SKY.x, -SKY.z); sh.holes.push(roundRect(SKY.w, SKY.d, SKY.r, SKY.x, -SKY.z, THREE.Path) as unknown as THREE.Path);
  const g = new THREE.ExtrudeGeometry(sh, { depth: SLAB - 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelOffset: -0.05, bevelSegments: 4, curveSegments: 24 }); g.translate(0, 0, 0.05); g.rotateX(-Math.PI / 2);
  const m = mesh(g, mat(color, { roughness: 1, bumpMap: fibre("tray"), bumpScale: 0.7, envMapIntensity: 0.25 }), [0, PY - SLAB, 0]); m.castShadow = false; return m;
};
/** the opening itself, where the other world shows */
export const skyGeo = () => { const g = new THREE.ShapeGeometry(roundRect(SKY.w + 0.04, SKY.d + 0.04, SKY.r, SKY.x, -SKY.z), 24); g.rotateX(-Math.PI / 2); g.translate(0, PY - SLAB + 0.02, 0); return g; };

export const makeGrid = () => {
  const live = open(), first = live.update(8.59, 0), s = first.scene, U = s.userData as { orb: THREE.Mesh; face: (f: object) => void; endless: THREE.Group; door: THREE.Mesh; below: THREE.Mesh };
  const [lat, tileSet, floor] = U.endless.children as [THREE.Mesh, THREE.Group, THREE.Mesh];
  // the part that falls: same meshes, cut out with clipping planes, so nothing on screen changes while it is shut
  const N = [[1, 0, 0, 6.75], [-1, 0, 0, 6.75], [0, 0, 1, 8.25], [0, 0, -1, 0.75]].map(([x, y, z, d]) => new THREE.Plane(new THREE.Vector3(x, y, z), d));
  const inn = N.map((p) => p.clone()), out = N.map((p) => p.clone().negate());
  const cut = (m: THREE.Mesh, planes: THREE.Plane[], inter: boolean) => { const q = (m.material as THREE.MeshPhysicalMaterial).clone(); q.clippingPlanes = planes; q.clipIntersection = inter; q.clipShadows = true; return q; };
  const door = group(), body = group(); door.position.set(0, 0, HINGE); body.position.set(0, 0, -HINGE); door.add(body);
  for (const m of [lat, floor]) { const c = m.clone(); c.material = cut(m, inn, false); c.position.add(U.endless.position); body.add(c); m.material = cut(m, out, true); m.castShadow = true; }
  body.add(U.door);
  // paper edges, hidden inside the walls until the door opens
  const edge = (host: THREE.Object3D, k: number) => { const m = mat("#E6DFD2", { roughness: 1, envMapIntensity: 0.25 }), h = 0.385, y = 0.096, w = 0.09, o = 0.052 * k; host.add(mesh(new THREE.BoxGeometry(13.5 + 2 * o, h, w), m, [0, y, 0.75 + o]), mesh(new THREE.BoxGeometry(13.5 + 2 * o, h, w), m, [0, y, -8.25 - o]), mesh(new THREE.BoxGeometry(w, h, 9 + 2 * o), m, [6.75 + o, y, -3.75]), mesh(new THREE.BoxGeometry(w, h, 9 + 2 * o), m, [-6.75 - o, y, -3.75])); };
  edge(body, -1); const rim = group(); edge(rim, 1); s.add(door, rim);
  // the tiles that pour: part 1's tile until it moves, then the morph, then the marble
  const cells = TILES.map((q, i) => {
    const old = tileSet.children.find((o) => Math.abs(o.position.x + U.endless.position.x - q.at[0]) < 0.01 && Math.abs(o.position.z + U.endless.position.z - q.at[2]) < 0.01)!, app = appFor((q.c + 6) + 4, q.r + 6), m = appMorph(app);
    s.add(m.obj); return { q, i, old, app, m, at: old.position.clone() };
  });
  for (const c of cells) { tileSet.remove(c.old); c.old.position.set(...c.q.at).y = 0.062; body.add(c.old); }
  const sheet = slab(32), solid = U.below; s.add(sheet);
  let hemi: THREE.HemisphereLight | null = null; const M = new THREE.Matrix4(), qt = new THREE.Quaternion();
  const casters: THREE.Object3D[] = [lat, floor, ...tileSet.children, rim];
  /** everything but the Orb and the camera; returns the World */
  const update = (t: number, d: number, frameT: number): World => {
    const w = live.update(Math.min(t, 8.8), d), a = tilt(t); door.rotation.x = a; door.updateMatrixWorld(true);
    M.copy(body.matrixWorld); inn.forEach((p, i) => p.copy(N[i]).applyMatrix4(M));
    U.door.rotation.x = Math.max(U.door.rotation.x, 1.5 * ease(t, 8.6, 8.78));
    const lit = d >= ease(t, 8.68, 8.96, "lin"); for (const o of casters) { o.castShadow = lit && t < 8.96; o.traverse((x) => { x.castShadow = o.castShadow; }); }
    for (const c of cells) {
      const on = t >= c.q.t0; c.old.visible = !on; c.m.obj.visible = on; if (!on) continue;
      c.m.set(lift(c.q, Math.min(frameT, c.q.t1)).k); if (frameT > c.q.t1 - 0.004) c.m.set(1);
      if (t < c.q.t1) { c.m.obj.position.set(...tilePos(c.q, t)); c.m.obj.quaternion.copy(tileTurn(t, qt)); } else { POUR.at(c.i, t, c.m.obj); if (c.m.obj.position.y < PY - SLAB - 0.6) c.m.obj.visible = false; }
    }
    solid.visible = t < 9.12; sheet.visible = !solid.visible;
    const m = w.mood, k = ease(t, 8.66, 9.2);
    m.key.dir = mix3([-1, 0.66, 0.42], [-0.75, 0.9, 1.1], k); m.key.i = mix(2.6, 2.5, k); m.key.soft = mix(0.05, 0.08, k); m.dome.i = mix(1, 1.1, k); m.vignette = mix(0.2, 0.26, k); m.shadow = { at: mix3([0, 0, 0], [0, Math.max(-6, -14 * (t - 8.9)), 0], ease(t, 8.9, 9.2)), area: 9 };
    if (!hemi) s.traverse((o) => { if ((o as THREE.HemisphereLight).isHemisphereLight) hemi = o as THREE.HemisphereLight; }); if (hemi) hemi.intensity = mix(0.5, 1.9, k);
    const f = s.fog as THREE.Fog; f.near = mix(8, 13, k); f.far = mix(22, 34, k);
    return w;
  };
  return { world: first, orb: U.orb, face: U.face, update, first: live };
};
/** marbles that have come through the skylight, for the pinball world */
export const rain = () => { const ms = TILES.map((q, i) => { const m = appMarble(appOf(q.c, q.r)); m.visible = false; return { m, i, t1: q.t1 }; }); return { list: ms.map((x) => x.m), at: (t: number) => { for (const x of ms) { x.m.visible = t > x.t1 && t > 9.4; if (!x.m.visible) continue; POUR.at(x.i, t, x.m); if (x.m.position.y > PY + 0.6 || x.m.position.y < -25) x.m.visible = false; } } }; };

