// The hook, 0 to 4.9 s: round marbles are slammed flat into the grid, on a beat; then the phone turns over through its own history and the grid is always there again.
// Phone space = the paper phone of a/paper.ts: its middle is the origin, the table is y = 0. open.ts places it at PHONE.
import * as THREE from "three";
import type { App } from "../kit/assets";
import type { V3 } from "../kit/engine";
import { group, mat, mesh, rbox } from "../kit/parts";
import { fibre } from "../kit/tex";
import { rng } from "../kit/noise";
import { PITCH } from "../a/common";
import { DOCK, HOME } from "../a/paper";
import { clamp, ease, mix } from "../film/anim";
import { appMorph, morphH } from "../film/morph";
import type { orbActor } from "../film/orb";
import { brick, button, folder, Shell, slim } from "./phones";
import { FLAT, GRID, landRound, ORB_HIT, PRESSES, SINGLES, SLAP, STRAIGHT, TURN_FOR, TURNS, TWITCH } from "./hook_times";

/** from here on the picture is the resting phone, as it always was */
export const REST = 4.95;
const FLOOR = 0.1, Z0 = -4.1, DOCK_Z = 5.43, V = 17, UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), RZ = new THREE.Vector3(0, 0, 1);
const home = (c: number, r: number): V3 => [(c - 1.5) * PITCH, FLOOR, r === 5 ? DOCK_Z : Z0 + r * PITCH];
const bump = (x: number) => (x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI));
const press = (r: number) => PRESSES.find((p) => p[0] === r)?.[1];
const quat = (a: THREE.Vector3, v: number) => new THREE.Quaternion().setFromAxisAngle(a, v);

/** everything that knocks: time, place, strength */
type Knock = { t: number; x: number; z: number; k: number };
const KNOCKS: Knock[] = [
  { t: ORB_HIT, x: home(2, 2)[0], z: home(2, 2)[2], k: 1 }, ...SINGLES.map(([c, r, t]) => ({ t, x: home(c, r)[0], z: home(c, r)[2], k: 0.55 })),
  { t: FLAT, x: 0, z: home(0, 4)[2], k: 1 }, { t: GRID, x: 0, z: 0, k: 1.3 },
];
/** the picture jolts a little at every knock; gone at the full stop */
export const shake = (t: number): [number, number] => {
  let x = 0, y = 0; if (t > 4.8) return [0, 0];
  for (const [T, k] of [...KNOCKS.map((h) => [h.t, h.k * 0.4] as const), ...TURNS.map((T, i) => [T, i === 4 ? 0.8 : 1.1] as const)]) { const d = t - T; if (d <= 0 || d > 0.3) continue; const a = k * Math.exp(-d * 20); y -= a * Math.cos(d * 70); x += a * 0.4 * Math.sin(d * 55 + T * 9); }
  const end = 1 - ease(t, 4.72, 4.78); return [x * end, y * end];
};

type Cell = { c: number; r: number; hit: number; yaw: number; orb: boolean; set: (k: number) => void; wrap: THREE.Group; obj: THREE.Object3D; tip: number };
export const makeHook = (orb: ReturnType<typeof orbActor>, now: { shell: THREE.Object3D[]; tiles: THREE.Object3D[] }) => {
  const rnd = rng("hook"), range = (a: number, b: number) => a + (b - a) * rnd(), root = group();
  // the 24 cells; the Orb is one of them
  const cells: Cell[] = []; const orbWrap = group(orb.obj);
  for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
    const name = r === 5 ? DOCK[c] : HOME[r][c], isOrb = name === "orb", hit = isOrb ? ORB_HIT : press(r) ?? SINGLES.find((s) => s[0] === c && s[1] === r)![2];
    const yaw = isOrb ? 0.1 : (rnd() < 0.5 ? -1 : 1) * range(0.07, 0.17), tip = range(-0.25, 0.25);
    if (isOrb) { cells.push({ c, r, hit, yaw, tip, orb: true, set: orb.morph, wrap: orbWrap, obj: orb.obj }); continue; }
    const m = appMorph(name as App), wrap = group(m.obj); root.add(wrap); cells.push({ c, r, hit, yaw, tip, orb: false, set: m.set, wrap, obj: m.obj });
  }
  // the phones; today's is the film's own, with its own tiles
  const nowTiles = group(...now.tiles), today: Shell = { obj: group(...now.shell), W: 7.1, H: 13.7, T: 0.56, s: 1, gz: 0, floor: FLOOR };
  const shells = [today, brick(), folder(), button(), slim(), today], pivots = shells.slice(0, 5).map((s) => group(s.obj)); pivots.push(pivots[0]); pivots[0].add(nowTiles); root.add(...new Set(pivots));
  // the blocks that press whole rows
  const blocks = PRESSES.map(([r, T]) => { const g = group(mesh(rbox(6.35, 1.0, 1.55, 0.08), mat("#C9A678", { roughness: 1, bumpMap: fibre("tray"), bumpScale: 0.7, envMapIntensity: 0.25 }), [0, 0.5, 0]), mesh(rbox(3.0, 0.9, 0.7, 0.3), mat("#B08C5E", { roughness: 1, envMapIntensity: 0.25 }), [0, 1.35, 0])); root.add(g); return { g, T, z: home(0, r)[2], r }; });
  // paper dust: chips thrown out of every knock
  type Chip = { t: number; p: V3; v: V3; s: number; life: number; a: THREE.Vector3; w: number; y: number }; const chips: Chip[] = [], v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize();
  const puff = (t: number, n: number, p: () => [V3, number, number], y: number, k: number, size = 1) => { for (let i = 0; i < n; i++) { const [o, dx, dz] = p(), v = range(1.2, 4.2) * k; chips.push({ t: t + range(0, 0.012), p: o, v: [dx * v, range(1.5, 4.6) * k, dz * v], s: range(0.025, 0.075) * (0.7 + 0.3 * k) * size, life: range(0.28, 0.6), a: v3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5), w: range(-22, 22), y }); } };
  const round = (x: number, z: number, R: number) => (): [V3, number, number] => { const a = range(0, Math.PI * 2), u = Math.cos(a), w = Math.sin(a); return [[x + u * R, 0.42, z + w * R], u, w]; };
  const edge = (cx: number, cz: number, w: number, h: number, y: number) => (): [V3, number, number] => { const q = rnd() * (w + h), s = rnd() < 0.5 ? -1 : 1; return q < w ? [[cx + q - w / 2, y, cz + (s * h) / 2], range(-0.3, 0.3), s] : [[cx + (s * w) / 2, y, cz + q - w - h / 2], s, range(-0.3, 0.3)]; };
  for (const c of cells) { if (press(c.r)) continue; const [x, , z] = home(c.c, c.r); puff(c.hit + (c.orb ? 0.03 : 0.015), c.orb ? 80 : 18, round(x, z, 0.6), 0.42, c.orb ? 1 : 0.85, c.orb ? 0.62 : 0.8); }
  for (const b of blocks) puff(b.T, 34, edge(0, b.z, 6.35, 1.55, 0.5), 0.42, 1.25);
  TURNS.forEach((T, i) => puff(T, i === 4 ? 26 : 40, edge(0, 0, shells[i + 1].W, shells[i + 1].H, 0.08), 0.03, i === 4 ? 0.7 : 1.35));
  const dust = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.22, 0.8), mat("#F7F2E8", { roughness: 1, envMapIntensity: 0.25 }), chips.length); dust.castShadow = dust.receiveShadow = true; dust.frustumCulled = false; root.add(dust);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), NONE = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, -5, 0);

  /** `at` = where the phone's middle is in the scene. The Orb is not a child of `root`, so its place is given in scene space */
  const update = (t: number, at: V3) => {
    // 1. which phone, and how far it has turned
    let i = 0, turn = 0, seen = 0; for (let k = 0; k < 5; k++) { const a = TURNS[k] - TURN_FOR[k]; if (t >= a) { const u = clamp((t - a) / TURN_FOR[k]); turn = u >= 1 ? 0 : Math.PI * (0.35 * u + 0.65 * u * u); i = k; seen = k + 1; if (turn > 0 && turn < Math.PI / 2) seen = k; else if (turn > 0) turn -= Math.PI; } }
    const last = seen > 0 ? t - TURNS[seen - 1] : -1; if (seen > 0 && last > 0 && seen === i + 1) { const x = clamp(last / (seen === 5 ? 0.075 : 0.13)); turn = -0.1 * (1 - x) ** 2 * bump(x * 0.999 + 0.001); }
    const sh = shells[seen]; pivots.forEach((p) => (p.visible = false)); const piv = pivots[seen]; piv.visible = true;
    const lift = (sh.W / 2) * Math.abs(Math.sin(turn)) - (sh.T / 2) * (1 - Math.abs(Math.cos(turn))), q = quat(RZ, -turn), mid = new THREE.Vector3(0, sh.T / 2, 0), base = mid.clone().applyQuaternion(q).multiplyScalar(-1).add(mid); base.y += lift + (Math.abs(turn) > 0.12 ? 0.02 : 0);
    piv.position.copy(base); piv.quaternion.copy(q);
    const own = seen === 5; nowTiles.visible = own;

    // 2. the tiles
    for (const c of cells) {
      if (own && !c.orb) { c.wrap.visible = false; continue; } c.wrap.visible = true;
      let k = 0, y = 0, sy = 1, sx = 1, yaw = 0, e = 90, tip = 0, [x, floor, z] = home(c.c, c.r), s = 1;
      if (seen > 0 && !own) { s = sh.s; x *= s; z = sh.gz + (c.r - 2.5) * PITCH * s; floor = sh.floor; }
      if (seen === 0) {
        const T = c.hit, d = t - T, L = c.orb ? 1.6 : 1, wait = press(c.r) ? landRound(c.c, c.r) : 0;
        if (d < 0) {
          k = 1; const air = (wait || T) - t;
          if (c.orb) { y = 1.2 * air + 3.4 * air * air; e = mix(12, 24, 1 - air / 0.32); tip = 0.16 * (air / 0.32); sy = 1 + 0.07 * (1 - air / 0.32); sx = 1 - 0.03 * (1 - air / 0.32); }
          else if (air > 0) { y = V * air; if (c.r === 5) z += 14 * air; /* the dock's come from below the picture, or they would cross the lens */ e = 48; tip = c.tip - air * 1.5; sy = 1.05; sx = 0.98; }
          else { const b = -air; y = b < 0.13 ? 4 * 0.22 * (b / 0.13) * (1 - b / 0.13) : 0; e = 60; tip = c.tip; sy = 1 - 0.12 * bump(b / 0.05); if (d > -0.16) x += 0.03 * Math.sin(t * 130 + c.c); /* it sees the block coming */ }
        } else {
          k = 1 - ease(d, 0.015 * L, 0.06 * L); e = mix(c.orb ? 24 : 48, 90, ease(d, 0, 0.05 * L)); tip = c.tip * (1 - ease(d, 0, 0.05 * L));
          sy = 1 - 0.5 * bump(d / (0.075 * L)); sx = 1 + 0.17 * bump(d / (0.1 * L)) - 0.05 * bump((d - 0.1 * L) / 0.08);
          yaw = c.yaw * (t < STRAIGHT ? 1 : 1 - 1.25 * clamp((t - STRAIGHT) / 0.035) + 0.25 * ease(t, STRAIGHT + 0.035, STRAIGHT + 0.09));
          y += 0.1 * bump((t - STRAIGHT + 0.05) / 0.1);
          // it jumps when a neighbour comes down
          for (const h of KNOCKS) { const g = t - h.t; if (h.t <= T + 0.12 || g <= 0 || g > 0.14) continue; const dist = Math.hypot(h.x - x, h.z - z); y += (0.3 * h.k * bump(g / 0.14)) / (1 + dist * dist * 0.3); }
        }
      } else if (!own && last > 0) {
        // the grid is jolted loose, half round again, and slapped flat one 16th later
        const u = last / SLAP, stag = u + (c.tip * 0.3); k = 0.62 * bump(clamp(u)) ** 0.8; y = 0.75 * bump(clamp(stag)) * s; tip = c.tip * bump(clamp(u)); const d = last - SLAP; if (d > 0) { sx = 1 + 0.14 * bump(d / 0.09); sy = 1 - 0.3 * bump(d / 0.05); }
      }
      if (c.orb && own) { const u = t - TWITCH; if (u > 0 && u < 0.12) { yaw = 0.055 * Math.sin(u * 80) * bump(u / 0.12); y = 0.03 * bump(u / 0.12); } }
      c.set(k); const h = morphH(k), hy = floor + 0.002 * s + (h / 2) * sy * s + y;
      // phone space, turned with the phone
      P.set(x, hy, z).applyQuaternion(q).add(base); if (c.orb) P.add(S.set(...at));
      c.wrap.position.copy(P); c.wrap.quaternion.copy(q); c.wrap.scale.set(sx * s, sy * s, sx * s);
      c.obj.position.set(0, 0, 0); c.obj.scale.setScalar(1); c.obj.quaternion.copy(quat(UP, yaw)).multiply(quat(RX, (-e * Math.PI) / 180)).multiply(quat(RZ, tip));
    }

    // 3. the blocks: in from the right, low, so that they never cross the lens; down, a moment, and away again
    for (const b of blocks) {
      const d = t - b.T; b.g.visible = d > -0.42 && d < 0.4; if (!b.g.visible) continue; const come = clamp((-d - 0.1) / 0.3), off = clamp((d - 0.075) / 0.3);
      b.g.position.set(26 * come ** 2 + 26 * off ** 2.2, 0.42 + 2.1 * clamp(-d / 0.07) ** 0.6 + 1.6 * ease(off, 0, 0.5), b.z); b.g.rotation.z = -0.12 * bump(clamp((-d - 0.05) / 0.35)) - 0.3 * ease(off, 0, 0.7);
    }

    // 4. dust
    chips.forEach((c, n) => { const d = t - c.t; if (d <= 0 || d >= c.life) { dust.setMatrixAt(n, NONE); return; } const g = (1 - Math.exp(-d * 3.2)) / 3.2, y = Math.max(c.y + c.s * 0.2, c.p[1] + c.v[1] * g - 6 * d * d); P.set(c.p[0] + c.v[0] * g, y, c.p[2] + c.v[2] * g); dust.setMatrixAt(n, M.compose(P, Q.setFromAxisAngle(c.a, c.w * Math.min(d, 0.4)), S.setScalar(c.s * (1 - ease(d, c.life * 0.55, c.life))))); }); dust.instanceMatrix.needsUpdate = true;
  };
  /** the phone at rest, exactly as the film had it; the Orb is left to open.ts */
  const rest = () => {
    pivots.forEach((p) => (p.visible = false)); pivots[0].visible = nowTiles.visible = true; pivots[0].position.set(0, 0, 0); pivots[0].quaternion.identity();
    for (const c of cells) c.wrap.visible = c.orb; for (const b of blocks) b.g.visible = false; dust.visible = false; orbWrap.position.set(0, 0, 0); orbWrap.quaternion.identity(); orbWrap.scale.setScalar(1);
  };
  return { root, orbWrap, update: (t: number, at: V3) => { dust.visible = true; update(t, at); }, rest };
};

/** the Orb's face: uh-oh; squashed; one look at what is coming; squashed again; and so to sleep, like every other tile */
export const hookFace = (t: number): Parameters<ReturnType<typeof orbActor>["face"]>[0] => {
  if (t < ORB_HIT - 0.005) return { open: 1, wide: 1, look: [0.15, -0.75] };
  if (t < 0.5 || (t >= 0.61 && t < 0.9)) return { squeeze: 1 };
  if (t < 0.61) return { open: ease(t, 0.49, 0.53), wide: 1, look: [-0.9, 0.5] };
  return { sleep: 1 };
};
