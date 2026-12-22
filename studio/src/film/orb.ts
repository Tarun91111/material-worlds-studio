// The Orb as an actor: a face that can look, blink, widen and smile at any moment. Same drawing as the kit's orbTexture.
import * as THREE from "three";
import { CREAM } from "../kit/palette";
import { mat, ORB_SKIN, RAD } from "../kit/parts";
import { fibre } from "../kit/tex";
import { ballGeo } from "../kit/parts";
import { clamp, mix } from "./anim";
import { MorphGeo } from "./morph";

export type Face = {
  /** x right, y up, -1..1 */ look?: [number, number];
  /** eyelids: 1 open, 0 shut */ open?: number;
  /** 0 calm .. 1 startled: big eyes, small round mouth */ wide?: number;
  /** true = laughing arcs. Change it while `open` is 0, as a blink */ happy?: boolean;
  /** 1 = the sleeping face printed on the tile, 0 = awake */ sleep?: number;
  /** 1 = eyes squeezed shut, > <, with a crooked mouth */ squeeze?: number;
  /** calm smile: 0 flat .. 1 the kit's smile */ smile?: number;
};
const BASE = "#C8241D", INKY = "#1d1014", N = 1024;
const draw = (g: CanvasRenderingContext2D, f: Required<Face>) => {
  const R = N / 2, X = (v: number) => R + v * R, Y = (v: number) => R - v * R, [lx, ly] = f.look;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = BASE; g.fillRect(0, 0, N, N); g.lineCap = g.lineJoin = "round";
  const oval = (x: number, y: number, a: number, b: number, c: string) => { g.fillStyle = c; g.beginPath(); g.ellipse(X(x), Y(y), a * R, Math.max(0.0001, b * R), 0, 0, Math.PI * 2); g.fill(); };
  const arc = (x: number, y: number, r: number, a: number, b: number, w: number, c: string) => { g.strokeStyle = c; g.lineWidth = w * R; g.beginPath(); g.arc(X(x), Y(y), r * R, Math.PI * a, Math.PI * b); g.stroke(); };
  if (f.squeeze > 0.5) {
    const line = (p: [number, number][], w: number) => { g.strokeStyle = INKY; g.lineWidth = w * R; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke(); };
    for (const s of [-1, 1]) line([[s * 0.34, 0.25], [s * 0.14, 0.14], [s * 0.34, 0.03]], 0.052);
    line([[-0.13, -0.24], [-0.065, -0.17], [0, -0.24], [0.065, -0.17], [0.13, -0.24]], 0.042); return;
  }
  const awake = 1 - f.sleep, mx = lx * 0.05, my = -0.2 + ly * 0.04;
  for (const s of [-1, 1]) {
    const x = s * 0.235 + lx * 0.05, y = 0.13 + ly * 0.05;
    if (f.sleep > 0) { g.globalAlpha = f.sleep; arc(s * 0.235, 0.16, 0.105, 0.12, 0.88, 0.04, INKY); g.globalAlpha = 1; }
    if (awake <= 0) continue;
    if (f.happy) { if (f.open > 0.5) arc(x, y - 0.07, 0.13, 1.1, 1.9, 0.062, CREAM); else arc(x, y + 0.02, 0.13, 0.15, 0.85, 0.05, INKY); continue; }
    const a = mix(0.158, 0.185, f.wide), b = mix(0.185, 0.225, f.wide), p = mix(0.105, 0.078, f.wide), o = f.open * awake;
    if (o < 0.12) { if (f.sleep < 0.5) arc(x, y + 0.03, 0.12, 0.15, 0.85, 0.04, INKY); continue; }
    // the lid comes down from above
    g.save(); g.beginPath(); g.rect(X(x - 0.4), Y(y - b + 2 * b * o + (o >= 0.99 ? 0.1 : 0)), 0.8 * R, R); g.clip();
    oval(x, y, a, b, CREAM); const px = x + lx * (a - p) * 0.8, py = y + ly * (b - p) * 0.8; oval(px, py, p, p * 1.08, INKY); oval(px - p * 0.32, py + p * 0.4, p * 0.33, p * 0.33, "#ffffff"); g.restore();
  }
  if (f.sleep > 0) { g.globalAlpha = f.sleep; g.strokeStyle = INKY; g.lineWidth = 0.036 * R; g.beginPath(); g.moveTo(X(-0.06), Y(-0.2)); g.lineTo(X(0.06), Y(-0.2)); g.stroke(); g.globalAlpha = 1; }
  if (awake <= 0) return;
  g.globalAlpha = awake;
  if (f.happy) { const m = (st: boolean) => { g.beginPath(); g.arc(X(mx), Y(my + 0.07), 0.155 * R, 0, Math.PI); g.closePath(); if (st) { g.strokeStyle = CREAM; g.lineWidth = 0.02 * R; g.stroke(); } else { g.fillStyle = "#4a0d10"; g.fill(); } }; m(false); g.save(); g.clip(); oval(mx, my - 0.1, 0.1, 0.07, "#f0897c"); g.restore(); m(true); }
  else if (f.wide > 0.5) { const q = clamp((f.wide - 0.5) * 2, 0.4, 1); oval(mx, my - 0.06, 0.052 * q, 0.068 * q, "#4a0d10"); }
  else { const q = f.smile * (1 - f.wide * 2) + 0.02, w = 0.19 - 0.05 * f.wide; g.strokeStyle = CREAM; g.lineWidth = 0.036 * R; g.beginPath(); g.moveTo(X(mx - w / 2), Y(my - 0.02 + 0.035 * q)); g.quadraticCurveTo(X(mx), Y(my - 0.02 - 0.085 * q), X(mx + w / 2), Y(my - 0.02 + 0.035 * q)); g.stroke(); }
  g.globalAlpha = 1;
};
/**
 * `obj` is the Orb: face on +z, radius 0.5, place and turn it as you like. `face({...})` may be called on every pass; it redraws only when something visibly changed.
 * `tile: true` makes the one from beat 2, which starts as a flat tile: `morph(k)`, 0 tile .. 1 ball.
 */
export const orbActor = (o: { tile?: boolean } = {}) => {
  const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d")!, map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16;
  const front = mat("#ffffff", { map, ...ORB_SKIN }), back = mat(BASE, ORB_SKIN), geo = o.tile ? new MorphGeo(96, 40) : ballGeo(RAD, 2, 1, 128);
  if (!o.tile) { const n = geo.index!.count / 2; geo.addGroup(0, n, 0); geo.addGroup(n, n, 1); }
  else for (const m of [front, back]) { m.bumpMap = fibre("card"); m.bumpScale = 0.5; }
  const obj = new THREE.Mesh(geo, [front, back]); obj.castShadow = obj.receiveShadow = true;
  let last = "";
  const face = (f: Face) => {
    const q = (v: number, n = 40) => Math.round(v * n) / n, w: Required<Face> = { look: [q(f.look?.[0] ?? 0), q(f.look?.[1] ?? 0)], open: q(f.open ?? 1, 16), wide: q(f.wide ?? 0, 24), happy: f.happy ?? false, sleep: q(f.sleep ?? 0, 24), smile: q(f.smile ?? 1, 16), squeeze: f.squeeze ?? 0 };
    const k = JSON.stringify(w); if (k === last) return; last = k; draw(g, w); map.needsUpdate = true;
  };
  face({ sleep: o.tile ? 1 : 0 });
  const morph = (k: number) => { (geo as MorphGeo).k(k); for (const m of [front, back]) { m.roughness = mix(1, ORB_SKIN.roughness!, k); m.clearcoat = Math.max(0.001, ORB_SKIN.clearcoat! * k); m.envMapIntensity = mix(0.3, 1, k); m.bumpScale = 0.5 * (1 - k); } };
  if (o.tile) morph(0);
  return { obj, face, morph };
};
/** eyelid value for blinks at these times (each about 0.2 s) */
export const blinks = (t: number, at: number[]) => { let o = 1; for (const b of at) { const x = Math.abs(t - b); if (x < 0.1) o = Math.min(o, clamp((x - 0.025) / 0.06)); } return o; };
