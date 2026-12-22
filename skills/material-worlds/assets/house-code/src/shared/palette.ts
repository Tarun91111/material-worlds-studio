// Palette. Signal colour: one per video, <=10% of any frame.
export const PAPER = "#EFEBE3"; // Studio Paper: ground
export const INK = "#17161C"; // lines, deep shadows, the cube
export const GRAPHITE = "#5B5966";
export const BONE = "#D9D3C7"; // secondary surfaces

export const SIGNAL = {
  tangerine: "#FF6A2B", // the house
  cobalt: "#2F5BFF", //
  lime: "#C8F03A", // (outline in Ink / place on Ink on light ground)
} as const;

export type SignalName = keyof typeof SIGNAL;

export const GIG_SIGNAL = {
  "05": SIGNAL.tangerine,
  "03": SIGNAL.cobalt,
  "04": SIGNAL.lime,
} as const;

export type GigId = keyof typeof GIG_SIGNAL;

export const palette = { PAPER, INK, GRAPHITE, BONE, SIGNAL };

/** Mix two hex colours (t=0 → a, t=1 → b). Returns hex. */
export const mixHex = (a: string, b: string, t: number): string => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (p: number, s: number) => (p >> s) & 255;
  const m = (s: number) => Math.round(ch(pa, s) + (ch(pb, s) - ch(pa, s)) * t);
  return "#" + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1).toUpperCase();
};
