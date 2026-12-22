// The road drawer in 3D: the phone rides over a real road like a windscreen; app marbles on two tyres come at the lens, left and right in turn.
import * as THREE from "three";
import type { App } from "../kit/assets";
import type { V3, World } from "../kit/engine";
import { appMarble, group, mat, mesh, rbox } from "../kit/parts";
import { canvasTex, fibre } from "../kit/tex";
import { noise2, rng } from "../kit/noise";
import { scene } from "../a/common";
import { driven, ease, orbAt, ROADY } from "./moves";
export const tyre = (r: number) => { const m = mat("#1b1b1d", { roughness: 0.85 }), t = mesh(new THREE.TorusGeometry(r * 0.72, r * 0.3, 20, 60), m), g = group(t); t.scale.z = 1.2; const n = 26, l = new THREE.InstancedMesh(new THREE.BoxGeometry(r * 0.12, r * 0.09, r * 0.62), m, n), q = new THREE.Quaternion(), M = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), a); l.setMatrixAt(i, M.compose(new THREE.Vector3(Math.cos(a) * r * 1.01, Math.sin(a) * r * 1.01, 0), q, new THREE.Vector3(1, 1, 1))); } l.castShadow = true; g.add(l, mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, r * 0.3, 32).rotateX(Math.PI / 2), mat("#c9ccd0", { metalness: 0.9, roughness: 0.3 }))); return g; };
/** a marble between two tyres, axle along x */
export const kart = (ball: THREE.Object3D, s = 1) => { const w = [-1, 1].map((k) => { const y = tyre(0.52), h = group(y); h.rotation.y = Math.PI / 2; h.position.x = k * 0.74; return { h, y }; }), ax = mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.4, 20).rotateZ(Math.PI / 2), mat("#8b8f94", { metalness: 0.9, roughness: 0.35 })), o = group(ax, ...w.map((q) => q.h), ball); o.scale.setScalar(s); return { obj: o, roll: (a: number) => w.forEach((q) => (q.y.rotation.z = a)) }; };
const CARS: App[] = ["brave", "calendar", "chrome", "whatsapp", "instagram", "maps", "spotify", "gmail", "youtube", "telegram", "firefox", "messages", "claude", "photos"];
export const GAP = 6.6, CS = 1.5, HALFW = 7.2;
/** z of car i when we have driven s; car i passes the phone at s = i * GAP + 6 */
export const carZ = (i: number, s: number) => (s - i * GAP) * 1.0 - 4;
const bush = () => { const g = new THREE.IcosahedronGeometry(1.5, 14), p = g.getAttribute("position"), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + 0.17 * noise2(v.x * 1.5 + v.z, v.y * 1.5, "b1") + 0.09 * noise2(v.x * 4 + v.y, v.z * 4 - v.y, "b2"); p.setXYZ(i, v.x * n, v.y * n * 1.12, v.z * n); } g.computeVertexNormals(); return g; };
export const makeRoad = () => {
  const s = scene(), Y = ROADY;
  s.add(new THREE.Mesh(new THREE.SphereGeometry(180, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }", fragmentShader: "varying vec3 p; void main(){ vec3 c = mix(vec3(0.74,0.87,0.93), vec3(0.20,0.47,0.72), smoothstep(0.0, 0.5, p.y)); gl_FragColor = vec4(c, 1.0); }" })));
  const grit = canvasTex("tar8", 512, 512, (g) => { g.fillStyle = "#47484c"; g.fillRect(0, 0, 512, 512); const r = rng("tar"); for (let i = 0; i < 16000; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.14)"; g.fillRect(r() * 512, r() * 512, 2, 2); } }).clone(); grit.repeat.set(3, 40);
  const L = 240, flat = (w: number, m: THREE.Material, y: number, x = 0) => { const o = mesh(new THREE.PlaneGeometry(w, L).rotateX(-Math.PI / 2), m, [x, y, -L / 2 + 30]); o.castShadow = false; s.add(o); return o; };
  flat(HALFW * 2, mat("#ffffff", { map: grit, roughness: 0.9 }), Y);
  const grass = canvasTex("grass8", 512, 512, (g) => { g.fillStyle = "#5E9A45"; g.fillRect(0, 0, 512, 512); g.fillStyle = "#6CAB4F"; g.fillRect(0, 0, 512, 256); const r = rng("gr8"); for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,190,.09)" : "rgba(10,60,20,.12)"; g.fillRect(r() * 512, r() * 512, 3, 5); } }).clone(); grass.repeat.set(18, 20); flat(260, mat("#ffffff", { map: grass, roughness: 1, envMapIntensity: 0.2, bumpMap: fibre("lawn"), bumpScale: 0.6 }), Y - 0.06);
  const M = new THREE.Matrix4(), inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; s.add(o); return o; };
  const KL = 1.9, NK = 64, red = inst(rbox(0.75, 0.22, KL, 0.07), mat("#C7402F", { roughness: 0.6 }), NK * 2), white = inst(rbox(0.75, 0.22, KL, 0.07), mat("#F6F1E6", { roughness: 0.6 }), NK * 2), dash = inst(new THREE.BoxGeometry(0.28, 0.02, 2.6), mat("#FFF6DE", { roughness: 0.8 }), 40);
  const NT = 44, trunk = inst(new THREE.CylinderGeometry(0.16, 0.22, 1.6, 12), mat("#7A5233", { roughness: 0.9 }), NT), leaf = inst(bush(), mat("#3F7F3C", { roughness: 0.95, bumpMap: fibre("leaf"), bumpScale: 2 }), NT), R = rng("tree8"), T = Array.from({ length: NT }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (10.5 + R() * 13), k: 0.8 + R() * 0.8, j: R() * 3 }));
  // hills, far off
  for (const [x, z, r, c, h] of [[-40, -150, 60, "#7DB36A", 0.3], [34, -160, 70, "#6FA85F", 0.27], [-5, -175, 60, "#8CBF7B", 0.32], [80, -150, 55, "#7DB36A", 0.34], [-95, -150, 60, "#6FA85F", 0.3]] as [number, number, number, string, number][]) { const g = new THREE.SphereGeometry(r, 64, 32), m = mesh(g, mat(c, { roughness: 1, envMapIntensity: 0.2 }), [x, Y - 3, z]); m.scale.y = h; m.castShadow = false; s.add(m); }
  const cars = CARS.map((app, i) => { const m = appMarble(app), k = kart(m, CS); s.add(k.obj); return { ...k, m, i }; });
  // the Orb gets tyres of its own while it drives
  const mine = kart(group(), 1); s.add(mine.obj);
  const world: World = { scene: s, cam: { pos: [0, 5, 14], tgt: [0, 3, 0], fov: 30 }, probe: { at: [0, 3, 6] }, mood: {
    bg: "#BFDCEB", env: { top: "#d8ecfa", mid: "#c9d6cf", bot: "#5b6a4c", i: 0.8, panels: [{ dir: [-0.6, 1, 0.8], w: 7, h: 7, c: "#fff4da", i: 7 }] },
    key: { c: "#fff0d2", i: 3.1, dir: [-0.55, 0.9, 0.6], soft: 0.03 }, dome: { top: "#cfe6ff", side: "#e9f2ee", i: 1.15 }, bounce: { c: "#7a8f5c", i: 0.6 }, fog: ["#C4DEE8", 45, 190], shadow: { at: [0, 0, -3], area: 17 }, vignette: 0.2 } };
  const mod = (a: number, n: number) => ((a % n) + n) % n;
  const update = (t: number) => {
    const d = driven(t), o = orbAt(t); mine.obj.visible = t > 76.36 && t < 79.24; mine.obj.position.set(...o); mine.obj.scale.setScalar(Math.max(0.01, ease(t, 76.36, 76.52, "back"))); mine.roll(d / 0.54); grit.offset.y = (d * 40) / L; grass.offset.y = (d * 20) / L; 
    for (let i = 0; i < NK; i++) for (const [n, o] of [[0, red], [1, white]] as [number, THREE.InstancedMesh][]) { const z = 16 - mod(i * KL * 2 + n * KL - d, NK * KL * 2); for (const k of [0, 1]) o.setMatrixAt(i * 2 + k, M.makeTranslation((k ? 1 : -1) * (HALFW + 0.2), Y + 0.04, z)); } red.instanceMatrix.needsUpdate = white.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 40; i++) dash.setMatrixAt(i, M.makeTranslation(0, Y + 0.012, 16 - mod(i * 6 - d, 240))); dash.instanceMatrix.needsUpdate = true;
    T.forEach((q, i) => { const z = 14 - mod(i * 3.4 + q.j - d, NT * 3.4), v = new THREE.Vector3(q.k, q.k, q.k), I = new THREE.Quaternion(); trunk.setMatrixAt(i, M.compose(new THREE.Vector3(q.x, Y + 0.7 * q.k, z), I, v)); leaf.setMatrixAt(i, M.compose(new THREE.Vector3(q.x, Y + 2.5 * q.k, z), I, v)); }); trunk.instanceMatrix.needsUpdate = leaf.instanceMatrix.needsUpdate = true;
    cars.forEach((c) => { const z = carZ(c.i, d); c.obj.visible = z < 15.5 && z > -120; const x = (c.i % 2 ? 1 : -1) * 4.5; c.obj.position.set(x, Y + 0.56 * CS + 0.02 * Math.abs(Math.sin(t * 23 + c.i)), z); c.m.rotation.set(-0.12, -x * 0.03, 0.05 * Math.sin(t * 7 + c.i)); c.roll(-(z / (0.54 * CS))); });
  };
  return { world, update };
};
export type { V3 };
