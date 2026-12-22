// Beats 1 and 2: the hook (hook.ts, 0 to 4.95 s), the still paper phone, the dive between its icons, the red tile that wakes up as the Orb, climbs out, grins, and falls back through its own cell.
// The middle of the Orb's cell is the origin; the paper floor inside the cells is y = 0.
import * as THREE from "three";
import type { Cam, Mood, V3, World } from "../kit/engine";
import { PAPER_MOOD } from "../kit/moods";
import { group, mat, mesh, paperSweep, roundRect } from "../kit/parts";
import { cellAt, lattice, PITCH, scene, tiles } from "../a/common";
import { grid } from "../a/paper";
import type { Live } from "../film/segment";
import { clamp, ease, keys, mix, mix3, orbitCam } from "../film/anim";
import { blinks, orbActor } from "../film/orb";
import { hookFace, makeHook, REST, shake } from "./hook";

const COLS = 21, ROWS = 19, OC = 10, OR = 11;
/** the phone's middle, seen from the Orb's cell */
const PHONE: V3 = [-0.75, -0.1, 1.1];
/** from here on the phone is the endless grid. At this moment nothing outside the phone's own cells is in the frame, so nothing changes on screen */
export const SWAP = 5.94;

/** the camera of 1_open; its keys go on to 9.1 s, so it is still moving at the seam */
export const camOrbit = orbitCam([
  // the hook: low and close under the falling Orb, then back and up over the stamping, straight above at the full stop
  [0, { tgt: [0.04, 0.86, 0], az: -11, el: 13, view: 1.98, fov: 52, lens: 0.03 }],
  [0.32, { tgt: [0, 0.52, 0], az: -12, el: 22, view: 2.0, fov: 52, lens: 0.03 }],
  [0.62, { tgt: [-0.12, 0.35, 0.05], az: -14, el: 36, view: 2.85, fov: 50, lens: 0.03 }],
  [1.22, { tgt: [-0.3, 0.2, 0.2], az: -15, el: 45, view: 5.6, fov: 46, lens: 0.03 }],
  [1.82, { tgt: [-0.6, 0, 0.8], az: -12, el: 54, view: 10.2, fov: 40, lens: 0.02 }],
  [2.42, { tgt: [-0.75, 0, 1.1], az: -6, el: 60, view: 14.0, fov: 34 }],
  [3.02, { tgt: [-0.75, 0.2, 1.1], az: 5, el: 60, view: 14.3, fov: 30 }],
  [3.92, { tgt: [-0.75, 0.1, 1.1], az: 8, el: 66, view: 14.5, fov: 26 }],
  [4.7, { tgt: PHONE, az: 0, el: 90, view: 14.67, fov: 20 }],
  [4.93, { tgt: PHONE, az: 0, el: 90, view: 14.67, fov: 20 }],
  [5.98, { tgt: [-0.6, 0, 0.1], az: 1, el: 86, view: 3.1, fov: 27, lens: 0.01 }],
  [6.78, { tgt: [0.16, 0.2, 0.12], az: 8, el: 66, view: 2.9, fov: 36, lens: 0.03 }],
  [7.08, { tgt: [0.22, 0.35, 0.2], az: 12, el: 54, view: 2.85, fov: 38, roll: -0.01, lens: 0.04 }],
  [7.56, { tgt: [0.34, 0.5, 0.4], az: 18, el: 19, view: 2.9, fov: 40, roll: -0.03, lens: 0.045 }],
  [8.06, { tgt: [0.2, 0.58, 0.45], az: 12, el: 18, view: 2.5, fov: 41, roll: -0.01, lens: 0.045 }],
  [8.62, { tgt: [0.03, 0, 0.1], az: 4, el: 68, view: 2.75, fov: 45, lens: 0.03 }],
  [9.1, { tgt: [0, -1, 0], az: 0, el: 86, view: 2.8, fov: 48, lens: 0.03 }],
]);

/* ── the Orb's way out of the cell: phi is how far it has rolled towards us, in radians ── */
const H = 0.3, IN = 0.62, OUT = 0.88, P1 = (IN - 0.4583) / 0.5, P2 = P1 + Math.asin(0.4583 / 0.5), P3 = P2 + (OUT - IN) / 0.5;
/** floor, up over the inner edge, along the top of the wall, over the outer edge: always touching, never slipping */
const path = (phi: number): [number, number] => {
  if (phi <= P1) return [phi * 0.5, 0.5];
  if (phi <= P2) { const a = P2 - phi; return [IN - 0.5 * Math.sin(a), H + 0.5 * Math.cos(a)]; }
  if (phi <= P3) return [IN + (phi - P2) * 0.5, H + 0.5];
  const a = phi - P3; return [OUT + 0.5 * Math.sin(a), H + 0.5 * Math.cos(a)];
};
const phiKeys = keys([[6.88, 0], [7.03, -0.11], [7.09, -0.08], [7.44, 1.5], [7.57, 1.98], [7.72, 1.56], [7.86, 1.62], [8.0, 1.51], [8.08, 1.5], [8.2, 1.25]]);
const FALL = 8.13, G = 14;
/** place and turn of the Orb at time t, for the climb and the fall */
export const orbAt = (t: number) => {
  if (t < FALL) { const phi = phiKeys(t), [z, y] = path(phi); return { y, z, phi }; }
  const p0 = phiKeys(FALL), [z0, y0] = path(p0), y = y0 - 0.5 * G * (t - FALL) ** 2, k = (y - H) / 0.5;
  const edge = k > 0 ? IN - Math.sqrt(1 - Math.min(1, k) ** 2) * 0.5 : 0.12, z = k > 0 ? Math.min(z0, edge) : 0.12;
  // it slips off the edge, so its face stays turned up to us
  const phi = mix(p0, 0.55, ease(t, FALL, 8.45));
  return { y, z, phi };
};

const look = keys([[6.86, 0], [7.0, 0.5], [7.5, 0.3], [7.62, 0], [8.06, 0], [8.16, 0]]);
const lookY = keys([[6.86, 0.2], [7.0, -0.7], [7.45, -0.3], [7.62, 0.45], [8.0, 0.45], [8.12, -0.5], [8.3, 0.3]]);
const TOP = 1.51;

const DAY: Mood["key"] = { c: "#fff4e4", i: 1.95, dir: [-0.9, 1.25, -0.7], soft: 0.1 }, LOW: Mood["key"] = { c: "#ffe2bd", i: 2.6, dir: [-1, 0.66, 0.42], soft: 0.05 };
const blend = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

export const open = (): Live => {
  // the phone of beat 1, without its sleeping tile
  const ph = [...grid().scene.children].filter((o) => !(Math.abs(o.position.x - 0.75) < 0.01 && Math.abs(o.position.z + 1.1) < 0.01)), isTile = (x: THREE.Object3D) => Math.abs(x.position.y - 0.162) < 1e-6;
  const o = orbActor({ tile: true }), hook = makeHook(o, { shell: ph.slice(1).filter((x) => !isTile(x)), tiles: ph.filter(isTile) }), phone = group(ph[0], hook.root); phone.position.set(...PHONE);
  // the endless grid, with a real hole under the Orb's cell
  const [ox, , oz] = cellAt(COLS, ROWS, OC, OR), endless = group(lattice(COLS, ROWS).children[0], tiles(COLS, ROWS, (c, r) => c === OC && r === OR, undefined, 4)); endless.position.set(-ox, 0, -oz);
  const floor = roundRect(COLS * PITCH, ROWS * PITCH, 0.3); floor.holes.push(roundRect(1.25, 1.25, 0.3, ox, -oz, THREE.Path) as unknown as THREE.Path);
  const fg = new THREE.ExtrudeGeometry(floor, { depth: 0.1, bevelEnabled: false }); fg.translate(0, 0, -0.1); fg.rotateX(-Math.PI / 2);
  const paper = mat("#DDD6C8", { roughness: 1, envMapIntensity: 0.25 }); endless.add(mesh(fg, paper));
  // the trapdoor in that hole, hinged at the far side
  const dg = new THREE.ExtrudeGeometry(roundRect(1.252, 1.252, 0.3), { depth: 0.08, bevelEnabled: false }); dg.translate(0, -0.626, -0.08); dg.rotateX(-Math.PI / 2);
  const door = mesh(dg, paper, [0, 0, -0.626]);
  const below = paperSweep("#CDC3B1", 60, 60, 16); below.position.y = -9;
  const s = scene(phone, endless, door, below, hook.orbWrap);
  s.userData = { orb: o.obj, face: o.face, endless, door, below };
  s.fog = new THREE.Fog("#EFEBE3", 8, 22);
  const qx = (a: number) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), a), qy = (a: number) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a);
  const world: World = { scene: s, cam: camOrbit(0), mood: { ...PAPER_MOOD, fog: ["#EFEBE3", 8, 22], key: { ...DAY }, dome: { ...PAPER_MOOD.dome }, shadow: { at: PHONE, area: 9 }, vignette: 0.1 } };

  const update = (t: number) => {
    phone.visible = t < SWAP; endless.visible = door.visible = below.visible = !phone.visible;
    // light: one slow drift while nothing moves, then the sun comes down with the camera
    const m = world.mood, k = ease(t, 5.1, 7.0, "smoother"), dr = t * 0.012;
    m.key.dir = mix3([DAY.dir[0] + dr, DAY.dir[1], DAY.dir[2] + dr * 0.8], LOW.dir, k); m.key.c = blend(DAY.c, LOW.c, k); m.key.i = mix(DAY.i, LOW.i, k); m.key.soft = mix(DAY.soft, LOW.soft, k);
    m.dome.top = blend("#f4f6ff", "#e9eeff", k); m.dome.side = blend("#fdf6ee", "#ffeeda", k); m.dome.i = mix(1.2, 1.0, k); m.vignette = mix(0.1, 0.2, k); m.shadow!.at = mix3(PHONE, [0, 0, 0], ease(t, 5.0, 5.9));

    // the hook has its own light at first: from the front, so that the Orb's face is lit
    if (t < REST) { const a = 1 - ease(t, 0.5, 2.3, "smoother"); m.key.dir = mix3(m.key.dir, [-0.95, 1.15, 0.75], a); m.key.i = mix(m.key.i, 2.3, a); m.key.c = blend(m.key.c, "#ffe9cc", a); m.vignette = mix(m.vignette!, 0.2, a); m.shadow!.area = mix(9.6, 4.5, 1 - ease(t, 0.6, 1.8)) - 0.6 * ease(t, 4.3, 4.7); } else m.shadow!.area = 9;

    // the Orb
    const shiver = ease(t, 5.55, 6.25) * (1 - ease(t, 6.6, 6.78)), w = t * Math.PI * 2, grow = keysGrow(t), { y, z, phi } = orbAt(t), thick = mix(0.12, 1, ((x) => x * x * (3 - 2 * x))(clamp((grow - 0.25) / 0.75)));
    o.morph(grow); const pop = 1 + 0.07 * Math.sin(clamp((t - 6.66) / 0.3) * Math.PI) * (t < 6.96 ? 1 : 0);
    o.obj.scale.setScalar(pop);
    const spin = 0.24 * ease(t, 7.46, 7.7), q = qx(phi - TOP).multiply(qy(spin)).multiply(qx(-Math.PI / 2 + TOP));
    if (shiver > 0) q.premultiply(qy(0.045 * shiver * Math.sin(w * 7.3))).premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05 * shiver * Math.sin(w * 6.1 + 1), 0, 0.05 * shiver * Math.sin(w * 8.3))));
    o.obj.quaternion.copy(q);
    if (t < 6.88) o.obj.position.set(0.012 * shiver * Math.sin(w * 7.9), (thick / 2) * pop + 0.002 + shiver * 0.03 * Math.abs(Math.sin(w * 7.3)), 0); else o.obj.position.set(0, y * (t < 7 ? pop : 1), z);
    const lid = t < 6.9 ? ease(t, 6.7, 6.84) : blinks(t, [7.66]), scared = ease(t, 8.06, 8.18);
    o.face({ sleep: 1 - ease(t, 6.6, 6.7), open: lid, look: [look(t), lookY(t)], wide: Math.max(scared, 0.5 * ease(t, 6.7, 6.8) * (1 - ease(t, 7.0, 7.15))), smile: 0.35 + 0.65 * ease(t, 7.4, 7.6) });

    if (t < REST) { hook.update(t, PHONE); o.face(hookFace(t)); } else hook.rest();

    // the trapdoor stays under the Orb until it is out of the way
    const dz = z + 0.626, dy = -(y - 0), D = Math.hypot(dz, dy); door.rotation.x = t < FALL ? 0 : Math.max(0, Math.atan2(dy, dz) + Math.asin(Math.min(1, 0.5 / D)));
    const cam: Cam = camOrbit(t), d = Math.hypot(...cam.pos.map((v, i) => v - cam.tgt[i])); if (t > 6.2) cam.focus = mix3(cam.tgt, o.obj.position.toArray() as V3, ease(t, 6.2, 6.8));
    const f = s.fog as THREE.Fog; f.near = Math.max(8, d * 1.4); f.far = f.near + 14;
    if (t < REST) { const [x, y] = shake(t), k = 0.0045 * d * Math.tan((cam.fov * Math.PI) / 360) * 2; for (const v of [cam.pos, cam.tgt]) { v[0] += x * k; v[1] += y * k * 0.7; v[2] -= y * k * 0.7; } }
    world.cam = cam; return world;
  };
  return { update };
};
const keysGrow = keys([[6.22, 0], [6.42, 0.27], [6.72, 1]]);
