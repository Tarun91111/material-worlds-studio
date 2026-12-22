// "Text" without text (SPEC rule 1): rounded grey bars of varying length.
import React from "react";
import { rand } from "./noise";
import { GRAPHITE } from "./palette";

/** Deterministic line lengths (fractions of full width). Last line of a paragraph is short. */
export const barWidths = (seed: string | number, count: number, min = 0.55, max = 1, lastMin = 0.25, lastMax = 0.5) =>
  Array.from({ length: count }, (_, i) =>
    i === count - 1 && count > 1 ? lastMin + (lastMax - lastMin) * rand(seed, i) : min + (max - min) * rand(seed, i),
  );

type Common = {
  /** number of lines */
  lines?: number;
  /** explicit widths (0..1); overrides `lines`/`seed` */
  widths?: number[];
  seed?: string | number;
  width: number;
  /** bar thickness */
  barHeight?: number;
  /** vertical distance between bar tops; default barHeight * 1.9 */
  pitch?: number;
  color?: string;
  opacity?: number;
  /** 0..1 reveal: bars grow left→right one after another */
  reveal?: number;
};

/** SVG <g> of bars, top-left at (x, y). */
export const TextBarsSvg: React.FC<Common & { x?: number; y?: number }> = ({
  x = 0, y = 0, lines = 3, widths, seed = "bars", width, barHeight = 10, pitch, color = GRAPHITE, opacity = 0.55, reveal = 1,
}) => {
  const ws = widths ?? barWidths(seed, lines);
  const p = pitch ?? barHeight * 1.9;
  const n = ws.length;
  return (
    <g opacity={opacity}>
      {ws.map((w, i) => {
        const local = Math.min(1, Math.max(0, reveal * n - i));
        const e = 1 - Math.pow(1 - local, 3);
        return (
          <rect key={i} x={x} y={y + i * p} width={Math.max(0, width * w * e)} height={barHeight} rx={barHeight / 2} fill={color} />
        );
      })}
    </g>
  );
};

/** HTML version (absolutely positioned divs inside a relative box). */
export const TextBars: React.FC<Common & { style?: React.CSSProperties }> = ({
  lines = 3, widths, seed = "bars", width, barHeight = 10, pitch, color = GRAPHITE, opacity = 0.55, reveal = 1, style,
}) => {
  const ws = widths ?? barWidths(seed, lines);
  const p = pitch ?? barHeight * 1.9;
  const n = ws.length;
  return (
    <div style={{ position: "relative", width, height: (n - 1) * p + barHeight, opacity, ...style }}>
      {ws.map((w, i) => {
        const local = Math.min(1, Math.max(0, reveal * n - i));
        const e = 1 - Math.pow(1 - local, 3);
        return (
          <div key={i} style={{ position: "absolute", left: 0, top: i * p, width: width * w * e, height: barHeight, borderRadius: barHeight / 2, background: color }} />
        );
      })}
    </div>
  );
};
