// World 1: a wooden shelf of plush bears in warm afternoon light. Each bear keeps one app marble.
import * as THREE from "three";
import type { World } from "../kit/engine";
import type { App } from "../kit/assets";
import { appMarble, group, mat, mesh, rbox } from "../kit/parts";
import { canvasTex, fibre, wood } from "../kit/tex";
import { scene } from "../a/common";
import { ease } from "../film/anim";
import { orbActor } from "../film/orb";
import { toCam } from "../s2/rig";
import { camRoom, CUSH, dent, EYE, faceAt, orbRoom, T_CUSH, T_HEAD, T_OFF, turnRoom } from "./moves";
import { HERO } from "./shape";
import { teddy, type Bear } from "./teddy";

const BEARS: (Bear & { app?: App })[] = [
  { at: HERO.at, s: HERO.s, yaw: HERO.yaw, tilt: HERO.tilt, base: "#B5702F", light: "#F1D7AC", bow: "#1F8F84", shells: 22, eyes: 1 },
  { at: [-6.3, 0, -1.0], s: 0.8, yaw: 0.3, tilt: 0.1, roll: 0.08, base: "#E8D8BC", light: "#FFF6E6", bow: "#D99A2B", app: "whatsapp" },
  { at: [-2.55, 0, -2.6], s: 0.66, yaw: 0.12, tilt: 0.04, roll: -0.1, base: "#6E4630", light: "#D9B48C", bow: "#F0C75E", app: "chrome" },
  { at: [7.3, 0, -1.2], s: 0.78, yaw: -0.35, tilt: 0.08, roll: 0.1, base: "#8CA6B4", light: "#F2EEE4", bow: "#F4EBDD", app: "messages" },
  { at: [-10.8, 0, -1.6], s: 0.7, yaw: 0.5, tilt: 0.05, base: "#D9A066", light: "#FBE7C6", bow: "#33658A", app: "maps" },
  { at: [11.7, 0, -1.4], s: 0.72, yaw: -0.5, tilt: 0.05, base: "#F0B9A0", light: "#FFF0E4", bow: "#5A8F5C", app: "photos" },
];
const pillow = () => {
  const n = 72, g = new THREE.BufferGeometry(), p: number[] = [], ix: number[] = [], uv: number[] = [];
  for (const s of [1, -1]) { const o = p.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1, v = (j / n) * 2 - 1, h = Math.pow((1 - u ** 4) * (1 - v ** 4), 0.55), pin = 1 - 0.09 * (1 - Math.abs(u)) * v * v, pin2 = 1 - 0.09 * (1 - Math.abs(v)) * u * u; p.push(u * 1.75 * pin, 0.7 + s * 0.72 * h - s * 0.1 * Math.exp(-(u * u + v * v) * 60), v * 1.55 * pin2); uv.push(u * 1.2, v * 1.2); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; if (s > 0) ix.push(a, c, b, b, c, d); else ix.push(a, b, c, b, d, c); } }
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
};
const cord = () => canvasTex("cord5", 512, 512, (g) => { for (let x = 0; x < 512; x++) { const v = Math.round(255 * Math.pow(Math.abs(Math.sin((x / 512) * Math.PI * 16)), 0.6)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, 512); } }, false);
export const paper = () => canvasTex("wall5", 1024, 1024, (g) => { g.fillStyle = "#E9C9A4"; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 8; i++) { g.fillStyle = "#E2BD94"; g.fillRect(i * 128, 0, 64, 1024); g.fillStyle = "rgba(255,246,230,.55)"; g.fillRect(i * 128 + 62, 0, 3, 1024); g.fillRect(i * 128 - 1, 0, 3, 1024); }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const x = i * 128 + 96, y = j * 128 + (i % 2) * 64 + 32; g.fillStyle = "rgba(255,248,235,.8)"; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + Math.cos((k * Math.PI) / 2) * 8, y + Math.sin((k * Math.PI) / 2) * 8, 6, 6, 0, 0, 7); g.fill(); } } });
export const makeRoom = () => {
  const s = scene(), bears = BEARS.map(teddy), o = orbActor(), oak = wood("oak5", "#C98B4E", "#7F4A22"), oakM = mat("#ffffff", { map: oak, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 });
  bears.forEach((b) => s.add(b.obj)); s.add(o.obj);
  // boards: the grain runs along x
  const board = (w: number, h: number, d: number, y: number, z: number) => { const g = rbox(d, h, w, 0.09), p = g.getAttribute("position"), uv = g.getAttribute("uv"); for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + p.getY(i)) / 7, p.getZ(i) / 16); g.rotateY(Math.PI / 2); const m = mesh(g, oakM, [0, y, z]); s.add(m); return m; };
  board(64, 0.7, 8.4, -0.35, 0.4); board(64, 0.5, 1.0, -0.95, 3.6);
  const wallT = paper(); wallT.repeat.set(9, 5); const wall = mesh(new THREE.PlaneGeometry(90, 50), mat("#ffffff", { map: wallT, roughness: 1, envMapIntensity: 0.3, bumpMap: fibre("wall"), bumpScale: 0.4 }), [0, 14, -4.2]); s.add(wall); board(64, 0.9, 0.3, 0.42, -4.05);
  // the cushion
  const cm = mat("#DDA02F", { roughness: 0.9, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new THREE.Color("#ffe2a0"), bumpMap: cord(), bumpScale: 3 }), press = { v: new THREE.Vector4(0, 0, 0, 0) };
  const sink: THREE.Material["onBeforeCompile"] = (q) => { q.uniforms.pr = { value: press.v }; q.vertexShader = "uniform vec4 pr;\n" + q.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n { float e = exp(-dot(position.xz - pr.xy, position.xz - pr.xy) * 1.1); transformed.y -= pr.z * (0.25 + 0.85 * e) * smoothstep(0.0, 1.4, position.y); transformed.xz *= 1.0 + 0.06 * pr.z; }"); };
  cm.onBeforeCompile = sink; const cush = mesh(pillow(), cm, CUSH), cd = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); cd.onBeforeCompile = sink; cush.customDepthMaterial = cd; // its shadow dents too
  cush.rotation.y = 0.18; const knob = mesh(new THREE.SphereGeometry(0.12, 24, 16), mat("#A86F16", { roughness: 0.8 }), [0, 1.31, 0]); knob.scale.y = 0.5; cush.add(knob); s.add(cush);
  // things that live on a shelf
  const books = group(); ([["#2F6F73", 2.9, 0.5, 2.1, 0.05], ["#E7DCC6", 2.6, 0.42, 1.95, -0.08], ["#C77F33", 2.35, 0.55, 1.8, 0.12]] as [string, number, number, number, number][]).reduce((y, [c, w, h, d, r]) => { const b = group(mesh(rbox(w, h, d, 0.05), mat(c, { roughness: 0.7, bumpMap: fibre("cloth"), bumpScale: 0.8 })), mesh(rbox(w - 0.1, h - 0.13, d - 0.02, 0.02), mat("#FBF4E4", { roughness: 1 }), [0.09, 0, 0.05])); b.position.y = y + h / 2; b.rotation.y = r; books.add(b); return y + h; }, 0);
  books.position.set(5.55, 0, 2.2); books.rotation.y = -0.25; books.scale.setScalar(0.72); s.add(books);
  const tb = appMarble("instagram", "gloss", [5.45, 1.47 * 0.72 + 0.5, 2.2]); tb.lookAt(1, 5, 14); s.add(tb);
  const block = (c: string, at: [number, number, number], r: number) => { const b = mesh(rbox(0.95, 0.95, 0.95, 0.08), mat(c, { roughness: 0.6, bumpMap: oak, bumpScale: 0.3 }), at); b.rotation.y = r; s.add(b); }; block("#3E8E7E", [-0.75, 0.475, 2.7], 0.4); block("#F1E3C8", [-7.9, 0.475, 2.4], -0.3); block("#E0A33A", [-8.95, 0.475, 2.0], 0.25);
  // each bear's marble, on the board between its feet
  BEARS.forEach((b) => { if (!b.app) return; const f = b.s * 2.0 + 0.62, m = appMarble(b.app, "gloss", [b.at[0] + Math.sin(b.yaw) * f, 0.5, b.at[2] + Math.cos(b.yaw) * f]); m.lookAt(-0.5, 4.2, 13); m.rotateZ(0.18 * Math.sin(b.at[0] * 7)); s.add(m); });
  // the window the sun comes through: only its shadow is seen, on the wall
  const D = new THREE.Vector3(-0.62, 0.72, 0.8).normalize(), gobo = group(), dark = mat("#000"); const bar = (w: number, h: number, x: number, y: number) => gobo.add(mesh(new THREE.BoxGeometry(w, h, 0.1), dark, [x, y, 0]));
  bar(0.5, 26, 0, 0); bar(0.5, 26, -6.2, 0); bar(0.5, 26, 6.2, 0); bar(26, 0.5, 0, 4.3); bar(26, 0.5, 0, -2.4); gobo.position.set(0, 5, -2).addScaledVector(D, 25); gobo.lookAt(0, 5, -2); s.add(gobo);
  const hero = bears[0];
  const world: World = { scene: s, cam: { pos: [0, 5, 14], tgt: [0, 4, 0], fov: 42 }, probe: { at: [-1, 4.5, 5], hide: [o.obj] }, mood: {
    bg: "#E9C9A4", env: { top: "#fff3e0", mid: "#c9a27c", bot: "#7a5232", i: 0.75, panels: [{ dir: [-1, 0.7, 0.9], w: 8, h: 11, c: "#fff0d6", i: 6 }, { dir: [1, 0.3, 0.7], w: 4, h: 12, c: "#dfeaff", i: 1.6 }] },
    key: { c: "#ffe0b0", i: 3.3, dir: [-0.62, 0.72, 0.8], soft: 0.025 }, dome: { top: "#fff1e0", side: "#ffdcb8", i: 1.05 }, bounce: { c: "#d99a5c", i: 0.9 }, shadow: { at: [0, 4, 0], area: 13 }, vignette: 0.26 } };
  const q = new THREE.Quaternion();
  const update = (t: number, d: number): World => {
    const c = camRoom(t), p = orbRoom(t); o.obj.position.set(...p); turnRoom(t, q); o.obj.quaternion.copy(q); o.face(faceAt(t));
    press.v.set((p[0] - CUSH[0]) * 0.98, 0, t < T_OFF + 0.5 ? dent(t) : 0, 0);
    // the whole shelf feels the landing a little; the hero's head gives way under the Orb
    const nod = t > T_HEAD ? 0.022 * Math.exp(-(t - T_HEAD) / 0.16) * Math.sin((t - T_HEAD) * 22) * (1 - ease(t, 37, 37.2)) : 0; hero.head.rotation.x = -HERO.tilt + nod;
    bears.slice(1).forEach((b, i) => { b.head.rotation.z = (BEARS[i + 1].roll ?? 0) + (t > T_CUSH ? 0.05 * Math.exp(-(t - T_CUSH) / 0.3) * Math.sin((t - T_CUSH) * 15 + i) : 0); });
    hero.btn[0].face.visible = false; void d; world.cam = toCam(c, t < 36.9 ? p : undefined); return world;
  };
  return { world, update, hero, orb: o.obj, eye: EYE };
};
