// World 3: a tiny solar system. A sun of molten gold, app-marble planets on brass orbits, and one broad ring that turns and carries the Orb.
import * as THREE from "three";
import type { World } from "../kit/engine";
import { appMarble, ballGeo, mat, mesh } from "../kit/parts";
import { BRASS } from "../kit/palette";
import { canvasTex } from "../kit/tex";
import { rng } from "../kit/noise";
import { scene } from "../a/common";
import { ease } from "../film/anim";
import { orbActor } from "../film/orb";
import { toCam } from "../s2/rig";
import { PLANETS, planetAt } from "./planets";
import { camSpace, faceAt, orbSpace, rideTurn, RING, turnSpace } from "./moves";
const GRAD = "float h(vec3 p){ p = fract(p * vec3(0.1031,0.1030,0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); } float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }";
export const SUN_R = 1.18;
/** dust and ice in fine grooves: u across the ring, v round it */
const ringTex = () => canvasTex("ring5", 256, 4096, (g) => {
  const im = g.createImageData(256, 4096), r = rng("ring"), band = Array.from({ length: 256 }, (_, x) => { const u = x / 255; return 0.62 + 0.2 * Math.sin(u * 23) + 0.12 * Math.sin(u * 61 + 1) + 0.16 * (r() - 0.5); }), arcs = Array.from({ length: 1400 }, () => [Math.floor(r() * 256), r() * 4096, 30 + r() * 260, r() - 0.45]);
  const add = new Float32Array(256 * 4096); for (const [x, y, l, k] of arcs) for (let j = 0; j < l; j++) add[((Math.floor(y + j) % 4096) * 256) + x] += k * 0.5 * Math.sin((j / l) * Math.PI);
  const A = [122, 74, 38], B = [255, 226, 170]; for (let y = 0; y < 4096; y++) for (let x = 0; x < 256; x++) { const u = x / 255, gap = Math.abs(u - 0.2) < 0.016 || Math.abs(u - 0.82) < 0.02, v = Math.min(1, Math.max(0, band[x] + add[y * 256 + x])), i = (y * 256 + x) * 4; for (let c = 0; c < 3; c++) im.data[i + c] = A[c] + (B[c] - A[c]) * v; im.data[i + 3] = gap ? 0 : 255; }
  g.putImageData(im, 0, 0); });
export const makeSpace = () => {
  const s = scene(), o = orbActor(), R = rng("space5"), clock = { value: 0 }; s.add(o.obj); for (const m of o.obj.material as THREE.MeshPhysicalMaterial[]) { m.emissive.set("#ff2a18"); m.emissiveIntensity = 0.1; }
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }", fragmentShader: `varying vec3 p; ${GRAD} void main(){ float b = dot(p, normalize(vec3(0.35, 0.8, 0.3))); float m = exp(-b * b * 9.0) * (0.45 + 0.55 * n3(p * 5.0) * n3(p * 11.0 + 3.0) * 2.2); vec3 c = vec3(0.0035, 0.0060, 0.0125) + vec3(0.008, 0.017, 0.028) * m + vec3(0.022, 0.014, 0.006) * m * m * n3(p * 8.0); gl_FragColor = vec4(c, 1.0); }` })); sky.renderOrder = -10; sky.frustumCulled = false; s.add(sky);
  const N = 1500, star = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), N), M = new THREE.Matrix4(); for (let i = 0; i < N; i++) { const z = R() * 2 - 1, a = R() * 6.283, h = Math.sqrt(1 - z * z), k = 0.055 + 0.16 * Math.pow(R(), 9), v = 0.5 + 1.5 * Math.pow(R(), 3); star.setMatrixAt(i, M.makeScale(k, k, k).setPosition(110 * h * Math.cos(a), 110 * z, 110 * h * Math.sin(a))); star.setColorAt(i, new THREE.Color(R() < 0.3 ? "#ffd9a8" : "#dfeaff").multiplyScalar(v)); } star.frustumCulled = false; s.add(star);
  const sunU = { uT: clock, on: { value: 1 } }, sun = new THREE.Mesh(ballGeo(SUN_R, 2, 1, 128), new THREE.ShaderMaterial({ toneMapped: false, uniforms: sunU, vertexShader: "varying vec3 p; varying vec3 vN; varying vec3 vV; void main(){ p = position; vec4 m = modelViewMatrix * vec4(position,1.0); vN = normalMatrix * normal; vV = -m.xyz; gl_Position = projectionMatrix * m; }",
    fragmentShader: `uniform float uT; uniform float on; varying vec3 p; varying vec3 vN; varying vec3 vV; ${GRAD} void main(){ float nv = max(0.0, dot(normalize(vN), normalize(vV))); vec3 q = p * 3.2; q += 0.7 * vec3(n3(q * 1.3 + uT * 0.5), n3(q * 1.3 + 7.0 - uT * 0.4), n3(q * 1.3 + 13.0)); float f = n3(q * 1.6 + uT * 0.35) * 0.55 + n3(q * 4.1 - uT * 0.6) * 0.3 + n3(q * 9.0) * 0.15; float k = clamp(f * 1.5 - 0.28 + 0.34 * nv, 0.0, 1.0);
      vec3 c = mix(vec3(0.92, 0.22, 0.015), vec3(1.35, 0.62, 0.08), smoothstep(0.1, 0.5, k)); c = mix(c, vec3(1.9, 1.42, 0.62), smoothstep(0.48, 0.95, k)); c += vec3(1.1, 0.5, 0.1) * pow(1.0 - nv, 3.0); gl_FragColor = vec4(c * on, 1.0); }` })); s.add(sun);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: sunU, vertexShader: "varying vec2 u; void main(){ u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }", fragmentShader: `uniform float on; varying vec2 u; void main(){ float d = length(u) * 4.5 - ${SUN_R.toFixed(2)}; float g = d < 0.0 ? 0.0 : 0.42 * exp(-d * 2.6) + 0.10 * exp(-d * 0.95); g *= smoothstep(1.0, 0.6, length(u)); gl_FragColor = vec4(vec3(1.0, 0.56, 0.18) * g * on, 1.0); }` })); s.add(halo);
  const lamp = new THREE.PointLight("#ffc98a", 30, 0, 1.6); s.add(lamp);
  const brass = mat(BRASS, { metalness: 1, roughness: 0.25 }), wire = (r: number, w = 0.022) => { const m = mesh(new THREE.TorusGeometry(r, w, 12, 320), brass); m.rotation.x = Math.PI / 2; m.castShadow = false; s.add(m); }; [2.12, 5.1, 6.7, 8.5, 10.4].forEach((r) => wire(r)); [RING.r - RING.w, RING.r + RING.w].forEach((r) => wire(r, 0.035));
  // the ring that turns
  const flat = (r0: number, r1: number, y: number, up: boolean) => { const n = 256, p: number[] = [], uv: number[] = [], no: number[] = [], ix: number[] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; for (const k of [0, 1]) { const r = k ? r1 : r0; p.push(Math.cos(a) * r, y, Math.sin(a) * r); uv.push(k, i / n); no.push(0, up ? 1 : -1, 0); } if (i < n) { const b = i * 2; if (up) ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); else ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute(no, 3)); g.setIndex(ix); return g; };
  const rt = ringTex(), rm = mat("#ffffff", { map: rt, alphaTest: 0.5, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.3, bumpMap: rt, bumpScale: 1.2, side: THREE.DoubleSide }), disc = new THREE.Group(); disc.add(mesh(flat(RING.r - RING.w, RING.r + RING.w, RING.top, true), rm), mesh(flat(RING.r - RING.w, RING.r + RING.w, -0.02, false), rm)); s.add(disc);
  // loose stones along both edges, so the turning can be seen
  const rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat("#D8B98A", { roughness: 0.9, flatShading: true }), 420), E = new THREE.Euler(); rocks.castShadow = rocks.receiveShadow = true; for (let i = 0; i < 420; i++) { const a = R() * 6.283, side = R() < 0.5 ? -1 : 1, r = RING.r + side * (RING.w + 0.05 + 0.32 * Math.pow(R(), 2)), k = 0.016 + 0.036 * Math.pow(R(), 3); M.makeRotationFromEuler(E.set(R() * 6, R() * 6, 0)).scale(new THREE.Vector3(k, k * 0.8, k)).setPosition(Math.cos(a) * r, 0.02 + (R() - 0.5) * 0.12, Math.sin(a) * r); rocks.setMatrixAt(i, M); } disc.add(rocks);
  const ps = PLANETS.map((p) => { const m = appMarble(p.app, "gloss"); m.scale.setScalar(p.s * 1.0); s.add(m); let ring: THREE.Mesh | undefined; if (p.ring) { ring = mesh(flat(0.5 * p.s * 1.35, 0.5 * p.s * 2.05, 0, true), mat(p.ring, { map: rt, alphaTest: 0.5, roughness: 0.6, side: THREE.DoubleSide })); s.add(ring); } return { p, m, ring }; });
  const world: World = { scene: s, cam: { pos: [0, 5, 9], tgt: [0, 0, 0], fov: 46 }, probe: { at: [0, 2.4, 4], hide: [o.obj, halo] }, mood: {
    bg: "#04060b", env: { top: "#1c2a3c", mid: "#0c1420", bot: "#080a10", i: 1, panels: [{ dir: [-0.8, 0.9, 1], w: 9, h: 9, c: "#eaf2ff", i: 4.5 }, { dir: [1, 0.2, 0.7], w: 2.5, h: 12, c: "#9fc4e8", i: 2.2 }] },
    key: { c: "#e6eeff", i: 2.5, dir: [-0.5, 0.75, 1], soft: 0.07 }, dome: { top: "#a8c0e0", side: "#5d7391", i: 0.6 }, shadow: { at: [0, 0, 0], area: 9 }, vignette: 0.3 } };
  const q = new THREE.Quaternion(), tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, 0, 0.3));
  const update = (t: number): World => {
    clock.value = t; const c = camSpace(t), p = orbSpace(t); o.obj.position.set(...p); turnSpace(t, q); o.obj.quaternion.copy(q); o.face(faceAt(t));
    disc.rotation.y = rideTurn(t) + 0.0; sun.rotation.y = 0.35 * (t - 40); halo.position.set(0, 0, 0); halo.lookAt(c[0], c[1], c[2]); const on = ease(t, 39.3, 39.75); sunU.on.value = 0.08 + 0.92 * on; lamp.intensity = 30 * on;
    ps.forEach(({ p: a, m, ring }) => { const w = planetAt(a, t); m.position.set(...w); m.lookAt(c[0], c[1], c[2]); m.rotateY(0.35 * Math.sin(t * 0.9 + a.a)); if (ring) { ring.position.set(...w); ring.quaternion.copy(tilt); } });
    world.cam = toCam(c, p); return world;
  };
  return { world, update, orb: o };
};
