// "The Run", first half: paper grid, pinball, clockwork, billiards, in one unbroken shot. The camera flies through real openings (film/portal.ts); between pinball and clockwork the Orb's red fills the lens.
import * as THREE from "three";
import type { V3, World } from "../kit/engine";
import type { Live } from "../film/segment";
import { clamp, ease, keys, mix } from "../film/anim";
import { blinks, orbActor, Face } from "../film/orb";
import { Portal } from "../film/portal";
import { camFall, camGear, camTable } from "./cams";
import { makeGrid, skyGeo } from "./grid";
import { makePin } from "./pin";
import { makeTable } from "./table";
import { makeWorks } from "./works";
import { C1, C2, C3, CATCH, G2T, LAND, N1, N2, N3, orbFall, orbGear, PORT, PORT_R, PY, SKY, SLAB, T, T2G, TBL } from "./moves";
import { orbTable } from "./table_path";
import { add3, arr, dist3, faceTo, toCam, unit, vec } from "./rig";

/* ── how the Orb turns: its face looks at the camera, and between two moments it rolls whole turns, without slipping ── */
type Spin = { a: number; b: number; axis: V3; turns: number; way: (t: number) => number };
const along = (f: (t: number) => V3, a: number, b: number) => { const n = 80, L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + dist3(f(a + ((b - a) * (i - 1)) / n), f(a + ((b - a) * i) / n))); return (t: number) => { const x = clamp((t - a) / (b - a)) * n, i = Math.min(n - 1, Math.floor(x)); return (L[i] + (L[i + 1] - L[i]) * (x - i)) / L[n]; }; };
const axisOf = (a: V3, b: V3, m?: THREE.Matrix4): V3 => { const v = new THREE.Vector3(b[2] - a[2], 0, -(b[0] - a[0])).normalize(); if (m) v.transformDirection(m); return arr(v); };
const spins = (f: (t: number) => V3, l: [number, number, V3, number][]): Spin[] => l.map(([a, b, axis, turns]) => ({ a, b, axis, turns, way: along(f, a, b) }));
const FALLSPIN = spins(orbFall, [[T.land + 0.02, T.b1, axisOf(LAND, C1, TBL), 1], [T.b1, T.b2, axisOf(C1, C2, TBL), 1], [T.b2, T.b3, axisOf(C2, C3, TBL), 1], [T.b3, T.catch, axisOf(C3, CATCH, TBL), 3]]);
const A0 = 14.33, A1 = T.hit, B0 = 15.18, B1 = T.lip + 0.04, TABLESPIN = spins(orbTable, [[A0, A1, axisOf(orbTable(A0), orbTable(A1)), 1], [B0, B1, axisOf(orbTable(B0), orbTable(B1)), 2]]);
// On the way to the pocket it rolls once, catches itself with a short rock, and slides on with its face to us: with a second roll it was a plain red ball for half a second.
const ROLL2 = TABLESPIN[1], ONCE = (() => { let a = B0, b = B1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (ROLL2.way(m) < 0.5) a = m; else b = m; } return a; })(), W2 = ((ROLL2.way(ONCE) - ROLL2.way(ONCE - 0.01)) / 0.01) * 4 * Math.PI;
const roll2 = ROLL2.way; ROLL2.way = (t) => { if (t < ONCE) return roll2(t); const x = t - ONCE; return 0.5 + ((W2 / 15) * Math.sin(15 * x) * Math.exp(-11 * x) * (1 - ease(t, B1 - 0.1, B1))) / (4 * Math.PI); };
const turn = (q: THREE.Quaternion, t: number, l: Spin[]) => { for (const s of l) if (t > s.a && t < s.b) q.premultiply(new THREE.Quaternion().setFromAxisAngle(vec(s.axis), s.way(t) * s.turns * Math.PI * 2)); return q; };

/* ── squash: flat along n by k ── */
const pulse = (t: number, at: number, up = 0.035, down = 0.09) => (t < at ? clamp(1 - (at - t) / up) : Math.exp(-(t - at) / (down * 0.45)) * Math.cos(((t - at) / down) * 2.2));
const inW = (n: V3): V3 => arr(vec(n).transformDirection(TBL));
const QZ = new THREE.Quaternion(), S = new THREE.Matrix4(), R = new THREE.Matrix4(), RI = new THREE.Matrix4(), Q = new THREE.Matrix4();
const put = (o: THREE.Object3D, p: V3, q: THREE.Quaternion, n: V3 | null, k: number) => {
  o.matrixAutoUpdate = false; o.position.set(...p); o.matrix.makeRotationFromQuaternion(q);
  if (n && Math.abs(k) > 1e-3) { QZ.setFromUnitVectors(new THREE.Vector3(0, 0, 1), vec(n).normalize()); R.makeRotationFromQuaternion(QZ); RI.copy(R).invert(); const w = 1 / Math.sqrt(1 - k); S.makeScale(w, w, 1 - k); Q.copy(R).multiply(S).multiply(RI); o.matrix.premultiply(Q); }
  o.matrix.setPosition(...p); o.matrixWorldNeedsUpdate = true;
};

/* ── the face, one mood per world ── */
const lx = keys([[8.6, 0], [9.2, 0], [9.9, -0.1], [10.12, 0], [10.3, 0.6], [10.5, 0.4], [10.62, -0.7], [10.8, -0.5], [10.92, 0.6], [11.2, 0], [12.1, 0], [12.4, 0.1], [12.62, 0.8], [12.95, 0.5], [13.1, -0.2], [13.35, 0], [13.55, 0.7], [13.8, 0.6], [14.05, 0], [16.1, 0]]);
const ly = keys([[8.6, 0.3], [9.0, 0.2], [9.8, 0], [10.0, -0.6], [10.15, -0.4], [10.3, 0], [11.45, 0.1], [12.1, 0], [12.4, -0.5], [12.62, 0.5], [12.95, 0.6], [13.15, -0.4], [13.35, 0.1], [13.55, 0.6], [13.85, 0.3], [14.1, 0], [15.75, 0], [15.9, 0.5], [16.1, 0.6]]);
const face = (t: number): Face => {
  const look: [number, number] = [lx(t), ly(t)];
  if (t < 9.95) { const joy = t > 9.17; return { look, happy: joy && t < 9.88, open: blinks(t, [9.17, 9.88]), wide: joy ? 1 : 1 }; } // startled, then delighted
  if (t < 12.07) { const hit = Math.max(...[T.b1, T.b2, T.b3].map((b) => (t > b - 0.02 && t < b + 0.1 ? 1 : 0))); return { look, wide: 1, open: hit ? 0.45 : blinks(t, [11.5]) }; } // wide-eyed, wincing at every bumper
  if (t < 13.97) return { look, wide: 1 - 0.58 * ease(t, 12.12, 12.4), smile: 0, open: blinks(t, [13.18]) * mix(1, 0.8, ease(t, 12.7, 12.8) * (1 - ease(t, 12.9, 13.0))) }; // worried
  if (t < T.lip - 0.06) { const glad = t > T.hit + 0.03; return { look, wide: 0, smile: 1, happy: glad, open: glad ? 1 : 0.62 }; } // determined, then triumphant
  return { look, wide: ease(t, T.lip - 0.06, T.lip + 0.04), open: 1 };
};
const lean = keys([[8.9, 0], [9.3, 0.16], [9.7, -0.12], [10.1, 0], [11.4, 0.1], [11.6, -0.1], [11.9, 0.06], [12.07, 0.06], [12.4, -0.2], [12.8, 0.25], [13.13, -0.3], [13.4, 0.15], [13.75, -0.1], [14.1, 0], [14.6, 0], [14.8, -0.12], [15.1, -0.1], [15.3, 0], [15.75, 0], [16.1, 0.12]]);

/** state of the Orb and the camera at any moment, for the scene and for the neighbours */
export const stateAt = (t: number) => {
  const sp = t < T.red ? "fall" : t < 14.0 ? "gear" : "table", p = sp === "fall" ? orbFall(t) : sp === "gear" ? orbGear(t) : orbTable(t), c = sp === "fall" ? camFall(t) : sp === "gear" ? camGear(t) : camTable(t);
  return { space: sp, p, c };
};
const N0 = inW([0, 1, 0]), HITS: [number, V3, number, number?][] = [[T.land, N0, 0.16], [T.b1, inW(N1), 0.17], [T.b2, inW(N2), 0.17], [T.b3, inW(N3), 0.17], [T.flip + 0.015, inW([0.2, 0, -1]), 0.12]];

/** only for other cuts of the film (src/short): another lens in the same worlds. `cam` gets the film's own 11 numbers; `asp` = width / height of the picture */
export type Alt = { cam: (c: number[], t: number, space: "fall" | "gear" | "table") => number[]; asp: number };
export const run = (alt?: Alt): Live => {
  const grid = makeGrid(), pin = makePin(), works = makeWorks(), table = makeTable(), oP = orbActor(), oW = orbActor(), oT = orbActor();
  pin.world.scene.add(oP.obj); works.world.scene.add(oW.obj); table.world.scene.add(oT.obj); pin.world.probe!.hide = [oP.obj]; works.world.probe!.hide = [oW.obj]; table.world.probe!.hide!.push(oT.obj);
  for (const m of oW.obj.material) { m.clearcoatRoughness = 0.28; m.roughness = 0.5; } // brass light is hard: a softer coat keeps square glints off the face
  // openings
  const down = new Portal(pin.world, skyGeo()), sky = new Portal(grid.world, skyGeo()), port = new Portal(table.world, new THREE.CircleGeometry(PORT_R + 0.05, 96), G2T);
  for (const p of [down, sky, port]) { p.material.side = THREE.DoubleSide; p.mesh.castShadow = false; } port.mesh.position.set(PORT[0], PORT[1], PORT[2] - 0.3);
  grid.world.scene.add(down.mesh); grid.world.portals = [down]; pin.world.scene.add(sky.mesh); pin.world.portals = [sky]; works.world.scene.add(port.mesh); works.world.portals = [port];
  const eye = new THREE.PerspectiveCamera(60, alt?.asp ?? 16 / 9, 0.05, 400), v = new THREE.Vector3();
  const seen = (c: World["cam"], pts: V3[]) => { eye.fov = c.fov; eye.updateProjectionMatrix(); eye.position.set(...c.pos); eye.lookAt(...c.tgt); eye.rotateZ(c.roll ?? 0); eye.updateMatrixWorld(); return pts.some((p) => { v.set(...p).applyMatrix4(eye.matrixWorldInverse); if (v.z > -0.05) return false; v.applyMatrix4(eye.projectionMatrix); return Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15; }); };
  const skyPts: V3[] = []; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) skyPts.push([SKY.x + (i / 6 - 0.5) * SKY.w, PY - SLAB, SKY.z + (j / 6 - 0.5) * SKY.d]);
  const portPts: V3[] = []; for (let i = 0; i < 24; i++) for (const r of [0, 0.5, 1]) portPts.push([PORT[0] + Math.cos(i * 0.2618) * PORT_R * r, PORT[1] + Math.sin(i * 0.2618) * PORT_R * r, PORT[2]]);
  const q = new THREE.Quaternion(), qp = new THREE.Quaternion(), TQ = new THREE.Quaternion().setFromRotationMatrix(T2G);

  const update = (t: number, d: number): World => {
    const frameT = Math.round(t * 30) / 30, f = face(t);
    if (t < T.red && !(t > 12.035 && d < (t - 12.035) / 0.035)) {
      const c = alt ? alt.cam(camFall(t), t, "fall") : camFall(t), p = orbFall(t), above = c[1] > PY - SLAB, cam = toCam(c, p), W = above ? grid.world : pin.world;
      const needSky = !above && t < 12 && seen(cam, skyPts), needGrid = above || needSky, needPin = !above || t > 9.12;
      sky.on = needSky; sky.mesh.visible = !above; down.on = down.mesh.visible = above && t > 9.12;
      if (needGrid) grid.update(t, d, frameT); if (needPin) pin.update(t);
      const e = [c[0], c[1], c[2]] as V3; faceTo(p, e, [c[6], c[7], c[8]], lean(t), q);
      if (t < 8.96) { qp.copy(grid.orb.quaternion); q.slerpQuaternions(qp, q, ease(t, 8.6, 8.95)); }
      turn(q, t, FALLSPIN); let n: V3 | null = null, k = 0; for (const h of HITS) { const x = pulse(t, h[0]) * h[2]; if (t > h[0] - 0.05 && t < h[0] + 0.2) { n = h[1]; k = x; } }
      if (t > T.lens - 0.03) { n = unit(add3(p, e, -1)); k = 0.1 * pulse(t, T.lens, 0.03, 0.12); }
      if (needGrid) { put(grid.orb, p, q, n, k); grid.face(f); } if (needPin) { put(oP.obj, p, q, n, k); oP.face(f); }
      pin.world.mood.vignette = mix(0.26, 0.38, ease(t, 9.6, 10.1)); W.cam = cam; return W;
    }
    const cg = camGear(t), inGear = t < 13.9 || cg[2] > PORT[2] - 0.3; let c = alt ? alt.cam(inGear ? cg : camTable(t), t, inGear ? "gear" : "table") : inGear ? cg : camTable(t), p = inGear ? (t < T.port ? orbGear(t) : arr(vec(orbTable(t)).applyMatrix4(T2G))) : orbTable(t);
    const cam = toCam(c, p), e = [c[0], c[1], c[2]] as V3; port.on = inGear && t > 13.2 && seen(cam, portPts);
    faceTo(p, e, [c[6], c[7], c[8]], lean(t), q); let n: V3 | null = null, k = 0;
    const s = (at: number, dir: V3, a: number) => { if (t > at - 0.05 && t < at + 0.2) { n = dir; k = a * pulse(t, at); } };
    if (inGear) { s(T.tooth, unit(add3(orbGear(T.tooth), [0, 0, 0.12], -1)), 0.14); s(T.mesh, unit([p[0], p[1], 0]), 0.1); s(T.catchB, unit(add3(p, orbGear(T.squeeze), -1)), 0.08); if (t < 12.12) { n = unit(add3(p, e, -1)); k = 0.1 * pulse(t, T.lens, 0.03, 0.12); } } else { s(14.31, [0, 1, 0], 0.12); s(T.hit, [0, 0, 1], 0.1); }
    if (inGear) { works.update(t); works.world.mood.shadow!.at = [p[0], p[1], 0]; works.world.mood.exposure = mix(1.08, 1.02, ease(t, 13.6, 14.1)); works.world.mood.vignette = 0.42; put(oW.obj, p, q, n, k); oW.face(f); }
    if (!inGear || port.on) {
      table.update(t, d); const pt = t < T.port ? arr(vec(orbGear(t)).applyMatrix4(G2T)) : orbTable(t); qp.copy(q); if (inGear) qp.premultiply(TQ.clone().invert()); else turn(qp, t, TABLESPIN);
      put(oT.obj, pt, qp, inGear ? null : n, k); oT.face(f); if (t < 14.3) table.world.mood.vignette = 0.44;
    }
    const W = inGear ? works.world : table.world; W.cam = cam; return W;
  };
  return { update, bake: [{ t: 8.59, world: grid.world }, { t: 10.3, world: pin.world }, { t: 12.7, world: works.world }, { t: 14.45, world: table.world }] };
};

