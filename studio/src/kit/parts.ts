// The cast: app marble, app tile, the Orb, the hero jar on its plinth, the phone, the paper sweep.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { App, tex } from "./assets";
import { canvasTex, fibre } from "./tex";
import { CREAM, INK, PAPER, RED } from "./palette";
import type { V3 } from "./engine";
import { JAR_SETTLED } from "./settled";

export const RAD = 0.5; // every marble and the Orb
type P = THREE.MeshPhysicalMaterialParameters;
export const mat = (color: THREE.ColorRepresentation, o: P = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, ...o });
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], at: V3 = [0, 0, 0], shadow = true) => { const o = new THREE.Mesh(g, m); o.position.set(...at); o.castShadow = o.receiveShadow = shadow; return o; };
export const group = (...o: THREE.Object3D[]) => { const g = new THREE.Group(); if (o.length) g.add(...o); return g; };
export const rbox = (w: number, h: number, d: number, r: number, s = 5) => new RoundedBoxGeometry(w, h, d, s, r);

/* ── ball ─────────────────────────────────────────────── */
/** Sphere in two halves. UV is an azimuthal map around +z (front) and -z (back), so a picture sits flat on the face of the ball. `n` > 2 squares it off towards a tile. */
export const ballGeo = (r = RAD, n = 2, depth = 1, seg = 64) => {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], ix: number[] = [], A = seg, B = seg / 2;
  for (const side of [1, -1]) {
    const o = pos.length / 3;
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) {
      const t = (j / B) * (Math.PI / 2), f = (i / A) * Math.PI * 2, d = [Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f), Math.cos(t) * side];
      const k = Math.pow(Math.abs(d[0]) ** n + Math.abs(d[1]) ** n + Math.abs(d[2] / depth) ** n, -1 / n), p = d.map((v) => v * k);
      pos.push(p[0] * r, p[1] * r, p[2] * r);
      const g = [Math.sign(p[0]) * Math.abs(p[0]) ** (n - 1), Math.sign(p[1]) * Math.abs(p[1]) ** (n - 1), (Math.sign(p[2]) * Math.abs(p[2] / depth) ** (n - 1)) / depth], L = Math.hypot(...g); nor.push(g[0] / L, g[1] / L, g[2] / L);
      const q = t / (Math.PI / 2), mix = Math.min(1, (n - 2) / 6), ax = q * Math.cos(f) * (1 - mix) + p[0] * 0.74 * mix, ay = q * Math.sin(f) * (1 - mix) + p[1] * 0.74 * mix;
      uv.push(0.5 + 0.5 * ax * side, 0.5 + 0.5 * ay);
    }
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = o + j * (A + 1) + i, b = a + 1, c = a + A + 1, e = c + 1; if (side > 0) ix.push(a, c, b, b, c, e); else ix.push(a, b, c, b, e, c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
};
let BALL: THREE.BufferGeometry | null = null;
const ball = () => (BALL ??= ballGeo());

/** How a world re-skins a marble. Pass a name or your own physical-material settings. */
export const SKINS: Record<string, P> = {
  gloss: { roughness: 0.38, specularIntensity: 0.5, clearcoat: 0.8, clearcoatRoughness: 0.03 },
  matte: { roughness: 0.92, bumpScale: 0.6 },
  satin: { roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35 },
  metal: { roughness: 0.22, metalness: 0.75, clearcoat: 0.6 },
  glass: { roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0, transmission: 0.45, thickness: 0.6, ior: 1.45 },
};
export type Skin = keyof typeof SKINS | P;
/** App marble: icon on +z (and on the back), centre at the origin. */
export const appMarble = (app: App, skin: Skin = "gloss", at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) => {
  const s = typeof skin === "object" ? skin : SKINS[skin];
  const m = mesh(ball(), mat("#ffffff", { map: tex(`ball/${app}`), ...s }), at); m.rotation.set(...rot); return m;
};
/** Square app tile lying flat (icon faces +y), centre at the origin, matte card. */
export const appTile = (app: App | "orb", size = 1, h = 0.12) => {
  const r = 0.23 * size, sh = roundRect(size, size, r), g = new THREE.ExtrudeGeometry(sh, { depth: h - 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelOffset: -0.02, bevelSegments: 4, curveSegments: 20 });
  const uv = g.getAttribute("uv"), p = g.getAttribute("position"); for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / size + 0.5, p.getY(i) / size + 0.5);
  g.translate(0, 0, -h / 2); g.rotateX(-Math.PI / 2);
  const map = app === "orb" ? orbTexture("asleep", [0, 0], true) : tileTex(app);
  return mesh(g, mat("#ffffff", { map, roughness: 1, bumpMap: fibre("card"), bumpScale: 0.5, envMapIntensity: 0.3 }));
};
/** the icon printed on card: white behind see-through icons, colours a touch faded, as ink on paper is */
const tileTex = (app: App) => canvasTex(`tile-${app}`, 512, 512, (g) => { g.fillStyle = "#fbf8f2"; g.fillRect(0, 0, 512, 512); g.filter = "saturate(.82) brightness(1.02)"; g.drawImage(tex(`tile/${app}`).image as CanvasImageSource, 0, 0, 512, 512); g.filter = "none"; g.fillStyle = "rgba(239,235,227,.10)"; g.fillRect(0, 0, 512, 512); }, true, false);

export const roundRect = (w: number, h: number, r: number, cx = 0, cy = 0, S: typeof THREE.Shape | typeof THREE.Path = THREE.Shape) => {
  const s = new S() as THREE.Shape, x = cx - w / 2, y = cy - h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false); return s;
};

/* ── the Orb ──────────────────────────────────────────── */
export type OrbMood = "calm" | "startled" | "happy" | "asleep";
/** paint under the gloss: a little deeper than RED, so that it reads as RED once lit */
const ORB_BASE = "#C8241D";
/** look: x right, y up, each -1..1 */
export const orbTexture = (mood: OrbMood, look: [number, number] = [0, 0], flat = false) => canvasTex(`orb-${mood}-${look.join()}-${flat}`, 2048, 2048, (g) => {
  const R = flat ? 1024 * 1.05 : 1024, X = (v: number) => 1024 + v * R, Y = (v: number) => 1024 - v * R;
  g.fillStyle = ORB_BASE; g.fillRect(0, 0, 2048, 2048);
  const ink = "#1d1014", sp = 0.235, ey = 0.13, lx = look[0], ly = look[1];
  const oval = (x: number, y: number, a: number, b: number, c: string) => { g.fillStyle = c; g.beginPath(); g.ellipse(X(x), Y(y), a * R, b * R, 0, 0, Math.PI * 2); g.fill(); };
  g.lineCap = "round"; g.lineJoin = "round";
  for (const s of [-1, 1]) {
    const x = s * sp + lx * 0.05, y = ey + ly * 0.05;
    if (mood === "asleep") { g.strokeStyle = ink; g.lineWidth = 0.04 * R; g.beginPath(); g.arc(X(x), Y(y + 0.03), 0.105 * R, Math.PI * 0.12, Math.PI * 0.88); g.stroke(); continue; }
    if (mood === "happy") { g.strokeStyle = CREAM; g.lineWidth = 0.062 * R; g.beginPath(); g.arc(X(x), Y(y - 0.07), 0.13 * R, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); continue; }
    const st = mood === "startled", a = st ? 0.185 : 0.158, b = st ? 0.225 : 0.185, p = st ? 0.078 : 0.105;
    oval(x, y, a, b, CREAM);
    const px = x + lx * (a - p) * 0.8, py = y + ly * (b - p) * 0.8;
    oval(px, py, p, p * 1.08, ink); oval(px - p * 0.32, py + p * 0.4, p * 0.33, p * 0.33, "#ffffff");
  }
  const mx = lx * 0.05, my = -0.2 + ly * 0.04;
  g.strokeStyle = mood === "asleep" ? ink : CREAM; g.lineWidth = 0.036 * R;
  if (mood === "asleep") { g.beginPath(); g.moveTo(X(mx - 0.06), Y(my)); g.lineTo(X(mx + 0.06), Y(my)); g.stroke(); }
  if (mood === "calm") { g.beginPath(); g.arc(X(mx), Y(my + 0.11), 0.125 * R, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
  if (mood === "startled") oval(mx, my - 0.06, 0.052, 0.068, "#4a0d10");
  if (mood === "happy") { g.fillStyle = "#4a0d10"; g.beginPath(); g.arc(X(mx), Y(my + 0.07), 0.155 * R, 0, Math.PI); g.closePath(); g.fill(); g.save(); g.clip(); oval(mx, my - 0.1, 0.1, 0.07, "#f0897c"); g.restore(); g.strokeStyle = CREAM; g.lineWidth = 0.02 * R; g.beginPath(); g.arc(X(mx), Y(my + 0.07), 0.155 * R, 0, Math.PI); g.closePath(); g.stroke(); }
}, true, false);
export const ORB_SKIN: P = { roughness: 0.38, specularIntensity: 0.5, clearcoat: 0.85, clearcoatRoughness: 0.03 };
let ORBBACK: THREE.MeshPhysicalMaterial | null = null;
/** The Orb: the face looks along `facing` (a world point it turns towards, default +z). `lean` rolls the head. */
export const orb = (o: { mood?: OrbMood; look?: [number, number]; at?: V3; facing?: V3; lean?: number; skin?: P; geo?: THREE.BufferGeometry } = {}) => {
  const face = mat("#ffffff", { map: orbTexture(o.mood ?? "calm", o.look), ...ORB_SKIN, ...o.skin });
  const g = o.geo ?? ballGeo(RAD, 2, 1, 128), n = g.index!.count / 2;
  if (!g.groups.length) { g.addGroup(0, n, 0); g.addGroup(n, n, 1); }
  ORBBACK = mat(ORB_BASE, { ...ORB_SKIN, ...o.skin });
  const m = mesh(g, [face, ORBBACK], o.at ?? [0, 0, 0]);
  if (o.facing) m.lookAt(...o.facing);
  if (o.lean) m.rotateZ(o.lean);
  return m;
};

/* ── ground ───────────────────────────────────────────── */
/** Endless paper sweep: floor at y = 0 that curves up into a wall behind the scene. */
export const paperSweep = (color = PAPER, back = 26, wall = 40, rad = 16, half = 90) => {
  const pts: [number, number][] = [[70, 0], [-back + rad, 0]]; for (let i = 1; i <= 40; i++) { const a = (i / 40) * (Math.PI / 2); pts.push([-back + rad - Math.sin(a) * rad, rad - Math.cos(a) * rad]); } pts.push([-back, wall]);
  const pos: number[] = [], ix: number[] = [], uv: number[] = []; let L = 0;
  pts.forEach(([z, y], i) => { if (i) L += Math.hypot(z - pts[i - 1][0], y - pts[i - 1][1]); pos.push(-half, y, z, half, y, z); uv.push(-half / 3, L / 3, half / 3, L / 3); if (i) { const a = (i - 1) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const m = mesh(g, mat(color, { roughness: 1, envMapIntensity: 0.25, side: THREE.DoubleSide })); m.castShadow = false; return m;
};

/* ── plinth and jar ───────────────────────────────────── */
export const lathe = (pts: [number, number][], seg = 128) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n = 10): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
export const inkMat = () => mat("#0a090d", { roughness: 0.5, clearcoat: 0.28, clearcoatRoughness: 0.12, specularIntensity: 0.25, envMapIntensity: 0.6 });
export const PLINTH_H = 0.42;
/** Ink plinth with the red ring; top at y = PLINTH_H. */
export const plinth = (r = 2.5) => {
  const b = 0.07, H = PLINTH_H;
  const body = lathe([[0, 0], [r - 0.05, 0], ...arc(r - 0.05, 0.05, 0.05, -Math.PI / 2, 0, 5), ...arc(r - b, H - b, b, 0, Math.PI / 2, 10), [0, H]], 192);
  const ink = inkMat();
  const ring = mesh(new THREE.TorusGeometry(r - 0.3, 0.028, 16, 192), mat(RED, { roughness: 0.4, clearcoat: 0.6 }), [0, H + 0.002, 0]); ring.rotation.x = Math.PI / 2;
  return group(mesh(body, ink), ring);
};
/** inner radius, inner floor height above the plinth top */
export const JAR = { inner: 1.52, wall: 0.09, floor: 0.17, h: 3.9, neck: 1.28 };
/**
 * Clear glass jar standing on y = 0 (its own base). Two shells: a refracting outer wall, and an inner wall that only reflects.
 * The dark and bright edges come from the environment, so give the mood a dark side and at least one tall softbox.
 */
export const glassJar = () => {
  const R = JAR.inner + JAR.wall, H = JAR.h, N = JAR.neck, w = JAR.wall, f = JAR.floor;
  const outer: [number, number][] = [[0, 0.03], [R - 0.42, 0.03], ...arc(R - 0.32, 0.1, 0.1, -Math.PI / 2, -Math.PI / 2 + 0.01, 1), ...arc(R - 0.3, 0.3, 0.3, -Math.PI / 2, 0, 16), [R, H - 1.0], ...arc(R - 0.5, H - 1.0, 0.5, 0, Math.PI * 0.3, 14), ...arc(N + 0.25, H - 0.42, 0.2, Math.PI * 1.3, Math.PI, 8).map(([x, y]) => [Math.max(N + 0.05, x), y] as [number, number]), [N + 0.05, H - 0.22]];
  const rim: [number, number][] = arc(N + 0.03, H - 0.1, 0.13, -Math.PI * 0.75, Math.PI * 1.25, 28);
  const inner: [number, number][] = [[N - 0.05, H - 0.2], [N - 0.05, H - 0.42], ...arc(R - 0.5, H - 1.0, 0.5 - w, Math.PI * 0.3, 0, 14), [R - w, 0.6], ...arc(R - w - 0.42, f + 0.42, 0.42, 0, -Math.PI / 2, 16), [0, f]];
  const glass = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0, transmission: 1, thickness: 0.16, ior: 1.5, attenuationColor: "#cfe3dc", attenuationDistance: 3.2, envMapIntensity: 0.6, specularIntensity: 1 });
  const film = glassFilm(), o = mesh(lathe(outer), glass), i = mesh(lathe(inner), film), l = mesh(lathe(rim, 160), glass.clone());
  (l.material as THREE.MeshPhysicalMaterial).thickness = 0.3; (l.material as THREE.MeshPhysicalMaterial).side = THREE.DoubleSide;
  const back = mesh(lathe(outer), glassFilm(THREE.BackSide));
  o.renderOrder = 10; l.renderOrder = 11; i.renderOrder = 9; back.renderOrder = 8;
  const edge = mesh(lathe(outer), glassEdge()), edge2 = mesh(lathe(rim, 160), glassEdge(0.6)); edge.renderOrder = 12; edge2.renderOrder = 13;
  const g = group(back, i, o, l, edge, edge2); g.traverse((m) => { m.castShadow = false; m.receiveShadow = false; });
  return g;
};
/** glass that only shows its reflections: Fresnel-weighted environment, added over what is behind */
export const glassFilm = (side: THREE.Side = THREE.FrontSide, k = 1) => new THREE.MeshPhysicalMaterial({ color: "#000000", roughness: 0, metalness: 0, ior: 1.5, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, side, envMapIntensity: 0.36 * k, specularIntensity: 1 });

/** clear glass goes dark and green-grey where you look along it: that line is what makes it read on paper */
export const glassEdge = (k = 0.85, color = "#3d4d46", pow = 2.5) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(color) }, k: { value: k }, p: { value: pow } },
  vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 m = modelViewMatrix * vec4(position,1.0); vN = normalMatrix * normal; vV = -m.xyz; gl_Position = projectionMatrix * m; }",
  fragmentShader: "uniform vec3 c; uniform float k; uniform float p; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), p); gl_FragColor = vec4(c, f * k); }" });

export type JarBall = { app: App | "orb"; mood?: OrbMood; look?: [number, number]; rot?: V3 };
/** The hero jar: 15 balls at rest (14 apps and the Orb), icons turned to the camera at `face`. Stands on y = 0; use heroJar() for jar + plinth. */
export const jarFill = (balls: JarBall[], face: V3, skin: Skin = "gloss") => group(...balls.map((b, i) => {
  const [x, y, z] = JAR_SETTLED[i], at: V3 = [x, y + JAR.floor, z];
  const m = b.app === "orb" ? orb({ mood: b.mood ?? "happy", look: b.look, at }) : appMarble(b.app, skin, at);
  m.lookAt(...face); const r = b.rot ?? [0, 0, 0]; m.rotateY(r[1]); m.rotateX(r[0]); m.rotateZ(r[2]); return m;
}));

/* ── phone ────────────────────────────────────────────── */
/** Plain modern Android phone, screen towards +z, centre at the origin, `h` tall (screen 1080 x 2400, as the captures; no camera hole, it would cover the app's tab pill). `screen` is an asset name, or your own screen material (film/clip.ts). */
export const phone = (screen: string | THREE.Material, h = 5) => {
  const b = 0.075 * (h / 5), H = h - b * 2, W = (H * 1080) / 2400, w = W + b * 2, r = 0.36 * (h / 5), d = 0.27 * (h / 5);
  const ext = (W0: number, H0: number, r0: number, D: number, bev: number) => { const g = new THREE.ExtrudeGeometry(roundRect(W0, H0, r0), { depth: D - bev * 2, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelOffset: -bev, bevelSegments: 6, curveSegments: 32 }); g.translate(0, 0, -D / 2 + bev); return g; };
  const frame = mesh(ext(w, h, r, d, 0.05 * (h / 5)), mat("#3b3a42", { metalness: 0.9, roughness: 0.28 }));
  const black = mesh(ext(w - 0.045, h - 0.045, r - 0.022, 0.03, 0.008), mat("#050507", { roughness: 0.08, clearcoat: 1 }), [0, 0, d / 2 - 0.004]);
  const sg = new THREE.ShapeGeometry(roundRect(W, H, r - b), 32), uv = sg.getAttribute("uv"), p = sg.getAttribute("position"); for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H + 0.5);
  const scr = mesh(sg, typeof screen !== "string" ? screen : new THREE.MeshPhysicalMaterial({ color: "#000", emissive: "#fff", emissiveMap: tex(screen), roughness: 0.05, specularIntensity: 0.35, envMapIntensity: 0.3 }), [0, 0, d / 2 + 0.02]); scr.castShadow = false;
  const key = (y: number, l: number) => mesh(rbox(0.05, l, d * 0.42, 0.02), mat("#3b3a42", { metalness: 0.9, roughness: 0.3 }), [w / 2 + 0.004, y, 0]);
  return group(frame, black, scr, key(h * 0.17, h * 0.13), key(h * 0.04, h * 0.075));
};
