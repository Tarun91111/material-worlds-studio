// The rhythm of the hook, 0 to 5 s: 100 BPM with a beat on 0.02 s (and so on 10.42 s). Everything lands on its 32nd notes. No three.js here: hits.mjs reads this file too.
export const BEAT = 0.6, S16 = BEAT / 4;
/** the n-th 16th note */
export const at16 = (n: number) => 0.02 + n * S16;
/** the Orb is slammed flat; then one marble after another: [column, row, time]. 16ths, then 32nds */
export const ORB_HIT = at16(2);
export const SINGLES: [number, number, number][] = ([[1, 2, 4], [3, 2, 5], [2, 3, 6], [2, 1, 7], [1, 3, 8], [3, 3, 9], [1, 1, 10], [3, 1, 10.5], [0, 2, 11], [0, 3, 11.5], [0, 1, 12]] as const).map(([c, r, n]) => [c, r, at16(n)]);
/** whole rows, pressed by a block: "flat" 2.08 and "grid" 2.46. Row 5 is the dock */
export const FLAT = at16(13.5), GRID = at16(16);
export const PRESSES: [number, number][] = [[4, FLAT], [0, GRID], [5, GRID]];
/** the marbles of those rows drop in first, still round */
export const landRound = (c: number, r: number) => (r === 4 ? 1.62 : r === 0 ? 1.92 : 2.0) + c * 0.045;
/** "icons" 2.86: every crooked tile clicks straight */
export const STRAIGHT = at16(18.5);
/** the phone turns over and lands as: brick, folding phone, first big screen, slim phone, today's ("phone" 4.68) */
export const TURNS = [at16(20), at16(23), at16(26), at16(29), at16(31)];
export const TURN_FOR = [0.21, 0.21, 0.21, 0.21, 0.15];
/** after each landing the tiles puff up and are slapped flat again, one 16th later (not on today's phone: that one is the full stop) */
export const SLAP = S16;
export const TWITCH = at16(32);
