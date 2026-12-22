// World 2 · "An ocean of glass": waves frozen mid-curl, cast in clear glass (real transmission + refraction) over a pale
// sand sea-bed, under a calm dawn. Each wave is a swept profile (back slope → crest → curling lip, plus the barrel face).
import React, { useMemo } from "react";
import * as THREE from "three";
import { rand, ease, clamp01 } from "../../shared";
import { Dome, DomeSpec, n01, V3, HouseModel, kit, TANG } from "./common";
import { Mood } from "./GStage";

export type WaveSpec = { x: number; z: number; len: number; h: number; curl: number; ry: number; seed: string };
export const WAVES: WaveSpec[] = [
  { x: 0.2, z: -1.2, len: 8, h: 1.55, curl: 1.0, ry: 0.08, seed: "a" },
  { x: -3.4, z: -5.2, len: 8.5, h: 1.6, curl: 0.95, ry: -0.06, seed: "b" },
  { x: 3.8, z: -11.5, len: 9, h: 1.25, curl: 0.9, ry: 0.12, seed: "c" },
  { x: -1.5, z: -13, len: 12, h: 2.3, curl: 0.85, ry: 0.0, seed: "d" },
];

/* ───────────── the wave: ONE closed cross-section swept along x ─────────────
   back slope → crest → lip (outer side) → rounded polished tip → lip (inner side) → concave barrel face → trough → under the sea.
   The lip thins from the crest to the tip; the face bows back so the lip never touches it (no tears, no spikes). */
const NB_ = 18, NL = 44, NC = 10, NF = 28;
export const SECTION_N = NB_ + 1 + NL + NC + NL + NF + 2;
const lipAngle = (c: number) => 0.2 + c * Math.PI * 0.74; // ≤ ~2.5 rad: the tip hangs forward, above the trough
const section = (h: number, c: number): [number, number][] => {
  const pts: [number, number][] = [];
  const back = 2.4 * h;
  for (let i = 0; i <= NB_; i++) {
    const t = i / NB_;
    pts.push([-back * (1 - t), h * Math.pow(Math.sin((t * Math.PI) / 2), 1.5) - 0.12 * (1 - t) * (1 - t)]);
  }
  const R0 = 0.46 * h, cy = h - R0;
  const th1 = lipAngle(c);
  const t0 = 0.24 * h; // lip thickness at the crest
  const thick = (th: number) => t0 * (1 - 0.82 * Math.pow(th / th1, 0.9));
  const R = (th: number) => R0 * (1 - 0.18 * (th / Math.PI));
  const at = (th: number, r: number): [number, number] => [r * Math.sin(th) * 1.18, cy + r * Math.cos(th)];
  for (let i = 1; i <= NL; i++) { const th = (i / NL) * th1; pts.push(at(th, R(th))); }
  // rounded tip: a half circle from the outer side to the inner side, bulging along the lip's direction of travel
  const rt = thick(th1) / 2;
  const [ox, oy] = at(th1, R(th1)), [ix, iy] = at(th1, R(th1) - thick(th1));
  const mx = (ox + ix) / 2, my = (oy + iy) / 2;
  const dirA = Math.atan2(oy - my, ox - mx);
  const tan: [number, number] = [Math.cos(th1) * 1.18, -Math.sin(th1)];
  const sgn = Math.cos(dirA + Math.PI / 2) * tan[0] + Math.sin(dirA + Math.PI / 2) * tan[1] > 0 ? 1 : -1;
  for (let i = 1; i <= NC; i++) {
    const a = dirA + sgn * (i / (NC + 1)) * Math.PI;
    pts.push([mx + rt * Math.cos(a), my + rt * Math.sin(a)]);
  }
  for (let i = NL; i >= 1; i--) { const th = (i / NL) * th1; pts.push(at(th, R(th) - thick(th))); }
  // barrel face: from under the crest, bowing back, then sweeping forward to the trough
  const top = at(0, R0 - t0);
  const z0 = (0.3 + 0.12 * c) * h;
  for (let i = 0; i < NF; i++) {
    const t = (i + 1) / NF;
    pts.push([top[0] - 0.2 * h * c * Math.sin(Math.PI * t) + (z0 - top[0]) * t * t, top[1] * (1 - t)]);
  }
  pts.push([z0 + 0.15 * h, -0.12]);
  pts.push([-back, -0.12]);
  return pts;
};
/** hanging droplets on the lip tip (local wave space) */
export const lipDroplets = (w: WaveSpec): { p: V3; s: number }[] =>
  [0.5, 0.56, 0.61, 0.7, 0.76, 0.83].map((u, k) => {
    const { hh, cc } = rowShape(w, u);
    const th1 = lipAngle(cc);
    const R0 = 0.46 * hh, cy = hh - R0;
    const r = R0 * (1 - 0.18 * (th1 / Math.PI)) - 0.24 * hh * 0.09;
    const z = r * Math.sin(th1) * 1.18, y = cy + r * Math.cos(th1);
    const s = 0.022 + 0.016 * rand("dropS", k); // fixed world size: droplets stay small on big waves
    return { p: [(u - 0.5) * w.len, y - s * 1.6 - 0.04 * w.h * rand("dropY", k), z + u * 0.35 * w.h] as V3, s };
  });
const rowShape = (w: WaveSpec, u: number) => {
  // barrel near u ≈ 0.7, smoothly dying out at both ends (closed, no open cut at the shoulder)
  const bell = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 1.1);
  const hh = w.h * (0.04 + 0.96 * Math.pow(bell, 0.6)) * (0.96 + 0.08 * n01(u * 2.5, 0, w.seed));
  const cc = w.curl * clamp01(Math.pow(bell, 1.4) * 1.1 - 0.05);
  return { hh, cc };
};
/** world point inside the barrel at fraction u along the wave: on the floor, midway between face and lip tip; plus the lip-tip height there */
export const barrelSpot = (w: WaveSpec, u: number): { p: V3; tipY: number; crestY: number } => {
  const { hh, cc } = rowShape(w, u);
  const th1 = lipAngle(cc);
  const R0 = 0.46 * hh, cy = hh - R0;
  const r = R0 * (1 - 0.18 * (th1 / Math.PI));
  const tipZ = r * Math.sin(th1) * 1.18, tipY = cy + r * Math.cos(th1);
  const lz = (u - 0.5) * w.len, lzz = tipZ * 0.45 + u * 0.35 * w.h;
  const c = Math.cos(w.ry), sn = Math.sin(w.ry);
  return { p: [w.x + lz * c + lzz * sn, 0, w.z - lz * sn + lzz * c], tipY, crestY: hh };
};
export const waveGeo = (w: WaveSpec) => {
  const nx = 110;
  const pos: number[] = [];
  const idx: number[] = [];
  const rows: [number, number][][] = [];
  for (let i = 0; i <= nx; i++) {
    const { hh, cc } = rowShape(w, i / nx);
    rows.push(section(hh, cc));
  }
  const np = rows[0].length;
  for (let i = 0; i <= nx; i++) {
    const x = (i / nx - 0.5) * w.len;
    const lean = (i / nx) * 0.35 * w.h;
    for (let j = 0; j < np; j++) pos.push(x, rows[i][j][1], rows[i][j][0] + lean);
  }
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < np - 1; j++) {
      const a = i * np + j, b = (i + 1) * np + j;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  // end caps (both ends are tiny, but closed)
  [0, nx].forEach((i) => {
    const tri = THREE.ShapeUtils.triangulateShape(rows[i].map(([z, y]) => new THREE.Vector2(z, y)), []);
    tri.forEach(([p, q, r]) => (i === 0 ? idx.push(i * np + p, i * np + r, i * np + q) : idx.push(i * np + p, i * np + q, i * np + r)));
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** frozen sea surface (gentle ripples) */
const seaGeo = (R: number) => {
  const g = new THREE.PlaneGeometry(R * 2, R * 2, 220, 220);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i);
    const d = Math.hypot(x, z);
    if (d > R) { x *= R / d; z *= R / d; p.setX(i, x); p.setZ(i, z); } // a disc, not a square
    const y = 0.05 * Math.sin(x * 1.6 + z * 0.7) + 0.035 * Math.sin(z * 2.3 - x * 0.9) + 0.03 * (n01(x * 0.9, z * 0.9, "sea") - 0.5);
    p.setY(i, y);
  }
  g.computeVertexNormals();
  return g;
};

let sandT: THREE.CanvasTexture | null = null;
const sandTex = () => {
  if (sandT) return sandT;
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#E9E2D3";
  g.fillRect(0, 0, 512, 512);
  // soft ripple bands (caustic-like light on the bed)
  for (let k = 0; k < 90; k++) {
    g.strokeStyle = `rgba(255,255,255,${0.12 + rand("sb", k) * 0.18})`;
    g.lineWidth = 2 + rand("sw", k) * 5;
    g.beginPath();
    const y0 = rand("sy", k) * 512;
    for (let x = -10; x <= 522; x += 8) g.lineTo(x, y0 + 10 * Math.sin(x * 0.03 + k) + 6 * Math.sin(x * 0.071 + k * 2));
    g.stroke();
  }
  sandT = new THREE.CanvasTexture(c);
  sandT.wrapS = sandT.wrapT = THREE.RepeatWrapping;
  sandT.colorSpace = THREE.SRGBColorSpace;
  return sandT;
};

export const OCEAN_SKY: DomeSpec = { bot: "#6F95A3", hor: "#F2D9C2", top: "#7FA2B8", sunDir: [-0.35, 0.1, -1], sunC: "#FFD2AE", sunP: 14, disc: 0.9994, discC: "#FFF1E2" };

export const oceanMood: Mood = {
  bg: "#9DB7C3",
  key: { c: "#FFE6CF", i: 1.6, dir: [-0.35, 0.45, -1], area: 12, radius: 4 },
  rim: { c: "#DCE8F2", i: 0.8, dir: [0.8, 0.4, 0.6] },
  fill: { c: "#EEF3F6", i: 0.5, dir: [0.3, 1, 0.8] },
  hemi: ["#F4F1EA", "#AFC0CA", 0.8],
  env: 0.8,
  exposure: 0.9,
};

export const glassMat = (tint = "#EAF4F8", rough = 0.02) =>
  new THREE.MeshPhysicalMaterial({
    color: tint, roughness: rough, metalness: 0, transmission: 1, thickness: 0.6, ior: 1.42,
    attenuationColor: new THREE.Color("#5FA9B8"), attenuationDistance: 1.6, envMapIntensity: 1.4, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.02,
    side: THREE.DoubleSide,
  });

export const GlassOcean: React.FC<{ R?: number; waves?: WaveSpec[]; sky?: boolean; drop?: { p: V3; s: number } | null; islet?: boolean; isletAt?: V3; isletScale?: number; dunes?: boolean; hideDrop?: number; waveThickness?: number }> = ({ R = 26, waves = WAVES, sky = true, drop, islet = true, isletAt = [-5.2, 0, -9.2], isletScale = 0.9, dunes = true, hideDrop = -1, waveThickness = 0.6 }) => {
  // thinner glass refracts less (no doubled roof through the lip); attenuation scales with it so the tint stays the same
  const glass = useMemo(() => { const m = glassMat(); m.thickness = waveThickness; m.attenuationDistance = 1.6 * (waveThickness / 0.6); return m; }, [waveThickness]);
  const sea = useMemo(() => {
    return new THREE.MeshPhysicalMaterial({ color: "#3F7D8C", roughness: 0.06, metalness: 0, envMapIntensity: 1.6, clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 1 });
  }, []);
  const geos = useMemo(() => waves.map((w) => waveGeo(w)), [waves]);
  const drops = useMemo(() => waves.map((w, i) => (i === 0 ? lipDroplets(w) : [])), [waves]);
  const dropMat = useMemo(() => { const m = glassMat("#F4FAFC", 0.0); m.thickness = 0.12; return m; }, []);
  const seaG = useMemo(() => seaGeo(R), [R]);
  const bed = useMemo(() => {
    const t = sandTex().clone();
    t.needsUpdate = true;
    t.repeat.set(R / 3, R / 3);
    return new THREE.MeshStandardMaterial({ color: "#5E8C98", roughness: 0.95, map: t });
  }, [R]);
  const m = kit("glasshouse", "glass", (b) => ({ ridge: b.ridge }));
  return (
    <group>
      {sky && <Dome r={R * 3} spec={OCEAN_SKY} />}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.7, 0]} material={bed} receiveShadow>
        <circleGeometry args={[sky ? R * 1.2 : R, 96]} />
      </mesh>
      {/* the bed's soft dunes catch light through the glass */}
      {dunes && Array.from({ length: 9 }, (_, k) => (
        <mesh key={k} position={[(rand("dx", k) - 0.5) * R, -0.7, -rand("dz", k) * R * 0.8 + 2]} scale={[1.6 + rand("dsx", k) * 2, 0.22 + rand("dh", k) * 0.2, 1 + rand("dsz", k)]} material={bed} receiveShadow castShadow>
          <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      ))}
      <mesh geometry={seaG} material={sea} />
      {waves.map((w, i) => (
        <group key={i} position={[w.x, 0, w.z]} rotation={[0, w.ry, 0]}>
          <mesh geometry={geos[i]} material={glass} castShadow />
          {drops[i].map((d, k) => k === hideDrop ? null : (
            <mesh key={k} position={d.p} scale={[d.s, d.s * 1.45, d.s]} material={dropMat}>
              <sphereGeometry args={[1, 32, 24]} />
            </mesh>
          ))}
        </group>
      ))}
      {islet && (
        <group position={isletAt} rotation={[0, 0.5, 0]} scale={isletScale}>
          {/* a low glass raft riding the sea surface, the house standing on it, its window lit */}
          <mesh material={glass} position={[0, 0.045, 0]} castShadow>
            <cylinderGeometry args={[0.8, 0.86, 0.11, 48]} />
          </mesh>
          <group position={[0, 0.1, 0]}>
            <HouseModel m={m} win={1} />
          </group>
        </group>
      )}
      {drop && (
        <mesh position={drop.p} scale={[drop.s, drop.s * 1.25, drop.s]} material={glass}>
          <sphereGeometry args={[1, 48, 32]} />
        </mesh>
      )}
    </group>
  );
};
export { TANG };
