// World 4: the billiard table. Rack at the origin, the Orb comes in along -z from the port, the pocket is far right.
import * as THREE from "three";
import type { V3, World } from "../kit/engine";
import { appMarble, group, lathe, mat, mesh, rbox } from "../kit/parts";
import { fibre, wood } from "../kit/tex";
import { BAIZE } from "../kit/palette";
import type { App } from "../kit/assets";
import { rng } from "../kit/noise";
import { scene, seeded } from "../a/common";
import { ease, mix } from "../film/anim";
import { POCKET, POCKET_R, story, T } from "./moves";
import { camTable } from "./cams";
import { INTO, orbTable, RACK } from "./table_path";
import RIGHT from "./rack_turns.json";

const APPS: App[] = ["youtube", "chrome", "whatsapp", "instagram", "gmail", "spotify", "messages", "reddit", "photos", "telegram", "maps", "calendar", "claude", "phone", "gallery"];
/** table time of the hit */
export const HIT_S = story(T.hit);
export const makeTable = (): { world: World; update: (t: number, d: number) => void } => {
  const S = seeded("break"), weave = fibre("cloth", 16000, 5).clone(); weave.repeat.set(1 / 2.9, 1 / 2.9);
  const cloth = (rep = weave) => mat(BAIZE, { roughness: 1, bumpMap: rep, bumpScale: 1.2, sheen: 0.5, sheenColor: new THREE.Color("#7fd0a6"), sheenRoughness: 0.6, envMapIntensity: 0.2 });
  const [PX, , PZ] = POCKET, sh = new THREE.Shape(); sh.moveTo(-26, -30); sh.lineTo(22, -30); sh.lineTo(22, 22); sh.lineTo(-26, 22); sh.closePath(); const hp = new THREE.Path(); hp.absarc(PX, -PZ, POCKET_R, 0, Math.PI * 2, true); sh.holes.push(hp);
  const bg = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.09, bevelOffset: -0.09, bevelSegments: 6, curveSegments: 64 }); bg.rotateX(-Math.PI / 2); bg.translate(0, -0.39, 0);
  const s = scene(mesh(bg, cloth()));
  // the well under the pocket: leather, then nothing
  const well = mesh(lathe([[POCKET_R - 0.03, -0.12], [POCKET_R - 0.03, -0.9], [POCKET_R + 0.5, -1.6], [2.6, -4], [2.6, -14]], 96), mat("#090605", { roughness: 0.9, envMapIntensity: 0.05, side: THREE.DoubleSide }), [PX, 0, PZ]); well.castShadow = false; s.add(well);
  const balls = APPS.map((app, i) => { const m = appMarble(app), fix = new THREE.Quaternion().fromArray((RIGHT as number[][])[i] ?? [0, 0, 0, 1]); s.add(m); return { m, fix, i: i + 1 }; });
  // rails, open at the pocket's corner
  const wal = () => mat("#ffffff", { map: wood("rail", "#6B3A1F", "#2E160B"), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 });
  const rail = (len: number, over: number) => {
    const q = new THREE.Shape(); q.moveTo(0, 0); q.lineTo(0.62, 0); q.lineTo(0.62, 0.86); q.lineTo(0.2, 0.8); q.quadraticCurveTo(-0.06, 0.74, 0.02, 0.62); q.closePath();
    const g = new THREE.ExtrudeGeometry(q, { depth: len, bevelEnabled: false, curveSegments: 16 }); g.translate(0, 0, -len / 2);
    const G = group(mesh(g, cloth()), mesh(rbox(1.5, 0.95, len + over, 0.12), wal(), [1.36, 0.46, 0]));
    for (let i = 0; i < len / 2.4 - 1; i++) G.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 4), mat("#F3EBDB", { roughness: 0.3, clearcoat: 1 }), [1.4, 0.938, len / 2 - 1.8 - i * 2.4])); return G;
  };
  const LX = 24, back = PZ - 0.35, right = PX + 0.35;
  const far = rail(LX, 0); far.rotation.y = Math.PI / 2; far.position.set(PX - 1.15 - LX / 2, 0, back); const side = rail(LX, 0); side.position.set(right, 0, PZ + 1.15 + LX / 2); s.add(far, side);
  const leather = () => mat("#2a1a10", { roughness: 0.45, clearcoat: 0.4 });
  const horn = mesh(new THREE.LatheGeometry([[1.5, 0], [1.5, 0.93], [1.4, 1.04], [1.2, 1.04], [1.08, 0.92], [1.06, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 72, 0.64, 3.715), (() => { const m = leather(); m.side = THREE.DoubleSide; return m; })(), [PX, 0, PZ]); s.add(horn);
  for (const a of [0.64, 4.355]) s.add(mesh(lathe([[0.22, 0], [0.22, 0.92], [0.17, 1.01], [0, 1.04]], 32), leather(), [PX + Math.sin(a) * 1.28, 0, PZ + Math.cos(a) * 1.28]));
  s.add(mesh(rbox(2.2, 0.95, 2.2, 0.3), wal(), [PX + 2.3, 0.44, PZ - 2.3]));
  // the lamp over the table
  const bar = mesh(new THREE.CylinderGeometry(0.05, 0.05, 11, 24), mat("#C8973F", { metalness: 1, roughness: 0.25 }), [0.4, 4.75, -3.6], false); bar.rotation.z = Math.PI / 2; s.add(bar);
  for (const x of [-3.2, 0.4, 4.0]) {
    const shade = mesh(lathe([[1.02, 0], [1.05, 0.03], [0.98, 0.22], [0.72, 0.5], [0.3, 0.68], [0.14, 0.74], [0.14, 0.95], [0, 0.97]], 96), mat("#12573c", { roughness: 0.18, clearcoat: 1, side: THREE.DoubleSide }), [x, 3.82, -3.6], false);
    const lit = mesh(new THREE.CircleGeometry(0.97, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe2a8").multiplyScalar(2.2), side: THREE.DoubleSide, fog: false }), [x, 3.86, -3.6], false); lit.rotation.x = Math.PI / 2; s.add(shade, lit);
  }
  // blue chalk, thrown up by the hit: real dust, new grains on every pass inside the same ragged jets
  const jets = Array.from({ length: 60 }, () => { const a = S.range(-Math.PI, Math.PI), up = S.range(0.05, 1.2); return { d: new THREE.Vector3(Math.cos(a), up, Math.sin(a) * 0.9).normalize(), l: 0.5 + 1.5 * Math.pow(S.r(), 1.6), w: S.range(0.06, 0.2) }; });
  const N = 3000, dm = mat("#5AA9E6", { roughness: 1, envMapIntensity: 0.4, emissive: "#2C6FA8", emissiveIntensity: 0.35 }), dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), dm, N); dust.castShadow = false; dust.frustumCulled = false; s.add(dust);
  const K = new THREE.Matrix4(), at: V3 = [0.05, 0.5, 0.5];
  const chalk = (t: number, d: number) => {
    const eye = camTable(t);
    const x = story(t) - HIT_S; dust.visible = x > 0 && x < 0.62; if (!dust.visible) return; const grow = 1 - Math.exp(-x * 17), thin = 1 - ease(x, 0.12, 0.6), r = rng(`dust${d.toFixed(5)}`), g = () => (r() + r() + r() - 1.5) * 1.3; dust.count = Math.round(N * Math.max(0.02, thin));
    for (let i = 0; i < dust.count; i++) { const j = jets[Math.floor(r() * jets.length)], q = Math.pow(r(), 0.8), w = (j.w * (0.35 + q) * (0.35 + grow * 0.9) + x * 0.4), k0 = (0.005 + 0.009 * r()) * (0.5 + 0.5 * grow), l = j.l * grow * 1.15 * q, X = at[0] + j.d.x * l + g() * w, Y = Math.max(0.01, at[1] + j.d.y * l - 1.5 * x * x + g() * w), Z = at[2] + j.d.z * l + g() * w, k = k0 * Math.min(1, Math.max(0, Math.hypot(X - eye[0], Y - eye[1], Z - eye[2]) - 0.7) / 1.4); K.makeScale(k, k, k).setPosition(X, Y, Z); dust.setMatrixAt(i, K); }
    dust.instanceMatrix.needsUpdate = true;
  };
  // the lamp's own pool of light on the Orb; in the pocket it is the only light left
  const spot = new THREE.SpotLight("#ffeccb", 5.2, 0, 0.2, 0.9, 0); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = 1; spot.shadow.camera.far = 16; spot.shadow.radius = 5; s.add(spot, spot.target);
  const world: World = {
    scene: s, cam: { pos: [0, 0, 0], tgt: [0, 0, 1], fov: 63 }, probe: { at: [-0.3, 0.9, 1.6], hide: [dust] },
    mood: {
      bg: "#07100c",
      env: { top: "#20302a", mid: "#16201b", bot: "#07130d", i: 1, panels: [{ dir: [0.05, 1, 0.0], w: 18, h: 5, c: "#fff0d2", i: 8 }, { dir: [-0.9, 0.7, 0.9], w: 5, h: 5, c: "#fff0d2", i: 2.5 }, { dir: [0.9, 0.35, -0.8], w: 3, h: 8, c: "#bfe3ff", i: 1.6 }] },
      key: { c: "#fff0d4", i: 2.5, dir: [-0.28, 1, 0.22], soft: 0.13 }, dome: { top: "#ffeed0", side: "#8fae9c", i: 1.0 }, bounce: { c: "#4c9a74", i: 0.9 }, rim: { c: "#cfe6ff", i: 0.7, dir: [0.5, 0.5, -1] },
      fog: ["#07100c", 9, 26], shadow: { at: [1, 0, 0], area: 9 }, vignette: 0.46, exposure: 1.02,
    },
  };
  const o = new THREE.Object3D(); let hemi: THREE.HemisphereLight | null = null, rim: THREE.DirectionalLight | null = null;
  return { world, update: (t, d) => {
    const st = story(t); for (const b of balls) { RACK.at(b.i, st, o); b.m.position.copy(o.position); b.m.quaternion.copy(o.quaternion).multiply(b.fix); }
    chalk(t, d); const p = orbTable(t), k = ease(t, 15.82, 16.08), m = world.mood;
    spot.position.set(p[0] + mix(-1.2, INTO[0] * 3.4 - 0.9, k), p[1] + 6.5, p[2] + mix(2.4, INTO[2] * 3.4, k)); spot.target.position.set(...p); spot.intensity = mix(5.2, 5.6, k); spot.castShadow = k < 0.05; spot.updateMatrixWorld(); spot.target.updateMatrixWorld();
    m.key.i = mix(2.5, 0.0, k); m.dome.i = mix(1, 0.05, k); m.vignette = mix(0.46, 0.75, k); m.shadow!.at = [mix(p[0], 0.5, 0.3), 0, mix(p[2], -2, 0.35)];
    s.environmentIntensity = mix(1, 0.16, k);
    if (!hemi) s.traverse((x) => { if ((x as THREE.HemisphereLight).isHemisphereLight) hemi = x as THREE.HemisphereLight; if ((x as THREE.DirectionalLight).isDirectionalLight && !x.castShadow) rim = x as THREE.DirectionalLight; });
    if (hemi) hemi.intensity = mix(0.9, 0.05, k); if (rim) rim.intensity = mix(0.7, 0.12, k);
  } };
};
