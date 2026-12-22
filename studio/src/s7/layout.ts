// The shelf's measures and which world stands where. Pure numbers.
import type { V3 } from "../kit/engine";
/** height of the globe's lowest point (the foot), in globe radii */
export const FOOT = -1.17;
export const G = 1.6, SX = 3.5, SY = 3.95, COLS = 8, ROWS = 4, Y0 = 1.2, BOARD = { t: 0.2, front: 2.0, back: -1.75, w: SX * 8 + 0.5 };
/** which world stands where, top row first: dark and light ones mixed, the Ferris wheel in the bottom row, right of the middle */
export const LAYOUT: string[][] = [
  ["Night sky", "Candy gumballs", "Plush bunny", "Clockwork gears", "Floating balloons", "Zero-G space", "Warm ceramic", "Magnetic steel"],
  ["Plush teddy", "Aquarium", "Newton's cradle", "Lava lamp", "Plush panda", "Snow globe", "Gachapon", "Rainy window"],
  ["Soap bubbles", "Walnut & brass", "Material You", "Solar orbit", "Cozy kitty", "Sparkling pool", "Rolling tyres", "Squishy mochi"],
  ["Ice rink", "Pinball box", "Vinyl 45-RPM", "Zen sand", "Ferris wheel", "Glass jar", "Billiard table", "Frosted glass"]];
/** middle of the globe in row r (0 = bottom), column c */
export const globeAt = (r: number, c: number): V3 => [(c - (COLS - 1) / 2) * SX, Y0 + r * SY - FOOT * G, 0];
export const boardY = (r: number) => Y0 + r * SY;
export const FERRIS_CELL: [number, number] = [0, 4];
