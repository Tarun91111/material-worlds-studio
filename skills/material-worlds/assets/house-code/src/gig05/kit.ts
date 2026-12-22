// "The voice that builds a world": timeline, block layouts, shared constants.
import { INK, PAPER, BONE, GRAPHITE, SIGNAL, ease, lerp, clamp01, progress, rand } from "../shared";

export const FPS = 30;
export const s2f = (s: number) => Math.round(s * FPS);
export const SIGNAL05 = SIGNAL.tangerine;
export const AUDIO = "05/vo.wav";

/** world dimensions */
export const U = 0.2; // block size
export const DECK_H = 0.0; // no table: plinths stand on the infinite paper sweep
export const PH = 0.22; // plinth height
export const PLINTH_R = 1.22;
export const XP = 4.2; // hero plinth x
export const SPACING = 2.95; // plinth spacing on the shelf
export const SHELF_N = 7;
export const TOP = DECK_H + PH; // y of plinth top surface

export const TOTAL = 2340; // 64.5 s: hook + offer + sting + CTA hold (placeholder timing until the new recording)
export const STING_AT = 2088; // 69.6 s
/** hook time warp: authored hook seconds → actual seconds (the hook is compressed to ~28.5 s) */
// Knots set from the words of the voice recording (video s = word s + 0.4 lead-in): "A 3D world", "Houses",
// "Machines", "Products", "Rain", "Neon", "Glass", "the launch", "Same world"; the hook ends at 22.4 s ("At Build My Studio" at 22.7 s).
export const WARP: [number, number][] = [[0, 0], [9.95, 8.74], [13, 11.74], [14.05, 12.35], [15.35, 13.0], [17, 13.45], [18.3, 14.1], [19.25, 14.35], [20.55, 14.85], [21.45, 15.05], [23.3, 15.8], [25.35, 17.3], [26.75, 18.2], [27.8, 19.0], [40.5, 22.4]];
export const toActualS = (a: number) => { for (let i = 1; i < WARP.length; i++) if (a <= WARP[i][0]) { const [a0, t0] = WARP[i - 1], [a1, t1] = WARP[i]; return t0 + ((a - a0) / (a1 - a0)) * (t1 - t0); } return WARP[WARP.length - 1][1] + (a - WARP[WARP.length - 1][0]); };
export const toAuthoredS = (t: number) => { for (let i = 1; i < WARP.length; i++) if (t <= WARP[i][1]) { const [a0, t0] = WARP[i - 1], [a1, t1] = WARP[i]; return a0 + ((t - t0) / (t1 - t0)) * (a1 - a0); } return WARP[WARP.length - 1][0] + (t - WARP[WARP.length - 1][1]); };
export const HOOK_END = 22.4; // actual seconds (P1b final pass; was 28.5)
/** the offer beat (actual seconds; placeholder word timing) */
export const O = { gather: 28.6, cubeBlocks: 30.2, cubeDone: 32.6, tokens: [34.6, 35.5, 36.5, 37.5, 38.4], choose: 40.0, skin: 40.8, desk: 44.4, dock: 46.2, dots: [47.6, 48.2, 48.8], screenOn: 49.4, page: 50.0, cards: 52.0, check: 54.6, play: 55.6, progress: 56.2, pop: 57.6, stream: 58.6, knotIn: 64.0, untangle: 66.2, line: 68.2, prep: 68.8, dm: 73.6, desc: 75.8 };

/** head (voice playhead) moves along the deck while the columns are laid */
export const HEAD = { t0: 0.85, t1: 9.7, x0: -3.9, x1: XP, v: (XP + 3.9) / (9.7 - 0.85) };
export const headX = (tSec: number) => lerp(HEAD.x0, HEAD.x1, clamp01((tSec - HEAD.t0) / (HEAD.t1 - HEAD.t0)));
export const NCOL = 33;
export const colX = (i: number) => HEAD.x0 + ((HEAD.x1 - HEAD.x0) * i) / (NCOL - 1);
export const colT = (i: number) => HEAD.t0 + ((HEAD.t1 - HEAD.t0) * i) / (NCOL - 1);

/** narration-driven scene beats (seconds), from vo-words.json */
export const B = {
  listen: 0.5,
  blocksFly: 9.95, // "A 3D world"
  houseDone: 13.0, // "Houses"
  toMachine: 14.0,
  toBottle: 17.0, // speaker
  toHouse2: 19.25,
  rain: 21.55, // "Rain" 21.9
  neon: 23.4, // "Neon" 23.72
  glass: 25.45, // "Glass" 25.76
  blueprint: 26.85,
  shelf: 27.9, // "Same world" 28.2
  lift: 40.6, // "No starting over" 40.4
};

export type Cell = { x: number; y: number; z: number };
const cells = (W: number, D: number, H: number, f: (x: number, y: number, z: number) => boolean): Cell[] => {
  const out: Cell[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) if (f(x, y, z)) out.push({ x, y, z });
  return out;
};
const ring = (x: number, z: number, W: number, D: number) => x === 0 || x === W - 1 || z === 0 || z === D - 1;

/** House 5×4×3: hollow ring walls, door + 2 window openings in the front (+z), two gables, chimney, planters. */
const house = (): { c: Cell[]; w: number; d: number } => {
  const W = 5, D = 4;
  const c = cells(W, D, 3, (x, y, z) => {
    if (!ring(x, z, W, D)) return false;
    if (z === D - 1 && x === 2 && y < 2) return false; // door
    if (z === D - 1 && y === 1 && (x === 1 || x === 3)) return false; // windows
    return true;
  });
  [[0, 1], [0, 2], [4, 1], [4, 2]].forEach(([x, z]) => c.push({ x, y: 3, z })); // gable steps
  c.push({ x: 3, y: 3, z: 0 }, { x: 3, y: 4, z: 0 }); // chimney
  c.push({ x: 1, y: 0, z: 4 }, { x: 3, y: 0, z: 4 }); // planters
  return { c, w: W, d: D };
};
const machine = (): { c: Cell[]; w: number; d: number } => {
  const W = 4, D = 3;
  const c = cells(W, D, 3, (x, y, z) => ring(x, z, W, D));
  for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) c.push({ x, y: 3, z });
  c.push({ x: 3, y: 4, z: 0 }, { x: 3, y: 5, z: 0 });
  [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([x, z]) => c.push({ x, y: 4, z }));
  return { c, w: W, d: D };
};
/** Smart speaker: an octagonal hollow column, 8 cells x 6 layers = 48 blocks. */
const bottle = (): { c: Cell[]; w: number; d: number } => {
  const keep = [[1, 0], [2, 0], [0, 1], [0, 2], [3, 1], [3, 2], [1, 3], [2, 3]];
  const c: Cell[] = [];
  for (let y = 0; y < 6; y++) keep.forEach(([x, z]) => c.push({ x, y, z }));
  return { c, w: 4, d: 4 };
};

const sortCells = (a: Cell[]) => [...a].sort((p, q) => p.y - q.y || p.x - q.x || p.z - q.z);
export const NB = 48;

export type Vec = [number, number, number];
const toLocal = (c: Cell, w: number, d: number, shift: Vec = [0, 0, 0]): Vec => [
  (c.x - (w - 1) / 2) * U + shift[0],
  TOP + (c.y + 0.5) * U + 0.001 * c.y,
  (c.z - (d - 1) / 2) * U + shift[2],
];
export const PILE: Vec[] = [
  [0.78, TOP + 0.5 * U, -0.5],
  [0.78, TOP + 1.5 * U + 0.001, -0.5],
];

/** Blocks sorted by build order; each config lists the local position of every block. */
export const CONFIGS = (() => {
  const mk = (g: { c: Cell[]; w: number; d: number }, shift: Vec = [0, 0, 0]) => {
    const cs = sortCells(g.c).map((c) => toLocal(c, g.w, g.d, shift));
    const out: Vec[] = [];
    for (let i = 0; i < NB; i++) out.push(cs[i] ?? PILE[i - cs.length]);
    return out;
  };
  const H = house(), M = machine(), Bt = bottle();
  return { house: mk(H), machine: mk(M, [0, 0, 0.0]), bottle: mk(Bt), usedHouse: H.c.length, usedMachine: M.c.length, usedBottle: Bt.c.length };
})();

/** Per-block hash helpers */
export const blockShade = (i: number) => (rand("shade", i) < 0.33 ? 0 : rand("shade", i) < 0.66 ? 1 : 2);

/** Column heights from the real narration amplitude: allocate NB blocks over NCOL columns. */
export const allocateColumns = (amps: number[]): number[] => {
  const MAXH = 6;
  const w = amps.map((a) => Math.pow(Math.max(0, a - 0.06), 1.7));
  const sum = w.reduce((p, q) => p + q, 0) || 1;
  const exact = w.map((x) => (x / sum) * NB);
  let h = exact.map((x) => Math.min(MAXH, Math.floor(x)));
  let left = NB - h.reduce((p, q) => p + q, 0);
  const order = exact.map((x, i) => ({ i, r: x - Math.floor(x) })).sort((a, b) => b.r - a.r);
  let guard = 0;
  while (left > 0 && guard++ < 500) {
    for (const o of order) {
      if (left <= 0) break;
      if (h[o.i] < MAXH && amps[o.i] > 0.12) { h[o.i]++; left--; }
    }
    if (guard > 6 && left > 0) { // force: top up the tallest still below max
      const j = h.map((v, i) => ({ v, i })).filter((q) => q.v < MAXH).sort((a, b) => amps[b.i] - amps[a.i])[0];
      if (!j) break;
      h[j.i]++; left--;
    }
  }
  return h;
};

export { INK, PAPER, BONE, GRAPHITE, ease, lerp, clamp01, progress };

/** Narration pieces: audio [a0,a1] seconds of vo.wav placed at video time a0+off (audio is cut at word gaps, never stretched). */
/** Narration: the recording as ONE continuous read, starting at video 0.4 s. */
export const VO_LEAD = 0.4;
export const VO_SEGS: { a0: number; a1: number; off: number }[] = [{ a0: 0, a1: 68.1, off: VO_LEAD }];
/** audio-file frame (30 fps) playing at a video frame, or null in a pause */
export const audioFrameAt = (vf: number): number | null => {
  const t = vf / FPS;
  for (const g of VO_SEGS) if (t >= g.a0 + g.off && t < g.a1 + g.off) return Math.round((t - g.off) * FPS);
  return null;
};
