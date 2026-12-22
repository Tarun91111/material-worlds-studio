// The one world: deck/shelf, voice bars, voxel columns, the hero plinth (blocks → house → machine → bottle → house),
// and the shelf of identical plinths in other styles. Everything is a pure function of the frame.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useVideoConfig } from "remotion";
import { AudioData } from "@remotion/media-utils";
import { amplitudeAt, ease, progress, remap, lerp, clamp01, settle, rand, ContactShadow } from "../shared";
import {
  U, DECK_H, PH, TOP, XP, SPACING, SHELF_N, NB, CONFIGS, PILE, HEAD, headX, audioFrameAt, colX, colT, NCOL, s2f, B, blockShade, allocateColumns, FPS, SIGNAL05, PLINTH_R,
} from "./kit";
import { getMats, Mats, StyleId } from "./styles";
import { Part, GEO, Plinth, WetTop, HouseDetails, MachineDetails, BottleDetails, RIDGE_CAPS, HouseState } from "./parts";

type V3 = [number, number, number];

/* ───────────── narration analysis (columns from the real amplitude) ───────────── */
/** loudness of the narration heard at video frame vf (0 in pauses) */
export const ampV = (a: AudioData, vf: number, o: { release?: number; gamma?: number } = {}) => {
  const af = audioFrameAt(vf);
  return af === null ? 0 : amplitudeAt(a, af, FPS, o);
};
export type Voice = { amps: number[]; heights: number[]; blocks: { c: number; k: number }[]; capCols: number[] };
export const analyseVoice = (a: AudioData): Voice => {
  const amps: number[] = [];
  for (let i = 0; i < NCOL; i++) {
    const t0 = colT(i), t1 = i < NCOL - 1 ? colT(i + 1) : t0 + 0.25;
    let m = 0;
    for (let f = Math.floor(t0 * FPS); f <= Math.ceil(t1 * FPS); f++) m = Math.max(m, ampV(a, f, { release: 1, gamma: 0.8 }));
    amps.push(m);
  }
  const heights = allocateColumns(amps);
  const blocks: { c: number; k: number }[] = [];
  heights.forEach((h, c) => { for (let k = 0; k < h; k++) blocks.push({ c, k }); });
  blocks.sort((p, q) => p.k - q.k || p.c - q.c);
  const capCols = heights.map((h, c) => ({ h, c })).filter((q) => q.h >= 2).sort((p, q) => q.h - p.h || p.c - q.c).slice(0, 12).map((q) => q.c).sort((p, q) => p - q);
  return { amps, heights, blocks, capCols };
};

/* ───────────── schedule ───────────── */
const TR = [
  { start: s2f(B.blocksFly), stagger: s2f(1.65), dur: s2f(0.62), cfg: CONFIGS.house },
  { start: s2f(B.toMachine + 0.05), stagger: s2f(0.8), dur: s2f(0.5), cfg: CONFIGS.machine },
  { start: s2f(B.toBottle), stagger: s2f(0.8), dur: s2f(0.5), cfg: CONFIGS.bottle },
  { start: s2f(B.toHouse2), stagger: s2f(0.8), dur: s2f(0.5), cfg: CONFIGS.house },
];
const delayOf = (i: number, t: { stagger: number }) => Math.round((i / (NB - 1)) * t.stagger);
export const landFrame = (i: number, tr: number) => TR[tr].start + delayOf(i, TR[tr]) + TR[tr].dur;

export const hp = (f: number) => {
  const up1 = progress(f, s2f(11.95), s2f(1.1));
  const down1 = progress(f, s2f(14.05), s2f(0.55));
  const up2 = progress(f, s2f(20.35), s2f(1.1));
  const down2 = progress(f, s2f(15.75), 1);
  if (f < s2f(14.0)) return up1;
  if (f < s2f(20.0)) return 1 - ease.inOutCubic(down1);
  return up2;
};
export const mpFn = (f: number) => progress(f, s2f(14.95), s2f(0.5)) * (1 - progress(f, s2f(16.85), s2f(0.2)));
export const bpFn = (f: number) => progress(f, s2f(18.0), s2f(0.5)) * (1 - progress(f, s2f(19.0), s2f(0.2)));
const spinFn = (f: number) => {
  const t = (f - s2f(15.0)) / FPS;
  if (t <= 0) return 0;
  const tau = 0.4;
  return 2.3 * (t - tau * (1 - Math.exp(-t / tau)));
};
export const yawFn = (f: number) => {
  const t = f / FPS;
  const keys: [number, number][] = [[12.9, 0], [14.9, 1], [16.7, 1], [18.0, 2], [19.3, 2], [20.6, 3]];
  if (t <= keys[0][0]) return 0;
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) { const u = (t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]); return (keys[i - 1][1] + (keys[i][1] - keys[i - 1][1]) * ease.inOutCubic(u)) * Math.PI * 2; }
  }
  return 3 * Math.PI * 2;
};
const doorFn = (f: number) => {
  const o = progress(f, s2f(13.12), s2f(0.45));
  const c = progress(f, s2f(13.95), s2f(0.14));
  return (settle(o, 1, 6) - 0) * (1 - ease.inCubic(c));
};
export const houseState = (f: number, voice: Voice | null): HouseState => {
  const h = hp(f);
  const cap = (k: number) => {
    // first build: caps fly from their columns to the ridge, landing one after another
    const t0 = s2f(11.9) + k * 2;
    return progress(f, t0, 15);
  };
  const first = f < s2f(14.0);
  const capsWorld = RIDGE_CAPS.map((p, k) => {
    const sc = first ? (cap(k) >= 1 ? 1 : 0) : clamp01(remap(h, 0.3, 0.5));
    return [p[0], p[1], p[2], sc] as [number, number, number, number];
  });
  const win = clamp01(remap(h, 0.8, 0.97));
  const flick = win > 0 && win < 1 ? (Math.floor(f / 2) % 3 === 0 ? 0.35 : 1) * win : win;
  return {
    roof: Math.max(0, ease.outBack(clamp01(remap(h, 0.04, 0.42)), 1.25)) * (h > 0.001 ? 1 : 0),
    rows: remap(h, 0.28, 0.98) * 7.4,
    caps: 1,
    pop: Math.max(0, ease.outBack(clamp01(remap(h, 0.5, 0.85)), 1.6)),
    door: first ? doorFn(f) : 0,
    win: flick,
    capsWorld,
  } as any;
};

/* ───────────── block placement ───────────── */
const colBlockPos = (i: number, f: number, v: Voice): V3 => {
  const { c, k } = v.blocks[i];
  const h = v.heights[c];
  const tRise = s2f(colT(c)) - 2;
  const H = h * ease.outBack(progress(f, tRise, 10), 1.5);
  return [colX(c) - XP, DECK_H + (k + 0.5) * U - (h - H) * U, 0];
};

export type BlockPose = { p: V3; ry: number; sy: number; sxz: number; visible: boolean; flying: boolean };
export const blockPose = (i: number, f: number, v: Voice): BlockPose => {
  let pos: V3 = colBlockPos(i, f, v);
  let prev: V3 = pos;
  let ry = 0, sy = 1, sxz = 1, flying = false;
  let visible = pos[1] + U / 2 > DECK_H + 0.004;
  const q = rand("q", i) < 0.5 ? -1 : 1;
  for (let t = 0; t < TR.length; t++) {
    const T = TR[t];
    const d = delayOf(i, T);
    const u = (f - T.start - d) / T.dur;
    const to = T.cfg[i];
    if (u <= 0) break;
    visible = true;
    if (u >= 1) {
      pos = to; prev = to;
      const w = (f - (T.start + d + T.dur)) / 12;
      if (w >= 0 && w < 1) { const sq = Math.exp(-5.5 * w) * Math.cos(16 * w); sy = 1 - 0.13 * sq; sxz = 1 + 0.055 * sq; }
      ry = 0;
      continue;
    }
    const e = ease.inOutCubic(u);
    const dist = Math.hypot(to[0] - prev[0], to[2] - prev[2]);
    const arc = Math.min(0.95, 0.22 + 0.07 * dist) * Math.sin(Math.PI * clamp01(u));
    pos = [lerp(prev[0], to[0], e), lerp(prev[1], to[1], e) + arc, lerp(prev[2], to[2], e)];
    ry = q * (1 - e) * (Math.PI / 2);
    flying = true;
    break;
  }
  return { p: pos, ry, sy, sxz, visible, flying };
};

/* ───────────── pieces ───────────── */
/** the floor: Studio Paper is the infinite sweep itself; other styles get a big glossy/dark ground that fades into fog */
export const Deck: React.FC<{ m: Mats; show?: boolean; rise?: number }> = ({ m, show = true }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]} material={m.deckTop} receiveShadow visible={show}>
    <planeGeometry args={[600, 600]} />
  </mesh>
);

const barGeo = new THREE.BoxGeometry(1, 1, 1);
export const VoiceBars: React.FC<{ frame: number; data: AudioData; fade: number; on: number; head?: number; leftOnly?: boolean; peaks?: boolean; gain?: number; xmin?: number }> = ({ frame, data, fade, on, head, leftOnly, peaks, gain = 1.25, xmin = -6.4 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const NBARS = 156;
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.4, metalness: 0, envMapIntensity: 0.6 }), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const t = frame / FPS;
    const xh = head ?? headX(t);
    const d = new THREE.Object3D();
    const ink = new THREE.Color("#17161C"), tang = new THREE.Color(SIGNAL05);
    const col = new THREE.Color();
    for (let j = 0; j < NBARS; j++) {
      const x = xmin + (j * (6.5 - xmin)) / (NBARS - 1);
      const dx = x - xh;
      const delay = Math.abs(dx) / 3.1;
      const A = ampV(data, Math.round(frame - delay * FPS), { release: 2, gamma: 0.7 }) * (t - delay > 0.2 ? 1 : 0);
      let a = A * gain * Math.exp(-Math.abs(dx) / 3.6);
      if (dx < -0.55 && !leftOnly) a *= 1 - ease.inOutSine(clamp01((-dx - 0.55) / 1.0));
      if (leftOnly) a *= dx > 0 ? 0 : 1 - ease.inOutSine(clamp01((-dx - 3.2) / 2.2));
      a *= on * (1 - fade);
      const half = 0.012 + a;
      d.position.set(x, DECK_H + 0.0125, 0);
      d.scale.set(0.05 + (1 - clamp01(a * 8)) * 0.04, 0.026, half * 2);
      d.updateMatrix();
      m.setMatrixAt(j, d.matrix);
      col.copy(ink).lerp(tang, peaks ? clamp01((a - 0.28) / 0.3) : clamp01(1 - Math.abs(dx) / 0.9) * 0.95);
      m.setColorAt(j, col);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[barGeo, mat, NBARS]} castShadow receiveShadow frustumCulled={false} />
  );
};

const lineGeo = new THREE.BoxGeometry(1, 1, 1);
export const InkLine: React.FC<{ draw: number; fade: number }> = ({ draw, fade }) => {
  const x0 = -6.5, x1 = 6.5;
  const half = ((x1 - x0) / 2) * draw;
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#17161C", roughness: 0.5 }), []);
  return <mesh geometry={lineGeo} material={mat} position={[(x0 + x1) / 2, DECK_H + 0.01, 0]} scale={[half * 2, 0.02, 0.022]} visible={draw > 0.001 && fade < 1} receiveShadow />;
};

export const Scanner: React.FC<{ x: number; on: number }> = ({ x, on }) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: SIGNAL05, toneMapped: false }), []);
  return <mesh geometry={lineGeo} material={mat} position={[x, DECK_H + 0.004, 0]} scale={[0.012, 0.006, 2.7 * on]} visible={on > 0.01} />;
};

/** beams: a thin graphite plate over each pause */
export const Beams: React.FC<{ v: Voice; f: number }> = ({ v, f }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5B5966", roughness: 0.5, metalness: 0.2 }), []);
  const sink = progress(f, s2f(B.blocksFly - 0.2), 14);
  return (
    <group>
      {v.heights.map((h, c) => {
        if (h > 0) return null;
        const g = ease.outBack(progress(f, s2f(colT(c)) - 2, 10), 1.3) * (1 - ease.inCubic(sink));
        if (g < 0.01) return null;
        return <mesh key={c} geometry={lineGeo} material={mat} position={[colX(c), DECK_H + 0.02, 0]} scale={[0.19 * g, 0.026, 0.19 * g]} castShadow receiveShadow />;
      })}
    </group>
  );
};

/* ───────────── hero plinth ───────────── */
export const HeroPlinth: React.FC<{ frame: number; voice: Voice; style: StyleId; lit?: number; plinthScale?: number; amp?: number }> = ({ frame, voice, style, lit = 0, plinthScale, amp = 0 }) => {
  const m = getMats(style);
  const f = frame;
  const rise = plinthScale ?? ease.outBack(progress(f, s2f(9.9), 18), 1.3);
  const yaw = yawFn(f);
  const hs = houseState(f, voice);
  const mp = mpFn(f), bp = bpFn(f);
  const poses = useMemo(() => Array.from({ length: NB }, (_, i) => blockPose(i, f, voice)), [f, voice]);
  const capRiders = useMemo(() => voice.capCols.map((c, k) => {
    const topK = voice.heights[c] - 1;
    const i = voice.blocks.findIndex((b) => b.c === c && b.k === topK);
    return { i, k };
  }), [voice]);
  return (
    <group position={[XP, 0, 0]}>
      <group visible={rise > 0.003}>
        <ContactShadow width={PLINTH_R * 2} depth={PLINTH_R * 2} position={[0, DECK_H, 0]} opacity={0.6} spread={1.18} shape="circle" />
        <Plinth m={m} y={DECK_H} scaleY={Math.max(0.001, rise)} lit={lit} />
        {m.reflect && rise > 0.9 && <WetTop tint={m.reflectTint} y={TOP + 0.026} />}
      </group>
      <group rotation={[0, yaw, 0]}>
        {poses.map((b, i) => (
          <Part
            key={i}
            geo={GEO.block}
            edgeGeo={GEO.boxEdge}
            edgeKey="blk"
            mat={m.block[blockShade(i)]}
            m={m}
            alt={i % 2 === 0}
            position={b.p}
            rotation={[0, b.ry, 0]}
            scale={[b.sxz, b.sy, b.sxz]}
            visible={b.visible}
          />
        ))}
        {/* tangerine cap plates ride the column tops, then fly to the ridge */}
        {f < s2f(13.6) && capRiders.map(({ i, k }) => {
          const b = poses[i];
          const t0 = s2f(11.9) + k * 2;
          const u = progress(f, t0, 15);
          if (u >= 1) return null;
          const base: V3 = [b.p[0], b.p[1] + U / 2 + 0.014, b.p[2]];
          const to = RIDGE_CAPS[k];
          const e = ease.inOutCubic(u);
          const pos: V3 = [lerp(base[0], to[0], e), lerp(base[1], to[1], e) + 0.5 * Math.sin(Math.PI * u), lerp(base[2], to[2], e)];
          return <mesh key={k} geometry={capGeo} material={m.ridge} position={pos} scale={[1, 1, 1]} castShadow visible={b.visible || u > 0} />;
        })}
        <HouseDetails m={m} s={hs} />
        <MachineDetails m={m} s={mp} spin={spinFn(f)} frame={f} />
        <BottleDetails m={m} s={bp} amp={amp} />
      </group>
    </group>
  );
};
const capGeo = new THREE.BoxGeometry(U * 0.9, 0.028, U * 0.9);

/** Static, fully built house on its plinth (shelf). */
export const ShelfPlinth: React.FC<{ x: number; style: StyleId; rise: number; lit: number }> = ({ x, style, rise, lit }) => {
  const m = getMats(style);
  const hs: HouseState = useMemo(() => ({ roof: 1, rows: 7.5, caps: 1, pop: 1, door: 0, win: 1, capsWorld: RIDGE_CAPS.map((p) => [p[0], p[1], p[2], 1] as any) }), []);
  const live = { ...hs, win: 0.35 + 0.65 * lit };
  return (
    <group position={[x, 0, 0]} visible={rise > 0.003} scale={[1, 1, 1]}>
      <ContactShadow width={PLINTH_R * 2} depth={PLINTH_R * 2} position={[0, DECK_H, 0]} opacity={0.55} spread={1.18} shape="circle" />
      <Plinth m={m} y={DECK_H} scaleY={Math.max(0.001, rise)} lit={lit} />
      {m.reflect && rise > 0.9 && <WetTop tint={m.reflectTint} y={TOP + 0.026} />}
      <group visible={rise > 0.5}>
        {CONFIGS.house.map((p, i) => (
          <Part key={i} geo={GEO.block} edgeGeo={GEO.boxEdge} edgeKey="blk" mat={m.block[blockShade(i)]} m={m} alt={i % 2 === 0} position={p} />
        ))}
        <HouseDetails m={m} s={live} noLights />
      </group>
    </group>
  );
};

export const SHELF_STYLES: StyleId[] = ["blueprint", "glass", "pop", "neon", "dusk", "clay", "mono"];
export const shelfX = (j: number) => XP - j * SPACING;

/** reads window size to feed the hairline materials */
export const useLineRes = () => {
  const { width, height } = useVideoConfig();
  useLayoutEffect(() => {
    (["neon", "blueprint", "mono"] as StyleId[]).forEach((id) => {
      const mm = getMats(id);
      mm.line?.resolution.set(width, height);
      mm.lineAlt?.resolution.set(width, height);
    });
  }, [width, height]);
};
