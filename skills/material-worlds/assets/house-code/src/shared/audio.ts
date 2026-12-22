// Audio-reactive helpers: the narration's loudness per frame, and a live waveform slice.
import { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { useAudioData, AudioData } from "@remotion/media-utils";

const peakCache = new WeakMap<AudioData, number>();

/** RMS of channel 0 over [t0, t1] seconds. */
const rmsRange = (a: AudioData, t0: number, t1: number) => {
  const ch = a.channelWaveforms[0];
  const sr = a.sampleRate;
  const i0 = Math.max(0, Math.floor(t0 * sr));
  const i1 = Math.min(ch.length, Math.ceil(t1 * sr));
  if (i1 <= i0) return 0;
  const step = Math.max(1, Math.floor((i1 - i0) / 512));
  let s = 0, n = 0;
  for (let i = i0; i < i1; i += step) { s += ch[i] * ch[i]; n++; }
  return Math.sqrt(s / n);
};

/** Loudest 1/30 s window in the file (for normalisation). */
const peakRms = (a: AudioData) => {
  const hit = peakCache.get(a);
  if (hit !== undefined) return hit;
  let m = 1e-6;
  for (let t = 0; t < a.durationInSeconds; t += 1 / 30) m = Math.max(m, rmsRange(a, t, t + 1 / 30));
  peakCache.set(a, m);
  return m;
};

export type AmplitudeOptions = {
  /** analysis window in seconds (default one frame) */
  window?: number;
  /** envelope release in frames: loudness decays smoothly instead of dropping (default 4) */
  release?: number;
  /** shape curve; <1 lifts quiet syllables (default 0.7) */
  gamma?: number;
  /** audio starts at this composition frame (default 0) */
  startFrame?: number;
};

/** Normalised loudness 0..1 at composition `frame` (deterministic, with attack-instant / smooth-release envelope). */
export const amplitudeAt = (a: AudioData, frame: number, fps: number, o: AmplitudeOptions = {}) => {
  const { window = 1 / fps, release = 4, gamma = 0.7, startFrame = 0 } = o;
  const peak = peakRms(a);
  let best = 0;
  for (let k = 0; k <= release * 2; k++) {
    const t = (frame - startFrame - k) / fps;
    if (t < 0 || t > a.durationInSeconds) continue;
    const v = Math.min(1, rmsRange(a, t, t + window) / peak);
    best = Math.max(best, Math.pow(v, gamma) * Math.exp(-k / Math.max(0.001, release)));
  }
  return best;
};

/** Signed waveform samples (≈-1..1) covering `span` seconds ending at the current time (for a live line). */
export const waveformSlice = (a: AudioData, frame: number, fps: number, points = 200, span = 1.5, startFrame = 0) => {
  const ch = a.channelWaveforms[0];
  const sr = a.sampleRate;
  const peak = peakRms(a) * 1.6;
  const tEnd = (frame - startFrame) / fps;
  const out: number[] = [];
  for (let i = 0; i < points; i++) {
    const t = tEnd - span + (span * i) / (points - 1);
    const idx = Math.floor(t * sr);
    if (idx < 0 || idx >= ch.length) { out.push(0); continue; }
    // average a small bucket so the line is smooth, keep sign of the bucket's dominant sample
    const b = Math.max(1, Math.floor((span * sr) / points));
    let s = 0, mx = 0;
    for (let j = 0; j < b && idx + j < ch.length; j++) { s += ch[idx + j]; if (Math.abs(ch[idx + j]) > Math.abs(mx)) mx = ch[idx + j]; }
    out.push(Math.max(-1, Math.min(1, mx / peak)));
  }
  return out;
};

/** Hook: loudness 0..1 of `src` (staticFile url) at the current frame. Returns 0 while loading. */
export const useAmplitude = (src: string, o: AmplitudeOptions = {}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const data = useAudioData(src);
  return useMemo(() => (data ? amplitudeAt(data, frame, fps, o) : 0), [data, frame, fps, o.window, o.release, o.gamma, o.startFrame]);
};

/** Hook: the raw AudioData (null while loading) — use with amplitudeAt / waveformSlice for many samples per frame. */
export const useNarration = (src: string) => useAudioData(src);

/** Word timings from vo-words.json (word-level-srt output). */
export type Word = { word: string; start: number; end: number };
/** Frame at which the n-th occurrence of `word` starts (case-insensitive, punctuation ignored). */
export const wordFrame = (words: Word[], word: string, fps: number, occurrence = 0) => {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
  const hits = words.filter((w) => norm(w.word) === norm(word));
  const w = hits[occurrence];
  return w ? Math.round(w.start * fps) : -1;
};
