// Deterministic randomness (SPEC: never Math.random()).

/** Hash any string/number to a 32-bit seed. */
export const hashSeed = (s: string | number): number => {
  const str = String(s);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

/** mulberry32 PRNG → function returning [0,1). */
export const rng = (seed: string | number) => {
  let a = hashSeed(seed);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Stable random in [0,1) for (seed, index). */
export const rand = (seed: string | number, i = 0) => rng(`${seed}:${i}`)();
export const randRange = (seed: string | number, i: number, min: number, max: number) => min + (max - min) * rand(seed, i);

const lattice = (seed: number, x: number, y = 0) => {
  let h = (seed ^ Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/** 1D value noise in [-1,1]. */
export const noise1 = (x: number, seed: string | number = 0) => {
  const s = hashSeed(seed);
  const i = Math.floor(x);
  const f = smooth(x - i);
  return (lattice(s, i) * (1 - f) + lattice(s, i + 1) * f) * 2 - 1;
};

/** 2D value noise in [-1,1]. */
export const noise2 = (x: number, y: number, seed: string | number = 0) => {
  const s = hashSeed(seed);
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = smooth(x - xi), fy = smooth(y - yi);
  const a = lattice(s, xi, yi), b = lattice(s, xi + 1, yi);
  const c = lattice(s, xi, yi + 1), d = lattice(s, xi + 1, yi + 1);
  return ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy) * 2 - 1;
};

/** Fractal (fbm) 1D noise in ~[-1,1]. */
export const fbm1 = (x: number, seed: string | number = 0, octaves = 3) => {
  let sum = 0, amp = 0.5, freq = 1, norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise1(x * freq, `${seed}/${o}`);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
};
