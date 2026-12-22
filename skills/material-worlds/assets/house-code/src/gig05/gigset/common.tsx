// Shared pieces for the worlds: the one house (any material kit), paper textures, sky domes, thin globe glass.
import React, { useMemo } from "react";
import * as THREE from "three";
import { rand, noise2 } from "../../shared";
import { getMats, Mats, StyleId } from "../styles";
import { Part, GEO, HouseDetails, RIDGE_CAPS, HouseState } from "../parts";
import { CONFIGS, TOP, blockShade } from "../kit";

export type V3 = [number, number, number];
export const PAPER_C = "#EFEBE3";
export const TANG = "#FF6A2B";

/** A material kit derived from one of the P1 styles. */
const kitCache = new Map<string, Mats>();
export const kit = (key: string, base: StyleId, over: (m: Mats) => Partial<Mats>): Mats => {
  const hit = kitCache.get(key);
  if (hit) return hit;
  const b = getMats(base);
  const m = { ...b, ...over(b) } as Mats;
  kitCache.set(key, m);
  return m;
};

const std = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, envMapIntensity: 0.5, ...o });

/** paper: matte card with a faint fibre */
export const paperKit = () =>
  kit("paper", "clay", () => ({
    block: [std("#F3EFE7", { map: fibreTex() }), std("#E9E3D8", { map: fibreTex() }), std("#EDE8DE", { map: fibreTex() })],
    trim: std("#E4DDD0"),
    roofBase: std("#D8D0C2"),
    shingle: std("#ffffff", { vertexColors: true, color: new THREE.Color("#E2D9CA") }),
    ridge: std(TANG, { roughness: 0.85 }),
    door: std(TANG, { roughness: 0.85 }),
    glassDim: std("#CFC8BB"),
  }));
/** sun-baked clay */
export const clayKit = () =>
  kit("sandclay", "clay", () => ({
    block: ["#E2B98C", "#D8AA7C", "#E8C49A"].map((c) => std(c, { roughness: 0.88 })),
    trim: std("#CF9F72"),
    roofBase: std("#A86F48"),
    shingle: std("#ffffff", { vertexColors: true, color: new THREE.Color("#B97B50"), roughness: 0.8 }),
    ridge: std(TANG, { roughness: 0.6 }),
    door: std(TANG, { roughness: 0.6 }),
  }));

/** The house, standing on y=0 (plinth removed). Left window centre is at WINDOW in local space. */
export const WINDOW: V3 = [-0.2, 0.3, 0.392];
export const WINDOW_HALF = 0.0675;
export const HouseModel: React.FC<{ m: Mats; win?: number; door?: number; cast?: boolean }> = ({ m, win = 1, door = 0, cast = true }) => {
  const s: HouseState = useMemo(() => ({ roof: 1, rows: 7.5, caps: 1, pop: 1, door, win, capsWorld: RIDGE_CAPS.map((p) => [p[0], p[1], p[2], 1] as any) }), [door, win]);
  const n = CONFIGS.usedHouse;
  return (
    <group position={[0, -TOP, 0]}>
      {CONFIGS.house.slice(0, n).map((p, i) => (
        <Part key={i} geo={GEO.block} edgeGeo={GEO.boxEdge} edgeKey="blk" mat={m.block[blockShade(i)]} m={m} alt={i % 2 === 0} position={p} cast={cast} />
      ))}
      <HouseDetails m={m} s={s} noLights castShadows={cast} />
    </group>
  );
};

/* ───────────── textures ───────────── */
let fibre: THREE.CanvasTexture | null = null;
export const fibreTex = () => {
  if (fibre) return fibre;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const x = rand("fx", i) * 256, y = rand("fy", i) * 256, l = 2 + rand("fl", i) * 7, a = rand("fa", i) * Math.PI;
    g.strokeStyle = rand("fc", i) < 0.5 ? "rgba(120,105,85,0.10)" : "rgba(255,255,255,0.5)";
    g.lineWidth = 0.6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  fibre = new THREE.CanvasTexture(c);
  fibre.wrapS = fibre.wrapT = THREE.RepeatWrapping;
  fibre.colorSpace = THREE.SRGBColorSpace;
  return fibre;
};

/* ───────────── sky dome (back faces only: from outside a globe it is the backdrop, from inside it is the sky) ───────────── */
const domeVS = `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const domeFS = `uniform vec3 cBot; uniform vec3 cHor; uniform vec3 cTop; uniform vec3 sunDir; uniform vec3 sunC; uniform float sunP; uniform float sunDisc; uniform vec3 discC;
varying vec3 vP;
void main(){
  float h = vP.y;
  vec3 c = mix(cHor, cTop, smoothstep(0.0, 0.75, h));
  c = mix(cBot, c, smoothstep(-0.25, 0.02, h));
  float s = max(dot(vP, normalize(sunDir)), 0.0);
  c += sunC * pow(s, sunP);
  if (sunDisc > 0.0) c = mix(c, discC, smoothstep(sunDisc - 0.0015, sunDisc + 0.0015, s));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;
export type DomeSpec = { bot: string; hor: string; top: string; sunDir?: V3; sunC?: string; sunP?: number; disc?: number; discC?: string };
export const Dome: React.FC<{ r: number; spec: DomeSpec; position?: V3 }> = ({ r, spec, position }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: domeVS,
        fragmentShader: domeFS,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          cBot: { value: new THREE.Color(spec.bot) },
          cHor: { value: new THREE.Color(spec.hor) },
          cTop: { value: new THREE.Color(spec.top) },
          sunDir: { value: new THREE.Vector3(...(spec.sunDir ?? [0, 1, 0])) },
          sunC: { value: new THREE.Color(spec.sunC ?? "#000000") },
          sunP: { value: spec.sunP ?? 8 },
          sunDisc: { value: spec.disc ?? 0 },
          discC: { value: new THREE.Color(spec.discC ?? "#ffffff") },
        },
      }),
    [spec],
  );
  return (
    <mesh material={mat} position={position} renderOrder={-10}>
      <sphereGeometry args={[r, 64, 32]} />
    </mesh>
  );
};

/* ───────────── thin globe glass: additive reflections + a fresnel rim ───────────── */
const rimVS = `varying vec3 vN; varying vec3 vV; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`;
const rimFS = `uniform vec3 c; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.6); gl_FragColor = vec4(c, f * k);
#include <colorspace_fragment>
}`;
export const GlobeGlass: React.FC<{ r: number; cut: number; rim?: string; rimK?: number }> = ({ r, cut, rim = "#ffffff", rimK = 0.35 }) => {
  // sphere above y = cut (local), open at the base; real thin glass (transmission) + a soft fresnel rim
  const thetaLen = Math.acos(THREE.MathUtils.clamp(cut / r, -1, 1));
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.0, metalness: 0, transmission: 1, thickness: 0.04, ior: 1.5, envMapIntensity: 1.6, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.0, side: THREE.FrontSide }), []);
  const rimM = useMemo(() => new THREE.ShaderMaterial({ vertexShader: rimVS, fragmentShader: rimFS, transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(rim) }, k: { value: rimK } } }), [rim, rimK]);
  return (
    <group>
      <mesh material={glass} renderOrder={20}><sphereGeometry args={[r, 128, 96, 0, Math.PI * 2, 0, thetaLen]} /></mesh>
      <mesh material={rimM} renderOrder={21}><sphereGeometry args={[r * 1.002, 128, 96, 0, Math.PI * 2, 0, thetaLen]} /></mesh>
    </group>
  );
};

/** soft value noise in [0,1] */
export const n01 = (x: number, y: number, seed: string) => noise2(x, y, seed) * 0.5 + 0.5;
