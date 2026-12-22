// The app-marble planets and where they are. Pure numbers.
import type { V3 } from "../kit/engine";
import type { App } from "../kit/assets";
export type Planet = { app: App; r: number; s: number; a: number; w: number; y?: number; ring?: string };
export const PLANETS: Planet[] = [
  { app: "chrome", r: 2.12, s: 0.62, a: 0.5, w: -1.5 }, { app: "whatsapp", r: 5.1, s: 0.95, a: 2.75, w: -0.75 }, { app: "claude", r: 5.1, s: 0.8, a: 5.75, w: -0.75 },
  { app: "instagram", r: 6.7, s: 1.15, a: 0.55, w: -0.5, ring: "#F3D9A4" }, { app: "messages", r: 6.7, s: 0.85, a: 3.75, w: -0.5 }, { app: "photos", r: 8.5, s: 1.2, a: 4.45, w: -0.36 }, { app: "telegram", r: 8.5, s: 1.0, a: 2.35, w: -0.36 }, { app: "maps", r: 10.4, s: 1.2, a: 5.55, w: -0.28 },
];
export const planetAt = (p: Planet, t: number): V3 => { const a = p.a + p.w * (t - 40.4); return [Math.cos(a) * p.r, p.y ?? 0, Math.sin(a) * p.r]; };
