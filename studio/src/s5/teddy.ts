// Plush bears with real pile: one skin mesh, then many thin shells of hairs above it.
import * as THREE from "three";
import { mat, mesh, group, lathe } from "../kit/parts";
import { sdfMesh, type Sdf } from "../kit/sdf";
import { fibre } from "../kit/tex";
import { bodySdf, BTN, EYE_AZ, eyeLocal, HEAD_AT, headSdf, PANE } from "./shape";

const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** per point: how light the cloth is (muzzle, inner ear, soles), how long the hair, how far the nearest eye */
type Look = (x: number, y: number, z: number) => [number, number, number];
const skin = (f: Sdf, lo: [number, number, number], hi: [number, number, number], look: Look, step = 0.085) => {
  const g = sdfMesh(f, lo, hi, step), p = g.getAttribute("position"), a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) a.set(look(p.getX(i), p.getY(i), p.getZ(i)), i * 3); g.setAttribute("aL", new THREE.BufferAttribute(a, 3)); return g;
};
const eyes = [-1, 1].map((s) => eyeLocal(s).p);
let GEO: { head: THREE.BufferGeometry; body: THREE.BufferGeometry } | null = null;
const geos = () => (GEO ??= {
  head: skin(headSdf, [-3.1, -2.6, -2.6], [3.1, 2.9, 3], (x, y, z) => {
    const muz = 1 - sm(0.92, 1.08, Math.hypot(x / 1.06, (y + 0.72) / 0.82, (z - 1.75) / 1.05)), ear = z > 0 ? 1 - sm(0.5, 0.6, Math.hypot(Math.abs(x) - 1.76, y - 1.62)) : 0;
    const eye = Math.min(...eyes.map((e) => Math.hypot(x - e[0], y - e[1], z - e[2]))); return [Math.max(muz, ear), 1 - 0.45 * Math.max(muz, ear), eye];
  }),
  body: skin(bodySdf, [-3.2, -0.3, -2], [3.2, 4.4, 3.8], (x, y, z) => { const sole = sm(2.98, 3.1, z) * (1 - sm(0.52, 0.62, Math.hypot((Math.abs(x) - 1.95) / 1, (y - 0.98) / 1.15))); return [Math.max(sole, 0.7 * (1 - sm(0.95, 1.15, Math.hypot(x / 1.0, (y - 1.75) / 1.15))) * sm(0.9, 1.2, z)), 1 - 0.7 * sole, 9]; }),
});
const HASH = "vec3 h3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }";
const furMat = (base: string, light: string, shells: boolean, len: number, dens: number, eR: number) => {
  const m = mat("#ffffff", { roughness: 0.95, specularIntensity: 0.25, envMapIntensity: 0.35, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(light) });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { cA: { value: new THREE.Color(base) }, cB: { value: new THREE.Color(light) }, eR: { value: eR } });
    s.vertexShader = `attribute vec3 aL; uniform float eR; ${shells ? "attribute float aH;" : "const float aH = 0.0;"} varying vec3 vP0; varying vec3 vN0; varying vec3 vK;\n` + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      vP0 = position; vN0 = normal; vK = vec3(aL.xy, aH); float hl = aL.y * max(0.06, smoothstep(eR - 0.1, eR + 0.5, aL.z)); float lm = 0.82 + 0.18 * sin(position.x * 5.1 + sin(position.y * 4.3)) * sin(position.z * 4.7 + position.y * 2.1);
      transformed += (normal * aH + vec3(0.0, -0.42, 0.0) * aH * aH) * ${len.toFixed(3)} * hl * lm;`);
    s.fragmentShader = `uniform vec3 cA; uniform vec3 cB; varying vec3 vP0; varying vec3 vN0; varying vec3 vK; ${HASH}\n` + s.fragmentShader.replace("#include <color_fragment>", `
      { float H = vK.z; vec3 N = normalize(vN0), q = vP0 * ${dens.toFixed(1)}; q += 0.55 * H * vec3(sin(vP0.y * 9.0 + vP0.z * 5.0), sin(vP0.z * 8.0), sin(vP0.x * 9.0 + vP0.y * 4.0)); vec3 id = floor(q), r = h3(id + 11.0), c = id + 0.5 + (r - 0.5) * 0.6, d = q - c; d -= N * dot(d, N);
        float top = 0.5 + 0.5 * r.z; ${shells ? "if (H > top || length(d) > 0.72 * (1.0 - 0.75 * H / top)) discard;" : ""}
        diffuseColor.rgb = mix(cA, cB, vK.x) * (0.86 + 0.28 * r.x) * mix(${shells ? "0.42" : "0.4"}, 1.16, pow(H, 0.75)); }`);
  };
  m.customProgramCacheKey = () => `fur${shells}${len}${dens}`; return m;
};
const furry = (g: THREE.BufferGeometry, base: string, light: string, n: number, len: number, eR = 0) => {
  const b = mesh(g, furMat(base, light, false, len, 21, eR)), sg = new THREE.InstancedBufferGeometry(); sg.index = g.index; for (const k of ["position", "normal", "aL"]) sg.setAttribute(k, g.getAttribute(k));
  sg.instanceCount = n; sg.setAttribute("aH", new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n }, (_, i) => (i + 1) / n)), 1));
  const h = new THREE.Mesh(sg, furMat(base, light, true, len, 21, eR)); h.receiveShadow = true; h.castShadow = false; h.frustumCulled = false; return group(b, h);
};
/** a sewn button, looking along +z: rim and dish. The hero's dish is left out, it is the window */
export const button = (dish = true) => {
  const m = mat("#1a1210", { roughness: 0.42, specularIntensity: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.22, envMapIntensity: 0.6 }), pts: [number, number][] = [[PANE, 0], [PANE, 0.05], [PANE + 0.02, 0.1], [PANE + 0.055, 0.125], [BTN - 0.045, 0.12], [BTN - 0.01, 0.08], [BTN, 0], [BTN, -0.14], [0, -0.14]];
  const g = lathe(pts, 96); g.rotateX(Math.PI / 2); (m as THREE.Material).side = THREE.DoubleSide; const rim = mesh(g, m), out = group(rim); out.scale.z = 1;
  const face = group(); if (dish) { const hole = mat("#050303", { roughness: 1 }), thread = mat("#d9b98a", { roughness: 0.9, bumpMap: fibre("thread") }); face.add(mesh(new THREE.CircleGeometry(PANE + 0.01, 64), mat("#1c1412", { roughness: 0.6, specularIntensity: 0.2, envMapIntensity: 0.3 }), [0, 0, 0.004]));
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) face.add(mesh(new THREE.CircleGeometry(0.062, 24), hole, [x * 0.13, y * 0.13, 0.008], false));
    for (const a of [1, -1]) { const t = mesh(new THREE.CapsuleGeometry(0.03, 0.34, 6, 12), thread, [0, 0, 0.026]); t.rotation.z = (a * Math.PI) / 4; face.add(t); } }
  out.add(face); return { obj: out, face };
};
export type Bear = { at: [number, number, number]; s: number; yaw: number; tilt: number; roll?: number; base: string; light: string; bow: string; shells?: number; /** button size, 1 = the hero's */ eyes?: number };
export const teddy = (b: Bear) => {
  const g = geos(), n = b.shells ?? 14, len = 0.2, eS = b.eyes ?? 0.7, body = furry(g.body, b.base, b.light, n, len), hd = group(furry(g.head, b.base, b.light, n, len, BTN * eS)), ink = mat("#2a1710", { roughness: 0.55, bumpMap: fibre("stitch"), bumpScale: 1.2, clearcoat: 0.2 });
  const nose = mesh(new THREE.SphereGeometry(1, 48, 32), ink, [0, -0.36, 2.5]); nose.scale.set(0.36, 0.25, 0.17); hd.add(nose);
  const thread = (pts: [number, number, number][]) => hd.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, 0.035, 8), ink));
  thread([[0, -0.55, 2.6], [0, -0.8, 2.62], [0, -0.95, 2.58]]); thread([[-0.42, -0.98, 2.42], [-0.22, -1.12, 2.5], [0, -0.95, 2.58], [0.22, -1.12, 2.5], [0.42, -0.98, 2.42]]);
  const btn = [-1, 1].map((s) => { const e = eyeLocal(s), q = button(true); q.obj.position.set(...e.p); q.obj.scale.setScalar(eS); q.obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...e.n)); hd.add(q.obj); return q; });
  hd.position.set(...HEAD_AT); hd.rotation.set(-b.tilt, 0, b.roll ?? 0, "YXZ");
  // the ribbon: a band round the neck and two loops
  const silk = mat(b.bow, { roughness: 0.45, sheen: 0.8, sheenRoughness: 0.35, sheenColor: new THREE.Color("#ffffff"), side: THREE.DoubleSide, bumpMap: fibre("silk"), bumpScale: 0.25 }), bow = group();
  const band = mesh(new THREE.TorusGeometry(1.32, 0.2, 20, 80), silk, [0, 3.18, 0.22]); band.rotation.x = Math.PI / 2 + 0.22; band.scale.z = 1.1; bow.add(band);
  for (const s of [-1, 1]) { const l = mesh(new THREE.SphereGeometry(1, 40, 28), silk, [s * 0.5, 2.72, 1.66]); l.scale.set(0.5, 0.33, 0.17); l.rotation.z = s * 0.22; bow.add(l); const t = mesh(new THREE.BoxGeometry(0.26, 0.85, 0.05, 4, 8, 1), silk, [s * 0.24, 2.2, 1.72]); t.rotation.set(0.1, 0, s * 0.3); bow.add(t); }
  const k = mesh(new THREE.SphereGeometry(0.2, 24, 18), silk, [0, 2.73, 1.78]); bow.add(k);
  const o = group(body, hd, bow); o.position.set(...b.at); o.rotation.y = b.yaw; o.scale.setScalar(b.s); return { obj: o, head: hd, btn };
};
void EYE_AZ;
