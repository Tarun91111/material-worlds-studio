// World 4: a 45 on a walnut and brushed-metal turntable. The grooves are where the planet's ring was, the label is where the sun was.
import * as THREE from "three";
import type { App } from "../kit/assets";
import type { V3, World } from "../kit/engine";
import { appMarble, ballGeo, group, lathe, mat, mesh, rbox } from "../kit/parts";
import { canvasTex, wood } from "../kit/tex";
import { rng } from "../kit/noise";
import { scene } from "../a/common";
import { orbActor } from "../film/orb";
import { C_END, camV, DISC, faceAt, orbV, recTurn, turnV } from "./moves";
import { toCam } from "../s2/rig";
import { rod } from "./util";

/** a flat ring facing up, u from the middle outwards, v round it */
export const flatRing = (r0: number, r1: number, y: number, n = 256) => { const p: number[] = [], uv: number[] = [], no: number[] = [], ix: number[] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; for (const k of [0, 1]) { const r = k ? r1 : r0; p.push(Math.cos(a) * r, y, Math.sin(a) * r); uv.push(k, i / n); no.push(0, 1, 0); } if (i < n) { const b = i * 2; ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute(no, 3)); g.setIndex(ix); return g; };
/** how light a groove is at u (0..1 across the record); the quiet lines between songs are smoother */
const groove = () => { const r = rng("groove6"), n = 1024, v = Array.from({ length: n }, (_, i) => 0.5 + 0.26 * Math.sin(i * 0.9) + 0.42 * (r() - 0.5) + 0.14 * Math.sin(i * 0.05)); return v.map((x, i) => { const u = i / n, quiet = [0.05, 0.31, 0.58, 0.8, 0.965].some((q) => Math.abs(u - q) < 0.009); return quiet ? 0.12 : x; }); };
export const grooveTex = (h: boolean) => canvasTex(`groove6-${h}`, 1024, 4, (g) => groove().forEach((v, i) => { const c = h ? v * 255 : 10 + v * 13; g.fillStyle = `rgb(${c},${c},${h ? c : c * 1.02})`; g.fillRect(i, 0, 1, 4); }), !h);
const brushed = (key: string, round: boolean) => canvasTex(`brush6-${key}`, 1024, 1024, (g) => { const r = rng(key); g.fillStyle = "#8a8a8a"; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 5200; i++) { const v = Math.floor(70 + r() * 130); g.strokeStyle = `rgba(${v},${v},${v},.22)`; g.lineWidth = 0.6 + r(); g.beginPath(); if (round) g.arc(512, 512, r() * 512, r() * 7, r() * 7 + 0.4); else { const x = r() * 1024, y = r() * 1024; g.moveTo(x, y); g.lineTo(x + 100 + r() * 340, y); } g.stroke(); } }, false);
/** the label: the sun's own gold, half of it rays, so that you see it turn. No words on it */
export const labelTex = () => canvasTex("label6", 1024, 1024, (g) => {
  const q = g.createRadialGradient(512, 512, 40, 512, 512, 512); q.addColorStop(0, "#ffce5e"); q.addColorStop(0.6, "#f6a531"); q.addColorStop(1, "#ea8420"); g.fillStyle = q; g.fillRect(0, 0, 1024, 1024);
  g.save(); g.beginPath(); g.rect(0, 0, 1024, 512); g.clip(); g.fillStyle = "#fff1cf"; for (let i = 0; i < 9; i++) { const a = Math.PI + ((i + 0.25) / 9) * Math.PI, b = a + (Math.PI / 9) * 0.5; g.beginPath(); g.moveTo(512, 512); g.arc(512, 512, 420, a, b); g.closePath(); g.fill(); } g.restore();
  g.fillStyle = "#c9571a"; for (let i = 0; i < 5; i++) g.fillRect(140 + i * 34, 590 + i * 64, 744 - i * 68, 22); g.fillStyle = "#ffd578"; g.beginPath(); g.arc(512, 512, 190, 0, 7); g.fill();
  g.strokeStyle = "#fff1cf"; g.lineWidth = 12; for (const r of [446, 474]) { g.beginPath(); g.arc(512, 512, r, 0, 7); g.stroke(); } g.strokeStyle = "#5c2a10"; g.lineWidth = 5; g.beginPath(); g.arc(512, 512, 497, 0, 7); g.stroke();
}, true, false);
/** apps that ride along: [app, angle from the Orb (degrees, behind it), distance from the middle] */
export const RIDERS: [App, number, number][] = [["maps", 62, 2.75], ["chrome", 112, 3.72], ["whatsapp", 168, 2.95], ["photos", 215, 3.75], ["messages", 262, 2.8], ["claude", 306, 3.62]];
const START = 125 * (Math.PI / 180);

/** the turntable: `obj` can be scaled down and put in a glass globe. `turn(a)` = angle of the record */
export const turntable = (riders = RIDERS, top: "deck" | "globe" = "deck") => {
  const obj = group(), disc = group(), steel = mat("#c9c9c6", { metalness: 1, roughness: 0.32 }), brass = mat("#cf9f4b", { metalness: 1, roughness: 0.24 }), dark = mat("#17161a", { roughness: 0.45, clearcoat: 0.4 });
  // walnut with an inset brushed plate
  const wt = wood("walnut6", "#6b3d20", "#25110a", 1.05), w2 = wt.clone(); w2.needsUpdate = true; w2.repeat.set(1.1, 1.1); const W = top === "deck" ? 60 : 13.4, wal = mat("#ffffff", { map: w2, roughness: 0.62, specularIntensity: 0.35, clearcoat: 0.08, clearcoatRoughness: 0.4, bumpMap: w2, bumpScale: 0.6, envMapIntensity: 0.45 });
  if (top === "deck") { w2.repeat.set(5, 5); const p = mesh(new THREE.PlaneGeometry(W, W), wal, [0, -0.72, 0]); p.rotation.x = -Math.PI / 2; obj.add(p); } else obj.add(mesh(rbox(W, 1.1, 12.4, 0.35), wal, [0.4, -1.27, 0]));
  const plate = mesh(rbox(14.2, 0.16, 12.2, 0.07), mat("#a9a7a2", { metalness: 0.95, roughness: 0.4, map: brushed("plate", false), bumpMap: brushed("plate", false), bumpScale: 0.25 }), [0.9, -0.68, 0]); if (top === "globe") plate.scale.set(0.88, 1, 0.96); obj.add(plate);
  // platter with its ring of dots
  const PR = 5.62; disc.add(mesh(lathe([[0, -0.5], [PR - 0.06, -0.5], [PR, -0.45], [PR, -0.09], [PR - 0.05, -0.03], [DISC.r, -0.03], [0, -0.03]], 256), mat("#d2d1cd", { metalness: 1, roughness: 0.3 })));
  const D1 = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 14), dark, 72), D2 = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 14), dark, 72), M = new THREE.Matrix4(), E = new THREE.Euler(); for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; D1.setMatrixAt(i, M.makeTranslation(Math.cos(a) * 5.41, -0.025, Math.sin(a) * 5.41)); D2.setMatrixAt(i, M.makeRotationFromEuler(E.set(Math.PI / 2, 0, a - Math.PI / 2, "YZX")).setPosition(Math.cos(a) * PR, -0.27, Math.sin(a) * PR)); } disc.add(D1);
  // the record
  const vinyl = mat("#ffffff", { map: grooveTex(false), bumpMap: grooveTex(true), bumpScale: 1.2, roughness: 0.24, clearcoat: 0.3, clearcoatRoughness: 0.3, anisotropy: 0.85, anisotropyRotation: Math.PI / 2, specularIntensity: 1 }), edge = mat("#08080a", { roughness: 0.22, clearcoat: 1 });
  disc.add(mesh(flatRing(DISC.label, DISC.r - 0.09, DISC.top), vinyl), mesh(lathe([[DISC.r - 0.1, DISC.top], [DISC.r - 0.05, DISC.top + 0.015], [DISC.r, DISC.top - 0.02], [DISC.r, -0.02]], 256), edge));
  const lab = mesh(new THREE.CircleGeometry(DISC.label, 128), mat("#ffffff", { map: labelTex(), roughness: 0.55, clearcoat: 0.25 }), [0, DISC.top + 0.004, 0]); lab.rotation.x = -Math.PI / 2; disc.add(lab);
  disc.add(mesh(lathe([[0.001, 0.16], [0.42, 0.15], [0.47, 0.11], [0.47, DISC.top]], 64), brass), mesh(lathe([[0.001, 0.5], [0.06, 0.46], [0.09, 0.38], [0.09, 0.1]], 32), steel));
  obj.add(disc);
  // tonearm: its foot behind on the left, the needle in the first groove
  const arm = group(), dir = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r], c = (C_END * Math.PI) / 180, foot = dir(c + (Math.PI * 228) / 180, 7.55, 0), tip = dir(c + (Math.PI * 176) / 180, DISC.needle, DISC.top), H = 1.12;
  const way = new THREE.Vector3(tip[0] - foot[0], 0, tip[2] - foot[2]).normalize(), at = (k: number, y: number): V3 => [foot[0] + way.x * k, y, foot[2] + way.z * k], len = Math.hypot(tip[0] - foot[0], tip[2] - foot[2]);
  arm.add(mesh(lathe([[0, -0.62], [0.92, -0.62], [0.95, -0.5], [0.9, -0.42], [0.5, -0.38], [0.44, 0.5], [0.34, 0.6], [0, 0.6]], 64), steel, foot), mesh(ballGeo(0.34, 2, 1, 32), dark, at(0, H - 0.18)), rod(at(-1.5, H + 0.05), at(len - 0.75, 0.62), 0.075, mat("#e4e4e0", { metalness: 1, roughness: 0.16 })), rod(at(-1.75, H + 0.06), at(-0.95, H + 0.03), 0.34, dark), rod(at(-0.93, H + 0.03), at(-0.86, H + 0.02), 0.35, brass));
  const head = mesh(rbox(0.42, 0.16, 0.95, 0.06), dark, at(len - 0.42, 0.5)), cart = mesh(rbox(0.3, 0.2, 0.5, 0.05), mat("#d98f2b", { roughness: 0.35, clearcoat: 0.6 }), at(len - 0.2, 0.33)); for (const h of [head, cart]) h.lookAt(h.position.x + way.x, h.position.y - 0.1, h.position.z + way.z); arm.add(head, cart, rod(at(len - 0.02, 0.27), tip, 0.022, steel)); obj.add(arm);
  // two metal knobs, front corner
  if (top === "deck") for (const [k, r] of [[0, 0.42], [1.25, 0.3]] as const) { const p = dir(c + (Math.PI * 40) / 180, 7.9 - k * 0.3, -0.6); obj.add(mesh(lathe([[0, 0.34], [r - 0.05, 0.34], [r, 0.29], [r, 0]], 48), steel, [p[0] + k, p[1], p[2]])); }
  const apps = riders.map(([app, a, r]) => { const m = appMarble(app, "gloss"), g = START + (a * Math.PI) / 180, p: V3 = [Math.cos(g) * r, 0.5 + DISC.top, Math.sin(g) * r]; m.position.set(...p); m.up.set(-Math.cos(g), 0, -Math.sin(g)); m.lookAt(p[0] * 1.42, p[1] + 2.5, p[2] * 1.42); disc.add(m); return m; });
  return { obj, disc, apps, plate, turn: (a: number) => { disc.rotation.y = a; } };
};
export const makeVinyl = () => {
  const s = scene(), T = turntable(), o = orbActor(), q = new THREE.Quaternion(); s.add(T.obj, o.obj);
  const world: World = { scene: s, cam: { pos: [0, 5, 9], tgt: [0, 0, 0], fov: 44 }, probe: { at: [0, 2.6, 0], hide: [o.obj, T.disc] }, mood: {
    bg: "#120b07", env: { top: "#2b211a", mid: "#1a120c", bot: "#0b0705", i: 1, panels: [{ dir: [-0.9, 0.75, 0.5], w: 7, h: 13, c: "#ffeace", i: 5.2 }, { dir: [0.9, 0.55, -0.55], w: 4, h: 15, c: "#ffd9ac", i: 3.6 }, { dir: [0.4, 1, 0.8], w: 3, h: 9, c: "#cfe0f2", i: 3.2 }] },
    key: { c: "#ffe9cb", i: 2.4, dir: [-0.85, 1.15, 0.25], soft: 0.1 }, dome: { top: "#ffe9cf", side: "#c98f5d", i: 0.55 }, rim: { c: "#ffb469", i: 0.7, dir: [0.8, 0.5, -0.8] }, fog: ["#120b07", 17, 38], shadow: { at: [0, 0, 0], area: 10 }, vignette: 0.32 } };
  const update = (t: number): World => { const c = camV(t), p = orbV(t); T.turn(recTurn(t)); o.obj.position.set(...p); turnV(t, q); o.obj.quaternion.copy(q); o.face(faceAt(t)); world.cam = toCam(c, p); return world; };
  return { world, update, orb: o, table: T };
};
