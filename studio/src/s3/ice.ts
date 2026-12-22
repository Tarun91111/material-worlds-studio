// R5, in motion: out of the dark, down a frozen waterfall, onto black ice at dawn. The Orb carves a turn and throws ice at the lens, three app marbles race beside it,
// then the sun comes up, the ice ahead softens into warm wax and the Orb sinks into it.
import * as THREE from "three";
import { Mirror, type V3, type World } from "../kit/engine";
import { appMarble, mat, mesh } from "../kit/parts";
import { App } from "../kit/assets";
import { chipGeo, cracks, scratch, ribbon } from "../a/ice";
import { wax } from "../a/lava";
import { scene } from "../a/common";
import { clamp, ease, keys, mix } from "../film/anim";
import { blinks, orbActor, type Face } from "../film/orb";
import { DARK } from "../s2/seams";
import { faceTo, smooth, toCam } from "../s2/rig";
import { frameRig, type Frame, G, put, rand, rollTable, spin, turn, rollAxis } from "./util";

/* ── the Orb's way: a straight fall against the frozen fall, the quarter circle of its foot, then the lake ── */
export const ARC0 = 16.2, WALL_Z = -5.5, ARC_R = 5, V_ARC0 = 15 + G * (ARC0 - 16.1);
const arcTab = (() => { const tab: [number, number][] = [[ARC0, 0]]; let t = ARC0, p = 0; const dt = 1 / 4000; while (p < Math.PI / 2) { const v = Math.sqrt(V_ARC0 * V_ARC0 + 2 * G * ARC_R * Math.sin(p)); p += (v / ARC_R) * dt; t += dt; tab.push([t, Math.min(p, Math.PI / 2)]); } return tab; })();
/** the Orb reaches the lake (bottom of the curve), and its speed there */
export const T_LAKE = arcTab[arcTab.length - 1][0], V_LAKE = Math.sqrt(V_ARC0 * V_ARC0 + 2 * G * ARC_R);
const phiAt = (t: number) => { if (t <= ARC0) return 0; if (t >= T_LAKE) return Math.PI / 2; const i = Math.min(arcTab.length - 2, Math.floor((t - ARC0) * 4000)); const [a, p] = arcTab[i], [b, q] = arcTab[i + 1]; return p + ((q - p) * (t - a)) / (b - a); };
const ARC_LEN = ARC_R * Math.PI / 2;
/** lake path, by distance s from the foot of the fall: 3 straight, a quarter turn of radius 5.4 towards +x, then straight on */
const S1 = 3, TR = 5.4, S2 = S1 + TR * Math.PI / 2;
export const lakeAt = (s: number): V3 => (s < S1 ? [0, 0.5, s] : s < S2 ? [TR - TR * Math.cos((s - S1) / TR), 0.5, S1 + TR * Math.sin((s - S1) / TR)] : [TR + (s - S2), 0.5, S1 + TR]);
export const headingAt = (s: number) => (s < S1 ? 0 : s < S2 ? (s - S1) / TR : Math.PI / 2);
/** forward, outward (away from the turn's centre), up */
export const frameAt = (psi: number): Frame => ({ f: [Math.sin(psi), 0, Math.cos(psi)], r: [-Math.cos(psi), 0, Math.sin(psi)], u: [0, 1, 0] });
const SLOW = 17.53, V_SLOW = 10, TL = SLOW - T_LAKE;
/** distance along the lake; before the foot it counts back along the curve (negative) */
export const sOrb = (t: number) => {
  if (t < T_LAKE) { if (t < ARC0) return -ARC_LEN - (V_ARC0 * (ARC0 - t) - 0.5 * G * (ARC0 - t) ** 2); return -ARC_LEN * (1 - phiAt(t) / (Math.PI / 2)); }
  const x = t - T_LAKE; if (x <= TL) return V_LAKE * x - ((V_LAKE - V_SLOW) * x * x) / (2 * TL);
  return V_LAKE * TL - ((V_LAKE - V_SLOW) * TL) / 2 + V_SLOW * 0.12 * (1 - Math.exp(-(x - TL) / 0.12));
};
export const vOrb = (t: number) => (sOrb(t + 1e-3) - sOrb(t - 1e-3)) / 2e-3;
export const S_END = sOrb(30);
/** sinking into the wax */
export const SINK0 = 17.42, SINK1 = 17.74;
const sink = (t: number) => (t < SINK0 ? 0 : t < SINK1 ? 1.8 * ease(t, SINK0, SINK1, "inn") : 1.8 + 5 * (t - SINK1));
export const orbIce = (t: number): V3 => {
  if (t < ARC0) return [0, 5.5 + V_ARC0 * (ARC0 - t) - 0.5 * G * (ARC0 - t) ** 2, WALL_Z + 0.5];
  if (t < T_LAKE) { const p = phiAt(t); return [0, 5.5 - ARC_R * Math.sin(p), -ARC_R * Math.cos(p)]; }
  const q = lakeAt(sOrb(t)); return [q[0], 0.5 - sink(t), q[2]];
};
export const orbFrame = (t: number): Frame => frameAt(headingAt(Math.max(0, sOrb(t))));
export const POOL = lakeAt(S_END), POOL_R = 2.7;

/* ── the camera, in the Orb's frame (forward, outward, up) ── */
const R0 = Math.atan2(-DARK.forward[0], DARK.forward[2]), cR = Math.cos(R0), sR = Math.sin(R0);
const rot = (v: V3): V3 => [v[0] * cR + v[2] * sR, v[1], -v[0] * sR + v[2] * cR];
const local = (w: V3): V3 => { const v = rot(w); return [v[2], -v[0], v[1]]; }; // world, with "forward" = +z, to (f, r, u) at the start
const D = { off: local(DARK.cam), look: local(DARK.aim), up: local(DARK.up), fov: DARK.fov, lens: DARK.lens };
const camRaw = frameRig([
  { t: 16.1, ...D }, { t: 16.27, ...D },
  { t: 16.45, off: [2.4, 0.7, 1.5], look: [0, 0, 0.15], up: [0, 0, 1], fov: 60, lens: 0.03 },
  { t: 16.63, off: [3.3, 1.15, 0.32], look: [0, 0.05, 0.2], up: [0, 0, 1], fov: 62, lens: 0.03 },
  { t: 16.86, off: [3.0, 1.7, 0.38], look: [0, 0, 0.18], up: [0, 0.1, 1], fov: 62, lens: 0.03 },
  { t: 17.12, off: [2.6, 1.9, 0.45], look: [0, 0, 0.2], up: [0, 0.08, 1], fov: 62, lens: 0.03 },
  { t: 17.28, off: [0.7, 2.6, 0.62], look: [0.3, 0, 0.2], up: [0, 0, 1], fov: 61, lens: 0.03 },
  { t: 17.42, off: [-2.0, 1.5, 0.9], look: [1.2, 0, 0], up: [0, 0, 1], fov: 59 },
  { t: 17.54, off: [-1.9, 0.7, 1.4], look: [1.0, 0, -0.3], up: [0, 0, 1], fov: 58 },
  { t: 17.63, off: [-0.95, 0.25, 1.75], look: [0.3, 0, -0.4], up: [0.4, 0, 1], fov: 58 },
  { t: 17.72, off: [-0.08, 0.02, 1.15], look: [0, 0, 0], up: [1, 0, 0.05], fov: 58 },
  { t: 17.8, off: [0, 0, 1.6], look: [0, 0, 0], up: [1, 0, 0], fov: 58 },
], orbIce, orbFrame);
const camSoft = smooth(camRaw, 16.0, 18.0, 0.035);
/** exact on the seam and for the dive, rounded off in between */
export const camIce = (t: number) => { const k = ease(t, 16.27, 16.36) * (1 - ease(t, 17.6, 17.7)); if (k <= 0) return camRaw(t); const a = camRaw(t), b = camSoft(t); return a.map((v, i) => v + (b[i] - v) * k); };

/* ── the face: wide-eyed in the dark, thrilled on the ice, then drowsy as it sinks ── */
const lx = keys([[16.1, 0], [16.6, 0], [16.9, -0.5], [17.15, -0.3], [17.35, 0.4], [17.6, 0.2], [17.8, 0]]);
const ly = keys([[16.1, DARK.face.look[1]], [16.4, 0.1], [16.62, 0], [17.4, 0], [17.6, 0.5]]);
export const faceIce = (t: number): Face => {
  const look: [number, number] = [lx(t), ly(t)];
  if (t < 16.6) return { look, wide: 1 - ease(t, 16.4, 16.58) * 0.4, open: blinks(t, [16.62]) };
  if (t < 17.56) return { look, happy: true, open: blinks(t, [16.62, 17.56]) };
  return { look, smile: 1, wide: 0, open: Math.min(blinks(t, [17.56]), 0.8) };
};
const SPINS = [spin(orbIce, ARC0, T_LAKE - 0.02, [1, 0, 0], 2), spin(orbIce, T_LAKE, 16.8, [1, 0, 0], 1)]; // on ice it skids through the turn, face to us

/* ── the marbles racing beside it, on lanes inside the turn; they come down the fall with it and run on when the Orb slows ── */
export const RIVALS: { app: App; lane: number; lead: number }[] = [{ app: "chrome", lane: -2.75, lead: 1.2 }, { app: "youtube", lane: -3.6, lead: -1.0 }, { app: "messages", lane: -2.75, lead: -2.6 }];
const sRival = (() => { const hz = 240, t0 = 16.0, n = 2.2 * hz, tab = [0]; for (let i = 1; i <= n; i++) { const t = t0 + i / hz, v = t < 16.9 ? vOrb(t) : Math.max(vOrb(t), mix(vOrb(16.9), 15, ease(t, 16.9, 17.3))); tab.push(tab[i - 1] + v / hz); } const off = sOrb(t0); return (t: number) => { const x = clamp((t - t0) * hz, 0, n - 1.0001), i = Math.floor(x); return off + tab[i] + (tab[i + 1] - tab[i]) * (x - i); }; })();
export const rivalAt = (i: number, t: number): V3 => {
  const R = RIVALS[i], s = sRival(t) + R.lead, F = frameAt(headingAt(Math.max(0, s)));
  if (s < 0) { const p = clamp(1 + s / ARC_LEN) * (Math.PI / 2); return [-R.lane, 5.5 - ARC_R * Math.sin(p) + Math.max(0, -s - ARC_LEN), -ARC_R * Math.cos(p)]; }
  const c = lakeAt(s); return [c[0] + F.r[0] * R.lane, 0.5, c[2] + F.r[2] * R.lane];
};

/* ── the spray: chips leave the contact line while the Orb carves, outwards and up, and come to rest on the ice ── */
const CARVE: [number, number] = [16.68, 17.36];
const carveK = (t: number) => Math.sin(Math.PI * clamp((t - CARVE[0]) / (CARVE[1] - CARVE[0]))) ** 1.5;

export const makeIce = () => {
  const map = cracks(), bump = scratch(); map.repeat.set(5, 5); bump.repeat.set(9, 9);
  const ICE_GLOW = new THREE.Color("#7fb4c0"), WARM = new THREE.Color("#ff9a52");
  const m = mat("#ffffff", { map, roughness: 0.6, bumpMap: bump, bumpScale: 0.25, specularIntensity: 0, emissive: "#7fb4c0", emissiveMap: map, emissiveIntensity: 2.6 });
  const floor = mesh(new THREE.PlaneGeometry(120, 120), m); floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
  const warm = { value: 0 };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 64, 48), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { warm },
    vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform float warm; varying vec3 d; void main(){ vec3 n = normalize(d); float h = max(n.y, 0.0); vec3 hor = vec3(1.0,0.50,0.24), low = vec3(0.20,0.27,0.29), mid = vec3(0.018,0.095,0.135), top = vec3(0.003,0.016,0.028);
      low = mix(low, vec3(0.62,0.33,0.16), warm); mid = mix(mid, vec3(0.20,0.12,0.09), warm); hor = mix(hor, vec3(1.15,0.66,0.30), warm);
      float east = 0.35 + 0.65 * pow(max(dot(normalize(vec3(n.x, 0.0, n.z)), normalize(vec3(0.8, 0.0, -0.6))), 0.0), 3.0); east = mix(east, 0.6 + 0.4 * east, warm);
      vec3 c = mix(low, mid, smoothstep(0.03, 0.2, h)); c = mix(c, top, smoothstep(0.12, 0.62, h)); c = mix(c, hor, east * (1.0 - smoothstep(0.0, 0.15 + 0.1 * warm, h))); gl_FragColor = vec4(c, 1.0); }` })); sky.renderOrder = -10;
  const s = scene(sky, floor);
  // the frozen fall: black ice, upright above y = 5.5, its foot a quarter circle of radius 5.5; exact where the balls run, sinking into the lake with fluted shoulders at both sides
  const Rw = ARC_R + 0.5, prof: [number, number][] = [[1.5, -0.02]]; for (let i = 0; i <= 64; i++) { const a = (i / 64) * (Math.PI / 2); prof.push([-Rw * Math.sin(a), Rw - Rw * Math.cos(a) + 0.003]); }
  for (let i = 1; i <= 10; i++) prof.push([WALL_Z, 5.5 + i * 0.28]); for (let i = 1; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); prof.push([WALL_Z - 0.7 * (1 - Math.cos(a)), 8.3 + 0.7 * Math.sin(a)]); } prof.push([-9, 9.2], [-14, 7], [-20, -0.1]);
  const NX = 420, X0 = -17, X1 = 20, wp: number[] = [], wu: number[] = [], wi: number[] = [], M = prof.length; let len = 0;
  const wob = (x: number) => 0.5 + 0.28 * Math.sin(x * 2.3 + 1) + 0.22 * Math.sin(x * 5.1) * Math.sin(x * 0.7 + 2);
  prof.forEach(([z, y], j) => { if (j) len += Math.hypot(z - prof[j - 1][0], y - prof[j - 1][1]); for (let i = 0; i <= NX; i++) { const x = X0 + ((X1 - X0) * i) / NX, off = clamp(Math.max(-1.1 - x, x - 4.3) / 1.2), side = ease(x, -13 - wob(x * 0.4), -1.6 - wob(x * 0.6)) * (1 - ease(x, 5.2 + wob(x * 0.5), 15 + wob(x * 0.3) * 2)), up = clamp(y / 5); wp.push(x, y > 0 ? y * side * (1 - 0.05 * off * wob(x * 1.7) * up) - 0.02 * (1 - side) : y, z - 0.75 * off * up * wob(x)); wu.push(x / 9, len / 9); if (j && i) { const p = (j - 1) * (NX + 1) + i, q = p + NX + 1; wi.push(p - 1, p, q - 1, p, q, q - 1); } } });
  const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute("uv", new THREE.Float32BufferAttribute(wu, 2)); wg.setIndex(wi); wg.computeVertexNormals();
  const wmap = map.clone(); wmap.repeat.set(1, 1); wmap.needsUpdate = true;
  const wall = mesh(wg, mat("#ffffff", { map: wmap, roughness: 0.34, clearcoat: 0.25, clearcoatRoughness: 0.12, specularIntensity: 0.12, emissive: "#6fa3b0", emissiveMap: wmap, emissiveIntensity: 1.7, envMapIntensity: 0.3, side: THREE.DoubleSide })); s.add(wall);
  // the cut the Orb leaves on the lake, drawn as far as it has gone
  const pts: [number, number][] = []; for (let i = 0; i <= 400; i++) { const q = lakeAt((S_END * i) / 400); pts.push([q[0], q[2]]); }
  const white = mat("#dff0f2", { roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }), cut = mesh(ribbon(pts, (u) => 0.05 + 0.11 * Math.sin(Math.PI * clamp(u * 1.6)) ** 0.5, 0.004), white); cut.castShadow = false; s.add(cut);
  // the Orb and the racers
  const o = orbActor(); s.add(o.obj);
  const rivals = RIVALS.map((r) => appMarble(r.app, "gloss")); s.add(...rivals);
  const rolls = rivals.map((b, i) => { const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.2, 0.5 - i * 0.4, 0.2)); return rollTable((t) => rivalAt(i, t), 16.0, 18.0, q0); });
  // spray
  const N = 4600, im = new THREE.InstancedMesh(chipGeo(), mat("#eef9fb", { roughness: 0.12, clearcoat: 1, flatShading: true, emissive: "#9fc9d2", emissiveIntensity: 0.16 }), N); im.castShadow = false; im.frustumCulled = false; s.add(im);
  const R = rand(51), cdf: number[] = [0], K = 400; for (let i = 1; i <= K; i++) cdf.push(cdf[i - 1] + carveK(CARVE[0] + ((CARVE[1] - CARVE[0]) * i) / K));
  const tOf = (u: number) => { const x = u * cdf[K]; let i = 0; while (i < K && cdf[i + 1] < x) i++; return CARVE[0] + ((CARVE[1] - CARVE[0]) * (i + (x - cdf[i]) / (cdf[i + 1] - cdf[i] || 1))) / K; };
  const GC = 15, chips = Array.from({ length: N }, () => {
    const tb = tOf(R()), F = orbFrame(tb), p = orbIce(tb), v0 = vOrb(tb), side = 1.4 + 6 * R() ** 1.3, fw = v0 * (0.25 + 0.55 * R()), up = 1.0 + 4.6 * R() ** 1.5;
    let v: V3 = [F.r[0] * side + F.f[0] * fw, up, F.r[2] * side + F.f[2] * fw]; const p0: V3 = [p[0] + F.r[0] * 0.28 + (R() - 0.5) * 0.1, 0.02, p[2] + F.r[2] * 0.28 + (R() - 0.5) * 0.1];
    if (R() < 0.2) { const c = camIce(tb), to = 3.5 + 5 * R(), L = Math.hypot(c[0] - p[0], c[2] - p[2]); v = [F.f[0] * v0 + ((c[0] - p[0]) / L) * to + (R() - 0.5) * 2.4, 1.6 + 2.6 * R(), F.f[2] * v0 + ((c[2] - p[2]) / L) * to + (R() - 0.5) * 2.4]; } // a handful flies at the lens
    return { tb, p0, v, land: (2 * v[1]) / GC, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 6, R() * 6, R() * 6)), k: (0.007 + 0.021 * R() ** 3) * (1 + R() * 0.5) };
  });
  const T = new THREE.Matrix4(), q = new THREE.Vector3(), sc = new THREE.Vector3();
  const spray = (t: number) => { chips.forEach((c, i) => { const x = t - c.tb; if (x < 0) { im.setMatrixAt(i, T.compose(q.set(0, -50, 0), c.q, sc.setScalar(0.0001))); return; } const xl = Math.min(x, c.land), slide = Math.max(0, x - c.land), fr = 0.35 * (1 - Math.exp(-slide / 0.25)); q.set(c.p0[0] + c.v[0] * (xl + fr), Math.max(0.012, c.p0[1] + c.v[1] * xl - 0.5 * GC * xl * xl), c.p0[2] + c.v[2] * (xl + fr)); im.setMatrixAt(i, T.compose(q, c.q, sc.setScalar(c.k))); }); im.instanceMatrix.needsUpdate = true; };
  // the wax that the ice turns into, ahead of the Orb, and the ring it makes as the Orb goes in
  const W = wax(), PR = { value: 0.01 }, base = W.onBeforeCompile; W.color.set("#C9692A"); W.roughness = 0.5; W.clearcoat = 0.25; W.clearcoatRoughness = 0.35; W.envMapIntensity = 0.2; W.transparent = true; W.depthWrite = false; W.customProgramCacheKey = () => "meltwax";
  W.onBeforeCompile = (sh, r) => {
    base(sh, r); sh.uniforms.PR = PR;
    const mask = `uniform float PR; float melt(vec2 p){ float a = atan(p.y, p.x), e = PR * (1.0 + 0.10 * sin(a * 3.0 + 1.0) + 0.07 * sin(a * 5.0 + PR) + 0.04 * sin(a * 9.0 - PR * 2.0)); return 1.0 - smoothstep(e * 0.62, e, length(p)); }\n`;
    sh.vertexShader = mask + "varying vec2 vM;\n" + sh.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position; vM = position.xy; transformed.z += 0.16 * melt(position.xy) * (1.0 + 0.35 * sin(position.x * 2.1) * cos(position.y * 1.7));");
    sh.fragmentShader = mask + "varying vec2 vM;\n" + sh.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight *= 0.62; diffuseColor.a = melt(vM);\n#include <opaque_fragment>");
  };
  const pool = mesh(new THREE.PlaneGeometry(18, 18, 160, 160), W, [POOL[0], 0.006, POOL[2]]); pool.rotation.x = -Math.PI / 2; pool.castShadow = false; s.add(pool);
  // far shore
  const S = rand(7), F2 = 300, firs = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 7), mat("#0c1d22", { roughness: 1 }), F2);
  for (let i = 0; i < F2; i++) { const h = 2 + S() * 3.4, a = (i / F2) * Math.PI * 2, rr = 46 + S() * 6; firs.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * rr + 4, h / 2 - 0.1, Math.sin(a) * rr + 4), new THREE.Quaternion(), new THREE.Vector3(1.6 + S(), h, 1.6))); }
  firs.castShadow = false; firs.frustumCulled = false; s.add(firs);

  const mood: World["mood"] = {
    bg: "#0c2a38", bg2: "#f3c9a0",
    env: { top: "#0f3344", mid: "#e2b48c", bot: "#04090b", i: 0.9, panels: [{ dir: [-0.8, 0.9, 0.8], w: 8, h: 8, c: "#e6f6ff", i: 3.2 }, { dir: [0.9, 0.25, -0.7], w: 14, h: 3, c: "#ffc58a", i: 6 }, { dir: [-0.8, 0.5, 0.9], w: 3, h: 9, c: "#bfe3f0", i: 2 }] },
    key: { c: "#ffcf9c", i: 3.2, dir: [0.8, 0.42, -0.6], soft: 0.03 }, dome: { top: "#8fc0d6", side: "#c9b9a8", i: 0.95 }, rim: { c: "#e4f5ff", i: 1.5, dir: [-0.6, 0.8, 1] },
    fog: ["#7d5b45", 16, 90], shadow: { at: [0, 0, 0], area: 8 }, vignette: 0.35, exposure: 1.05,
  };
  const world: World = { scene: s, mirrors: [new Mirror(m, floor, 0, 0.008, 1, 0.08)], probe: { at: [2, 1.2, 4], hide: [o.obj, im, floor, ...rivals, pool] }, cam: { pos: [0, 2, 5], tgt: [0, 0, 0], fov: 60 }, mood };
  const qo = new THREE.Quaternion(), qr = new THREE.Quaternion();
  const update = (t: number): World => {
    const c = camIce(t); if (t > 17.5) c[1] = Math.max(0.42, c[1]); const p = orbIce(t), eye: V3 = [c[0], c[1], c[2]];
    faceTo(p, eye, [c[6], c[7], c[8]], t < 16.5 ? DARK.lean * (1 - ease(t, 16.25, 16.5)) : -0.22 * ease(t, 16.62, 16.8) * (1 - ease(t, 17.3, 17.5)), qo); turn(qo, t, SPINS);
    put(o.obj, p, qo); o.face(faceIce(t));
    rivals.forEach((b, i) => { b.position.set(...rivalAt(i, t)); rolls[i](t, qr); b.quaternion.copy(qr); });
    spray(t);
    const sNow = Math.max(0, sOrb(t)); cut.geometry.setDrawRange(0, Math.floor((clamp(sNow / S_END) * 400)) * 6);
    // sunrise and melt
    const w = ease(t, 17.05, 17.6); warm.value = w; m.emissive.copy(ICE_GLOW).lerp(WARM, w * 0.55); m.emissiveIntensity = mix(2.6, 2.2, w);
    (s.fog as THREE.Fog | null)?.color.set("#7d5b45").lerp(new THREE.Color("#c27a45"), w);
    PR.value = 0.01 + POOL_R * ease(t, 17.02, 17.45) + 5 * ease(t, 17.45, 17.74); pool.visible = t > 17.02;
    mood.shadow = { at: [p[0], 0, p[2]], area: 7 }; mood.vignette = 0.35; mood.exposure = 1.05;
    world.cam = toCam(c, p); return world;
  };
  return { world, update, orb: o };
};
