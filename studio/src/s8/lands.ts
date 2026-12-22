/** when each teddy lands: along the upper board, then the lower one; the last on "shelves" (same numbers as in room.ts) */
export const LANDS = Array.from({ length: 12 }, (_, i) => 72.1 + (72.98 - 72.1) * (i / 11));
