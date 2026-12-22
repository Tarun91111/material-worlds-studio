// World 4 · "Every world you're seeing was written in code": the worlds were snow globes on a shelf all along.
// Each globe = Ink base with a Tangerine ring + thin glass dome + a miniature world inside (paper, glass, clay, blueprint, neon, origami).
import React, { useMemo } from "react";
import * as THREE from "three";
import { rand } from "../../shared";
import { getMats } from "../styles";
import { GlobeGlass, HouseModel, paperKit, fibreTex, TANG, V3, Dome } from "./common";
import { PaperCity, PAPER_HOUSE_Z } from "./PaperCity";
import { GlassOcean, OCEAN_SKY } from "./GlassOcean";
import { Desert, DESERT_SKY } from "./Desert";
import { Mood } from "./GStage";

export const GR = 1.0; // globe radius
export const GBASE = 0.26; // base height
export const GCUT = -0.42; // the glass sphere is cut this far below its centre (×GR)
export const GFLOOR_R = Math.sqrt(1 - GCUT * GCUT); // inner floor radius (×GR)
export const GAP = 2.55; // spacing on the shelf
export type GlobeId = "paper" | "ocean" | "desert" | "blueprint" | "neon" | "origami";
export const SHELF: GlobeId[] = ["origami", "blueprint", "paper", "ocean", "desert", "neon"];
export const globeX = (i: number) => (i - 2.5) * GAP;

export const globesMood: Mood = {
  bg: "radial-gradient(ellipse 80% 70% at 50% 40%, #F4F0E9 0%, #EFEBE3 55%, #DCD5C9 100%)",
  key: { c: "#FFF4E6", i: 1.7, dir: [-0.6, 1, 0.7], area: 9, radius: 7 },
  rim: { c: "#FFFFFF", i: 1.2, dir: [0.5, 0.6, -1] },
  fill: { c: "#F4F0F8", i: 0.4, dir: [1, 0.4, 0.8] },
  hemi: ["#FFFAF2", "#D8D0C2", 0.45],
  env: 0.6,
};

const Base: React.FC<{ lit: number }> = ({ lit }) => {
  const ink = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#17161C", roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 1.2 }), []);
  const ring = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3a1a0e", emissive: new THREE.Color(TANG), emissiveIntensity: 0.4, toneMapped: false }), []);
  ring.emissiveIntensity = 0.25 + 1.4 * lit;
  return (
    <group>
      <mesh material={ink} position={[0, GBASE / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[GR * GFLOOR_R * 1.02, GR * GFLOOR_R * 1.12, GBASE, 96]} />
      </mesh>
      <mesh material={ring} position={[0, GBASE * 0.55, 0]}>
        <cylinderGeometry args={[GR * GFLOOR_R * 1.072, GR * GFLOOR_R * 1.072, 0.018, 128, 1, true]} />
      </mesh>
    </group>
  );
};

/** miniature world, fitted inside the dome; its own floor is at y = 0 */
const Inner: React.FC<{ id: GlobeId; frame: number }> = ({ id, frame }) => {
  const discR = GR * GFLOOR_R * 0.98;
  if (id === "paper")
    return (
      <group>
      <Dome r={GR * 0.97} spec={{ bot: "#E6DFD2", hor: "#F1EBE1", top: "#E3DCCF", sunDir: [-0.4, 0.3, -1], sunC: "#FFD9B8", sunP: 8 }} position={[0, -GCUT * GR, 0]} />
      <group scale={0.3} position={[0, 0, -PAPER_HOUSE_Z * 0.3]}>
        <PaperCity u={1} clipR={discR / 0.3} centre={[0, PAPER_HOUSE_Z]} />
      </group>
      </group>
    );
  if (id === "ocean")
    return (
      <group>
        <Dome r={GR * 0.97} spec={OCEAN_SKY} position={[0, -GCUT * GR, 0]} />
        <group scale={0.16}>
          <GlassOcean R={discR / 0.16} sky={false} islet={false} dunes={false}
            waves={[{ x: 0.6, z: 1.2, len: 6.2, h: 1.5, curl: 1, ry: 0.4, seed: "g" }, { x: -0.8, z: -2.2, len: 5.2, h: 1.2, curl: 0.9, ry: 0.2, seed: "h" }]} />
        </group>
        <group position={[-0.35, 0.02, -0.25]} scale={0.3}>
          <HouseModel m={getMats("glass")} />
        </group>
      </group>
    );
  if (id === "desert")
    return (
      <group>
        <Dome r={GR * 0.97} spec={DESERT_SKY} position={[0, -GCUT * GR, 0]} />
        <group scale={0.28} position={[0, -0.0, 2.4 * 0.28]}>
          <Desert frame={frame} clipR={discR / 0.28} centre={[0, -2.4]} sky={false} />
        </group>
      </group>
    );
  if (id === "blueprint") return <Blueprint frame={frame} r={discR} />;
  if (id === "neon") return <Neon frame={frame} r={discR} />;
  return <Origami frame={frame} r={discR} />;
};

/* blueprint space station: an Ink disc with a hairline grid, the house in blueprint inside a ring station */
const Blueprint: React.FC<{ frame: number; r: number }> = ({ frame, r }) => {
  const m = getMats("blueprint");
  const line = useMemo(() => new THREE.MeshBasicMaterial({ color: "#9CC4FF", toneMapped: false }), []);
  const dim = useMemo(() => new THREE.MeshBasicMaterial({ color: "#4F6FA8", toneMapped: false }), []);
  const ink = useMemo(() => new THREE.MeshStandardMaterial({ color: "#141a29", roughness: 0.8 }), []);
  const rot = frame * 0.004;
  return (
    <group>
      <Dome r={GR * 0.97} spec={{ bot: "#0E1320", hor: "#1B2540", top: "#0B0F1A" }} position={[0, -GCUT * GR, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={ink} receiveShadow><circleGeometry args={[r, 96]} /></mesh>
      {[0.3, 0.55, 0.8].map((k) => (
        <mesh key={k} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]} material={dim}><ringGeometry args={[r * k - 0.004, r * k, 128]} /></mesh>
      ))}
      <group position={[0, 0.5, 0]} rotation={[0.35, rot, 0.15]}>
        <mesh material={line}><torusGeometry args={[0.55, 0.006, 8, 160]} /></mesh>
        <mesh material={line} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.55, 0.004, 8, 160]} /></mesh>
        {Array.from({ length: 8 }, (_, k) => (
          <mesh key={k} material={dim} rotation={[0, 0, (k / 8) * Math.PI * 2]} position={[0, 0, 0]}>
            <boxGeometry args={[1.1, 0.004, 0.004]} />
          </mesh>
        ))}
        {[0, 1, 2, 3].map((k) => (
          <mesh key={"p" + k} material={line} position={[Math.cos((k * Math.PI) / 2) * 0.55, Math.sin((k * Math.PI) / 2) * 0.55, 0]}><boxGeometry args={[0.09, 0.05, 0.05]} /></mesh>
        ))}
      </group>
      <group position={[0, 0.0, 0.05]} scale={0.32}>
        <HouseModel m={m} />
      </group>
    </group>
  );
};

/* neon rain street: wet black street, two rows of dark blocks with neon edge strips, the house in neon at the end, rain streaks */
const Neon: React.FC<{ frame: number; r: number }> = ({ frame, r }) => {
  const m = getMats("neon");
  const street = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#07060d", roughness: 0.08, metalness: 0.2, clearcoat: 1, envMapIntensity: 1.2 }), []);
  const bld = useMemo(() => new THREE.MeshStandardMaterial({ color: "#151229", roughness: 0.4 }), []);
  const pink = useMemo(() => new THREE.MeshBasicMaterial({ color: "#FF3EA5", toneMapped: false }), []);
  const cyan = useMemo(() => new THREE.MeshBasicMaterial({ color: "#3DF2E0", toneMapped: false }), []);
  const rain = useMemo(() => new THREE.MeshBasicMaterial({ color: "#C6D6F2", transparent: true, opacity: 0.45, toneMapped: false, depthWrite: false }), []);
  return (
    <group>
      <Dome r={GR * 0.97} spec={{ bot: "#0b0915", hor: "#2a1640", top: "#0b0915" }} position={[0, -GCUT * GR, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={street} receiveShadow><circleGeometry args={[r, 96]} /></mesh>
      {Array.from({ length: 10 }, (_, k) => {
        const side = k % 2 ? 1 : -1;
        const z = 0.55 - Math.floor(k / 2) * 0.3;
        const x = side * (0.32 + rand("nx", k) * 0.06);
        if (Math.hypot(x, z) > r - 0.12) return null;
        const h = 0.3 + rand("nh", k) * 0.45;
        return (
          <group key={k} position={[x, h / 2, z]}>
            <mesh material={bld} castShadow><boxGeometry args={[0.2, h, 0.24]} /></mesh>
            <mesh material={k % 3 ? pink : cyan} position={[-side * 0.101, h * (0.2 + rand("ny", k) * 0.5) - h / 2 + 0.1, 0]}><boxGeometry args={[0.004, 0.012, 0.2]} /></mesh>
            <mesh material={k % 3 ? cyan : pink} position={[-side * 0.101, h / 2 - 0.02, 0]}><boxGeometry args={[0.004, 0.006, 0.22]} /></mesh>
          </group>
        );
      })}
      <group position={[0, 0, -0.45]} scale={0.3}><HouseModel m={m} /></group>
      {Array.from({ length: 90 }, (_, k) => {
        const H = 1.5;
        const y = H - ((((frame * 0.05 + rand("rp", k) * H) % H) + H) % H);
        const x = (rand("rx", k) - 0.5) * 1.5, z = (rand("rz", k) - 0.5) * 1.5;
        if (Math.hypot(x, z) > r - 0.05 || y > Math.sqrt(Math.max(0, GR * GR * 0.92 - x * x - z * z))) return null;
        return <mesh key={"r" + k} material={rain} position={[x, y, z]} rotation={[0, 0, -0.1]}><boxGeometry args={[0.002, 0.08, 0.002]} /></mesh>;
      })}
    </group>
  );
};

/* origami mountain: faceted folded-paper peaks, paper cranes circling, the paper house at the foot */
const Origami: React.FC<{ frame: number; r: number }> = ({ frame, r }) => {
  const paper = useMemo(() => [
    new THREE.MeshStandardMaterial({ color: "#F4F0E8", roughness: 0.9, flatShading: true, map: fibreTex() }),
    new THREE.MeshStandardMaterial({ color: "#E4DDD0", roughness: 0.9, flatShading: true, map: fibreTex() }),
  ], []);
  const tang = useMemo(() => new THREE.MeshStandardMaterial({ color: TANG, roughness: 0.8, flatShading: true, side: THREE.DoubleSide }), []);
  const crane = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const v = [0, 0, 0.09, 0, 0.012, -0.05, -0.1, 0.03, 0, 0, 0, 0.09, 0.1, 0.03, 0, 0, 0.012, -0.05, 0, 0, 0.09, 0, 0.05, 0.12, 0, 0.012, 0.02];
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group>
      <Dome r={GR * 0.97} spec={{ bot: "#E7E1D6", hor: "#F2EDE4", top: "#E2DCD2" }} position={[0, -GCUT * GR, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={paper[0]} receiveShadow><circleGeometry args={[r, 96]} /></mesh>
      {[[0.1, -0.25, 0.42, 0.95, 0], [-0.4, -0.05, 0.32, 0.6, 1], [0.45, 0.05, 0.28, 0.5, 1]].map(([x, z, rr, h, mi], k) => (
        <mesh key={k} position={[x, h / 2, z]} rotation={[0, k * 0.7, 0]} material={paper[mi]} castShadow receiveShadow>
          <coneGeometry args={[rr, h, 6, 1]} />
        </mesh>
      ))}
      {Array.from({ length: 3 }, (_, k) => {
        const a = frame * 0.02 + (k * Math.PI * 2) / 3;
        const flap = Math.sin(frame * 0.4 + k) * 0.5;
        return (
          <group key={k} position={[Math.cos(a) * 0.55, 0.78 + k * 0.06, Math.sin(a) * 0.45]} rotation={[0, -a, 0]} scale={0.9}>
            <mesh geometry={crane} material={k === 0 ? tang : paper[0]} rotation={[0, 0, flap * 0.3]} />
          </group>
        );
      })}
      <group position={[-0.15, 0, 0.42]} scale={0.24}><HouseModel m={paperKit()} /></group>
    </group>
  );
};

export const Globe: React.FC<{ id: GlobeId; frame: number; lit?: number; position?: V3; inner?: boolean }> = ({ id, frame, lit = 0, position, inner = true }) => (
  <group position={position}>
    <Base lit={lit} />
    <group position={[0, GBASE, 0]}>{inner && <Inner id={id} frame={frame} />}</group>
    <group position={[0, GBASE - GCUT * GR, 0]}>
      <GlobeGlass r={GR} cut={GCUT * GR} />
    </group>
  </group>
);

/** the shelf: a long Bone plank with a rounded front edge on the Studio Paper sweep */
export const Shelf: React.FC<{ frame: number; lit?: (i: number) => number; skip?: number }> = ({ frame, lit, skip }) => {
  const bone = useMemo(() => new THREE.MeshStandardMaterial({ color: "#C9C1B3", roughness: 0.75, envMapIntensity: 0.4 }), []);
  const floor = useMemo(() => new THREE.ShadowMaterial({ color: "#3a3040", opacity: 0.22, transparent: true, depthWrite: false }), []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.32, 0]} receiveShadow material={floor}><planeGeometry args={[80, 80]} /></mesh>
      <mesh material={bone} position={[0, -0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[SHELF.length * GAP + 1.5, 0.32, 2.5]} />
      </mesh>
      {SHELF.map((id, i) => (i === skip ? null : <Globe key={id} id={id} frame={frame} lit={lit ? lit(i) : 0.2} position={[globeX(i), 0, 0]} />))}
    </group>
  );
};
