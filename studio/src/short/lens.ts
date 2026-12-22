// Lens tools for an upright picture (9:16). u, v = place on the picture, -1..1 from the middle, right and up.
import type { Cam, V3 } from "../kit/engine";
import { add3, unit } from "../s2/rig";
import { ease, keys, mix, mix3 } from "../film/anim";
export const ASP = 9 / 16, T2 = (fov: number) => Math.tan((fov * Math.PI) / 360);
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** where to look from `pos` so that P stands at (u, v) */
export const aim = (pos: V3, P: V3, u: number, v: number, fov: number, up: V3 = [0, 1, 0]): V3 => {
  const f = unit(add3(P, pos, -1)), r = unit(cross(f, up)), q = cross(r, f), d = Math.hypot(...add3(P, pos, -1)), h = T2(fov);
  return add3(add3(add3(pos, f, d), r, -u * h * ASP * d), q, -v * h * d);
};
export type Hold = { /** distance to the subject, as a part of the film's */ k: number; fov: number; u?: number; v?: number };
/** the film's lens (11 numbers), nearer to or further from subject P along the same line, with P at (u, v), never inside the Orb: faces that look at the film's lens still look at this one */
export const hold = (c: number[], P: V3, o: Hold): number[] => { const v = add3([c[0], c[1], c[2]], P, -1), e = add3(P, v, Math.max(o.k, 0.64 / Math.hypot(...v))), up: V3 = [c[6], c[7], c[8]]; return [...e, ...aim(e, P, o.u ?? 0, o.v ?? 0, o.fov, up), ...up, o.fov, c[10]]; };
/** keys for hold */
export const holdKeys = (l: [number, Hold][]) => { const f = (g: (h: Hold) => number) => keys(l.map(([t, h]) => [t, g(h)])), k = f((h) => Math.log(h.k)), v = f((h) => h.fov), a = f((h) => h.u ?? 0), b = f((h) => h.v ?? 0); return (t: number): Hold => ({ k: Math.exp(k(t)), fov: v(t), u: a(t), v: b(t) }); };
/** a point at distance d in front of the lens, at (u, v) */
export const before = (c: Cam, u: number, v: number, d: number): V3 => { const f = unit(add3(c.tgt, c.pos, -1)), r = unit(cross(f, [0, 1, 0])), q = cross(r, f), h = T2(c.fov); return add3(add3(add3(c.pos, f, d), r, u * h * ASP * d), q, v * h * d); };
export const blendCam = (a: Cam, b: Cam, k: number): Cam => (k <= 0 ? a : k >= 1 ? b : { pos: mix3(a.pos, b.pos, k), tgt: mix3(a.tgt, b.tgt, k), fov: mix(a.fov, b.fov, k), roll: mix(a.roll ?? 0, b.roll ?? 0, k), lens: mix(a.lens ?? 0, b.lens ?? 0, k), focus: mix3(a.focus ?? a.tgt, b.focus ?? b.tgt, k) });
export { ease };
