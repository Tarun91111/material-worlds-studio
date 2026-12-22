// Beats 4 and 5: the Orb in the empty jar, the phone glides in, app tiles fall and turn into marbles in the air, then phone and jar tilt, shake and tumble together.
import * as THREE from "three";
import type { World } from "../kit/engine";
import { PAPER_MOOD } from "../kit/moods";
import { App } from "../kit/assets";
import { glassJar, group, inkMat, mesh, paperSweep, phone, plinth, rbox } from "../kit/parts";
import { scene } from "../a/common";
import type { Live } from "../film/segment";
import { clamp, ease, keys } from "../film/anim";
import { readBake } from "../film/bake";
import { clipScreen } from "../film/clip";
import { appMorph } from "../film/morph";
import { blinks, orbActor } from "../film/orb";
import BAKE from "./jar.json";
import { jarPose, lean, makeCam, orbLanding, phoneIn, PHONE_AT, PORTAL, shake } from "./moves";

/** ball i of the bake is APPS[i - 1]; ball 0 is the Orb */
export const APPS: App[] = ["messages", "spotify", "chrome", "phone", "instagram", "gmail", "whatsapp", "youtube", "maps", "reddit", "gallery", "claude", "calendar", "telegram"];
const PH_H = 4.5, STAND = 0.4;
/** the clip at its true speed: its first tilt under "Tilt your phone", then its shake under "shake", then it settles at its own speed */
const clipAt = (film: number, clip: number) => (t: number) => Math.round(t * 30 - film + clip) / 30; // plays real frames one by one: film frame `film` shows clip frame `clip`
const tiltClip = clipAt(853, 8), shakeClip = clipAt(887, 105);

export const jar = (): Live => {
  const bake = readBake(BAKE), o = orbActor(), apps = APPS.map(appMorph), glass = glassJar(), scr = clipScreen(), ph = phone(scr.material, PH_H);
  const stand = group(mesh(rbox(2.6, STAND, 1.3, 0.09), inkMat(), [0, STAND / 2, 0]));
  const s = scene(paperSweep(), plinth(), glass, o.obj, stand, ph, ...apps.map((a) => a.obj));
  const portal = new THREE.Object3D(); bake.at(APPS.indexOf(PORTAL.app as App) + 1, 33.07, portal);
  const cam = makeCam(portal.position.toArray() as [number, number, number]);
  const world: World = { scene: s, cam: cam(23.59), probe: { at: [0, 2.4, 0], hide: [o.obj, glass, ...apps.map((a) => a.obj)] }, mood: { ...PAPER_MOOD, shadow: { at: [1.5, 1.5, 0], area: 8.5 }, vignette: 0.17 } };
  // while a tile is still in the air it may turn freely: at 0.36 s after it appears it shows us its picture, then it falls into the turn the physics gave it
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), turn = apps.map((_, i) => { const o3 = new THREE.Object3D(); bake.at(i + 1, 26.42 + i * 0.07 + 0.36, o3); const own = o3.quaternion.clone(); o3.lookAt(2.3, 6, 24); o3.rotateX(-0.35 + 0.23 * (i % 4)); o3.rotateY(-0.4 + 0.27 * ((i * 3) % 4)); o3.rotateZ(-0.35 + 0.35 * ((i * 2) % 3)); return own.invert().multiply(o3.quaternion); });
  const lookX = keys([[23.9, 0], [24.4, 0], [24.6, 0], [24.75, 0.85], [25.7, 0.75], [25.95, 0], [26.5, 0]]), lookY = keys([[23.6, -0.3], [24.0, 0], [26.2, 0], [26.42, 0.95], [27.3, 0.8], [27.7, 0.1], [32.5, 0.1], [32.8, -0.85]]);
  s.userData = { orb: o.obj, face: o.face, glass, apps, portal: portal.position };
  const update = (t: number, d: number) => {
    const j = jarPose(t); glass.position.set(...j.p); glass.rotation.z = j.a;
    bake.at(0, t, o.obj); if (t < bake.t0) o.obj.position.set(...orbLanding(t).p); // before 23.59 s: part 3's fall into the jar
    apps.forEach((a, i) => { const born = 26.42 + i * 0.07; a.obj.visible = t > born - 0.02; bake.at(i + 1, Math.max(t, born), a.obj); a.set(ease(t, born + 0.44, born + 0.8)); const c = turn[i]; if (t < born + 0.86) a.obj.quaternion.multiply(q1.copy(c).slerp(q0, ease(t, born + 0.36, born + 0.86))); });
    // the Orb: lands with shut eyes, looks at us, at the phone, up at the tiles; laughs once the others are in
    const joy = t > 28.0, scared = Math.max(ease(t, 26.35, 26.5) * (1 - ease(t, 27.5, 27.8)), 0);
    o.face({ look: [lookX(t), lookY(t)], open: Math.min(blinks(t, [23.95, 24.65, 25.85, 28.0, 32.55]), 1), wide: 0.75 * scared, happy: joy && t < 32.55, smile: 1 });
    // the phone
    const p = phoneIn(t), lift = ease(t, 28.38, 28.6) * (1 - ease(t, 31.3, 31.75)), [sx, sy] = shake(t);
    stand.position.set(p.x, 0, PHONE_AT[2]); stand.rotation.y = -0.2;
    ph.rotation.set(0, -0.2, p.rock + lean(t), "YXZ"); ph.position.set(p.x + sx, STAND - 0.06 + PH_H / 2 + 0.42 * lift + sy, PHONE_AT[2]);
    if (t < 28.42) scr.show(["home_tumble", 0], d);
    else { const k = clamp((t - 29.54) / 0.08); if (d < k) scr.show(["home_tumble", Math.min(6.45, shakeClip(t))], d / k); else scr.show(["home_tumble", tiltClip(t)], (d - k) / (1 - k || 1)); }
    world.cam = cam(t); return world;
  };
  return { update, bake: [{ t: 26.2 }] };
};
