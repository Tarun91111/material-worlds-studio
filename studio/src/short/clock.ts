// The short's clock against the film's clock, from cut.json (made by scripts/short_cut.mjs).
import CUT from "./cut.json";
export { CUT };
export const FPS = 30;
type K = number[][];
const line = (k: K, f: number) => { let i = 0; while (i < k.length - 2 && f > k[i + 1][0]) i++; const [a, b] = [k[i], k[i + 1]]; return a[1] + ((f - a[0]) * (b[1] - a[1])) / (b[0] - a[0]); };
/** film seconds at short second s in this scene. Where the pace changes the corner is rounded over 3 frames each way */
export const filmClock = (id: string) => {
  const S = CUT.scenes.find((x) => x.id === id)!, parts = S.parts as K[];
  return (s: number) => { const f = s * FPS; let n = 0; while (n < parts.length - 1 && f >= parts[n + 1][0][0] - 0.5) n++; const k = parts[n]; if (k.length < 3) return line(k, f) / FPS; let a = 0; for (let j = -3; j <= 3; j++) a += line(k, f + j); return a / 7 / FPS; };
};
export const span = (id: string) => { const S = CUT.scenes.find((x) => x.id === id)!; return { from: S.first / FPS, to: (S.first + S.frames) / FPS }; };
/** when a word of the film's clock is spoken in the short */
export const said = (film: number) => { const v = CUT.voice.find((x) => film >= x.film[0] - 0.05 && film <= x.film[1] + 0.05); if (!v) throw new Error("not in the short: " + film); return film - v.off / FPS; };
