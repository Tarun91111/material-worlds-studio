// R4: the instant the Orb breaks the rack.
import * as THREE from "three";
import type { V3, World } from "../kit/engine";
import { streak } from "../kit/moods";
import { appMarble, group, lathe, mat, mesh, orb, rbox } from "../kit/parts";
import { fibre, wood } from "../kit/tex";
import { BAIZE } from "../kit/palette";
import { App } from "../kit/assets";
import { rng } from "../kit/noise";
import { face, scene, seeded } from "./common";

/** where every ball is a moment after the hit; y above 0.5 is in the air */
const BURST: [App, number, number, number][] = [
  ["gmail", 1.5, 1.3, 1.5], ["youtube", -1.95, 1.2, -0.65], ["messages", 1.3, 1.75, -1.6],
  ["chrome", 1.9, 0.5, -0.75], ["whatsapp", -1.6, 0.5, -2.4], ["claude", 3.6, 0.5, -1.9], ["calendar", 2.45, 0.5, -4.2], ["spotify", -3.1, 0.5, -3.5], ["photos", -0.95, 1.3, -4.4],
  ["instagram", 3.1, 0.5, 0.3], ["reddit", -1.7, 0.5, 1.05], ["telegram", 5.2, 0.5, -2.6], ["maps", 5.0, 0.5, -5.0], ["phone", -4.5, 0.5, -4.6], ["gallery", -2.4, 0.5, -5.2],
];
const HIT = new THREE.Vector3(0.45, 0.5, -0.2);

export const billiard = (): World => {
  const S = seeded("break"), cam: V3 = [-0.45, 0.62, 3.05], at: V3 = [0, 0.5, 0], from: V3 = [-0.75, 0.5, 0.1];
  const weave = fibre("cloth", 16000, 5).clone(); weave.repeat.set(14, 14);
  const cloth = () => mat(BAIZE, { roughness: 1, bumpMap: weave, bumpScale: 1.2, sheen: 0.5, sheenColor: new THREE.Color("#7fd0a6"), sheenRoughness: 0.6, envMapIntensity: 0.2 });
  const bed = mesh(new THREE.PlaneGeometry(40, 40), cloth()); bed.rotation.x = -Math.PI / 2;
  const s = scene(bed);
  const balls = BURST.map(([app, x, y, z]) => {
    const p: V3 = [x, y, z], m = appMarble(app, "gloss", p), cal = app === "calendar"; // a number must stay readable
    face(m, cam, cal ? [0, 0, 0.1] : [S.range(-0.35, 0.25), S.range(-0.35, 0.35), S.range(-0.5, 0.5)]);
    const d = new THREE.Vector3(...p).sub(HIT), L = d.length(); d.normalize().multiplyScalar(Math.min(z > 0 ? 0.3 : 0.85, 0.3 * L));
    const k = streak(m, [x - d.x, Math.max(0.5, y - d.y), z - d.z], p, 0.5, cam); s.add(m, k.ghost); return k;
  });
  const o = orb({ mood: "happy", at, facing: [cam[0] + 0.35, 0.72, cam[2]], lean: 0.12 }), ok = streak(o, from, at, 0.5, cam); s.add(o, ok.ghost);
  // the puff of blue chalk: every pass scatters new grains through the same ragged cloud, so the average is real dust with light and shade in it
  const jets = Array.from({ length: 54 }, () => { const a = S.range(-Math.PI, Math.PI), up = S.range(0.02, 1.1); return { d: new THREE.Vector3(Math.cos(a), up, Math.sin(a) * 0.8).normalize(), l: 0.45 + 1.35 * Math.pow(S.r(), 1.6), w: S.range(0.06, 0.2) }; });
  const N = 3200, dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), mat("#5AA9E6", { roughness: 1, envMapIntensity: 0.4, emissive: "#2C6FA8", emissiveIntensity: 0.35 }), N); dust.castShadow = false; dust.frustumCulled = false; s.add(dust);
  const T = new THREE.Matrix4(), scatter = (u: number) => {
    const r = rng(`dust${u.toFixed(5)}`), g = () => (r() + r() + r() - 1.5) * 1.3;
    for (let i = 0; i < N; i++) { const j = jets[Math.floor(r() * jets.length)], t = Math.pow(r(), 0.8), w = j.w * (0.35 + t), k = 0.006 + 0.012 * r(); T.makeScale(k, k, k).setPosition(HIT.x + j.d.x * j.l * t + g() * w, Math.max(0.01, HIT.y + j.d.y * j.l * t + g() * w), HIT.z + j.d.z * j.l * t + g() * w); dust.setMatrixAt(i, T); }
    dust.instanceMatrix.needsUpdate = true;
  };
  scatter(0);
  // the lamp's own pool of light, on the Orb
  const spot = new THREE.SpotLight("#ffeccb", 5.2, 0, 0.2, 0.9, 0); spot.position.set(-1.2, 7, 2.4); spot.target.position.set(...at); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = 1; spot.shadow.camera.far = 14; spot.shadow.radius = 5; s.add(spot, spot.target);
  // rail: cloth cushion, walnut, ivory sights, and a pocket in the corner
  const wal = () => mat("#ffffff", { map: wood("rail", "#6B3A1F", "#2E160B"), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 });
  const rail = (len: number) => {
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.62, 0); sh.lineTo(0.62, 0.86); sh.lineTo(0.2, 0.8); sh.quadraticCurveTo(-0.06, 0.74, 0.02, 0.62); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false, curveSegments: 16 }); g.translate(0, 0, -len / 2);
    const G = group(mesh(g, cloth()), mesh(rbox(1.5, 0.95, len + 2, 0.12), wal(), [1.36, 0.46, 0]));
    for (let i = -4; i <= 4; i++) G.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 4), mat("#F3EBDB", { roughness: 0.3, clearcoat: 1 }), [1.4, 0.938, i * 2.4]));
    return G;
  };
  const r1 = rail(24); r1.rotation.y = Math.PI / 2; r1.position.set(-4.0, 0, -6.4);
  const r2 = rail(24); r2.position.set(9.6, 0, 6.8);
  const hole = mesh(new THREE.CircleGeometry(0.92, 64).rotateX(-Math.PI / 2), mat("#020202", { roughness: 1, envMapIntensity: 0 }), [0, 0.012, 0]);
  const pocket = group(hole, mesh(lathe([[1.3, 0], [1.3, 0.94], [1.2, 1.04], [1.0, 1.02], [0.92, 0.9], [0.9, 0]], 64), mat("#1b120c", { roughness: 0.5, clearcoat: 0.3 }))); pocket.position.set(9.3, 0, -6.1);
  s.add(r1, r2, pocket);
  // the lamp over the table: a brass bar and three green glass shades, lit inside
  const bar = mesh(new THREE.CylinderGeometry(0.05, 0.05, 9, 24), mat("#C8973F", { metalness: 1, roughness: 0.25 }), [1.2, 4.35, -2.6], false); bar.rotation.z = Math.PI / 2; s.add(bar);
  for (const x of [-1.9, 1.2, 4.3]) {
    const shade = mesh(lathe([[1.02, 0], [1.05, 0.03], [0.98, 0.22], [0.72, 0.5], [0.3, 0.68], [0.14, 0.74], [0.14, 0.95], [0, 0.97]], 96), mat("#12573c", { roughness: 0.18, clearcoat: 1, side: THREE.DoubleSide }), [x, 3.42, -2.6], false);
    const lit = mesh(new THREE.CircleGeometry(0.97, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe2a8").multiplyScalar(2.2), side: THREE.DoubleSide, fog: false }), [x, 3.46, -2.6], false); lit.rotation.x = Math.PI / 2; s.add(shade, lit);
  }
  return {
    scene: s, probe: { at: [0, 0.9, 1.0], hide: [o, ok.ghost, dust] },
    shutter: (u) => { ok.at(u); balls.forEach((q) => q.at(u)); scatter(u); },
    cam: { pos: cam, tgt: [0.5, 0.98, -0.6], fov: 63, roll: -0.3, focus: [0, 0.5, 0.45], lens: 0.028 },
    mood: {
      bg: "#07100c",
      env: { top: "#20302a", mid: "#16201b", bot: "#07130d", i: 1, panels: [{ dir: [0.05, 1, 0.0], w: 18, h: 5, c: "#fff0d2", i: 8 }, { dir: [-0.9, 0.7, 0.9], w: 5, h: 5, c: "#fff0d2", i: 2.5 }, { dir: [0.9, 0.35, -0.8], w: 3, h: 8, c: "#bfe3ff", i: 1.6 }] },
      key: { c: "#fff0d4", i: 2.5, dir: [-0.28, 1, 0.22], soft: 0.13 }, dome: { top: "#ffeed0", side: "#8fae9c", i: 1.0 }, bounce: { c: "#4c9a74", i: 0.9 }, rim: { c: "#cfe6ff", i: 0.7, dir: [0.5, 0.5, -1] },
      fog: ["#07100c", 6.5, 17], shadow: { at: [1, 0, 0], area: 8 }, vignette: 0.5, exposure: 1.02,
    },
  };
};
