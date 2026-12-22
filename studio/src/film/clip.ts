// App screens on the phone, exact to the frame. Clips are cut into pictures first: node scripts/clip.mjs home_tumble
import * as THREE from "three";
import { loadTex, tex } from "../kit/assets";
import INFO from "./clips.json";

export type ClipName = keyof typeof INFO;
/** a still by its asset name, or [clip, seconds into the clip] (any speed; between two frames both are blended over the passes) */
export type Src = string | [ClipName, number];
const have = new Map<string, THREE.Texture | null>(), missing = new Set<string>(); // insertion order = age
const get = (k: string) => { const t = have.get(k); if (!t) { missing.add(k); return null; } have.delete(k); have.set(k, t); return t; };
/** Film calls this between a dry run of update() and the real passes. */
export const loadMissing = async () => {
  const l = [...missing]; missing.clear();
  await Promise.all(l.map(async (k) => { have.set(k, await loadTex(k)); }));
  for (const [k, t] of have) { if (have.size <= 24 + l.length) break; t?.dispose(); have.delete(k); }
  return l.length;
};
/** A screen for `phone(screen.material, height)`. Call `show(src, d)` in update(), with the d you were given. */
export const clipScreen = () => {
  const material = new THREE.MeshPhysicalMaterial({ color: "#000", emissive: "#fff", emissiveMap: tex("home"), roughness: 0.05, specularIntensity: 0.35, envMapIntensity: 0.3 });
  return {
    material,
    show: (src: Src, d: number) => {
      if (typeof src === "string") { material.emissiveMap = tex(src); return; }
      const { fps, count } = INFO[src[0]], x = Math.min(count - 1, Math.max(0, src[1] * fps)), n = Math.floor(x), f = x - n;
      const file = (i: number) => `clips/${src[0]}/${String(Math.min(count - 1, i)).padStart(4, "0")}.jpg`;
      const a = get(file(n)), b = f > 0.001 ? get(file(n + 1)) : a; // ask for both, so both are loaded before the passes
      const t = d < f ? b : a; if (t) material.emissiveMap = t;
    },
  };
};
