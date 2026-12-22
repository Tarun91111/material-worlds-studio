// World 3 · "A desert built block by block": sun-baked clay dunes made of stacked voxel blocks (instanced, terraced),
// long low-sun shadows, the house as an adobe on a terrace, and a tiny block caravan walking the dune crest.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { rand } from "../../shared";
import { clayKit, Dome, DomeSpec, HouseModel, n01, TANG, V3 } from "./common";
import { Mood } from "./GStage";

export const VOX = 0.2; // same block size as the house
const N = 72; // grid half-extent in blocks along x
const NZ = 110;

/** classic dune profile: long windward slope, steep slip face; f = phase along the wind */
const duneProfile = (f: number) => {
  const t = f - Math.floor(f);
  const r = t < 0.78 ? t / 0.78 : (1 - t) / 0.22;
  return r * r * (3 - 2 * r);
};
/** crest phase field (world units); crests sit where phase fraction = 0.78 */
export const dunePhase = (x: number, z: number) => -z * 0.16 + 0.32 * Math.sin(x * 0.28) + 0.12 * Math.sin(x * 0.71 + 1.3);
/** dune height in blocks at grid cell (i, k) (world x = i*VOX, z = k*VOX) */
export const duneH = (i: number, k: number) => {
  const x = i * VOX, z = k * VOX;
  const p = duneProfile(dunePhase(x, z));
  let h = 0.8 + p * (5.5 + 3 * n01(x * 0.12, z * 0.12, "dune")) + Math.max(0, -z - 9) * 0.35 + 0.5 * n01(x * 0.6, z * 0.6, "rip");
  const pad = Math.hypot(x, z + 2.4); // flat terrace for the house
  h = THREE.MathUtils.lerp(2, h, THREE.MathUtils.smoothstep(pad, 0.9, 1.9));
  return Math.max(0, Math.floor(h));
};

export const SAND = ["#E7BF90", "#E2B887", "#EAC598"];

export const DESERT_SKY: DomeSpec = { bot: "#E9C9A2", hor: "#F6DFC0", top: "#E9D3BE", sunDir: [0.85, 0.12, -0.55], sunC: "#FFD7A6", sunP: 6, disc: 0.9992, discC: "#FFF1DA" };
export const desertMood: Mood = {
  bg: "#F1DDC2",
  key: { c: "#FFE6C4", i: 3.2, dir: [0.9, 0.42, -0.25], area: 9, radius: 2, bias: -0.0002 },
  rim: { c: "#FFD0A0", i: 0.6, dir: [-0.6, 0.4, -0.8] },
  fill: { c: "#B9C4E0", i: 0.3, dir: [-0.5, 0.8, 0.9] },
  hemi: ["#F7E4CB", "#9A6A4A", 0.3],
  env: 0.2,
  fog: ["#F1DDC2", 9, 34],
};

/** world position of the top of the column under (x, z) */
export const duneTop = (x: number, z: number) => duneH(Math.round(x / VOX), Math.round(z / VOX)) * VOX;

type Cam = { pos: V3 };
export const Desert: React.FC<{ frame: number; clipR?: number; centre?: [number, number]; win?: number; sky?: boolean; lowDetail?: boolean }> = ({ frame, clipR, centre = [0, -2.4], win = 1, sky = true, lowDetail }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new RoundedBoxGeometry(VOX * 0.97, VOX * 0.97, VOX * 0.97, 2, 0.022), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9, envMapIntensity: 0.35 }), []);
  // visible-surface voxels only (top + exposed sides), stacked per column
  const cells = useMemo(() => {
    const out: { p: V3; c: number }[] = [];
    const step = lowDetail ? 1 : 1;
    for (let i = -N; i <= N; i += step)
      for (let k = -14; k <= NZ; k += step) {
        const x = i * VOX, z = -k * VOX;
        if (clipR && Math.hypot(x - centre[0], z - centre[1]) > clipR - VOX * 0.6) continue;
        if (!clipR && Math.abs(i) > 30 + k * 0.6) continue; // a cone that covers the view
        const h = duneH(i, -k);
        const nb = Math.min(duneH(i - 1, -k), duneH(i + 1, -k), duneH(i, -k - 1), duneH(i, -k + 1));
        const lo = clipR ? 0 : Math.max(0, Math.min(h - 1, nb));
        for (let y = lo; y < h; y++) {
          const t = rand("sand", (i + 200) * 1000 + k * 7 + y);
          out.push({ p: [x, (y + 0.5) * VOX, z], c: Math.floor(t * SAND.length) });
        }
      }
    return out;
  }, [clipR, centre, lowDetail]);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const d = new THREE.Object3D();
    const col = new THREE.Color();
    cells.forEach((c, i) => {
      d.position.set(...c.p);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      // a touch darker deeper down: strata
      col.set(SAND[c.c]).multiplyScalar(0.9 + 0.1 * Math.min(1, c.p[1] / 0.8));
      m.setColorAt(i, col);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [cells]);
  const k = clayKit();
  const houseY = 2 * VOX;
  return (
    <group>
      {sky && <Dome r={70} spec={DESERT_SKY} />}
      <instancedMesh ref={ref} args={[geo, mat, cells.length]} castShadow receiveShadow frustumCulled={false} />
      <group position={[centre[0], houseY, centre[1]]} rotation={[0, 0.35, 0]}>
        <HouseModel m={k} win={win} />
        {/* a palm-less oasis: a still pool of Tangerine-lit sky in front of the door */}
      </group>
      <Caravan frame={frame} clipR={clipR} centre={centre} />
    </group>
  );
};

/* ───────────── the caravan: five block camels + one walker, on the crest behind the house ───────────── */
/** walks just below the crest (on the windward side) of the dune behind the house */
const CREST_K = 1; // which crest (phase integer)
const PATH = (s: number): V3 => {
  const x = -3.2 + s * 6.4;
  const ph = CREST_K + 0.74; // a touch before the crest
  const z = -(ph - 0.32 * Math.sin(x * 0.28) - 0.12 * Math.sin(x * 0.71 + 1.3)) / 0.16;
  return [x, duneTop(x, z), z];
};
const Camel: React.FC<{ phase: number; mat: THREE.Material; pack: THREE.Material; tang?: boolean }> = ({ phase, mat, pack, tang }) => {
  const legA = Math.sin(phase) * 0.35, legB = -legA;
  const bob = Math.abs(Math.sin(phase)) * 0.006;
  const u = 0.05;
  const B = (p: V3, s: V3, m = mat) => (
    <mesh position={p} material={m} castShadow>
      <boxGeometry args={s} />
    </mesh>
  );
  return (
    <group position={[0, bob, 0]}>
      {B([0, 3.2 * u, 0], [4.2 * u, 1.6 * u, 1.6 * u])}
      {B([-0.4 * u, 4.4 * u, 0], [1.8 * u, 1.0 * u, 1.4 * u], tang ? pack : mat)}
      {B([2.4 * u, 4.4 * u, 0], [0.8 * u, 2.6 * u, 0.8 * u])}
      {B([3.0 * u, 5.6 * u, 0], [1.5 * u, 0.8 * u, 0.8 * u])}
      {[[-1.5, legA], [1.5, legB]].map(([x, a], i) => (
        <group key={i} position={[x * u, 2.4 * u, 0]}>
          <group rotation={[0, 0, a]}>{B([0, -1.2 * u, 0.5 * u], [0.5 * u, 2.4 * u, 0.5 * u])}</group>
          <group rotation={[0, 0, -a]}>{B([0, -1.2 * u, -0.5 * u], [0.5 * u, 2.4 * u, 0.5 * u])}</group>
        </group>
      ))}
    </group>
  );
};
export const Caravan: React.FC<{ frame: number; clipR?: number; centre?: [number, number] }> = ({ frame, clipR, centre = [0, -2.4] }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#8A5A3C", roughness: 0.8 }), []);
  const pack = useMemo(() => new THREE.MeshStandardMaterial({ color: TANG, roughness: 0.7 }), []);
  const speed = 0.0016;
  return (
    <group>
      {Array.from({ length: 5 }, (_, i) => {
        const s = 0.2 + frame * speed - i * 0.032;
        const p = PATH(s), q = PATH(s + 0.004);
        const ry = -Math.atan2(q[2] - p[2], q[0] - p[0]);
        if (clipR && Math.hypot(p[0] - centre[0], p[2] - centre[1]) > clipR - 0.4) return null;
        return (
          <group key={i} position={[p[0], p[1], p[2]]} rotation={[0, ry, 0]}>
            <Camel phase={frame * 0.32 + i * 1.3} mat={mat} pack={pack} tang={i === 0} />
          </group>
        );
      })}
    </group>
  );
};
export const CARAVAN_AT = (frame: number): V3 => PATH(0.2 + frame * 0.0016 - 0.064);
export type { Cam };
