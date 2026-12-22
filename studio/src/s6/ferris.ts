// World 7: a Ferris wheel at dusk. Everything stands on one round island (radius 6.6), so part 7 can put it in a glass globe as it is.
import * as THREE from "three";
import type { App } from "../kit/assets";
import type { V3, World } from "../kit/engine";
import { appMarble, ballGeo, group, lathe, mat, mesh, rbox } from "../kit/parts";
import { wood } from "../kit/tex";
import { rng } from "../kit/noise";
import { scene } from "../a/common";
import { ease } from "../film/anim";
import { orbActor } from "../film/orb";
import { toCam } from "../s2/rig";
import { cabin, camF, faceAt, orbF, T_GO, turnF, WHEEL, wheelTurn } from "./moves";
import { bulbs, cord, knot, rod } from "./util";

const CAB: string[] = ["#2f8f86", "#e39a35", "#2f8f86", "#d96f4e", "#e39a35", "#2f8f86", "#d96f4e", "#e39a35", "#2f8f86", "#e39a35"];
export const RIDE_APPS: (App | null)[] = [null, "chrome", "messages", "photos", "whatsapp", "maps", "calendar", "youtube", "claude", "gmail"];
export const ISLAND = { r: 6.6, floor: 0 };
/** a striped cone roof with a scalloped edge */
const canopy = (r: number, h: number, a: string, b: string, n = 12) => {
  const g = group(), p: number[][] = [[], []], S = 8; const at = (u: number, f: number): V3 => { const w = (u / (Math.PI * 2)) * n, sc = Math.abs(Math.sin(w * Math.PI)), R = r * Math.pow(f, 0.86) * 1, y = h * (1 - f) ; return [Math.cos(u) * R, y - (f > 0.999 ? 0.05 * sc : 0), Math.sin(u) * R]; };
  for (let i = 0; i < n; i++) for (let k = 0; k < S; k++) { const u0 = ((i + k / S) / n) * Math.PI * 2, u1 = ((i + (k + 1) / S) / n) * Math.PI * 2, l = p[i % 2]; for (let j = 0; j < 6; j++) { const A = at(u0, j / 6), B = at(u1, j / 6), C = at(u0, (j + 1) / 6), E = at(u1, (j + 1) / 6); l.push(...A, ...B, ...C, ...B, ...E, ...C); }
    const d = (u: number, x: number): V3 => { const q = at(u, 1), sc = Math.abs(Math.sin((u / (Math.PI * 2)) * n * Math.PI)); return [q[0] * 1.01, h * 0 - x * (0.07 + 0.09 * sc), q[2] * 1.01]; }; const A = d(u0, 0), B = d(u1, 0), C = d(u0, 1), E = d(u1, 1); l.push(...A, ...B, ...C, ...B, ...E, ...C); }
  [a, b].forEach((c, i) => { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(p[i], 3)); q.computeVertexNormals(); g.add(mesh(q, mat(c, { roughness: 0.6, clearcoat: 0.2, side: THREE.DoubleSide }))); }); return g;
};
/** the whole fairground. `pose(turn)` turns the wheel; the cabins keep hanging. Cabin 0 is empty for the Orb unless `first` is given */
export const ferris = (first?: App) => {
  const obj = group(), wheel = group(), hub = WHEEL.hub, R = WHEEL.r, Z = 0.4, ZB = -1.32, cream = mat("#efe3cc", { roughness: 0.42, clearcoat: 0.4 }), navy = mat("#29405c", { roughness: 0.45, clearcoat: 0.35 }), brass = mat("#cf9f4b", { metalness: 1, roughness: 0.25 });
  // island: dark grass edge, wooden boards on top
  const bd = wood("board6", "#a4754a", "#5d3a20", 1), top = bd.clone(); top.needsUpdate = true; top.repeat.set(1.6, 1.6);
  obj.add(mesh(lathe([[0, -0.75], [5.6, -0.75], [6.35, -0.5], [6.6, -0.2], [6.58, -0.06], [6.45, 0], [0, 0]], 160), mat("#3c5a3c", { roughness: 0.95 })), mesh(lathe([[0, 0.09], [5.35, 0.09], [5.42, 0.05], [5.42, -0.02]], 160), mat("#ffffff", { map: top, roughness: 0.6, clearcoat: 0.15 })));
  // legs
  for (const [z, y] of [[-2.9, -2.05], [1.75, 1.15]]) { for (const x of [-2.25, 2.25]) obj.add(rod([x, 0.1, z], [0, hub[1], y], 0.115, navy)); const k = 2.2 / hub[1], w = 2.25 * (1 - k), e = z + (y - z) * k; obj.add(rod([-w, 2.2, e], [w, 2.2, e], 0.07, navy)); }
  obj.add(rod([0, hub[1], -2.2], [0, hub[1], 1.3], 0.17, brass)); for (const z of [-0.85, 1.1]) { const h = mesh(lathe([[0, 0.12], [0.42, 0.1], [0.5, 0], [0.42, -0.1], [0, -0.12]], 48), navy, [0, hub[1], z]); h.rotation.x = Math.PI / 2; obj.add(h); const st = mesh(ballGeo(0.2, 2, 0.5, 32), brass, [0, hub[1], z + 0.13]); obj.add(st); }
  obj.add(mesh(rbox(5.6, 0.2, 3.9, 0.08), cream, [0, 0.16, 0]));
  // wheel
  wheel.position.set(...hub); obj.add(wheel); const lamps: V3[] = [];
  for (const z of [ZB - Z, ZB + Z]) { for (const [r, w] of [[R, 0.062], [R - 0.62, 0.04], [1.15, 0.045]] as const) wheel.add(mesh(new THREE.TorusGeometry(r, w, 12, 160), cream, [0, 0, z])); const s = Math.sign(z - ZB);
    for (let i = 0; i < WHEEL.n; i++) { const a = (i / WHEEL.n) * Math.PI * 2 + Math.PI / 2, b = a + Math.PI / WHEEL.n, c = b + Math.PI / WHEEL.n, P = (x: number, r: number): V3 => [Math.cos(x) * r, Math.sin(x) * r, z]; wheel.add(rod(P(a, 0.3), P(a, R), 0.034, cream), rod(P(a, R - 0.62), P(b, R), 0.022, cream), rod(P(b, R), P(c, R - 0.62), 0.022, cream)); for (const r of [1.55, 1.98, 2.41, 2.84]) lamps.push([Math.cos(a) * r, Math.sin(a) * r, z + s * 0.075]); }
    for (let i = 0; i < 50; i++) { const a = (i / 50) * Math.PI * 2 + Math.PI / 2; lamps.push([Math.cos(a) * R, Math.sin(a) * R, z + s * 0.1]); } }
  wheel.add(bulbs(lamps, 0.052)); for (let i = 0; i < WHEEL.n; i++) { const a = (i / WHEEL.n) * Math.PI * 2 + Math.PI / 2; wheel.add(rod([Math.cos(a) * R, Math.sin(a) * R, ZB - Z], [Math.cos(a) * R, Math.sin(a) * R, 0.1], 0.05, brass)); }
  // cabins: an open tub, four thin posts, a striped roof
  const cabs = Array.from({ length: WHEEL.n }, (_, i) => { const g = group(), c = CAB[i], tub = lathe([[0, -0.66], [0.32, -0.66], [0.54, -0.56], [0.64, -0.42], [0.665, -0.31], [0.63, -0.29], [0.6, -0.41], [0.49, -0.49], [0.28, -0.56], [0, -0.56]], 48); g.add(mesh(tub, mat(c, { roughness: 0.4, clearcoat: 0.6, side: THREE.DoubleSide }))); const rim = mesh(new THREE.TorusGeometry(0.648, 0.03, 10, 64), brass, [0, -0.295, 0]); rim.rotation.x = Math.PI / 2; g.add(rim);
    for (const a of [0.62, 2.52, 3.76, 5.66]) g.add(rod([Math.cos(a) * 0.64, -0.24, Math.sin(a) * 0.64], [Math.cos(a) * 0.62, 0.82, Math.sin(a) * 0.62], 0.02, brass)); const cp = canopy(0.78, 0.34, c, "#f6ead2"); cp.position.y = 0.8; g.add(cp, mesh(ballGeo(0.06, 2, 1, 16), brass, [0, 1.15, 0]));
    const app = i ? RIDE_APPS[i] : first ?? null, m = app ? appMarble(app, "gloss") : null; if (m) g.add(m); obj.add(g); return { g, m }; });
  // small fair round it: tents, a ticket house, lamp posts with strings of bulbs
  const tent = (x: number, z: number, r: number, h: number, c: string) => { const g = group(mesh(lathe([[0, 0], [r * 0.86, 0], [r * 0.86, h], [0, h]], 32), mat("#f1e4ca", { roughness: 0.8 }))), k = canopy(r, h * 0.95, c, "#f6ead2", 14); k.position.y = h; g.add(k, mesh(ballGeo(0.06, 2, 1, 12), brass, [0, h * 1.95 + 0.04, 0])); const dr = mesh(rbox(r * 0.6, h * 0.72, 0.1, 0.04), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb65c").multiplyScalar(0.9) }), [0, h * 0.37, r * 0.84]); dr.castShadow = false; g.add(dr); g.position.set(x, 0.05, z); g.lookAt(x * 1.0, 0.05, z + 20); obj.add(g); };
  tent(-4.4, -2.3, 1.0, 0.95, "#2f8f86"); tent(4.3, -2.5, 1.12, 1.05, "#d96f4e"); tent(-2.6, -4.3, 0.85, 0.85, "#e39a35"); tent(2.5, -4.5, 0.85, 0.85, "#2f8f86"); tent(4.75, 1.0, 0.72, 0.8, "#e39a35"); tent(-4.85, 0.9, 0.68, 0.75, "#d96f4e");
  const posts: V3[] = [-150, -110, -70, -30, 22, 158].map((a) => [Math.cos((a * Math.PI) / 180) * 5.75, 2.1, Math.sin((a * Math.PI) / 180) * 5.75]), str: V3[] = []; posts.forEach((p, i) => { obj.add(rod([p[0], 0, p[2]], p, 0.045, navy)); if (i > 4) return; const n = i === 4 ? posts[0] : posts[i + 1]; if (i === 4) return; const f = (k: number): V3 => [p[0] + (n[0] - p[0]) * k, 2.08 - 1.9 * k * (1 - k), p[2] + (n[2] - p[2]) * k], w = cord(16, 0.012, navy); w.set(f); obj.add(w.o); for (let j = 1; j < 12; j++) { const q = f(j / 12); str.push([q[0], q[1] - 0.06, q[2]]); } }); obj.add(bulbs(str, 0.05));
  const edge: V3[] = Array.from({ length: 44 }, (_, i) => { const a = (i / 44) * Math.PI * 2; return [Math.cos(a) * 5.62, 0.1, Math.sin(a) * 5.62]; }); obj.add(bulbs(edge, 0.05));
  // the bulbs' light on everything
  for (const [p, k] of [[[0, hub[1] + 0.6, 4.2], 30], [[-3.4, 1.7, 2.6], 7], [[3.4, 1.7, 2.6], 7]] as [V3, number][]) { const l = new THREE.PointLight("#ffb765", k, 11, 1.7); l.position.set(...p); obj.add(l); }
  const pose = (a: number, eye: V3 = [0, 5, 40], t = 0) => { wheel.rotation.z = a; cabs.forEach(({ g, m }, i) => { const b = Math.PI / 2 + a + (i * Math.PI * 2) / WHEEL.n; g.position.set(hub[0] + R * Math.cos(b), hub[1] + R * Math.sin(b) - WHEEL.drop, 0); g.rotation.z = 0.045 * Math.sin(t * 3 + i * 1.9); if (m) m.rotation.set(-0.06, Math.atan2(eye[0] - g.position.x, eye[2]) * 0.8, 0); }); };
  pose(0); return { obj, wheel, cabs, pose };
};
/** the evening round it: sky, stars, hills. Not needed in a globe */
const dusk = () => {
  const g = group(), sky = new THREE.Mesh(new THREE.SphereGeometry(170, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "varying vec3 p; void main(){ vec3 d = normalize(p); float h = d.y; vec3 a = vec3(1.0,0.43,0.13), b = vec3(0.60,0.25,0.19), c = vec3(0.075,0.115,0.225), e = vec3(0.014,0.028,0.075); vec3 k = mix(a, b, smoothstep(-0.03, 0.10, h)); k = mix(k, c, smoothstep(0.06, 0.27, h)); k = mix(k, e, smoothstep(0.24, 0.7, h)); k *= 0.72 + 0.28 * smoothstep(0.6, -0.6, d.x); gl_FragColor = vec4(k, 1.0); }" })); sky.renderOrder = -10; sky.frustumCulled = false; g.add(sky);
  const R = rng("dusk6"), N = 420, st = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), N), M = new THREE.Matrix4(); for (let i = 0; i < N; i++) { const h = 0.26 + 0.7 * R(), a = R() * 6.283, c = Math.sqrt(1 - h * h), k = 0.07 + 0.13 * Math.pow(R(), 6); st.setMatrixAt(i, M.makeScale(k, k, k).setPosition(140 * c * Math.cos(a), 140 * h, 140 * c * Math.sin(a))); st.setColorAt(i, new THREE.Color("#fff0dc").multiplyScalar((0.35 + 0.9 * R()) * Math.min(1, (h - 0.2) * 4))); } st.frustumCulled = false; g.add(st);
  for (const [d, c, y, s] of [[95, "#6b3a30", 2.6, 1], [70, "#352c32", -0.6, 5]] as const) { const p: number[] = [], n = 220; for (let i = 0; i < n; i++) { const f = (j: number): V3 => { const a = (j / n) * Math.PI * 2; return [Math.cos(a) * d, y + 3.2 * Math.sin(a * 5 + s) + 1.9 * Math.sin(a * 11 + s * 2) + 0.8 * Math.sin(a * 23), Math.sin(a) * d]; }, A = f(i), B = f((i + 1) % n); p.push(...A, ...B, A[0], -40, A[2], ...B, B[0], -40, B[2], A[0], -40, A[2]); } const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, toneMapped: false, fog: false })); m.frustumCulled = false; g.add(m); }
  const T: V3[] = Array.from({ length: 70 }, () => { const a = -Math.PI * (0.05 + 0.9 * R()), d = 62 + 6 * R(); return [Math.cos(a) * d, -1.6 + 2.6 * R() * R(), Math.sin(a) * d]; }); g.add(bulbs(T, 0.11, "#ffb765", 1.2));
  const T2: V3[] = Array.from({ length: 150 }, () => { const a = -Math.PI * (0.02 + 0.96 * R()), d = 16 + 46 * Math.sqrt(R()); return [Math.cos(a) * d, -0.7 + 0.25 * R(), Math.sin(a) * d]; }); g.add(bulbs(T2, 0.055, "#ffb765", 1.3));
  const land = new THREE.Mesh(new THREE.CircleGeometry(72, 96), new THREE.ShaderMaterial({ toneMapped: false, vertexShader: "varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }", fragmentShader: "varying vec2 q; void main(){ gl_FragColor = vec4(mix(vec3(0.0065,0.0105,0.019), vec3(0.036,0.025,0.032), smoothstep(8.0, 62.0, length(q))), 1.0); }" })); land.rotation.x = -Math.PI / 2; land.position.y = -0.8; g.add(land); return g;
};
export const DUSK_MOOD: World["mood"] = {
  bg: "#141c30", env: { top: "#1b2c4c", mid: "#6d4436", bot: "#241a1c", i: 1, panels: [{ dir: [-1, 0.3, 0.6], w: 9, h: 9, c: "#ffae6b", i: 4.2 }, { dir: [0.9, 0.8, 0.5], w: 5, h: 10, c: "#a9c4ee", i: 2.2 }] },
  key: { c: "#ffb67a", i: 2.3, dir: [-1, 0.55, 0.85], soft: 0.09 }, dome: { top: "#8fa9d8", side: "#b98a86", i: 0.72 }, rim: { c: "#ff9a55", i: 0.9, dir: [0.3, 0.25, -1] }, shadow: { at: [0, 4.6, 0], area: 9 }, vignette: 0.24 };
export const makeFerris = () => {
  const s = scene(), F = ferris(), o = orbActor(), q = new THREE.Quaternion(), D = dusk(); for (const m of o.obj.material as THREE.MeshPhysicalMaterial[]) { m.emissive.set("#ff2a18"); m.emissiveIntensity = 0.07; } s.add(D, F.obj, o.obj); const kn = knot("#b81f19", 1.15), st = cord(16, 0.013, mat("#f7f3ea", { roughness: 0.8 })); s.add(kn, st.o);
  const world: World = { scene: s, cam: { pos: [0, 5, 16], tgt: [0, 5, 0], fov: 40 }, probe: { at: [0, 5.2, 4.5], hide: [o.obj, F.obj, kn, st.o] }, mood: { ...DUSK_MOOD, vignette: 0.14 } };
  const update = (t: number): World => { const c = camF(t), p = orbF(t); F.pose(wheelTurn(t), [c[0], c[1], c[2]], t); o.obj.position.set(...p); turnF(t, q); o.obj.quaternion.copy(q); const g = 1 - ease(t, 48.0, 48.4); o.obj.scale.set(1 + 0.12 * g, 1 + 0.19 * g, 1 + 0.12 * g); o.face(faceAt(t));
    kn.visible = st.o.visible = g > 0.02; const y0 = p[1] - 0.5 * (1 + 0.19 * g); kn.position.set(p[0], y0, p[2]); kn.scale.setScalar(Math.max(0.01, g)); st.set((u) => [p[0] + 0.12 * u * Math.sin(u * 5 - t * 4), y0 - 0.12 * g - u * 1.35 * g, p[2] + 0.08 * u * Math.cos(u * 4 - t * 3)]);
    world.mood.vignette = 0.14 + 0.1 * ease(t, 48, 48.7); world.cam = toCam(c, p); return world; };
  return { world, update, orb: o, ferris: F, evening: D };
};
export { cabin, T_GO };
