// World 1 · "A city folding out of paper": a pop-up book street. Every building is a die-cut card with real window
// holes (the low sun throws window-shaped light), hinged at its base; the city unfolds in a wave away from the camera.
import React, { useMemo } from "react";
import * as THREE from "three";
import { rand, ease, clamp01 } from "../../shared";
import { fibreTex, HouseModel, paperKit, TANG, V3 } from "./common";
import { Mood } from "./GStage";

export type Bld = { side: -1 | 1; z: number; off: number; w: number; h: number; roof: number; seed: number; tone: number; row: number };

export const TONES = ["#F4F0E8", "#ECE6DB", "#E4DDD0", "#DAD2C4"];
const CARD = 0.016;

export const facade = (b: Bld) => {
  const { w, h, roof, seed } = b;
  const s = new THREE.Shape();
  const hw = w / 2;
  s.moveTo(-hw, 0);
  s.lineTo(hw, 0);
  s.lineTo(hw, h);
  if (roof === 0) {
    const a = -hw + w * 0.18, c = hw - w * 0.34;
    s.lineTo(c, h); s.lineTo(c, h + 0.14); s.lineTo(a, h + 0.14); s.lineTo(a, h);
  } else if (roof === 1) {
    s.lineTo(0, h + w * 0.42);
  } else {
    const st = w / 6;
    s.lineTo(hw - st * 0.5, h); s.lineTo(hw - st * 0.5, h + 0.12); s.lineTo(hw - st * 1.5, h + 0.12); s.lineTo(hw - st * 1.5, h + 0.24);
    s.lineTo(-hw + st * 1.5, h + 0.24); s.lineTo(-hw + st * 1.5, h + 0.12); s.lineTo(-hw + st * 0.5, h + 0.12); s.lineTo(-hw + st * 0.5, h);
  }
  s.lineTo(-hw, h);
  s.lineTo(-hw, 0);
  // window holes
  const ww = 0.085, wh = 0.125, gx = 0.2, gy = 0.29;
  const cols = Math.max(1, Math.floor((w - 0.12) / gx));
  const rows = Math.max(1, Math.floor((h - 0.32) / gy));
  const x0 = -((cols - 1) * gx) / 2;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (rand(seed + "w", r * 17 + c) < 0.18) continue;
      const cx = x0 + c * gx, cy = 0.34 + r * gy;
      const hole = new THREE.Path();
      const arch = rand(seed + "a", r) < 0.3;
      hole.moveTo(cx - ww / 2, cy);
      hole.lineTo(cx + ww / 2, cy);
      hole.lineTo(cx + ww / 2, cy + wh);
      if (arch) hole.absarc(cx, cy + wh, ww / 2, 0, Math.PI, false);
      hole.lineTo(cx - ww / 2, cy + wh);
      hole.lineTo(cx - ww / 2, cy);
      s.holes.push(hole);
    }
  if (rand(seed, 99) < 0.5 && w > 0.6) {
    const d = new THREE.Path();
    d.moveTo(-0.07, 0.0001 + 0.02); d.lineTo(0.07, 0.02); d.lineTo(0.07, 0.2); d.absarc(0, 0.2, 0.07, 0, Math.PI, false); d.lineTo(-0.07, 0.02);
    s.holes.push(d);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: CARD, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -CARD / 2);
  return g;
};

const cloudGeo = (seed: number, L: number) => {
  const s = new THREE.Shape();
  const rs = [0.16, 0.24, 0.3, 0.2, 0.14].map((r, i) => r * L * (0.8 + rand("cl" + seed, i) * 0.4));
  const total = rs.reduce((a, r) => a + 2 * r * 0.78, 0);
  let x = -total / 2;
  s.moveTo(x, 0);
  rs.forEach((r) => {
    const cx = x + r * 0.78;
    const a0 = Math.PI - Math.acos(0.78), a1 = Math.acos(0.78);
    s.absarc(cx, 0, r, Math.PI, 0, true);
    x = cx + r * 0.78;
    void a0; void a1;
  });
  s.lineTo(-total / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: CARD, bevelEnabled: false, curveSegments: 16 });
  g.translate(0, 0, -CARD / 2);
  return g;
};

const treeGeo = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const s = new THREE.Shape();
    s.moveTo(-0.02, 0); s.lineTo(0.02, 0); s.lineTo(0.02, 0.16); s.absarc(0, 0.29, 0.14, -Math.PI / 2 + 0.15, Math.PI * 1.5 - 0.15, false); s.lineTo(-0.02, 0);
    g = new THREE.ExtrudeGeometry(s, { depth: CARD, bevelEnabled: false, curveSegments: 20 });
    g.translate(0, 0, -CARD / 2);
    return g;
  };
})();

/** the city layout (deterministic) */
export const PAPER_BLDS: Bld[] = (() => {
  const out: Bld[] = [];
  const rowsOff = [1.0, 1.85, 2.9];
  ([-1, 1] as const).forEach((side) =>
    rowsOff.forEach((off, row) => {
      let z = 3.2 + rand("z0" + side, row) * 0.4;
      let i = 0;
      while (z > -11) {
        const seed = side * 1000 + row * 100 + i;
        const w = (0.55 + rand(seed, 1) * 0.6) * (1 + row * 0.25);
        const h = (0.9 + rand(seed, 2) * 1.0) * (1 + row * 0.55) * (z < -6 ? 1.15 : 1);
        const roof = Math.floor(rand(seed, 3) * 3);
        out.push({ side, z: z - w / 2, off: off + (rand(seed, 4) - 0.5) * 0.12, w, h, roof, seed, tone: Math.min(3, row + (rand(seed, 5) < 0.4 ? 1 : 0)), row });
        z -= w + 0.05 + rand(seed, 6) * 0.12;
        i++;
      }
    }),
  );
  return out;
})();

export const PAPER_HOUSE_Z = -3.2;

export const paperMood: Mood = {
  bg: "linear-gradient(180deg, #E6DFD2 0%, #EFE9DF 45%, #F4EFE7 100%)",
  key: { c: "#FFF3E2", i: 2.6, dir: [-1, 0.55, 0.35], area: 9, radius: 3 },
  rim: { c: "#FFE2C4", i: 0.9, dir: [0.6, 0.5, -1] },
  fill: { c: "#F2EEF4", i: 0.35, dir: [1, 0.4, 0.8] },
  hemi: ["#FFF8EE", "#D6CDBE", 0.85],
  env: 0.35,
  fog: ["#EFE8DD", 7, 24],
};

/** u: 0 = book shut flat, 1 = whole city standing. clipR (with centre) keeps a disc for the snow-globe mini. */
export const PaperCity: React.FC<{ u: number; clipR?: number; centre?: [number, number]; houseWin?: number }> = ({ u, clipR, centre = [0, PAPER_HOUSE_Z], houseWin = 1 }) => {
  const mats = useMemo(
    () => TONES.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, envMapIntensity: 0.4, map: fibreTex(), side: THREE.DoubleSide })),
    [],
  );
  const ground = useMemo(() => {
    const t = fibreTex().clone();
    t.needsUpdate = true;
    t.repeat.set(30, 30);
    return new THREE.MeshStandardMaterial({ color: "#F2EDE4", roughness: 0.95, map: t, envMapIntensity: 0.3 });
  }, []);
  const road = useMemo(() => new THREE.MeshStandardMaterial({ color: "#DCD4C6", roughness: 0.95, envMapIntensity: 0.3 }), []);
  const tang = useMemo(() => new THREE.MeshStandardMaterial({ color: TANG, roughness: 0.9, side: THREE.DoubleSide }), []);
  const geos = useMemo(() => PAPER_BLDS.map(facade), []);
  const clouds = useMemo(() => [0, 1, 2, 3].map((i) => cloudGeo(i, 1.3 + i * 0.2)), []);
  const inR = (x: number, z: number, pad = 0) => !clipR || Math.hypot(x - centre[0], z - centre[1]) < clipR - pad;
  const m = paperKit();
  const fold = (d: number) => {
    // wave from near to far, each card snaps up with a small overshoot
    const k = clamp01(u * 1.9 - d * 0.075);
    return ease.outBack(k, 1.5);
  };
  return (
    <group>
      {/* the two pages + gutter */}
      {clipR ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[centre[0], 0, centre[1]]} receiveShadow material={ground}>
          <circleGeometry args={[clipR, 96]} />
        </mesh>
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -6]} receiveShadow material={ground}>
          <planeGeometry args={[60, 60]} />
        </mesh>
      )}
      {(() => {
        const L = clipR ? clipR * 2 : 30, cz = clipR ? centre[1] : -8;
        return (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, cz]} receiveShadow material={road}>
            <planeGeometry args={[1.25, L]} />
          </mesh>
        );
      })()}
      {/* centre crease (the book's gutter) as a soft shaded fold line */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, clipR ? centre[1] : -8]}>
        <planeGeometry args={[0.03, clipR ? clipR * 2 : 30]} />
        <meshBasicMaterial color="#B9AF9F" transparent opacity={0.55} depthWrite={false} />
      </mesh>
      {PAPER_BLDS.map((b, i) => {
        const x = b.side * b.off;
        if (!inR(x, b.z, 0.5)) return null;
        const d = Math.max(0, 3.4 - b.z) + b.row * 0.6;
        const f = fold(d);
        const rz = b.side === -1 ? (1 - f) * (Math.PI / 2) : -(1 - f) * (Math.PI / 2);
        return (
          <group key={i} position={[x, 0, b.z]} rotation={[0, 0, rz]}>
            <mesh geometry={geos[i]} material={mats[b.tone]} rotation={[0, b.side === -1 ? Math.PI / 2 : -Math.PI / 2, 0]} castShadow receiveShadow />
          </group>
        );
      })}
      {/* trees along the kerb */}
      {Array.from({ length: 14 }, (_, k) => {
        const side = k % 2 === 0 ? -1 : 1;
        const z = 2.6 - k * 0.78 - rand("tz", k) * 0.2;
        const x = side * 0.72;
        if (!inR(x, z, 0.3)) return null;
        const f = fold(Math.max(0, 3.4 - z) - 0.2);
        const rz = side === -1 ? (1 - f) * (Math.PI / 2) : -(1 - f) * (Math.PI / 2);
        const s = 0.9 + rand("ts", k) * 0.35;
        return (
          <group key={"t" + k} position={[x, 0, z]} rotation={[0, 0, rz]} scale={s}>
            <mesh geometry={treeGeo()} material={mats[1]} rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow />
            <mesh geometry={treeGeo()} material={mats[0]} castShadow receiveShadow />
          </group>
        );
      })}
      {/* clouds on paper stalks and the paper sun, at the back of the spread */}
      {!clipR &&
        [
          [-2.6, 2.9, -9.5, 0],
          [2.2, 3.4, -10.5, 1],
          [0.4, 4.1, -12.5, 2],
          [-4.6, 3.8, -12, 3],
        ].map(([x, y, z, i]) => {
          const f = fold(14 + i * 0.6);
          return (
            <group key={"c" + i} position={[x, 0, z]} rotation={[(1 - f) * -Math.PI / 2, 0, 0]}>
              <mesh geometry={clouds[i]} material={mats[0]} position={[0, y, 0]} castShadow />
              <mesh material={mats[2]} position={[0, y / 2, -0.02]} castShadow>
                <boxGeometry args={[0.025, y, CARD]} />
              </mesh>
            </group>
          );
        })}
      {!clipR && (() => {
        const f = fold(16);
        return (
          <group position={[1.4, 0, -13.5]} rotation={[(1 - f) * -Math.PI / 2, 0, 0]}>
            <mesh material={tang} position={[0, 4.7, 0]} rotation={PAPER_SUN_FIX}>
              <cylinderGeometry args={[0.62, 0.62, CARD, 64]} />
            </mesh>
            <mesh material={mats[2]} position={[0, 2.2, -0.03]}>
              <boxGeometry args={[0.03, 4.4, CARD]} />
            </mesh>
          </group>
        );
      })()}
      {/* the house at the end of the street */}
      {(() => {
        const f = fold(Math.max(0, 3.4 - PAPER_HOUSE_Z) - 0.6);
        return (
          <group position={[0, 0, PAPER_HOUSE_Z]} rotation={[(1 - f) * -Math.PI / 2, 0, 0]}>
            <HouseModel m={m} win={houseWin} />
          </group>
        );
      })()}
    </group>
  );
};

// The paper sun cylinder faces +y by default; rotate it to face the street.
export const PAPER_SUN_FIX: V3 = [Math.PI / 2, 0, 0];
