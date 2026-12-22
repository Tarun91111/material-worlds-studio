// Crafted pieces of the one world: block, gear train, house details (roof tiles, hinged door, lit windows), machine, bottle label, plinth.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { rand, radialTexture } from "../shared";
import { Mats } from "./styles";
import { U, TOP, DECK_H, PH, PLINTH_R, SIGNAL05 } from "./kit";

/* ───────────── geometry caches ───────────── */
const rb = (w: number, h: number, d: number, seg = 3, r = 0.014) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, Math.min(w, h, d) / 2.2));
export const GEO = {
  block: rb(U * 0.985, U * 0.985, U * 0.985, 3, 0.02),
  boxEdge: new THREE.BoxGeometry(U * 0.985, U * 0.985, U * 0.985),
};

const edgeCache = new Map<string, LineSegmentsGeometry>();
export const edgesOf = (key: string, g: THREE.BufferGeometry) => {
  let e = edgeCache.get(key);
  if (!e) {
    e = new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(g, 30));
    edgeCache.set(key, e);
  }
  return e;
};

/** a mesh with optional hairline edges (neon / blueprint) */
export const Part: React.FC<{
  geo: THREE.BufferGeometry; mat: THREE.Material; m: Mats; edgeKey?: string; edgeGeo?: THREE.BufferGeometry; alt?: boolean;
  position?: [number, number, number]; rotation?: [number, number, number]; scale?: number | [number, number, number];
  cast?: boolean; receive?: boolean; visible?: boolean; noEdge?: boolean; children?: React.ReactNode;
}> = ({ geo, mat, m, edgeKey, edgeGeo, alt, position, rotation, scale, cast = true, receive = true, visible = true, noEdge, children }) => {
  const line = useMemo(() => {
    const lm = alt ? m.lineAlt : m.line;
    if (!lm || noEdge) return null;
    return new LineSegments2(edgesOf(edgeKey ?? geo.uuid, edgeGeo ?? geo), lm);
  }, [m, geo, edgeKey, edgeGeo, alt, noEdge]);
  return (
    <mesh geometry={geo} material={mat} position={position} rotation={rotation} scale={scale as any} castShadow={cast} receiveShadow={receive} visible={visible}>
      {line && <primitive object={line} />}
      {children}
    </mesh>
  );
};

/* ───────────── gears ───────────── */
export const gearGeo = (N: number, rp: number, depth = 0.04, holes = true) => {
  const mod = (rp * 2) / N;
  const ro = rp + mod * 0.9, rr = rp - mod * 1.1;
  const p = (Math.PI * 2) / N;
  const s = new THREE.Shape();
  const pt = (r: number, a: number) => new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
  for (let k = 0; k < N; k++) {
    const a0 = k * p;
    const pts = [pt(rr, a0 - 0.3 * p), pt(ro, a0 - 0.14 * p), pt(ro, a0 + 0.14 * p), pt(rr, a0 + 0.3 * p), pt(rr, a0 + 0.5 * p)];
    pts.forEach((v, i) => (k === 0 && i === 0 ? s.moveTo(v.x, v.y) : s.lineTo(v.x, v.y)));
  }
  s.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, rp * 0.16, 0, Math.PI * 2, true);
  s.holes.push(hole);
  if (holes && rp > 0.12) {
    const n = rp > 0.2 ? 5 : 4;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + Math.PI / n;
      const w = new THREE.Path();
      w.absarc(Math.cos(a) * rp * 0.56, Math.sin(a) * rp * 0.56, rp * 0.2, 0, Math.PI * 2, true);
      s.holes.push(w);
    }
  }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  return g;
};

/** gear j meshing with gear i (i at angle phi from... j is at direction `phi` from i): rotation of j given rotation of i */
export const meshAngle = (thI: number, Ni: number, Nj: number, phi: number) => phi + Math.PI - Math.PI / Nj - (Ni / Nj) * (thI - phi);

/* ───────────── plinth ───────────── */
const plinthGeos = (() => {
  const R = PLINTH_R;
  const disc = (r: number, depth: number, bevel: number, seg = 5) => {
    const sh = new THREE.Shape();
    sh.absarc(0, 0, r - bevel, 0, Math.PI * 2, false);
    const g = new THREE.ExtrudeGeometry(sh, { depth: depth - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: seg, curveSegments: 120 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, bevel, 0);
    return g;
  };
  const body = disc(R, PH, 0.045, 6);
  const top = disc(R - 0.11, 0.022, 0.009, 3);
  const ring = new THREE.TorusGeometry(R - 0.19, 0.011, 8, 160);
  ring.rotateX(Math.PI / 2);
  const rim = new THREE.TorusGeometry(R - 0.002, 0.004, 6, 160);
  rim.rotateX(Math.PI / 2);
  return { body, top, ring, rim };
})();

export const Plinth: React.FC<{ m: Mats; lit?: number; y?: number; scaleY?: number; ringColor?: string; topMat?: THREE.Material }> = ({ m, lit = 0, y = DECK_H, scaleY = 1, ringColor = SIGNAL05, topMat }) => {
  const ringMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3a2a22", emissive: new THREE.Color(ringColor), emissiveIntensity: 0, roughness: 0.4, toneMapped: false }), [ringColor]);
  ringMat.emissiveIntensity = 0.12 + lit * 2.4;
  return (
    <group position={[0, y, 0]} scale={[1, scaleY, 1]}>
      <Part geo={plinthGeos.body} mat={m.plinthSide} m={m} edgeKey="plinthBody" noEdge />
      <Part geo={plinthGeos.top} mat={topMat ?? m.plinthTop} m={m} position={[0, PH - 0.003, 0]} noEdge cast={false} />
      <mesh geometry={plinthGeos.ring} material={ringMat} position={[0, PH + 0.024, 0]} />
      {m.line && <mesh geometry={plinthGeos.rim} material={new THREE.MeshBasicMaterial({ color: m.id === "neon" ? "#3DF2E0" : "#9CC4FF", toneMapped: false })} position={[0, PH * 0.98, 0]} />}
    </group>
  );
};

/** wet plinth top: a real planar reflection of the house (dusk, neon) */
export const WetTop: React.FC<{ tint: string; y: number }> = ({ tint, y }) => {
  const refl = useMemo(() => {
    const r = new Reflector(new THREE.CircleGeometry(PLINTH_R - 0.11, 96), { textureWidth: 1024, textureHeight: 1024, color: new THREE.Color(tint), clipBias: 0.002 });
    r.rotation.x = -Math.PI / 2;
    return r;
  }, [tint]);
  return <primitive object={refl} position={[0, y, 0]} />;
};

/* ───────────── house details ───────────── */
const ROOF = { L: 0.679, W: 1.16, ridgeY: TOP + 1.0, rows: 7 };
const tileRowGeo = (row: number) => {
  const parts: THREE.BufferGeometry[] = [];
  const n = row % 2 ? 10 : 11;
  const x0 = row % 2 ? -0.525 + 0.0525 : -0.525;
  for (let i = 0; i < n; i++) {
    const g = rb(0.1, 0.016, 0.118, 2, 0.006);
    const jit = (rand("tile", row * 20 + i) - 0.5) * 0.004;
    g.rotateX(-0.05);
    g.translate(x0 + i * 0.105, jit, 0);
    const sh = 0.8 + rand("tileC", row * 20 + i) * 0.24;
    const col = new Float32Array(g.attributes.position.count * 3).fill(sh);
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    parts.push((g.index ? g.toNonIndexed() : g));
  }
  return mergeGeometries(parts.map((p) => { p.deleteAttribute("uv"); return p; }), false)!;
};
const houseGeos = (() => ({
  rows: Array.from({ length: ROOF.rows }, (_, r) => tileRowGeo(r)),
  under: rb(ROOF.W, 0.04, ROOF.L, 2, 0.012),
  cap: rb(0.092, 0.05, 0.15, 3, 0.016),
  chimCap: rb(0.27, 0.04, 0.27, 3, 0.012),
  doorPanel: rb(0.172, 0.385, 0.03, 3, 0.012),
  doorInset: rb(0.1, 0.12, 0.012, 2, 0.006),
  frameV: rb(0.028, 0.41, 0.036, 2, 0.008),
  frameH: rb(0.22, 0.028, 0.036, 2, 0.008),
  knuckle: new THREE.CylinderGeometry(0.011, 0.011, 0.04, 14),
  knob: new THREE.SphereGeometry(0.013, 14, 10),
  winFrameH: rb(0.17, 0.02, 0.03, 2, 0.007),
  winFrameV: rb(0.02, 0.17, 0.03, 2, 0.007),
  pane: new THREE.PlaneGeometry(0.135, 0.135),
  sill: rb(0.21, 0.02, 0.055, 2, 0.008),
  mull: rb(0.008, 0.14, 0.012, 1, 0.003),
  mullH: rb(0.14, 0.008, 0.012, 1, 0.003),
  interior: new THREE.BoxGeometry(0.18, 0.4, 0.05),
  planterPlate: rb(0.17, 0.02, 0.17, 2, 0.008),
}))();

const glowTex = radialTexture(2.4);

export type HouseState = {
  roof: number; // 0..1 fold
  rows: number; // 0..7
  caps: number; // 0..1 (0 = still on columns -- handled outside)
  pop: number; // 0..1 small things (door, windows, chimney cap)
  door: number; // opening 0..1
  win: number; // window light 0..1
  capsWorld?: [number, number, number, number?][]; // 12 ridge caps: x,y,z,scale
  capScale?: number;
};

export const RIDGE_CAPS: [number, number, number][] = Array.from({ length: 12 }, (_, k) => [-0.55 + (k * 1.1) / 11, ROOF.ridgeY + 0.034, 0]);

const doorInk = new THREE.MeshStandardMaterial({ color: "#17161C", roughness: 0.5 });
const doorSplitGeo = new THREE.BoxGeometry(0.006, 0.33, 0.003);
const doorKnobGeo = new THREE.SphereGeometry(0.0095, 14, 10);

export const HouseDetails: React.FC<{ m: Mats; s: HouseState; frameIdx?: number; castShadows?: boolean; noLights?: boolean }> = ({ m, s, noLights, castShadows = true }) => {
  const foldDeg = THREE.MathUtils.lerp(-88, 45, s.roof);
  const th = THREE.MathUtils.degToRad(foldDeg);
  const door = THREE.MathUtils.degToRad(-s.door * 72);
  const pop = Math.max(0.0001, s.pop);
  const bY = TOP;
  const frontZ = 0.4;
  const winLit = m.lit * s.win;
  return (
    <group>
      {/* roof: two panels hinged at the ridge */}
      {s.roof > 0.001 && [1, -1].map((side) => (
        <group key={side} position={[0, ROOF.ridgeY, 0]} rotation={[side * th, 0, 0]}>
          <Part geo={houseGeos.under} mat={m.roofBase} m={m} position={[0, 0.02, side * ROOF.L / 2]} cast={castShadows} edgeKey="roofUnder" />
          {houseGeos.rows.map((g, r) => {
            const a = THREE.MathUtils.clamp(s.rows - r, 0, 1);
            if (a <= 0) return null;
            const sPos = ROOF.L - 0.052 - r * 0.0925; // distance from ridge, eave row first
            const drop = (1 - a) * 0.26;
            return <Part key={r} geo={g} mat={m.shingle} m={m} edgeKey={"row" + (r % 2)} position={[0, 0.047 + drop, side * sPos]} rotation={[0, 0, 0]} cast={castShadows} noEdge={r % 2 === 1 && false} />;
          })}
        </group>
      ))}
      {/* ridge caps */}
      {(s.capsWorld ?? RIDGE_CAPS).map((p, k) => {
        const sc = (p as any)[3] ?? s.capScale ?? 1;
        return <Part key={k} geo={houseGeos.cap} mat={m.ridge} m={m} edgeKey="cap" position={[p[0], p[1], p[2]]} scale={Math.max(0.0001, sc)} visible={sc > 0.01} cast={castShadows} />;
      })}
      {/* chimney cap */}
      <Part geo={houseGeos.chimCap} mat={m.trim} m={m} edgeKey="chimCap" position={[0.2, bY + 1.0 + 0.02 + (1 - pop) * 0.3, -0.3]} scale={pop} visible={s.pop > 0.01} cast={castShadows} />
      {/* door frame + hinged door + warm interior */}
      <group scale={pop} position={[0, bY, frontZ]} visible={s.pop > 0.01}>
        <Part geo={houseGeos.frameV} mat={m.trim} m={m} position={[-0.114, 0.205, 0.004]} edgeKey="fV" />
        <Part geo={houseGeos.frameV} mat={m.trim} m={m} position={[0.114, 0.205, 0.004]} edgeKey="fV" />
        <Part geo={houseGeos.frameH} mat={m.trim} m={m} position={[0, 0.414, 0.004]} edgeKey="fH" />
        <mesh geometry={houseGeos.interior} material={m.interior} position={[0, 0.2, -0.045]} />
        <group position={[-0.086, 0.2, 0.0]} rotation={[0, door, 0]}>
          <Part geo={houseGeos.doorPanel} mat={m.door} m={m} position={[0.086, 0, 0.0]} edgeKey="door" />
          {/* two-panel door: one thin Ink split line + a small dot knob (no insets: they read as a numeral) */}
          <mesh geometry={doorSplitGeo} material={doorInk} position={[0.086, 0, 0.0158]} />
          <mesh geometry={doorKnobGeo} material={doorInk} position={[0.148, -0.01, 0.019]} />
          {[0.13, -0.13].map((y) => <mesh key={y} geometry={houseGeos.knuckle} material={m.metal} position={[-0.004, y, 0.004]} />)}
        </group>
        {/* step plate */}
        <Part geo={houseGeos.planterPlate} mat={m.trim} m={m} position={[0, 0.0, 0.1]} edgeKey="stoop" scale={[1.2, 1, 1]} noEdge />
      </group>
      {/* windows: left lit, right dim */}
      {[-0.2, 0.2].map((x, k) => (
        <group key={x} position={[x, bY + 0.3, frontZ - 0.012]} scale={pop} visible={s.pop > 0.01}>
          <mesh geometry={houseGeos.pane} material={k === 0 || m.night ? m.glassLit : m.glassDim} position={[0, 0, 0]} />
          <Part geo={houseGeos.winFrameH} mat={m.trim} m={m} position={[0, 0.082, 0.012]} edgeKey="wH" />
          <Part geo={houseGeos.winFrameH} mat={m.trim} m={m} position={[0, -0.082, 0.012]} edgeKey="wH" />
          <Part geo={houseGeos.winFrameV} mat={m.trim} m={m} position={[-0.082, 0, 0.012]} edgeKey="wV" />
          <Part geo={houseGeos.winFrameV} mat={m.trim} m={m} position={[0.082, 0, 0.012]} edgeKey="wV" />
          <Part geo={houseGeos.mull} mat={m.trim} m={m} position={[0, 0, 0.012]} edgeKey="mv" noEdge />
          <Part geo={houseGeos.mullH} mat={m.trim} m={m} position={[0, 0, 0.012]} edgeKey="mh" noEdge />
          <Part geo={houseGeos.sill} mat={m.trim} m={m} position={[0, -0.104, 0.02]} edgeKey="sill" />
          {winLit > 0.01 && (k === 0 || m.night) && (
            <mesh position={[0, 0, 0.03]} renderOrder={4}>
              <planeGeometry args={[0.62, 0.62]} />
              <meshBasicMaterial map={glowTex} color={m.glowColor} transparent opacity={Math.min(1, 0.5 * winLit)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
      {!noLights && winLit > 0.01 && <pointLight color={m.glowColor} intensity={1.1 * winLit} distance={1.8} decay={2} position={[-0.2, bY + 0.32, frontZ + 0.22]} />}
      {!noLights && s.door > 0.05 && <pointLight color="#ffb35e" intensity={0.8 * s.door} distance={1.1} decay={2} position={[0, bY + 0.22, frontZ + 0.18]} />}
    </group>
  );
};

/* ───────────── machine details ───────────── */
const MN = { A: 18, B: 12, C: 8 };
const MR = { A: 0.234, B: 0.156, C: 0.104 };
const machineGeos = (() => ({
  A: gearGeo(MN.A, MR.A, 0.04), B: gearGeo(MN.B, MR.B, 0.04), C: gearGeo(MN.C, MR.C, 0.04),
  plate: rb(0.74, 0.56, 0.02, 2, 0.01),
  axle: new THREE.CylinderGeometry(0.014, 0.014, 0.07, 14),
  screw: new THREE.CylinderGeometry(0.01, 0.01, 0.01, 12),
  funnel: new THREE.CylinderGeometry(0.17, 0.08, 0.14, 28, 1, true),
  funnelRim: new THREE.TorusGeometry(0.17, 0.011, 8, 32),
  stackCap: rb(0.24, 0.05, 0.24, 3, 0.012),
  puff: new THREE.SphereGeometry(0.06, 14, 10),
  light: new THREE.SphereGeometry(0.02, 12, 10),
}))();
const GP = { A: [-0.17, 0.3] as const, B: [0.22, 0.3] as const };
const GC = (() => { const a = (110 * Math.PI) / 180, d = MR.B + MR.C + 0.0; return [GP.B[0] + Math.cos(a) * d, GP.B[1] + Math.sin(a) * d, a] as const; })();

export const MachineDetails: React.FC<{ m: Mats; s: number; spin: number; frame: number; castShadows?: boolean }> = ({ m, s, spin, frame, castShadows = true }) => {
  const sc = Math.max(0.0001, s);
  const frontZ = 0.3;
  const thA = spin;
  const thB = meshAngle(thA, MN.A, MN.B, 0);
  const thC = meshAngle(thB, MN.B, MN.C, GC[2] - 0);
  const z = frontZ + 0.012 + 0.028;
  return (
    <group visible={s > 0.01}>
      <group position={[0, TOP, frontZ]} scale={sc}>
        <Part geo={machineGeos.plate} mat={m.trim} m={m} position={[0.0, 0.3, 0.012]} edgeKey="mPlate" />
        {[[-0.34, 0.07], [0.34, 0.07], [-0.34, 0.53], [0.34, 0.53]].map(([x, y], i) => (
          <mesh key={i} geometry={machineGeos.screw} material={m.metal} position={[x, y, 0.026]} rotation={[Math.PI / 2, 0, 0]} />
        ))}
        {[[GP.A, thA, machineGeos.A, m.metal, MR.A], [GP.B, thB, machineGeos.B, m.gearHot, MR.B]].map(([p, th, g, mat, r], i) => (
          <group key={i} position={[(p as any)[0], (p as any)[1], 0.052]} rotation={[0, 0, th as number]}>
            <Part geo={g as THREE.BufferGeometry} mat={mat as THREE.Material} m={m} edgeKey={"gear" + i} cast={castShadows} />
          </group>
        ))}
        <group position={[GC[0], GC[1], 0.052]} rotation={[0, 0, thC]}>
          <Part geo={machineGeos.C} mat={m.metal} m={m} edgeKey="gear2" cast={castShadows} />
        </group>
        {[GP.A, GP.B, [GC[0], GC[1]]].map((p, i) => (
          <mesh key={i} geometry={machineGeos.axle} material={m.metal} position={[p[0], p[1], 0.05]} rotation={[Math.PI / 2, 0, 0]} />
        ))}
      </group>
      {/* hopper funnel on the 2x2 blocks, stack cap, smoke */}
      <group scale={sc}>
        <mesh geometry={machineGeos.funnel} material={m.trim} position={[-0.2, TOP + 1.07, -0.1]} />
        <mesh geometry={machineGeos.funnelRim} material={m.ridge} position={[-0.2, TOP + 1.14, -0.1]} rotation={[Math.PI / 2, 0, 0]} />
        <Part geo={machineGeos.stackCap} mat={m.trim} m={m} position={[0.3, TOP + 1.225, -0.2]} edgeKey="stCap" noEdge cast={castShadows} />
        <mesh geometry={machineGeos.light} material={m.ridge} position={[0.34, TOP + 0.62, frontZ + 0.02]} />
      </group>
      {s > 0.99 && [0, 1, 2, 3].map((i) => {
        const t = ((frame * 0.011 + i / 4) % 1 + 1) % 1;
        return (
          <mesh key={i} geometry={machineGeos.puff} position={[0.3 + Math.sin(t * 6 + i) * 0.03 + t * 0.05, TOP + 1.3 + t * 0.55, -0.2]} scale={0.5 + t * 1.1} renderOrder={3}>
            <meshBasicMaterial color={m.night ? "#8a93ad" : "#F5F1E9"} transparent opacity={0.55 * (1 - t) * Math.min(1, t * 6)} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ───────────── speaker details ───────────── */
const SPK = { r: 0.44, h: 1.32 };
const grilleTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const W = 1664, H = 960, cols = 52, rows = 42;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d")!;
    g.fillStyle = "#D9D3C7"; g.fillRect(0, 0, W, H);
    const dx = W / cols, dy = H / rows;
    g.fillStyle = "#1c1b21";
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = (i + (j % 2 ? 0.5 : 0)) * dx + dx / 2, y = j * dy + dy / 2;
      g.beginPath(); g.arc(x % W, y, dx * 0.16, 0, Math.PI * 2); g.fill();
      if (x > W - dx * 0.3) { g.beginPath(); g.arc(x - W, y, dx * 0.16, 0, Math.PI * 2); g.fill(); }
    }
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.wrapS = THREE.RepeatWrapping;
    return t;
  };
})();
const spkGeos = (() => ({
  body: new THREE.CylinderGeometry(SPK.r, SPK.r, SPK.h, 96, 1, true),
  edge: new THREE.TorusGeometry(SPK.r - 0.012, 0.03, 12, 96),
  cap: new THREE.CylinderGeometry(SPK.r - 0.01, SPK.r - 0.01, 0.06, 96),
  ring: new THREE.TorusGeometry(0.33, 0.02, 12, 96),
  foot: new THREE.CylinderGeometry(SPK.r + 0.02, SPK.r + 0.045, 0.05, 96),
  btn: new THREE.CylinderGeometry(0.028, 0.028, 0.012, 20),
}))();
const spkGlow = radialTexture(2.2);
export const BottleDetails: React.FC<{ m: Mats; s: number; amp?: number; castShadows?: boolean }> = ({ m, s, amp = 0, castShadows = true }) => {
  const inkMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#17161C", roughness: 0.35, metalness: 0.15, envMapIntensity: 0.9 }), []);
  const bodyMat = useMemo(() => new THREE.MeshStandardMaterial({ map: grilleTex(), roughness: 0.62, envMapIntensity: 0.55, side: THREE.DoubleSide }), []);
  const boneMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#D9D3C7", roughness: 0.5 }), []);
  const ringMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3a1608", emissive: new THREE.Color(SIGNAL05), emissiveIntensity: 1, roughness: 0.4, toneMapped: false }), []);
  const slide = 1 - Math.pow(1 - Math.min(1, s / 0.75), 3); // sleeve slides down over the blocks
  const on = Math.min(1, Math.max(0, (s - 0.7) / 0.3));
  ringMat.emissiveIntensity = on * (1.0 + amp * 3.4);
  const y0 = TOP + 0.02;
  return (
    <group visible={s > 0.01}>
      <group position={[0, (1 - slide) * 1.7, 0]} visible={slide > 0.01}>
        <mesh geometry={spkGeos.body} material={bodyMat} position={[0, y0 + SPK.h / 2, 0]} castShadow receiveShadow />
        <mesh geometry={spkGeos.edge} material={boneMat} position={[0, y0 + 0.012, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow />
        <mesh geometry={spkGeos.edge} material={boneMat} position={[0, y0 + SPK.h - 0.012, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow />
        {/* Ink cap, slightly inset, with the Tangerine ring set in it */}
        <mesh geometry={spkGeos.cap} material={inkMat} position={[0, y0 + SPK.h - 0.02, 0]} castShadow />
        <mesh geometry={spkGeos.ring} material={ringMat} position={[0, y0 + SPK.h + 0.011, 0]} rotation={[Math.PI / 2, 0, 0]} />
        <mesh position={[0, y0 + SPK.h + 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
          <planeGeometry args={[1.3, 1.3]} />
          <meshBasicMaterial map={spkGlow} color={SIGNAL05} transparent opacity={on * (0.2 + amp * 0.5)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
        {[-0.07, 0.07].map((x, i) => <mesh key={i} geometry={spkGeos.btn} material={boneMat} position={[x, y0 + SPK.h + 0.014, 0.0]} />)}
      </group>
      {/* Ink foot ring */}
      <mesh geometry={spkGeos.foot} material={inkMat} position={[0, y0 - 0.005, 0]} castShadow scale={[Math.max(0.01, slide), 1, Math.max(0.01, slide)]} />
      {/* product light: warm key upper left, cool rim behind right, soft pool on the plinth */}
      <mesh position={[0, TOP + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
        <planeGeometry args={[2.1, 2.1]} />
        <meshBasicMaterial map={spkGlow} color="#ffe2b8" transparent opacity={0.45 * s} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <spotLight position={[-1.6, 3.4, 2.2]} angle={0.4} penumbra={1} intensity={48 * s} color="#ffe6c4" distance={10} decay={2} />
      <spotLight position={[1.8, 2.2, -2.4]} angle={0.5} penumbra={1} intensity={34 * s} color="#9cc0ff" distance={10} decay={2} />
    </group>
  );
};
