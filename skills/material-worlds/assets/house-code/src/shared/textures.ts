// Code-drawn textures (deterministic, cached): soft contact blobs and radial light pools.
import * as THREE from "three";

const cache = new Map<string, THREE.Texture>();

const make = (key: string, size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void) => {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  draw(ctx, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  cache.set(key, t);
  return t;
};

/** Blurred rounded-square (or circle) in black: contact shadow / ambient occlusion under an object. */
export const contactTexture = (shape: "square" | "circle" = "square", softness = 0.16) =>
  make(`contact:${shape}:${softness}`, 512, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    ctx.filter = `blur(${Math.round(s * softness * 0.5)}px)`;
    ctx.fillStyle = "#000";
    const m = s * (0.5 - 0.5 / (1 + softness * 2.4));
    const w = s - 2 * m;
    ctx.beginPath();
    if (shape === "circle") ctx.arc(s / 2, s / 2, w / 2, 0, Math.PI * 2);
    else ctx.roundRect(m, m, w, w, w * 0.12);
    ctx.fill();
  });

/** White radial falloff (tint with material colour): light pools, glows on walls. */
export const radialTexture = (falloff = 2) =>
  make(`radial:${falloff}`, 256, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      g.addColorStop(t, `rgba(255,255,255,${Math.pow(1 - t, falloff).toFixed(4)})`);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
