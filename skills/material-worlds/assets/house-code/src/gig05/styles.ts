// Style kits for the one world: clay, dusk-rain, neon night, frosted glass, blueprint (+ pop, mono for the shelf).
import * as THREE from "three";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { INK, PAPER, BONE, GRAPHITE, SIGNAL05 } from "./kit";

export type StyleId = "clay" | "dusk" | "neon" | "glass" | "blueprint" | "pop" | "mono";

export type Mats = {
  id: StyleId;
  block: THREE.Material[]; // 3 shades
  trim: THREE.Material;
  roofBase: THREE.Material;
  shingle: THREE.Material; // vertexColors
  ridge: THREE.Material;
  door: THREE.Material;
  glassLit: THREE.Material;
  glassDim: THREE.Material;
  interior: THREE.Material;
  metal: THREE.Material;
  gearHot: THREE.Material;
  plinthSide: THREE.Material;
  plinthTop: THREE.Material;
  plate: THREE.Material;
  bar: THREE.Material;
  deckTop: THREE.Material;
  deckSide: THREE.Material;
  line: LineMaterial | null; // edge lines (neon, blueprint)
  lineAlt: LineMaterial | null;
  fillEdges: boolean;
  reflect: boolean; // plinth top + deck top are mirrors
  reflectTint: string;
  glowColor: string; // window glow
  night: boolean;
  lit: number; // window brightness multiplier
};

const std = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, envMapIntensity: 0.7, ...o });
const phys = (color: string, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, metalness: 0, envMapIntensity: 0.8, ...o });
const lineMat = (color: string, width = 0.0085, opacity = 1) => {
  const m = new LineMaterial({ color: new THREE.Color(color).getHex(), linewidth: width, worldUnits: true, transparent: opacity < 1, opacity });
  m.toneMapped = false;
  return m;
};
const mix = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t).getStyle();

const cache = new Map<StyleId, Mats>();

export const getMats = (id: StyleId): Mats => {
  const hit = cache.get(id);
  if (hit) return hit;
  const m = build(id);
  cache.set(id, m);
  return m;
};

const build = (id: StyleId): Mats => {
  const warm = "#FFC47E";
  const base: Mats = {
    id,
    block: [], trim: null as any, roofBase: null as any, shingle: null as any, ridge: null as any, door: null as any, glassLit: null as any, glassDim: null as any,
    interior: null as any, metal: null as any, gearHot: null as any, plinthSide: null as any, plinthTop: null as any, plate: null as any, bar: null as any, deckTop: null as any, deckSide: null as any,
    line: null, lineAlt: null, fillEdges: false, reflect: false, reflectTint: "#101018", glowColor: warm, night: false, lit: 1,
  };
  const glassGlow = (c: string, i: number) => new THREE.MeshStandardMaterial({ color: "#2a1c10", emissive: new THREE.Color(c), emissiveIntensity: i, roughness: 0.3, toneMapped: false });

  if (id === "clay" || id === "pop" || id === "mono") {
    const b = id === "pop" ? "#FF6A2B" : id === "mono" ? "#2A2933" : "#D6CFC1";
    const sh = (t: number) => mix(b, id === "mono" ? "#F2EEE6" : "#9D9484", t);
    base.block = [0, 0.05, 0.1].map((t, k) => std(k === 0 ? b : sh(t), { roughness: id === "mono" ? 0.45 : 0.82 }));
    base.trim = std(id === "pop" ? "#E0561F" : id === "mono" ? "#4A4857" : "#CFC6B5");
    base.roofBase = std(id === "pop" ? "#C9461A" : "#25232C", { roughness: 0.7 });
    base.shingle = std("#ffffff", { roughness: 0.52, vertexColors: true, color: new THREE.Color(id === "pop" ? "#E6551E" : id === "mono" ? "#6A687A" : "#34323E") });
    base.ridge = std(id === "pop" ? "#17161C" : SIGNAL05, { roughness: 0.42 });
    base.door = std(id === "pop" ? "#17161C" : SIGNAL05, { roughness: 0.45 });
    base.glassLit = glassGlow(warm, 2.2);
    base.glassDim = std("#6B7380", { roughness: 0.12, metalness: 0.2, envMapIntensity: 1.6 });
    base.interior = new THREE.MeshStandardMaterial({ color: "#3a2616", emissive: new THREE.Color("#ff9a4a"), emissiveIntensity: 0.55, roughness: 0.9 });
    base.metal = std(GRAPHITE, { roughness: 0.28, metalness: 0.85, envMapIntensity: 1.4 });
    base.gearHot = std(id === "pop" ? INK : SIGNAL05, { roughness: 0.35, metalness: 0.35, envMapIntensity: 1.2 });
    base.plinthSide = phys(INK, { roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 1.2 });
    base.plinthTop = std(id === "mono" ? "#9A968C" : "#BDB6A8", { roughness: 0.7, envMapIntensity: 0.5 });
    base.plate = std("#F2EEE6", { roughness: 0.6 });
    base.bar = std("#8C8996", { roughness: 0.6 });
    base.deckTop = std("#A9A59D", { roughness: 0.95, envMapIntensity: 0.35 });
    base.deckSide = std("#CFC9BD", { roughness: 0.7 });
    if (id === "mono") { base.lit = 0.8; base.line = lineMat("#EFEBE3", 0.006, 0.55); base.lineAlt = base.line; }
  } else if (id === "dusk") {
    const b = "#6B7592";
    base.block = [b, mix(b, "#2a3042", 0.15), mix(b, "#9aa4bd", 0.12)].map((c) => phys(c, { roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.18, envMapIntensity: 1.3 }));
    base.trim = phys("#4B5368", { roughness: 0.3, clearcoat: 0.6 });
    base.roofBase = std("#171A24", { roughness: 0.4 });
    base.shingle = phys("#ffffff", { roughness: 0.22, clearcoat: 0.9, vertexColors: true, color: new THREE.Color("#2a2f40"), envMapIntensity: 1.6 });
    base.ridge = phys("#E8622A", { roughness: 0.3, clearcoat: 0.7 });
    base.door = phys("#E8622A", { roughness: 0.3, clearcoat: 0.7 });
    base.glassLit = glassGlow("#FFB561", 3.4);
    base.glassDim = std("#27304a", { roughness: 0.08, metalness: 0.3, envMapIntensity: 2 });
    base.interior = new THREE.MeshStandardMaterial({ color: "#3a2616", emissive: new THREE.Color("#ff9a4a"), emissiveIntensity: 0.9, roughness: 0.9 });
    base.metal = std("#8a93a8", { roughness: 0.2, metalness: 0.9, envMapIntensity: 1.8 });
    base.gearHot = std("#E8622A", { roughness: 0.3, metalness: 0.4 });
    base.plinthSide = phys("#10131c", { roughness: 0.2, clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 1.5 });
    base.plinthTop = phys("#171b28", { roughness: 0.1, metalness: 0.2, clearcoat: 1 });
    base.plate = std("#aeb6c8", { roughness: 0.4 });
    base.bar = std("#69718a", { roughness: 0.4 });
    base.deckTop = std("#1b2030", { roughness: 0.6, envMapIntensity: 0.25 });
    base.deckSide = phys("#10131c", { roughness: 0.25, clearcoat: 0.8 });
    base.reflect = true; base.reflectTint = "#6f7a99"; base.glowColor = "#FFB561"; base.night = true; base.lit = 1.5;
  } else if (id === "neon") {
    const b = "#17142A";
    base.block = [b, mix(b, "#2b2350", 0.3), mix(b, "#0a0816", 0.3)].map((c) => phys(c, { roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 1.1 }));
    base.trim = std("#241d44", { roughness: 0.3 });
    base.roofBase = std("#0c0a18", { roughness: 0.4 });
    base.shingle = phys("#ffffff", { roughness: 0.2, clearcoat: 1, vertexColors: true, color: new THREE.Color("#1d1736"), envMapIntensity: 1.4 });
    base.ridge = new THREE.MeshStandardMaterial({ color: "#2a0f06", emissive: new THREE.Color("#FF6A2B"), emissiveIntensity: 2.2, toneMapped: false });
    base.door = new THREE.MeshStandardMaterial({ color: "#2a0f06", emissive: new THREE.Color("#FF6A2B"), emissiveIntensity: 1.4, roughness: 0.4, toneMapped: false });
    base.glassLit = glassGlow("#3DF2E0", 2.8);
    base.glassDim = glassGlow("#FF3EA5", 1.6);
    base.interior = new THREE.MeshStandardMaterial({ color: "#10202a", emissive: new THREE.Color("#3DF2E0"), emissiveIntensity: 0.6, roughness: 0.9 });
    base.metal = std("#6c6a8c", { roughness: 0.22, metalness: 0.9, envMapIntensity: 1.8 });
    base.gearHot = new THREE.MeshStandardMaterial({ color: "#2a0f06", emissive: new THREE.Color("#FF6A2B"), emissiveIntensity: 1.6, toneMapped: false });
    base.plinthSide = phys("#0b0914", { roughness: 0.2, clearcoat: 1 });
    base.plinthTop = phys("#0f0c1c", { roughness: 0.1, metalness: 0.3, clearcoat: 1 });
    base.plate = std("#2b2450", { roughness: 0.4 });
    base.bar = new THREE.MeshStandardMaterial({ color: "#10202a", emissive: new THREE.Color("#3DF2E0"), emissiveIntensity: 1.4, toneMapped: false });
    base.deckTop = std("#050409", { roughness: 0.8, envMapIntensity: 0.1 });
    base.deckSide = phys("#0a0812", { roughness: 0.3, clearcoat: 0.8 });
    base.line = lineMat("#FF3EA5", 0.012); base.lineAlt = lineMat("#3DF2E0", 0.012);
    base.reflect = true; base.reflectTint = "#7a5fb0"; base.glowColor = "#3DF2E0"; base.night = true; base.lit = 1.4;
  } else if (id === "glass") {
    const tc = (c: string, th = 0.25) => phys(c, { roughness: 0.4, transmission: 0.88, thickness: th * 1.4, ior: 1.45, attenuationColor: new THREE.Color("#7fb0e6"), attenuationDistance: 0.45, envMapIntensity: 1.5, clearcoat: 0.4, specularIntensity: 1 });
    base.block = [tc("#F6F9FF"), tc("#EAF1FB"), tc("#F0F6FF", 0.3)];
    base.trim = tc("#E3EEFA", 0.12);
    base.roofBase = tc("#CFE1F4", 0.16);
    base.shingle = phys("#ffffff", { roughness: 0.3, transmission: 0.6, thickness: 0.12, ior: 1.4, vertexColors: true, color: new THREE.Color("#C5DAF2"), envMapIntensity: 1.6 });
    base.ridge = std(SIGNAL05, { roughness: 0.28, envMapIntensity: 1.3 });
    base.door = std(SIGNAL05, { roughness: 0.32, envMapIntensity: 1.2 });
    base.glassLit = glassGlow("#FFC47E", 3);
    base.glassDim = tc("#cfe4ff", 0.05);
    base.interior = new THREE.MeshStandardMaterial({ color: "#3a2616", emissive: new THREE.Color("#ff9a4a"), emissiveIntensity: 0.8, roughness: 0.9 });
    base.metal = std("#b8c2d0", { roughness: 0.2, metalness: 0.9, envMapIntensity: 1.8 });
    base.gearHot = std(SIGNAL05, { roughness: 0.3, metalness: 0.3 });
    base.plinthSide = tc("#EEF4FC", 0.4);
    base.plinthTop = phys("#EAF2FB", { roughness: 0.45, transmission: 0.4, thickness: 0.2, ior: 1.35, envMapIntensity: 1.3 });
    base.plate = std("#ffffff", { roughness: 0.5 });
    base.bar = std("#8fa3bd", { roughness: 0.5 });
    base.deckTop = std("#8DA2B9", { roughness: 0.8, envMapIntensity: 0.3 });
    base.deckSide = tc("#DCE8F5", 0.3);
    base.glowColor = "#FFC47E";
    base.line = lineMat("#FFFFFF", 0.0055, 0.7); base.lineAlt = base.line;
  } else {
    // blueprint: dark fill, hairline edges
    const f = "#1B2234";
    base.block = [f, mix(f, "#26324c", 0.5), mix(f, "#10151f", 0.4)].map((c) => std(c, { roughness: 0.8, envMapIntensity: 0.2 }));
    base.trim = std("#202a40", { roughness: 0.8, envMapIntensity: 0.2 });
    base.roofBase = std("#141a29", { roughness: 0.8, envMapIntensity: 0.2 });
    base.shingle = std("#ffffff", { roughness: 0.8, vertexColors: true, color: new THREE.Color("#222d46"), envMapIntensity: 0.2 });
    base.ridge = new THREE.MeshStandardMaterial({ color: "#3a1a0e", emissive: new THREE.Color(SIGNAL05), emissiveIntensity: 1.1, toneMapped: false });
    base.door = new THREE.MeshStandardMaterial({ color: "#3a1a0e", emissive: new THREE.Color(SIGNAL05), emissiveIntensity: 0.9, toneMapped: false });
    base.glassLit = glassGlow("#BFD8FF", 1.6);
    base.glassDim = std("#16203a", { roughness: 0.6 });
    base.interior = std("#10172a", { roughness: 0.9 });
    base.metal = std("#26324c", { roughness: 0.8, envMapIntensity: 0.2 });
    base.gearHot = new THREE.MeshStandardMaterial({ color: "#3a1a0e", emissive: new THREE.Color(SIGNAL05), emissiveIntensity: 0.9, toneMapped: false });
    base.plinthSide = std("#141a29", { roughness: 0.8, envMapIntensity: 0.2 });
    base.plinthTop = std("#161d2e", { roughness: 0.8, envMapIntensity: 0.2 });
    base.plate = std("#26324c", { roughness: 0.8 });
    base.bar = std("#3a4a6e", { roughness: 0.8 });
    base.deckTop = std("#131a2a", { roughness: 0.9, envMapIntensity: 0.1 });
    base.deckSide = std("#0f1523", { roughness: 0.9 });
    base.line = lineMat("#9CC4FF", 0.0075); base.lineAlt = lineMat("#E8F1FF", 0.0075);
    base.fillEdges = true; base.glowColor = "#BFD8FF"; base.night = true; base.lit = 1;
  }
  return base;
};

/** Environment (stage) per style: backdrop, lights, floor behaviour. */
export type Env = {
  ground: string; vignette: number;
  keyColor: string; keyI: number; keyFrom: [number, number, number];
  rimColor: string; rimI: number; fillSky: string; fillGround: string; fillI: number; envI: number;
  shadowOp: number; shadowColor: string; rain?: boolean; grid?: boolean;
  fogColor?: string;
};
export const ENVS: Record<string, Env> = {
  clay: { ground: PAPER, vignette: 0.06, keyColor: "#fff6ea", keyI: 2.4, keyFrom: [-4.5, 9, 6], rimColor: "#ffffff", rimI: 1.6, fillSky: "#fffaf2", fillGround: "#d8d0c2", fillI: 0.55, envI: 0.55, shadowOp: 0.22, shadowColor: "#3a3040" },
  dusk: { ground: "#232a3b", vignette: 0.55, keyColor: "#ffb27a", keyI: 1.6, keyFrom: [-7, 3.2, 4], rimColor: "#6f8fd8", rimI: 2.6, fillSky: "#6b7fb5", fillGround: "#1a1f2e", fillI: 0.55, envI: 0.5, shadowOp: 0.5, shadowColor: "#0a0d16", rain: true },
  neon: { ground: "#0b0915", vignette: 0.65, keyColor: "#ff3ea5", keyI: 1.5, keyFrom: [-6, 4, 5], rimColor: "#3df2e0", rimI: 3.2, fillSky: "#4a2a8a", fillGround: "#0b0915", fillI: 0.5, envI: 0.35, shadowOp: 0.5, shadowColor: "#05030c" },
  glass: { ground: "#B7C6D6", vignette: 0.12, keyColor: "#fffaf0", keyI: 1.7, keyFrom: [-4.5, 9, 6], rimColor: "#cfe4ff", rimI: 1.5, fillSky: "#dfeaf7", fillGround: "#8fa3b8", fillI: 0.45, envI: 0.6, shadowOp: 0.3, shadowColor: "#34445c" },
  blueprint: { ground: INK, vignette: 0.5, keyColor: "#cfe0ff", keyI: 1.3, keyFrom: [-4, 9, 5], rimColor: "#8fb4ff", rimI: 1.4, fillSky: "#9cbcff", fillGround: "#10151f", fillI: 0.6, envI: 0.25, shadowOp: 0.0, shadowColor: "#000000", grid: true },
};
