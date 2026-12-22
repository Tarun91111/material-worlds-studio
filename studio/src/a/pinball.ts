// R2: the Orb slams into a bumper on a maple playfield.
import * as THREE from "three";
import type { V3, World } from "../kit/engine";
import { behind, curtain, dull, lerp3 } from "../kit/moods";
import { group, inkMat, lathe, mat, mesh, orb, rbox } from "../kit/parts";
import { wood } from "../kit/tex";
import { scene } from "./common";

export const IVORY = "#F1E7D3", RUBBER = "#8E1B17", TEAL = "#1F7F6C";
/** where the Orb is, and the side of bumper 0 it presses into (torus space, before it is laid flat) */
const AT: V3 = [0.38, 0.5, -0.17], HIT = Math.atan2(-(AT[2] + 0.7), AT[0] - 1.85);
export const chrome = () => mat("#d8d8d8", { metalness: 1, roughness: 0.12 });

/** press a dent into a rubber ring, on the side that faces angle `a` (seen from above); the rubber bulges up and down where it gives */
export const dent = (g: THREE.BufferGeometry, a: number, depth: number) => {
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), d = Math.atan2(Math.sin(Math.atan2(y, x) - a), Math.cos(Math.atan2(y, x) - a)), k = Math.exp(-Math.pow(d / 0.4, 2)), out = Math.max(0, Math.min(1, (r - 0.82) / 0.38)), side = Math.exp(-Math.pow((Math.abs(d) - 0.68) / 0.2, 2)) * 0.1; const n = r - depth * k * out + side * out; p.setXYZ(i, (x / r) * n, (y / r) * n, p.getZ(i) * (1 + 0.45 * k)); }
  g.computeVertexNormals(); return g;
};
export const bumper = (at: V3, i: number) => {
  const body = mesh(lathe([[0, 0], [1.02, 0], [1.02, 0.12], [0.92, 0.17], [0.84, 0.3], [0.84, 0.78], [0.92, 0.9], [0, 0.9]], 96), mat(IVORY, { roughness: 0.35, clearcoat: 0.8 }));
  const skirt = mesh(lathe([[0.8, 0.01], [1.2, 0.01], [1.22, 0.05], [1.18, 0.09], [0.8, 0.16]], 96), inkMat());
  const tor = new THREE.TorusGeometry(1.0, 0.2, 40, 256); if (i === 0) dent(tor, HIT, 0.17);
  const ring = mesh(tor, mat(RUBBER, { roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 }), [0, 0.52, 0]); ring.rotation.x = Math.PI / 2;
  const cap = mesh(lathe([[0, 0.89], [1.0, 0.89], [1.13, 0.92], [1.15, 0.98], [1.08, 1.05], [0.75, 1.17], [0.35, 1.23], [0, 1.24]], 128), mat(IVORY, { roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.03 }));
  const band = mesh(lathe([[0.86, 1.13], [0.84, 1.155], [0.64, 1.205], [0.61, 1.19]], 128), mat(TEAL, { roughness: 0.35, clearcoat: 1 }));
  const nut = mesh(lathe([[0.27, 1.17], [0.27, 1.25], [0.19, 1.25], [0.19, 1.3], [0.16, 1.37], [0.08, 1.41], [0, 1.42]], 48), chrome());
  const g = group(body, skirt, ring, cap, band, nut); g.position.set(...at); return g;
};
export const post = (at: V3) => {
  const r = mesh(new THREE.TorusGeometry(0.12, 0.07, 16, 40), mat("#E9DFCB", { roughness: 0.6 }), [0, 0.45, 0]); r.rotation.x = Math.PI / 2;
  const g = group(mesh(lathe([[0.07, 0], [0.07, 0.62], [0.1, 0.72], [0.08, 0.79], [0, 0.8]], 32), chrome()), r); g.position.set(...at); return g;
};
export const flipper = (at: V3, ang: number) => {
  const L = 2.5, R0 = 0.42, R1 = 0.22, s = new THREE.Shape(), a = Math.asin((R0 - R1) / L);
  s.absarc(0, 0, R0, Math.PI / 2 - a, Math.PI * 1.5 + a, false); s.absarc(L, 0, R1, -Math.PI / 2 - a, Math.PI / 2 + a, false); s.closePath();
  const ex = (d: number, b: number, o: number) => { const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: o, bevelSegments: 6, curveSegments: 40 }); g.rotateX(-Math.PI / 2); return g; };
  const g = group(
    mesh(ex(0.5, 0.05, -0.05), mat(IVORY, { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 }), [0, 0.12, 0]),
    mesh(ex(0.16, 0.07, 0.03), mat(RUBBER, { roughness: 0.6 }), [0, 0.29, 0]),
    mesh(lathe([[0.17, 0.6], [0.17, 0.83], [0.12, 0.89], [0, 0.9]], 40), chrome()),
  );
  g.position.set(...at); g.rotation.y = ang; return g;
};

export const pinball = (): World => {
  const bumpers: V3[] = [[1.85, 0, -0.7], [-2.35, 0, -3.5], [2.2, 0, -5.4]], A = bumpers[0];
  const at = AT, from: V3 = [-0.75, 0.5, 0.0], far = Math.hypot(AT[0] + 0.7, 0.82, AT[2] - 3.05) + 0.1, cam: V3 = [-0.7, 1.32, 3.05], W = 7.4;
  // squashed by the hit: flat along the line to the bumper
  const o = orb({ mood: "startled", look: [0.6, 0.1], facing: [-0.35, 0.3, 4], lean: -0.2 });
  o.updateMatrix(); o.matrixAutoUpdate = false;
  const ang = Math.atan2(at[2] - A[2], A[0] - at[0]);
  const pose = new THREE.Matrix4().makeRotationY(ang).multiply(new THREE.Matrix4().makeScale(0.9, 1.05, 1.06)).multiply(new THREE.Matrix4().makeRotationY(-ang)).multiply(o.matrix.clone());
  const place = (p: V3) => { o.matrix.makeTranslation(...p).multiply(pose); o.matrixWorldNeedsUpdate = true; };
  place(at);
  const gh = dull(o); gh.matrixAutoUpdate = false;
  const smear = (u: number) => { gh.visible = u >= 0.2; gh.matrix.makeTranslation(...behind(lerp3(from, at, 0.95 * curtain(u, 0.2)), far, cam)).multiply(pose); gh.matrixWorldNeedsUpdate = true; };

  const fl = new THREE.PlaneGeometry(W * 2, 24), uv = fl.getAttribute("uv"); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.2, uv.getY(i) * 2.4);
  const floor = mesh(fl, mat("#ffffff", { map: wood("maple", "#E9C993", "#C79A5E"), roughness: 0.34, clearcoat: 0.75, clearcoatRoughness: 0.08, envMapIntensity: 0.55 })); floor.rotation.x = -Math.PI / 2;
  const flip = flipper([-2.35, 0, 1.55], -0.1); flip.scale.setScalar(0.68);
  const s = scene(floor, o, gh, ...bumpers.map(bumper), flip, post([-4.6, 0, -1.2]), post([4.4, 0, -2.6]), post([4.9, 0, -3.5]));
  // inlaid rings round the bumpers and a lane of arrows leading to them
  const inlay = (g: THREE.BufferGeometry, c: string, p: V3, rz = 0) => { const m = mesh(g, mat(c, { roughness: 0.4, clearcoat: 0.75, clearcoatRoughness: 0.08, envMapIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }), p); m.castShadow = false; m.rotation.set(-Math.PI / 2, 0, rz); s.add(m); };
  for (const p of bumpers) { inlay(new THREE.RingGeometry(1.5, 1.6, 128), TEAL, [p[0], 0.003, p[2]]); inlay(new THREE.RingGeometry(1.7, 1.74, 128), "#5a3a20", [p[0], 0.003, p[2]]); }
  const tri = new THREE.Shape(); tri.moveTo(-0.3, -0.2); tri.lineTo(0.3, -0.2); tri.lineTo(0, 0.32); tri.closePath();
  for (let i = 0; i < 4; i++) inlay(new THREE.ShapeGeometry(tri), i % 2 ? "#E3A63C" : TEAL, [0.0 - i * 0.05, 0.003, -1.9 - i * 0.95], 0.05);
  // cabinet
  const wal = () => mat("#ffffff", { map: wood("walnut", "#7A4A2B", "#3A2013"), roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.1 });
  s.add(mesh(rbox(W * 2 + 1.6, 1.9, 0.8, 0.14), wal(), [0, 0.75, -11]), mesh(rbox(0.8, 1.9, 24, 0.14), wal(), [-W, 0.75, 0]), mesh(rbox(0.8, 1.9, 24, 0.14), wal(), [W, 0.75, 0]));
  // the top arch: an ink band with a chrome guide rail on it
  const arch = (r: number, y: number) => { const p = Array.from({ length: 41 }, (_, i) => { const a = Math.PI * (i / 40); return new THREE.Vector3(Math.cos(a) * r, y, -4.4 - Math.sin(a) * (r - 0.7)); }); p.unshift(new THREE.Vector3(r, y, 0)); p.push(new THREE.Vector3(-r, y, 0)); return new THREE.CatmullRomCurve3(p, false, "centripetal"); };
  s.add(mesh(new THREE.TubeGeometry(arch(6.3, 0.75), 240, 0.08, 16), chrome()), mesh(new THREE.TubeGeometry(arch(6.55, 0.3), 240, 0.34, 20), inkMat()));

  return {
    scene: s, shutter: smear,
    cam: { pos: cam, tgt: [0.2, 0.4, -0.9], fov: 58, roll: 0.22, focus: at, lens: 0.045 }, probe: { at: [0.1, 0.9, 0.2], hide: [o, gh] },
    mood: {
      bg: "#24160f", bg2: "#3a2416",
      env: { top: "#4a3222", mid: "#2c1c12", bot: "#120b07", i: 1, panels: [{ dir: [-0.6, 1, 0.3], w: 12, h: 5, c: "#ffe3b8", i: 7 }, { dir: [0.9, 0.5, -0.6], w: 3, h: 9, c: "#cfe6ff", i: 3 }, { dir: [0.2, 0.4, 1], w: 14, h: 4, c: "#ffcf95", i: 1.6 }] },
      key: { c: "#ffdfae", i: 2.7, dir: [-0.65, 1, 0.35], soft: 0.09 }, dome: { top: "#ffe9cf", side: "#c98f5e", i: 0.95 }, bounce: { c: "#a8733f", i: 0.5 },
      shadow: { at: [0, 0, -1.5], area: 9 }, vignette: 0.42, exposure: 1.02,
    },
  };
};
