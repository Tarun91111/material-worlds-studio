// World 2: sunlit water. App marbles with fins and tails, sand with running light, weeds, bubbles, and the one bubble that takes the Orb along.
import * as THREE from "three";
import type { V3, World } from "../kit/engine";
import { appMarble, ballGeo, group, mat, mesh } from "../kit/parts";
import { canvasTex, fibre } from "../kit/tex";
import { noise2, rng } from "../kit/noise";
import { sdfMesh, smin } from "../kit/sdf";
import { scene } from "../a/common";
import { clamp, ease } from "../film/anim";
import { orbActor } from "../film/orb";
import { toCam } from "../s2/rig";
import { FISH, fishAt } from "./fish";
import { bubAt, bubS, camTank, faceAt, orbTank, T_EYE, turnTank, W_TANK } from "./moves";
import { filmMat } from "./window";

export const clock = { value: 0 };
const CAUS = `float web(vec2 p, float t){ p += 0.55 * vec2(sin(p.y * 1.1 + t), cos(p.x * 1.3 - t * 0.8)); p += 0.3 * vec2(cos(p.y * 2.3 - t * 1.3), sin(p.x * 2.1 + t)); float a = sin(p.x) + sin(dot(p, vec2(0.5, 0.87)) + t * 0.6) + sin(dot(p, vec2(-0.5, 0.87)) - t * 0.5); return pow(clamp(1.0 - abs(a) * 0.62, 0.0, 1.0), 3.0); }
float caus(vec3 w, float t){ vec2 q = w.xz + w.y * vec2(0.35, 0.2); return web(q * 1.9, t * 1.6) * 0.65 + web(q * 3.1 + 4.0, -t * 1.9) * 0.45; }`;
/** sunlight broken up by the waves, on anything that looks up */
export const wet = (m: THREE.MeshPhysicalMaterial, k = 1, sway = 0) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = clock; s.vertexShader = "uniform float uT; varying vec3 vW5; varying vec3 vN5;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n ${sway ? `{ float h = uv.y; vec3 o5 = (modelMatrix * vec4(0.0,0.0,0.0,1.0)).xyz; transformed.x += ${sway.toFixed(2)} * h * h * sin(uT * 1.7 + o5.x * 0.7 + o5.z + h * 2.6); transformed.z += ${(sway * 0.6).toFixed(2)} * h * h * cos(uT * 1.3 + o5.x + h * 2.0); }` : ""}`).replace("#include <project_vertex>", "#include <project_vertex>\n vW5 = (modelMatrix * vec4(transformed, 1.0)).xyz; vN5 = normalize(mat3(modelMatrix) * objectNormal);");
    s.fragmentShader = `uniform float uT; varying vec3 vW5; varying vec3 vN5; ${CAUS}\n` + s.fragmentShader.replace("#include <opaque_fragment>", `outgoingLight += diffuseColor.rgb * vec3(1.0, 0.98, 0.85) * caus(vW5, uT) * ${k.toFixed(2)} * (0.25 + 0.75 * clamp(vN5.y, 0.0, 1.0));\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `wet${k}${sway}`; return m;
};
const finTex = () => canvasTex("fin5", 256, 256, (g) => { const im = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const v = 0.72 + 0.28 * Math.cos(((y / 256) - 0.5) * 60) * (0.4 + (0.6 * x) / 256), i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
/** a thin curved fan in the xy plane, root at the origin, pointing along -x */
const fan = (l: number, a0: number, a1: number, notch: number, bulge = 0.1) => {
  const n = 28, m = 10, p: number[] = [], uv: number[] = [], ix: number[] = [];
  for (let i = 0; i <= n; i++) { const u = i / n, a = a0 + (a1 - a0) * u, r = l * (1 - notch * Math.pow(Math.sin(u * Math.PI), 1.5)) * (1 + 0.03 * Math.cos(u * Math.PI * 14)); for (let j = 0; j <= m; j++) { const v = j / m; p.push(-Math.cos(a) * r * v, Math.sin(a) * r * v, bulge * Math.sin(v * 2.6) * Math.cos(u * 6.28)); uv.push(v, u); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
};
let FG: Record<string, THREE.BufferGeometry> | null = null;
export const fishy = (f: Pick<(typeof FISH)[number], "app" | "fin" | "dir" | "s">) => {
  FG ??= { tail: fan(0.72, -0.85, 0.85, 0.4), top: fan(0.62, -0.35, 0.75, 0.1, 0.03), side: fan(0.42, -0.5, 0.5, 0.05, 0.06), eye: new THREE.SphereGeometry(0.085, 24, 18), pup: new THREE.SphereGeometry(0.05, 20, 14) };
  const m = wet(mat(f.fin, { map: finTex(), roughness: 0.35, clearcoat: 0.6, side: THREE.DoubleSide, emissive: f.fin, emissiveIntensity: 0.22 }), 0.5), ball = appMarble(f.app, "gloss"); wet(ball.material as THREE.MeshPhysicalMaterial, 0.4);
  const tail = mesh(FG.tail, m, [-0.44, 0, 0]), top = mesh(FG.top, m, [0.12, 0.44, 0]), bot = mesh(FG.top, m, [0.05, -0.45, 0]); top.rotation.z = -0.95; bot.rotation.set(Math.PI, 0, 0.95); bot.scale.setScalar(0.7);
  const sides = [1, -1].map((s) => { const q = mesh(FG!.side, m, [-0.02, -0.3, 0.4 * s]); q.rotation.set(s * 0.9, s * 0.5, 0.5); return q; }), o = group(ball, tail, top, bot, ...sides), white = mat("#fffaf0", { roughness: 0.25, clearcoat: 0.6 }), ink = mat("#17120f", { roughness: 0.2, clearcoat: 0.8 });
  for (const z of [1, -1]) o.add(mesh(FG.eye, white, [f.dir * 0.375, 0.17, 0.27 * z]), mesh(FG.pup, ink, [f.dir * 0.415, 0.175, 0.31 * z]));
  o.scale.setScalar(f.s); return { obj: o, tail, sides };
};
export const makeTank = () => {
  const s = scene(), o = orbActor(), R = rng("tank5"), rr = (a: number, b: number) => a + (b - a) * R(); s.add(o.obj);
  // the water behind everything: light above, deep below, the bright skin of the surface overhead
  const back = new THREE.Mesh(new THREE.SphereGeometry(60, 64, 48), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: clock }, vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform float uT; varying vec3 p; ${CAUS} void main(){ vec3 d = normalize(p); vec3 c = mix(vec3(0.030,0.215,0.285), vec3(0.085,0.42,0.47), smoothstep(-0.25, 0.12, d.y)); c = mix(c, vec3(0.30,0.76,0.76), smoothstep(0.08, 0.62, d.y));
      float sun = max(0.0, dot(d, normalize(vec3(-0.35, 0.75, -0.55)))); c += vec3(1.0, 0.95, 0.72) * (0.32 * pow(sun, 7.0) + 0.7 * pow(sun, 60.0)); if (d.y > 0.12) { vec2 q = d.xz / d.y * 5.0; c += vec3(0.8,1.0,0.95) * 0.4 * web(q, uT * 1.3) * smoothstep(0.18, 0.6, d.y); } gl_FragColor = vec4(c, 1.0); }` })); back.renderOrder = -10; back.frustumCulled = false; s.add(back);
  // sand
  const sg = new THREE.PlaneGeometry(70, 60, 260, 220); sg.rotateX(-Math.PI / 2); { const p = sg.getAttribute("position"); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.55 * noise2(x / 6, z / 5, "dune") + 0.07 * Math.sin(z * 4.2 + 1.6 * noise2(x / 2.4, z / 3, "rip") + x * 0.5) + 0.1 * noise2(x / 1.5, z / 1.5, "lump") + 0.02 * z * (z < -8 ? -1 : 0)); } sg.computeVertexNormals(); }
  const ground = (x: number, z: number) => 0.55 * noise2(x / 6, z / 5, "dune") + 0.02 * z * (z < -8 ? -1 : 0);
  const grain = canvasTex("sand5", 512, 512, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 512, 512); const r = rng("sand"); for (let i = 0; i < 26000; i++) { const v = r(); g.fillStyle = v < 0.5 ? "rgba(120,90,50,.20)" : "rgba(255,250,230,.35)"; g.fillRect(r() * 512, r() * 512, 1.4, 1.4); } }); grain.repeat.set(16, 14);
  const sand = mesh(sg, wet(mat("#E3C78F", { map: grain, roughness: 1, envMapIntensity: 0.2 }), 0.85)); sand.castShadow = false; s.add(sand);
  // rocks, corals, weeds
  const rock = (at: V3, r: number, k: string, c = "#6F8A86") => { const g = new THREE.IcosahedronGeometry(r, 24), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), w = 1 + 0.22 * noise2(v.x / r * 1.7 + 5, v.y / r * 1.7 + v.z / r * 1.3, k) + 0.05 * noise2(v.x / r * 7, v.z / r * 7 + v.y / r * 5, k + "b"); v.multiplyScalar(w); p.setXYZ(i, v.x, v.y * 0.75, v.z); } g.computeVertexNormals(); s.add(mesh(g, wet(mat(c, { roughness: 0.95, bumpMap: fibre("rock"), bumpScale: 1.5 }), 0.8), at)); };
  rock([-5.2, 0.5, -2.6], 1.9, "r1"); rock([-7.6, 0.2, -1.2], 1.3, "r2", "#7D9183"); rock([6.2, 0.4, -3.4], 2.2, "r3"); rock([8.6, 0.1, -1.6], 1.2, "r4", "#86977F"); rock([1.4, 0.0, -7], 2.0, "r5"); rock([-1.9, 0.0, 0.2], 0.42, "r6", "#A89F86"); rock([2.9, 0, 0.9], 0.5, "r7", "#93A08E");
  const coral = (at: V3, h: number, c: string, seed: string) => { const r = rng(seed), seg: [V3, V3, number][] = [], grow = (a: V3, d: V3, l: number, w: number, n: number) => { const b: V3 = [a[0] + d[0] * l, a[1] + d[1] * l, a[2] + d[2] * l]; seg.push([a, b, w]); if (n) for (let i = 0; i < 2; i++) { const q = new THREE.Vector3(d[0] + (i ? 1 : -1) * (0.35 + 0.45 * r()), d[1] + 0.25, d[2] + (r() - 0.5) * 0.8).normalize(); grow(b, [q.x, q.y, q.z], l * 0.76, w * 0.82, n - 1); } }; for (let i = 0; i < 4; i++) { const q = new THREE.Vector3((i - 1.5) * 0.55 + (r() - 0.5) * 0.3, 1, (r() - 0.5) * 0.7).normalize(); grow([(i - 1.5) * 0.07 * h, -0.2, 0], [q.x, q.y, q.z], h * 0.3, 0.05 * h, 3); }
    const f = (x: number, y: number, z: number) => seg.reduce((m, [a, b, w]) => { const q = [x - a[0], y - a[1], z - a[2]], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], k = clamp((q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)); return smin(m, Math.hypot(q[0] - d[0] * k, q[1] - d[1] * k, q[2] - d[2] * k) - w, 0.07); }, 9); s.add(mesh(sdfMesh(f, [-h * 0.95, -0.3, -h * 0.6], [h * 0.95, h * 1.2, h * 0.6], 0.055), wet(mat(c, { roughness: 0.75, bumpMap: fibre("coral"), emissive: c, emissiveIntensity: 0.08 }), 0.8), at)); };
  coral([-3.5, 0.1, -0.7], 2.1, "#F2A65A", "c1"); coral([4.2, 0.1, -1.4], 2.5, "#F7B7A3", "c2"); coral([-8.2, 0.3, -4.2], 3, "#F0C75E", "c3"); coral([1.0, 0, -4.4], 1.9, "#8FD3C0", "c4");
  const weed = [wet(mat("#3E9B5F", { roughness: 0.6, side: THREE.DoubleSide, emissive: "#1d6b46", emissiveIntensity: 0.25 }), 0.5, 0.9), wet(mat("#8DB84A", { roughness: 0.6, side: THREE.DoubleSide, emissive: "#4d7a25", emissiveIntensity: 0.25 }), 0.5, 0.9)];
  for (let i = 0; i < 90; i++) { const c = [[-9.5, -4], [-6.4, -4.4], [9.4, -4.6], [7.2, -5.6], [3.6, -8], [-2.8, -8.4], [11.5, -2], [-12, -1.5]][i % 8], x = c[0] + rr(-1.3, 1.3), z = c[1] + rr(-1, 1), h = rr(3, 8.5), g = new THREE.PlaneGeometry(rr(0.22, 0.42), h, 2, 28), p = g.getAttribute("position"), k = rr(0, 6); for (let j = 0; j < p.count; j++) { const y = (p.getY(j) + h / 2) / h; p.setX(j, p.getX(j) * Math.pow(Math.max(0, Math.sin(Math.PI * (0.12 + 0.88 * y))), 0.5) + 0.12 * Math.sin(y * 9 + k)); p.setZ(j, 0.18 * Math.cos(y * 7 + k) + 0.05 * Math.abs(p.getX(j))); p.setY(j, y * h); } g.computeVertexNormals(); const m = mesh(g, weed[i % 3 ? 0 : 1], [x, ground(x, z) - 0.1, z]); m.castShadow = false; m.rotation.y = rr(-0.8, 0.8); s.add(m); }
  // shafts of light
  const rays: THREE.Mesh[] = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(rr(1.2, 3.4), 26), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { k: { value: rr(0.05, 0.1) }, uT: clock, ph: { value: rr(0, 6) } }, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }", fragmentShader: "uniform float k; uniform float uT; uniform float ph; varying vec2 u; void main(){ float x = sin(u.x * 3.1416); gl_FragColor = vec4(vec3(0.85,1.0,0.86) * k * x * x * smoothstep(0.05, 0.75, u.y) * (0.75 + 0.25 * sin(uT * 1.4 + ph)), 1.0); }" })); m.position.set(-9 + i * 2.3 + rr(-0.6, 0.6), 8.5, rr(-8, -2.5)); m.rotation.z = -0.3 + rr(-0.05, 0.05); rays.push(m); s.add(m); }
  const fish = FISH.map((f) => { const a = fishy(f); s.add(a.obj); return { f, ...a }; });
  // bubbles: a cloud torn in with the Orb, and strings rising from the sand
  const film = filmMat(), bg = ballGeo(1, 2, 1, 24), N = 110, bub = new THREE.InstancedMesh(bg, film, N), M = new THREE.Matrix4(); bub.frustumCulled = false; s.add(bub);
  const B = Array.from({ length: N }, (_, i) => ({ burst: i < 64, t: T_EYE + 0.06 + 0.45 * Math.pow(i / 64, 1.2), a: rr(0, 6.28), r: Math.sqrt(rr(0, 1)) * 0.5, s: 0.03 + 0.12 * Math.pow(R(), 2.4), v: rr(1.1, 2.3), x: [-3.2, 3.4, -6.6, 5.6][i % 4] + rr(-0.18, 0.18), z: [-0.2, -0.9, -2, -2.2][i % 4], ph: rr(0, 9), k: rr(0.1, 0.7) }));
  const big = mesh(ballGeo(1, 2, 1, 96), filmMat("#e6fbff", 1.15), [0, 0, 0], false); s.add(big);
  const world: World = { scene: s, cam: { pos: [0, 5, 9], tgt: [0, 5, 0], fov: 52 }, probe: { at: [0, 4.6, 4], hide: [o.obj, big, bub, ...fish.map((f) => f.obj)] }, mood: {
    bg: "#2B8E9B", env: { top: "#d8fff4", mid: "#4fb0b4", bot: "#7d8f6a", i: 0.9, panels: [{ dir: [-0.6, 1, 0.5], w: 9, h: 7, c: "#fffbe6", i: 7 }, { dir: [0.9, 0.3, 0.6], w: 4, h: 9, c: "#bff4f0", i: 2 }] },
    key: { c: "#fff6d8", i: 2.7, dir: [-0.45, 1, 0.55], soft: 0.06 }, dome: { top: "#c9fff2", side: "#7fd6d4", i: 1.35 }, bounce: { c: "#b9a874", i: 0.8 }, fog: ["#2B8E9B", 9, 34], shadow: { at: [0, 3, 0], area: 11 }, vignette: 0.26 } };
  const q = new THREE.Quaternion();
  const update = (t: number): World => {
    clock.value = t; const c = camTank(t), p = orbTank(t); o.obj.position.set(...p); turnTank(t, q); o.obj.quaternion.copy(q); o.face(faceAt(t)); o.obj.visible = t < 39.95;
    fish.forEach(({ f, obj, tail, sides }) => { const a = fishAt(f, t), b = fishAt(f, t + 0.04), dx = b[0] - a[0], dy = b[1] - a[1], w = Math.sin(t * 13 + f.ph); obj.position.set(...a); obj.rotation.set(0, 0.16 * f.dir + 0.07 * w, clamp((dy / Math.max(0.03, Math.abs(dx))) * 0.6, -0.5, 0.5)); obj.scale.set(f.s, f.s, f.s); if (f.dir < 0) { obj.rotation.y += 0; tail.position.x = 0.44; tail.rotation.y = Math.PI + 0.55 * w; } else tail.rotation.y = 0.55 * w; sides.forEach((e, i) => { e.rotation.x = (i ? -1 : 1) * (0.9 + 0.3 * Math.sin(t * 9 + f.ph)); }); });
    B.forEach((b, i) => { let x = 0, y = 0, z = 0, k = b.s; if (b.burst) { const a = t - b.t, h = orbTank(b.t); if (a < 0) k = 0; else { const j = 1 - Math.exp(-3.4 * a); x = h[0] + Math.cos(b.a) * (b.r + 0.75 * b.r * j) + 0.05 * Math.sin(t * 7 + b.ph); y = h[1] + Math.sin(b.a) * b.r + b.v * a * 0.9; z = h[2] + 0.35 + -W_TANK.n[2] * 1.5 * j * b.k; k *= clamp(a / 0.06); if (z > 8.6) k = 0; } } else { y = ((b.v * t + b.ph) % 13); x = b.x + 0.12 * Math.sin(y * 2.2 + b.ph); z = b.z; } M.makeScale(k, k * (1 - 0.12 * Math.sin(t * 15 + b.ph)), k).setPosition(x, y, z); bub.setMatrixAt(i, M); }); bub.instanceMatrix.needsUpdate = true;
    big.position.set(...bubAt(t)); big.scale.set(...bubS(t)); big.visible = t > 38.3; (big.material as THREE.ShaderMaterial).uniforms.k.value = 1.15 * (1 - ease(t, 39.6, 39.85));
    world.cam = toCam(c, t < 38 ? undefined : p); return world;
  };
  return { world, update, big };
};
