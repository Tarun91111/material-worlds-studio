// Drawn textures (canvas, seeded): paper fibre, wood, cloth. Nothing here is a photo.
import * as THREE from "three";
import { noise2, rng } from "./noise";

const memo = new Map<string, THREE.CanvasTexture>();
export const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true, repeat = true) => {
  const hit = memo.get(key); if (hit) return hit;
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  memo.set(key, t); return t;
};
/** height map of short fibres, for bumpMap */
export const fibre = (key = "paper", n = 9000, len = 9) => canvasTex(`fibre-${key}`, 512, 512, (g) => {
  g.fillStyle = "#808080"; g.fillRect(0, 0, 512, 512); const r = rng(key);
  for (let i = 0; i < n; i++) { const x = r() * 512, y = r() * 512, l = 2 + r() * len, a = r() * Math.PI, v = r() < 0.5; g.strokeStyle = v ? "rgba(40,40,40,.16)" : "rgba(220,220,220,.16)"; g.lineWidth = 0.8;
    for (const ox of [0, 512, -512]) for (const oy of [0, 512, -512]) { if (x + ox < -20 || x + ox > 532 || y + oy < -20 || y + oy > 532) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); } }
}, false);
/** straight-grained wood; grain runs along v */
export const wood = (key: string, base: string, dark: string, k = 1) => canvasTex(`wood-${key}`, 1024, 1024, (g) => {
  const a = new THREE.Color(base).convertLinearToSRGB(), b = new THREE.Color(dark).convertLinearToSRGB(), im = g.createImageData(1024, 1024);
  for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) {
    const wob = noise2(x / 190, y / 700, key) * 34, q = x + wob;
    let t = 0.5 + 0.5 * noise2(q / 13, y / 900, key + "a"); t = t * 0.5 + 0.35 * (0.5 + 0.5 * noise2(q / 3.1, y / 210, key + "b")) + 0.3 * (0.5 + 0.5 * noise2(q / 90, y / 1400, key + "c"));
    t = Math.min(1, Math.max(0, (t - 0.3) * 1.25 * k)); const i = (y * 1024 + x) * 4;
    im.data[i] = 255 * (a.r + (b.r - a.r) * t); im.data[i + 1] = 255 * (a.g + (b.g - a.g) * t); im.data[i + 2] = 255 * (a.b + (b.b - a.b) * t); im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
});
