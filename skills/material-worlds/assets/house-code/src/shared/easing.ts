// Motion helpers. Rule (SPEC): easing everywhere, overshoot + settle, no linear moves except mechanical ones.
import { spring, SpringConfig } from "remotion";

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0→1 progress of `frame` through [start, start+duration]. */
export const progress = (frame: number, start: number, duration: number) =>
  clamp01((frame - start) / Math.max(1e-6, duration));
/** Map x from [a,b] to [c,d] clamped. */
export const remap = (x: number, a: number, b: number, c = 0, d = 1) => lerp(c, d, clamp01((x - a) / (b - a)));

export const ease = {
  linear: (t: number) => t,
  inQuad: (t: number) => t * t,
  outQuad: (t: number) => 1 - (1 - t) * (1 - t),
  inOutQuad: (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  inCubic: (t: number) => t * t * t,
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  inQuart: (t: number) => t * t * t * t,
  outQuart: (t: number) => 1 - Math.pow(1 - t, 4),
  inOutQuart: (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - Math.pow(-2 * t + 2, 4) / 2),
  outQuint: (t: number) => 1 - Math.pow(1 - t, 5),
  inOutQuint: (t: number) => (t < 0.5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2),
  outExpo: (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOutSine: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2,
  /** Overshoot past 1 then come back (s≈1.7 classic, 1.2 subtle). */
  outBack: (t: number, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
  inBack: (t: number, s = 1.70158) => (s + 1) * t * t * t - s * t * t,
};

/**
 * Damped settle: rises to 1 with overshoot, then rings down.
 * `bounces` ≈ visible oscillations, `damping` how fast they die (higher = calmer).
 */
export const settle = (t: number, bounces = 1.5, damping = 5) => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const w = bounces * Math.PI * 2;
  return 1 - Math.exp(-damping * t) * Math.cos(w * t) * (1 - t);
};

/**
 * Drop-and-land with a soft bounce: 0 = start height, 1 = resting.
 * Gravity-like ease-in fall to contact at `contactAt` (0..1), then a small rebound of `rebound` (fraction of the fall).
 */
export const landBounce = (t: number, contactAt = 0.55, rebound = 0.09) => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (t < contactAt) return ease.inQuad(t / contactAt);
  const u = (t - contactAt) / (1 - contactAt);
  // two shrinking parabolic hops
  const hop = (x: number, h: number) => 4 * h * x * (1 - x);
  if (u < 0.62) return 1 - hop(u / 0.62, rebound);
  return 1 - hop((u - 0.62) / 0.38, rebound * 0.22);
};

/** Remotion spring started at `delay` frames. Defaults: weighty with one small overshoot. */
export const springAt = (
  frame: number,
  fps: number,
  delay = 0,
  config: Partial<SpringConfig> = {},
  durationInFrames?: number,
) =>
  spring({
    frame: frame - delay,
    fps,
    config: { damping: 11, stiffness: 120, mass: 1, overshootClamping: false, ...config },
    durationInFrames,
  });

export const springPresets = {
  /** heavy hinge / lid: slow, one overshoot */
  heavy: { damping: 13, stiffness: 70, mass: 1.6 } as Partial<SpringConfig>,
  /** snappy UI pop */
  snappy: { damping: 14, stiffness: 220, mass: 0.7 } as Partial<SpringConfig>,
  /** soft, no overshoot */
  soft: { damping: 26, stiffness: 90, mass: 1 } as Partial<SpringConfig>,
  /** bouncy toy */
  bouncy: { damping: 8, stiffness: 140, mass: 0.9 } as Partial<SpringConfig>,
};

/** Smooth impulse: 0 → 1 at `peak` → 0 at 1 (good for squash, flashes). */
export const impulse = (t: number, peak = 0.25) =>
  t <= 0 || t >= 1 ? 0 : t < peak ? ease.outCubic(t / peak) : 1 - ease.inOutCubic((t - peak) / (1 - peak));
