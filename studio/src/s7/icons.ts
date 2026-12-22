// The 42 function marbles of the app (its Marbles picker: 26 controls, 8 personal ones, 8 with a life of their own), each a real ball: painted face, inlaid metal rim.
// The faces carry the app's icon large and no words or digits (house rule: no text in the film).
import * as THREE from "three";
import { ballGeo, group, mat, mesh } from "../kit/parts";
import { clamp } from "../film/anim";

/** radius of a function marble (the Orb is 0.5) */
export const FR = 0.72;
type G = CanvasRenderingContext2D;
export type Kind = { id: string; /** paint */ base?: string; /** rim */ rim?: string; draw: (g: G, k: number, t: number) => void };
const W = "#fffaf3", RED = "#8A2A22", GOLD = "#F2B73C";
/* icon space: 24 x 24, middle at 12, 12, y down */
const st = (g: G, d: string, w = 2, c = W) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.stroke(new Path2D(d)); };
const fl = (g: G, d: string, c = W) => { g.fillStyle = c; g.fill(new Path2D(d)); };
const dot = (g: G, x: number, y: number, r: number, c = W) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const ring = (g: G, x: number, y: number, r: number, w = 2, c = W, a = 0, b = 7) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
const rr = (g: G, x: number, y: number, w: number, h: number, r: number, c: string | null = W, line = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (c && !line) { g.fillStyle = c; g.fill(); } else { g.strokeStyle = c ?? W; g.lineWidth = line; g.stroke(); } };
const P = Math.PI, bell = "M12 3.2c-3.6 0-5.6 2.6-5.6 6v4.2L4.6 16.6h14.8L17.6 13.4V9.2c0-3.4-2-6-5.6-6z";
const cloud = (g: G, x: number, y: number, s: number, c = "#f3f6f9") => { g.fillStyle = c; g.beginPath(); g.arc(x - 3.6 * s, y, 2.7 * s, 0, 7); g.arc(x, y - 1.8 * s, 3.7 * s, 0, 7); g.arc(x + 3.8 * s, y + 0.1 * s, 2.6 * s, 0, 7); g.fill(); rr(g, x - 5 * s, y - 0.2 * s, 10 * s, 2.9 * s, 1.4 * s, c); };
const speaker = (g: G) => { fl(g, "M3.5 9.4h3.6L12 5.2v13.6L7.1 14.6H3.5z"); st(g, "M3.5 9.4h3.6L12 5.2v13.6L7.1 14.6H3.5z", 1.2); };
const gear = (g: G, c: string) => dot(g, 12, 12, 3, c); void gear;
/** the photo: mountains by a lake at dusk */
const picture = (g: G) => { const q = g.createLinearGradient(0, -4, 0, 28); q.addColorStop(0, "#4f8dc0"); q.addColorStop(0.42, "#a9b3b5"); q.addColorStop(0.62, "#f6c998"); g.fillStyle = q; g.fillRect(-20, -20, 64, 64); const s = g.createRadialGradient(15.6, 10.4, 0.5, 15.6, 10.4, 7); s.addColorStop(0, "rgba(255,238,190,.95)"); s.addColorStop(1, "rgba(255,230,180,0)"); g.fillStyle = s; g.fillRect(-20, -20, 64, 64); dot(g, 15.6, 10.4, 1.25, "#fff3d2"); fl(g, "M-20 13C-6 9 0 13 3 12.4s5-1.6 7 1.4 7-3.4 10-1.6 8 1 24-1V44H-20z", "#8f9db3"); fl(g, "M-20 17C-4 13 2 15.6 6 16.4s6-3.6 9-3 6 3 9 2.4 10-2 20 0V44H-20z", "#5f8290"); fl(g, "M-20 19c14-3 18-2 23-1.6s7 3.2 11 1.6 7-2.4 12-2 10 0 18 0V44H-20z", "#3d6264"); g.fillStyle = "#76a0ae"; g.fillRect(-20, 19.6, 64, 30); g.fillStyle = "rgba(235,240,220,.55)"; for (let i = 0; i < 9; i++) g.fillRect(15.2 - i * 0.28, 20 + i * 0.9, 1.6 + i * 0.56, 0.4); };

/** k = how far its small action is (0 before it lands, runs on with time), t = seconds since it landed */
export const NAMED: Kind[] = [
  { id: "notifications", draw: (g, _k, t) => { const a = t > 0 ? 0.42 * Math.exp(-t * 1.7) * Math.sin(t * 13) : 0; g.save(); g.translate(12, 3); g.rotate(a); g.translate(-12, -3); st(g, bell, 1.9); st(g, "M12 1.7v1.4", 2); g.restore(); g.save(); g.translate(12, 3); g.rotate(a * 0.2 - (t > 0 ? 0.5 * Math.exp(-t * 1.6) * Math.sin(t * 13 - 0.9) : 0)); g.translate(-12, -3); dot(g, 12, 19.3, 1.75); g.restore(); } },
  { id: "wifi", draw: (g, _k, t) => { const on = (i: number) => (t < 0.02 ? 0.22 : clamp((t - 0.12 - i * 0.13) / 0.07, 0.22, 1)); for (let i = 0; i < 4; i++) { g.globalAlpha = on(i); if (!i) dot(g, 12, 18.2, 2); else ring(g, 12, 18.2, 1.4 + i * 4.1, 2.3, W, -P * 0.75, -P * 0.25); } g.globalAlpha = 1; } },
  { id: "bluetooth", draw: (g, _k, t) => { st(g, "M6.8 7.2L17 16.8 12 21.4V2.6L17 7.2 6.8 16.8", 2.1); const k = clamp((t - 0.36) / 0.12) * (1 - 0.0 * t); g.globalAlpha = k; dot(g, 4.0, 12, 1.25); dot(g, 20, 12, 1.25); g.globalAlpha = 1; } },
  { id: "note", base: "#669073", rim: "#cfe0d2", draw: (g, _k, t) => { const w = [15, 13, 15.5, 8.5]; for (let i = 0; i < 4; i++) { const k = clamp((t - 0.14 - i * 0.12) / 0.13); if (k > 0) rr(g, 4.3, 4.6 + i * 4.3, Math.max(1.8, w[i] * k), 1.9, 0.95, i ? "#d3d9d2" : W); } const n = clamp((t - 0.14) / 0.48) * 4, i = Math.min(3, Math.floor(n)), x = 4.3 + w[i] * Math.min(1, n - i), y = 5.6 + i * 4.3; g.save(); g.translate(x, y); g.rotate(0.6); rr(g, -0.9, -8.2, 1.8, 6.6, 0.5, "#F2B73C"); fl(g, "M-0.9-1.7h1.8L0 0.3z", "#fff3dc"); g.restore(); } },
  { id: "weather", base: "#51454E", rim: "#EFA035", draw: (g, _k, t) => { const c = clamp(t / 0.85), e = c * c * (3 - 2 * c), sp = Math.max(0, t) * 0.5; g.save(); g.translate(10.6, 10); g.rotate(sp); for (let i = 0; i < 8; i++) { g.rotate(P / 4); rr(g, -0.8, -8.6, 1.6, 2.7, 0.8, "#FFC24A"); } g.restore(); dot(g, 10.6, 10, 4.5, "#FFC24A"); cloud(g, 11 + 6.2 * e, 12.4 + 2.6 * e, 1.12 - 0.12 * e); } },
  { id: "photo", base: "#dfe5e6", rim: "#f3f4f1", draw: (g, _k, t) => { const e = clamp((t - 0.1) / 0.55); rr(g, 3.4, 5, 17.2, 14, 2.4, "#8b989d", 1.8); fl(g, "M5.4 17l4.4-5.6 3.2 3.8 2.2-2.4 3.4 4.2z", "#8b989d"); dot(g, 15.6, 9.2, 1.5, "#8b989d"); if (e > 0) { g.save(); g.globalAlpha = Math.min(1, e * 1.6); g.beginPath(); g.arc(12, 12, 4 + 28 * e * e * (3 - 2 * e), 0, 7); g.clip(); picture(g); g.restore(); g.globalAlpha = 1; } } },
  { id: "ai_command", draw: (g, _k, t) => { const s = 1 + (t > 0 ? 0.12 * Math.exp(-t * 3) * Math.sin(t * 16) : 0); g.save(); g.translate(9.6, 11.4); g.scale(s, s); fl(g, "M0-8.4C1.1-2.6 2.6-1.1 8.4 0 2.6 1.1 1.1 2.6 0 8.4-1.1 2.6-2.6 1.1-8.4 0-2.6-1.1-1.1-2.6 0-8.4z"); dot(g, 6.4, -6.6, 1.45); g.restore(); if (t < 0.12 || (t * 1.9) % 1 < 0.56) rr(g, 19.6, 5.2, 2, 13, 1); } },
  { id: "voice_ai", draw: (g, _k, t) => { rr(g, 9.2, 2.6, 5.6, 11, 2.8); st(g, "M6.4 11.4a5.6 5.6 0 0 0 11.2 0M12 17v3.4M9 20.6h6", 1.8); const a = clamp(t / 0.15); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const h = 2 + a * (2.6 + 2.6 * Math.sin(t * (13 + i * 5) + i * 1.9 + s) + (1 - i) * 1.5); rr(g, 12 + s * (8.4 + i * 3.1) - 0.8, 11.4 - h / 2, 1.6, h, 0.8, i ? "#f5c9a5" : "#F2B73C"); } } },
];
/** the 34 others: k, t are not used */
export const REST: Kind[] = [
  { id: "user_guide", draw: (g) => st(g, "M12 6.6C9.8 4.6 6.6 4.4 3.4 5v13c3.2-.6 6.4-.4 8.6 1.6 2.2-2 5.4-2.2 8.6-1.6V5c-3.2-.6-6.4-.4-8.6 1.6zM12 6.6v13", 2) },
  { id: "hidden_vault", draw: (g) => { rr(g, 4.8, 10.4, 14.4, 10.4, 2.6); st(g, "M7.8 10V7.4a4.2 4.2 0 0 1 8.4 0V10", 2.1); dot(g, 12, 15.4, 1.7, RED); } },
  { id: "screen_time", draw: (g) => { st(g, "M6 3.4h12M6 20.6h12M7.4 3.6c0 4.6 3.4 6 4.6 8.4 1.2-2.4 4.6-3.8 4.6-8.4M7.4 20.4c0-4.6 3.4-6 4.6-8.4 1.2 2.4 4.6 3.8 4.6 8.4", 1.9); fl(g, "M9 19.6c.6-2 2-3 3-4.4 1 1.4 2.4 2.4 3 4.4z", GOLD); } },
  { id: "torch", draw: (g) => { st(g, "M7 9.6h10l-2.2 4v7.2H9.2v-7.2z", 1.9); st(g, "M12 2.4v3.4M6.4 3.4l1.6 2.6M17.6 3.4L16 6", 1.9, "#FFE59E"); } },
  { id: "hotspot", draw: (g) => { dot(g, 12, 12, 2); for (const [a, b] of [[-0.8, 0.8], [P - 0.8, P + 0.8]]) for (const r of [5.4, 9.4]) ring(g, 12, 12, r, 2, W, a, b); } },
  { id: "location", draw: (g) => { st(g, "M12 21.4C7.6 16.4 5.2 13 5.2 9.4a6.8 6.8 0 0 1 13.6 0c0 3.6-2.4 7-6.8 12z", 2); dot(g, 12, 9.4, 2.5); } },
  { id: "volume", draw: (g) => { speaker(g); ring(g, 11.6, 12, 4.4, 1.9, W, -0.75, 0.75); ring(g, 11.6, 12, 8.2, 1.9, W, -0.75, 0.75); } },
  { id: "sound", draw: (g) => { st(g, "M9 17.4V5.2l9.6-2.2v12.2", 2); dot(g, 6.6, 17.6, 2.6); dot(g, 16.2, 15.4, 2.6); } },
  { id: "brightness", draw: (g) => { ring(g, 12, 12, 3.9, 2); g.save(); g.translate(12, 12); for (let i = 0; i < 8; i++) { g.rotate(P / 4); rr(g, -0.9, -10.2, 1.8, 3, 0.9); } g.restore(); } },
  { id: "auto_rotate", draw: (g) => { ring(g, 12, 12, 7.4, 2.1, W, -P * 0.92, -P * 0.18); ring(g, 12, 12, 7.4, 2.1, W, P * 0.08, P * 0.82); fl(g, "M20.6 4.2v6.2h-6.2z"); fl(g, "M3.4 19.8v-6.2h6.2z"); } },
  { id: "extra_dim", draw: (g) => { ring(g, 12, 12, 8, 2); fl(g, "M12 4a8 8 0 0 1 0 16z"); } },
  { id: "eye_comfort", draw: (g) => { st(g, "M2.4 12C5 7.6 8.4 5.6 12 5.6s7 2 9.6 6.4c-2.6 4.4-6 6.4-9.6 6.4S5 16.4 2.4 12z", 2); dot(g, 12, 12, 3.1, GOLD); } },
  { id: "dnd", draw: (g) => { ring(g, 12, 12, 8.4, 2.1); rr(g, 7.2, 10.8, 9.6, 2.4, 1.2); } },
  { id: "battery", draw: (g) => { rr(g, 6.6, 4.6, 10.8, 16.4, 2.6, W, 1.9); rr(g, 9.8, 2.2, 4.4, 2, 0.7); rr(g, 8.6, 10.2, 6.8, 8.8, 1.2, "#8CCB6E"); } },
  { id: "storage", draw: (g) => { rr(g, 3.6, 5, 16.8, 6, 1.8, W, 1.9); rr(g, 3.6, 13, 16.8, 6, 1.8, W, 1.9); dot(g, 16.8, 8, 1.2, GOLD); dot(g, 16.8, 16, 1.2, GOLD); st(g, "M6.8 8h4M6.8 16h4", 1.7); } },
  { id: "year_progress", draw: (g) => { ring(g, 12, 12, 7.8, 3, "rgba(255,250,243,.28)"); ring(g, 12, 12, 7.8, 3, GOLD, -P / 2, P * 1.38); dot(g, 12, 12, 2.2); } },
  { id: "pomodoro", draw: (g) => { dot(g, 12, 13.6, 7.6, "#E8583C"); fl(g, "M12 8.2C9.8 8.6 8 7.6 7 5.8c2 .4 3.4 0 4.2-1.2L12 2.4l.8 2.2c.8 1.2 2.2 1.6 4.2 1.2-1 1.8-2.8 2.8-5 2.4z", "#8CCB6E"); st(g, "M12 13.6V9.8M12 13.6l2.8 1.8", 1.8); } },
  { id: "calculator", draw: (g) => { rr(g, 3, 3, 18, 18, 3.4, W, 1.8); st(g, "M7.8 6.2v4M5.8 8.2h4M14.4 8.2h4M6.3 14.3l3 3M9.3 14.3l-3 3M14.4 14.6h4M14.4 17h4", 1.6); } },
  { id: "compass", draw: (g) => { ring(g, 12, 12, 9, 1.8); fl(g, "M16.6 6.4L13.7 13.7 10.3 10.3z", GOLD); fl(g, "M7.4 17.6l2.9-7.3 3.4 3.4z"); } },
  { id: "breathe", draw: (g) => { ring(g, 12, 12, 9.2, 1.5, "rgba(255,250,243,.45)"); ring(g, 12, 12, 6, 1.7, "rgba(255,250,243,.75)"); dot(g, 12, 12, 2.7); } },
  { id: "coin_dice", draw: (g) => { g.save(); g.translate(12, 12); g.rotate(-0.2); rr(g, -7.6, -7.6, 15.2, 15.2, 3.4); for (const [x, y] of [[-3.8, -3.8], [3.8, -3.8], [0, 0], [-3.8, 3.8], [3.8, 3.8]]) dot(g, x, y, 1.65, RED); g.restore(); } },
  { id: "contact", base: "#2F7D73", rim: "#bfe3d6", draw: (g) => { dot(g, 12, 8.2, 4.4); fl(g, "M3.8 20.4c.4-4.6 3.8-6.6 8.2-6.6s7.8 2 8.2 6.6z"); } },
  { id: "shortcut", draw: (g) => st(g, "M9.4 5H5.6A1.6 1.6 0 0 0 4 6.6v11.8A1.6 1.6 0 0 0 5.6 20h11.8a1.6 1.6 0 0 0 1.6-1.6v-3.8M13.4 4H20v6.6M20 4l-9 9", 2.1) },
  { id: "qr_pass", base: "#f2efe7", rim: "#c9c4b8", draw: (g) => { const c = "#26242b"; for (const [x, y] of [[3.4, 3.4], [14, 3.4], [3.4, 14]]) { rr(g, x, y, 6.6, 6.6, 1.2, c, 1.7); rr(g, x + 2.2, y + 2.2, 2.2, 2.2, 0.4, c); } for (const [x, y] of [[14, 14], [18.4, 14], [16.2, 16.2], [14, 18.4], [18.4, 18.4]]) rr(g, x, y, 2.2, 2.2, 0.3, c); } },
  { id: "countdown", draw: (g) => { st(g, "M6 21V3.6", 2); fl(g, "M7 4.2c3.6-1.6 6 1.6 12 0v9c-6 1.6-8.4-1.6-12 0z", GOLD); } },
  { id: "world_clock", draw: (g) => { ring(g, 12, 12, 9, 1.8); st(g, "M3 12h18M12 3c-6 5.4-6 12.6 0 18M12 3c6 5.4 6 12.6 0 18", 1.6); } },
  { id: "quote", base: "#A5673F", rim: "#f0d3b4", draw: (g) => { for (const x of [0, 9.4]) fl(g, `M${3.6 + x} 13.4c0-4.4 2-7 5.4-8l.8 1.8c-1.8.8-2.8 2-3 3.6h3.2v6.6H${3.6 + x}z`); } },
  { id: "clock", draw: (g) => { ring(g, 12, 12, 9, 2); st(g, "M12 6.4V12l4 2.6", 2.1); dot(g, 12, 12, 1.3, GOLD); } },
  { id: "capsule", base: "#7b858c", rim: "#d5dade", draw: (g) => { dot(g, 7.6, 7.6, 3.7, "#E0674A"); dot(g, 16.4, 7.6, 3.7, "#62C9A3"); dot(g, 7.6, 16.4, 3.7, "#E9A93C"); dot(g, 16.4, 16.4, 3.7, "#4E97C4"); } },
  { id: "calendar", base: "#f2efe7", rim: "#D06A4C", draw: (g) => { rr(g, 3.6, 4.8, 16.8, 15.6, 2.8, "#4a4650", 1.8); rr(g, 3.6, 4.8, 16.8, 5, 2.2, "#D06A4C"); st(g, "M8 2.8v3.6M16 2.8v3.6", 1.9, "#4a4650"); for (let i = 0; i < 6; i++) rr(g, 6.4 + (i % 3) * 4.2, 12 + Math.floor(i / 3) * 3.8, 2.6, 2.2, 0.5, i === 4 ? "#D06A4C" : "#a9a49a"); } },
  { id: "earbuds", draw: (g) => { for (const s of [-1, 1]) { g.save(); g.translate(12, 0); g.scale(s, 1); dot(g, 5.4, 8, 3.8); rr(g, 5.6, 8, 3.2, 12, 1.6); dot(g, 4.6, 8, 1.4, RED); g.restore(); } } },
  { id: "task", base: "#B98A2F", rim: "#f6e3b0", draw: (g) => { ring(g, 12, 12, 8.8, 2); st(g, "M7.8 12.4l3 3 5.6-6.4", 2.4); } },
  { id: "timer", draw: (g) => { ring(g, 12, 13.6, 7.6, 2); st(g, "M9.4 2.6h5.2M12 2.8v3M18.4 6.4l1.4 1.4", 2); fl(g, "M12 13.6V8.2a5.4 5.4 0 0 1 5.4 5.4z", GOLD); } },
  { id: "counter", base: "#4F7A8C", rim: "#cfe3ea", draw: (g) => { st(g, "M12 3C8.4 8 6 11.2 6 14.6a6 6 0 0 0 12 0C18 11.2 15.6 8 12 3z", 2); fl(g, "M7.4 14.4c1.6-1 3-1 4.6 0s3 1 4.6 0c.2 3-1.8 5-4.6 5s-4.8-2-4.6-5z"); } },
];
export const KINDS: Kind[] = [...NAMED, ...REST];
if (KINDS.length !== 42 || new Set(KINDS.map((k) => k.id)).size !== 42) throw new Error(`the app has 42 function marbles, not ${KINDS.length}`);

let RIM: THREE.BufferGeometry | null = null; const TH = 1.13;
/** one marble. `face(t)`: its picture t seconds after it landed (only the eight named ones move) */
export const functionMarble = (k: Kind) => {
  const live = NAMED.includes(k), N = live ? 1024 : 512, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d")!, map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16;
  const base = k.base ?? RED, geo = ballGeo(FR, 2, 1, 96), n = geo.index!.count / 2; geo.addGroup(0, n, 0); geo.addGroup(n, n, 1);
  const skin = { roughness: 0.36, specularIntensity: 0.5, clearcoat: 0.85, clearcoatRoughness: 0.03 }, b = mesh(geo, [mat("#ffffff", { map, ...skin }), mat(base, skin)]);
  RIM ??= new THREE.TorusGeometry(FR * Math.sin(TH) * 1.002, FR * 0.036, 14, 120); const rim = mesh(RIM, mat(k.rim ?? "#E8AE3E", k.rim ? { roughness: 0.3, clearcoat: 0.6 } : { metalness: 0.85, roughness: 0.26, envMapIntensity: 1.3 }), [0, 0, FR * Math.cos(TH) * 1.002]); rim.castShadow = false;
  let last = NaN; const face = (t: number) => { const q = live ? clamp(t, -0.05, 60) : 0; if (q === last) return; last = q; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = base; g.fillRect(0, 0, N, N); const s = (N * 0.47) / 24; g.setTransform(s, 0, 0, s, N / 2 - 12 * s, N / 2 - 12 * s); k.draw(g, 0, live ? q : 9); g.globalAlpha = 1; map.needsUpdate = true; };
  face(-1); return { id: k.id, obj: group(b, rim), face };
};
export type FMarble = ReturnType<typeof functionMarble>;
