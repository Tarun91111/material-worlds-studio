// Numbers behind the pictures: is the lens smooth, does anything pass through anything? Run (from studio/): sh src/s9/check.sh
import * as THREE from "three";
import { readBake } from "../film/bake"; import CROWD from "./crowd.json";
import { A0, cam9, END, GAP, JARS, orbAt, phoneAt, PLINTH, W, X0 } from "./moves";
const b = readBake(CROWD), o = new THREE.Object3D(), worst: Record<string, [number, number]> = {}, note = (k: string, d: number, t: number) => { if (!(k in worst) || d < worst[k][0]) worst[k] = [d, t]; };
/** distance from a point to the phone, a box that turns about its middle */
const toPhone = (p: number[], t: number) => { const q = phoneAt(t), x = p[0] - q.p[0], y = p[1] - q.p[1], s = q.tilt, Y = y * Math.cos(s) + p[2] * 0 + (p[2] - q.p[2]) * Math.sin(s), Z = -y * Math.sin(s) + (p[2] - q.p[2]) * Math.cos(s), c = Math.cos(q.spin), k = Math.sin(q.spin), X = x * c - Z * k, ZZ = x * k + Z * c; const d = [Math.abs(X) - W / 2, Math.abs(Y - 3.5) - 3.5, Math.abs(ZZ) - 0.21]; return Math.hypot(...d.map((v) => Math.max(0, v))) + Math.min(0, Math.max(...d)); };
let j = 0, jt = 0, pv: number[] | null = null, pp: number[] | null = null;
for (let t = A0; t < END; t += 1 / 60) {
  const v = cam9(t), at = v.slice(0, 6); if (pp) { const vel = at.map((x, i) => (x - pp![i]) * 60); if (pv) { const a = Math.hypot(...vel.slice(0, 3).map((x, i) => x - pv![i])) * 60; if (a > j) { j = a; jt = t; } } pv = vel; } pp = at;
  const p = orbAt(t); note("Orb-phone (0.5 touches)", toPhone(p, t) , t); if (t > 86.4 && t < 103) for (const x of JARS) if (p[1] < 0.92) note("Orb-plinth (0.5 touches)", Math.hypot(p[0] - x, p[2]) - PLINTH, t);
  if (t < 90.2) for (let i = 0; i < b.n; i++) { b.at(i, t, o); const m = o.position; note("crowd-phone (0.5)", toPhone(m.toArray(), t), t); if (t > 85.9) note("crowd-Orb (1.0)", Math.hypot(m.x - p[0], m.y - p[1], m.z - p[2]), t); if (t > 88.05 && i > 6) note("others in the line's way: z (less than 2)", 2 - m.z, t); }
  if (t > 88.9 && t < 103) { const q = phoneAt(t); for (const x of JARS) for (const s of [-1, -0.5, 0, 0.5, 1]) { const X = q.p[0] + (s * W * Math.cos(q.spin)) / 2, Z = q.p[2] - (s * W * Math.sin(q.spin)) / 2; note("phone-plinth (0.2)", Math.hypot(X - x, Z) - PLINTH, t); } }
}
for (const [k, [d, t]] of Object.entries(worst)) console.log(k.padEnd(44), d.toFixed(3), "at", t.toFixed(2)); console.log("hardest change of the lens's speed", j.toFixed(1), "units/s2 at", jt.toFixed(2)); void GAP; void X0;
