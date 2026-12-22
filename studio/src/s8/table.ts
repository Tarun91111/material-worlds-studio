// The rack drawer in 3D: a billiard table round the phone. The Orb knocks the rack away to the left, a fresh one slides in from behind the phone in its wooden triangle.
import * as THREE from "three";
import type { App } from "../kit/assets";
import type { V3, World } from "../kit/engine";
import { readBake, type BakeFile } from "../film/bake";
import { appMarble, group, lathe, mat, mesh, rbox } from "../kit/parts";
import { BAIZE } from "../kit/palette";
import { fibre, wood } from "../kit/tex";
import { rollBy } from "../film/anim";
import { scene } from "../a/common";
import DATA from "./break.json";
import { clamp, ease, eye8, FLICK, mix, RACK } from "./moves";
const ONE: App[] = ["brave", "calculator", "calendar", "camera", "chrome", "claude", "clock", "messages", "gallery", "phone", "firefox", "whatsapp", "gmail", "spotify", "instagram"];
const TWO: App[] = ["maps", "messages", "phone", "photos", "play", "reddit", "settings", "spotify", "telegram", "whatsapp", "youtube", "ytmusic", "chrome", "gmail", "calendar"];
const seat = (i: number): V3 => { let r = 0, k = i; while (k > r) { k -= r + 1; r++; } return [(k - r / 2) * 1.006, 0, (r - 2) * 0.872]; };
export const SLIDE = { a: 81.42, b: 81.98 }, LIFT = { a: 82.06, b: 82.4 };
/** middle of the new rack: in from the right, behind the phone, then forward to its spot */
export const newRack = (t: number): V3 => { const x = clamp((t - SLIDE.a) / (SLIDE.b - SLIDE.a)), k = 1 - (1 - x) ** 2.4; return [mix(15, RACK[0], k), 0.5, mix(-5.2, RACK[2], ease(k, 0.68, 1))]; };
const frameGeo = () => { const tri = (s: number, S: typeof THREE.Shape | typeof THREE.Path) => { const g = new S() as THREE.Shape, P: [number, number][] = [[0, 2.45 * s], [2.75 * s, -2.32 * s], [-2.75 * s, -2.32 * s]], V = P.map((p) => new THREE.Vector2(...p)), r = 0.55 * s; V.forEach((p, i) => { const a = V[(i + 2) % 3].clone().sub(p).normalize(), b = V[(i + 1) % 3].clone().sub(p).normalize(), u = p.clone().addScaledVector(a, r), v = p.clone().addScaledVector(b, r); if (i) g.lineTo(u.x, u.y); else g.moveTo(u.x, u.y); g.quadraticCurveTo(p.x, p.y, v.x, v.y); }); g.closePath(); return g; };
  const o = tri(1.32, THREE.Shape); o.holes.push(tri(1.2, THREE.Path) as unknown as THREE.Path); const g = new THREE.ExtrudeGeometry(o, { depth: 0.42, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 16 }); g.rotateX(-Math.PI / 2); return g; };
export const makeTable8 = () => {
  const weave = fibre("cloth", 16000, 5).clone(); weave.repeat.set(14, 14); const cloth = () => mat(BAIZE, { roughness: 1, bumpMap: weave, bumpScale: 1.2, sheen: 0.5, sheenColor: new THREE.Color("#7fd0a6"), sheenRoughness: 0.6, envMapIntensity: 0.2 });
  const s = scene(mesh(new THREE.BoxGeometry(44, 0.4, 40), cloth(), [0, -0.2, 9])), wal = mat("#ffffff", { map: wood("rail", "#6B3A1F", "#2E160B"), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 }), Z = -10.4;
  const rail = (x: number, len: number) => { const g = group(mesh(rbox(len, 0.8, 0.7, 0.18), cloth(), [0, 0.42, 0.3]), mesh(rbox(len + 0.2, 1.0, 1.6, 0.14), wal, [0, 0.46, -0.8])); for (let i = 1; i < 4; i++) g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 4), mat("#F3EBDB", { roughness: 0.3, clearcoat: 1 }), [-len / 2 + (i * len) / 4, 0.97, -0.8])); g.position.set(x, 0, Z); s.add(g); };
  rail(-10.3, 17); rail(10.3, 17); const hole = mesh(new THREE.CircleGeometry(1.25, 48).rotateX(-Math.PI / 2), mat("#050403", { roughness: 1, envMapIntensity: 0 }), [0, 0.012, Z - 0.4], false); s.add(hole); const horn = mesh(lathe([[1.3, 0], [1.3, 0.95], [1.4, 1.06], [1.6, 1.06], [1.68, 0.95], [1.68, 0]], 72), mat("#2a1a10", { roughness: 0.45, clearcoat: 0.4 }), [0, 0, Z - 1.0]); s.add(horn);
  for (const x of [-7.5, 0, 7.5]) { const sh = mesh(lathe([[1.5, 0], [1.54, 0.05], [1.4, 0.35], [1.0, 0.75], [0.4, 1.0], [0.2, 1.1], [0.2, 1.4], [0, 1.42]], 96), mat("#12573c", { roughness: 0.18, clearcoat: 1, side: THREE.DoubleSide }), [x, 6.1, -7.5], false), lit = mesh(new THREE.CircleGeometry(1.42, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe2a8").multiplyScalar(2), side: THREE.DoubleSide, fog: false }), [x, 6.16, -7.5], false); lit.rotation.x = Math.PI / 2; s.add(sh, lit); }
  const bar = mesh(new THREE.CylinderGeometry(0.07, 0.07, 20, 24).rotateZ(Math.PI / 2), mat("#C8973F", { metalness: 1, roughness: 0.25 }), [0, 7.5, -7.5], false); s.add(bar);
  const B = readBake(DATA as BakeFile), e0 = eye8(81), aim = (p: V3) => { const o = new THREE.Object3D(); o.position.set(...p); o.lookAt(...e0); return o.quaternion.clone(); };
  const one = ONE.map((a, i) => { const m = appMarble(a), q = seat(i); s.add(m); return { m, fix: aim([RACK[0] + q[0], 0.5, RACK[2] + q[2]]), i }; }), two = TWO.map((a, i) => { const m = appMarble(a), q = seat(i); s.add(m); return { m, fix: aim([RACK[0] + q[0], 0.5, RACK[2] + q[2]]), q }; });
  const tri = mesh(frameGeo(), mat("#ffffff", { map: wood("rackrim", "#C98342", "#7A431F"), roughness: 0.4, clearcoat: 0.7 })); s.add(tri);
  const world: World = { scene: s, cam: { pos: [0, 5, 14], tgt: [0, 3, 0], fov: 30 }, probe: { at: [-2, 2, 4] }, mood: {
    bg: "#07100c", env: { top: "#20302a", mid: "#16201b", bot: "#07130d", i: 1, panels: [{ dir: [0.05, 1, 0.0], w: 18, h: 5, c: "#fff0d2", i: 8 }, { dir: [-0.9, 0.7, 0.9], w: 5, h: 5, c: "#fff0d2", i: 2.5 }, { dir: [0.9, 0.35, -0.8], w: 3, h: 8, c: "#bfe3ff", i: 1.6 }] },
    key: { c: "#fff0d4", i: 2.7, dir: [-0.28, 1, 0.3], soft: 0.12 }, dome: { top: "#ffeed0", side: "#8fae9c", i: 1.05 }, bounce: { c: "#4c9a74", i: 0.9 }, rim: { c: "#cfe6ff", i: 0.7, dir: [0.5, 0.5, -1] }, fog: ["#07100c", 18, 40], shadow: { at: [-1, 0, 0.5], area: 11 }, vignette: 0.36 } };
  const update = (t: number) => {
    one.forEach(({ m, fix, i }) => { m.visible = t < 82.55; if (!m.visible) return; B.at(i, t, m); m.quaternion.multiply(fix); });
    const c = newRack(t), on = t > SLIDE.a; two.forEach(({ m, fix, q }) => { m.visible = on; m.position.set(c[0] + q[0], 0.5, c[2] + q[2]); m.quaternion.copy(fix); rollBy(m.quaternion, c[0] - RACK[0], c[2] - RACK[2]); });
    const l = ease(t, LIFT.a, LIFT.b, "inn"); tri.visible = on && l < 1; tri.position.set(c[0], 0.06 + l * 9, c[2] - 0.35);
  };
  return { world, update };
};
void FLICK;
