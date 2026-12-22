// The paper frames: beats 1, 2, 4 and R1, R8, R9.
import * as THREE from "three";
import type { V3, World } from "../kit/engine";
import { orbit, PAPER_MOOD, streak } from "../kit/moods";
import { appMarble, appTile, glassJar, group, JAR, JarBall, jarFill, mat, mesh, orb, paperSweep, roundRect, inkMat, phone, plinth, PLINTH_H, rbox, ballGeo } from "../kit/parts";
import { INK } from "../kit/palette";
import { App, tex } from "../kit/assets";
import { fibre } from "../kit/tex";
import { cellAt, deg, face, lattice, appFor, PITCH, relax, scene, seeded, tiles, WALL_H } from "./common";

/** The Home screen as a paper phone. Same cells, walls and neighbours as beat 2, so the cut into the close-up matches. */
export const HOME: (App | "orb")[][] = [["whatsapp", "clock", "messages", "reddit"], ["phone", "claude", "maps", "telegram"], ["calculator", "ytmusic", "orb", "instagram"], ["gmail", "spotify", "calendar", "gallery"], ["settings", "photos", "brave", "camera"]];
export const DOCK: App[] = ["chrome", "firefox", "youtube", "play"];
export const grid = (): World => {
  const W = 7.1, H = 13.7, top = -H / 2, z0 = top + 2.75, dockZ = H / 2 - 1.42, x = (c: number) => (c - 1.5) * PITCH;
  const paper = (sh: THREE.Shape, h: number, color: string, y = 0) => {
    const g = new THREE.ExtrudeGeometry(sh, { depth: h - 0.05, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelOffset: -0.025, bevelSegments: 3, curveSegments: 16 }); g.translate(0, 0, 0.025); g.rotateX(-Math.PI / 2);
    return mesh(g, mat(color, { roughness: 1, bumpMap: fibre("tray"), bumpScale: 0.7, envMapIntensity: 0.25 }), [0, y, 0]);
  };
  // shapes are drawn in x, -z
  const hole = (w: number, h: number, r: number, cx: number, cz: number) => roundRect(w, h, r, cx, -cz, THREE.Path) as unknown as THREE.Path;
  const back = roundRect(W, H, 1.0), rim = roundRect(W, H, 1.0); rim.holes.push(hole(W - 0.56, H - 0.56, 0.74, 0, 0));
  const screen = roundRect(W - 0.6, H - 0.6, 0.72), dock = roundRect(6.12, 1.72, 0.5, 0, -dockZ);
  screen.holes.push(hole(6.16, 1.76, 0.52, 0, dockZ), hole(0.44, 0.44, 0.219, 0, top + 0.85));
  for (let i = 0; i < 3; i++) screen.holes.push(hole(0.17, 0.17, 0.084, (i - 1) * 0.42, dockZ - 1.42));
  const s = scene(paperSweep("#EFEBE3", 60, 40, 16), paper(back, 0.1, "#DDD6C8"));
  const put = (app: App | "orb", px: number, pz: number) => { const t = appTile(app); t.position.set(px, 0.162, pz); s.add(t); };
  HOME.forEach((row, r) => row.forEach((app, c) => { screen.holes.push(hole(1.24, 1.24, 0.3, x(c), z0 + r * PITCH)); put(app, x(c), z0 + r * PITCH); }));
  DOCK.forEach((app, c) => { dock.holes.push(hole(1.24, 1.24, 0.3, x(c), dockZ)); put(app, x(c), dockZ); });
  s.add(paper(screen, WALL_H, "#ECE7DD", 0.1), paper(dock, WALL_H + 0.06, "#F5F1E9", 0.1), paper(rim, WALL_H + 0.16, "#D3CCBE", 0.1));
  const key = (z: number, l: number) => s.add(mesh(rbox(0.16, 0.26, l, 0.06), mat("#D3CCBE", { roughness: 1 }), [W / 2 + 0.05, 0.3, z])); key(-2.9, 1.9); key(-0.9, 1.1);
  return {
    scene: s, cam: { pos: [0, 41.6, 0.001], tgt: [0, 0, 0], fov: 20 },
    mood: { ...PAPER_MOOD, key: { c: "#fff4e4", i: 1.95, dir: [-0.9, 1.25, -0.7], soft: 0.1 }, shadow: { at: [0, 0, 0], area: 9 }, vignette: 0.1 },
  };
};

export const tremble = (): World => {
  const C = 21, R = 19, oc = 10, or = 11, [ox, , oz] = cellAt(C, R, oc, or), tip = 15 * deg;
  const at: V3 = [ox, WALL_H + 0.5 * Math.cos(tip), oz + PITCH / 2 + 0.13 + 0.5 * Math.sin(tip)];
  const cam: V3 = [ox + 2.0, 2.15, at[2] + 3.3];
  const o = orb({ mood: "calm", look: [0.25, -0.75], at, facing: [cam[0] - 0.5, 1.15, cam[2]], lean: -0.2 });
  return {
    scene: scene(lattice(C, R), tiles(C, R, (c, r) => c === oc && r === or, undefined, 4), paperSweep("#EFEBE3", 40, 40, 16).translateY(-0.11), o),
    cam: { pos: cam, tgt: [ox + 0.5, 0.42, oz + 0.35], fov: 40, focus: at, lens: 0.045, roll: -0.035 },
    mood: { ...PAPER_MOOD, key: { c: "#ffe2bd", i: 2.6, dir: [-1, 0.66, 0.42], soft: 0.05 }, dome: { top: "#e9eeff", side: "#ffeeda", i: 1.0 }, fog: ["#EFEBE3", 8, 22], shadow: { at: [ox, 0, oz], area: 9 }, vignette: 0.2 },
  };
};

export const trapdoor = (): World => {
  const C = 9, R = 6, tilt = 62 * deg, s = seeded("trap"), panel = group(lattice(C, R)); panel.rotation.x = tilt;
  const n = new THREE.Vector3(0, Math.cos(tilt), Math.sin(tilt)), dn = new THREE.Vector3(0, -Math.sin(tilt), Math.cos(tilt));
  const cam: V3 = [1.5, -4.6, 9.2], orbAt: V3 = [0.75, -3.75, 6.75];
  const moving: ReturnType<typeof streak>[] = [], pts: V3[] = [orbAt], meta: { app: App; t: number }[] = [];
  const out = scene(panel);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const [x, , z] = cellAt(C, R, c, r), t = (r + 1) * 0.36 - 0.62 + s.range(-0.22, 0.2) - Math.abs(c - 4) * 0.07;
    if (r === 5 && c === 4) continue; // the Orb's cell
    if (t < 0) { const tl = tiles(1, 1, undefined, undefined, c + r * 9).children[0]; tl.position.set(x, 0.062, z); panel.add(tl); continue; }
    if (t < 0.32) { // corners rounding off, still in the cell
      const q = 7 - (t / 0.32) * 4.4, d = 0.35 + 0.65 * (t / 0.32), b = mesh(ballGeo(0.5, q, d, 48), mat("#fff", { map: tex(`ball/${appFor(c, r)}`), roughness: 0.6, clearcoat: 0.5 * (t / 0.32), clearcoatRoughness: 0.2 })); b.position.set(x, 0.06 + 0.5 * d, z + 0.1); b.rotation.x = -Math.PI / 2 + 0.25; panel.add(b); continue; }
    const f = t - 0.32, p = new THREE.Vector3(x, 0, z).applyAxisAngle(new THREE.Vector3(1, 0, 0), tilt).addScaledVector(n, 0.8 + f * 1.5).addScaledVector(dn, 1.6 * f * f + f * 0.9);
    p.x += s.range(-0.3, 0.3); pts.push([p.x, p.y - f * f * 0.5, p.z]); meta.push({ app: appFor(c, r), t: f });
  }
  relax(pts, 1.06, [0]);
  meta.forEach((m, i) => { const to = pts[i + 1], b = appMarble(m.app, "gloss", to); face(b, cam, [s.range(-0.6, 0.35), s.range(-0.5, 0.5), s.range(-0.6, 0.6)]); const L = 0.1 + m.t * 0.32; const k = streak(b, [to[0], to[1] + L * 1.6, to[2] - L * 0.6], to, 0.72); moving.push(k); out.add(b, k.ghost); });
  const o = orb({ mood: "happy", at: orbAt, facing: [cam[0] - 0.2, cam[1] + 0.4, cam[2]], lean: 0.22 }), ok = streak(o, [orbAt[0] - 0.15, orbAt[1] + 1.5, orbAt[2] - 0.8], orbAt, 0.6); out.add(o, ok.ghost); moving.push(ok);
  // the paper ceiling the trapdoor was cut from, and its ink hinge
  const top = new THREE.Vector3(0, 0, -R * PITCH / 2 - 0.2).applyAxisAngle(new THREE.Vector3(1, 0, 0), tilt), W = C * PITCH + 0.5, D = R * PITCH + 0.5;
  const rod = mesh(new THREE.CylinderGeometry(0.12, 0.12, W, 32), mat(INK, { roughness: 0.35, clearcoat: 0.6 }), [0, top.y + 0.05, top.z]); rod.rotation.z = Math.PI / 2; out.add(rod);
  const cs = roundRect(90, 60, 0.1, 0, 0); cs.holes.push(roundRect(W, D, 0.35, 0, 0, THREE.Path) as unknown as THREE.Path);
  const cg = new THREE.ExtrudeGeometry(cs, { depth: 0.7, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3 }); cg.rotateX(-Math.PI / 2);
  const ceil = mesh(cg, mat("#ECE7DD", { roughness: 1, envMapIntensity: 0.2 }), [0, top.y + 0.1, top.z + D / 2]); ceil.castShadow = false; out.add(ceil);
  return {
    scene: out, shutter: (u) => moving.forEach((m) => m.at(u)),
    cam: { pos: cam, tgt: [0.2, -1.5, 0], fov: 62, roll: 0.24, focus: orbAt, lens: 0.05 },
    mood: { ...PAPER_MOOD, bg: "#EFEBE3", bg2: "#D8CFBF", key: { c: "#ffeed8", i: 2.6, dir: [-0.75, 0.9, 1.1], soft: 0.08 }, dome: { top: "#f1f3ff", side: "#ffeeda", i: 1.1 }, bounce: { c: "#e9dcc6", i: 1.9 }, shadow: { at: [0, -1, 2], area: 9 }, vignette: 0.3 },
  };
};

export const silence = (): World => {
  const at: V3 = [0, 4.1, 0];
  return {
    scene: scene(paperSweep("#F6F4EF", 26, 40, 18), orb({ mood: "startled", look: [0, -0.45], at, facing: [0.4, 3.6, 12], lean: 0.06 })),
    cam: { pos: [0, 4.9, 13.2], tgt: [0, 2.35, 0], fov: 28, focus: at },
    mood: { ...PAPER_MOOD, bg: "#F6F4EF", key: { c: "#fffaf2", i: 1.8, dir: [-0.12, 1, 0.1], soft: 0.055 }, dome: { top: "#ffffff", side: "#fbf8f2", i: 1.5 }, bounce: { c: "#efebe3", i: 0.7 }, shadow: { at: [0, 2, 0], area: 6 }, vignette: 0.08 },
  };
};

export const clink = (): World => {
  const y = PLINTH_H, at: V3 = [0.12, y + JAR.floor + 0.5, 0.25], from: V3 = [0.02, at[1] + 1.5, 0.2], cam = orbit([0, 1.95, 0], 13.2, 10, 11, 25);
  const o = orb({ mood: "happy", at, facing: [cam.pos[0], 1.9, cam.pos[2]], lean: -0.1 }), jar = glassJar(), k = streak(o, from, at, 0.5); jar.position.y = y;
  return {
    scene: scene(paperSweep(), plinth(), jar, o, k.ghost), shutter: k.at,
    cam, probe: { at: [0, 2.2, 0], hide: [o, jar, k.ghost] },
    mood: { ...PAPER_MOOD, shadow: { at: [0, 1.5, 0], area: 6.5 }, vignette: 0.2, bg: "#EFEBE3" },
  };
};

export const FILL: JarBall[] = [
  { app: "spotify" }, { app: "maps" }, { app: "chrome" }, { app: "messages" }, { app: "gallery" }, { app: "whatsapp" }, { app: "youtube" }, { app: "claude" },
  { app: "orb", mood: "happy" }, { app: "photos" }, { app: "clock" }, { app: "phone" }, { app: "instagram" }, { app: "gmail" }, { app: "reddit" },
];
export const jarPhone = (): World => {
  const cam = orbit([-0.25, 2.2, 0], 14.1, 5, 8, 25), y = PLINTH_H, s = seeded("fill"), g = group(plinth()), jar = glassJar(); jar.position.y = y;
  const eye: V3 = [cam.pos[0] + 1.75, cam.pos[1] - y, cam.pos[2]];
  const fill = jarFill(FILL.map((b) => ({ ...b, rot: b.app === "orb" ? [0, 0, -0.1] : [s.range(-0.28, 0.28), s.range(-0.3, 0.3), s.range(-0.4, 0.4)] })), eye); fill.position.y = y; g.add(fill, jar); g.position.x = -1.75;
  const ph = phone("home", 4.5); ph.position.set(2.45, 0.34 + 2.25, 0.75); ph.rotation.y = -0.22;
  const stand = group(mesh(rbox(2.75, 0.4, 1.3, 0.09), inkMat(), [0, 0.2, 0])); stand.position.set(2.45, 0, 0.75); stand.rotation.y = -0.22;
  return {
    scene: scene(paperSweep(), g, ph, stand), cam, probe: { at: [-1.75, 2.4, 0], hide: [fill, jar] },
    mood: { ...PAPER_MOOD, shadow: { at: [1, 1.5, 0], area: 8.5 }, vignette: 0.16 },
  };
};
