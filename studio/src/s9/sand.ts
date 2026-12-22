// Jar 3: the Focus jar becomes a zen garden. Sand pours in, stones settle, the rake lines spread from them, and one marble draws the last line, slowly. Local space: the jar's foot is y = 0.
import * as THREE from "three";
import { appMarble, group, JAR, mat, mesh } from "../kit/parts";
import type { App } from "../kit/assets";
import { noise2, rng } from "../kit/noise";
import { canvasTex, fibre } from "../kit/tex";
import { clamp, ease, keys, LINE, POUR, RAKE } from "./moves";

const R = JAR.inner - 0.02, F0 = JAR.floor;
/** stones: x, z, size, when they land */
const ST: [number, number, number, number][] = [[-0.5, -0.36, 0.38, 98.2], [0.02, -0.62, 0.2, 98.3], [0.82, -0.34, 0.15, 98.4]];
const level = keys([[POUR.a + 0.12, F0 - 0.02], [97.7, 0.55], [98.2, 0.82]]), mound = (t: number) => 0.34 * ease(t, POUR.a + 0.1, 97.75) * (1 - ease(t, 97.95, 98.5)), slope = (t: number) => 0.3 * ease(t, 97.9, 98.5);
/** height of the bed without its lines */
const bedAt = (x: number, z: number, t: number) => level(t) + slope(t) * -z + mound(t) * (Math.exp(-(x * x + z * z) * 1.8) - 0.35);
const X = [-1.0, 0.72], lineZ = (x: number) => 0.66 + 0.1 * Math.sin(x * 2.1 + 0.4);
/** the marble's way along the line: quick at first, then slower and slower until it rests */
const go = (t: number) => { const k = clamp((t - LINE.a) / (LINE.b - LINE.a)); return X[0] + (X[1] - X[0]) * (1 - (1 - k) ** 2.2); };
const GLSL = `uniform float lv, md, sl, hx, rk; 
float bed(vec2 p){ return lv - sl * p.y + md * (exp(-dot(p, p) * 1.8) - 0.35); }
float H9(vec2 p){ float y = bed(p), rr = length(p); float a = length(p - vec2(${ST[0][0]}, ${ST[0][1]})) - ${ST[0][2]}, b = length(p - vec2(${ST[1][0]}, ${ST[1][1]})) - ${ST[1][2]}, c = length(p - vec2(${ST[2][0]}, ${ST[2][1]})) - ${ST[2][2]}; float m = min(a, min(b, c));
  float g = mix(cos(p.y * 58.0 + 0.7 * sin(p.x * 1.6)), cos(max(m, 0.0) * 58.0), smoothstep(0.36, 0.34, m)); float on = smoothstep(rk, rk - 0.25, m) * smoothstep(1.47, 1.38, rr) * smoothstep(-0.01, 0.03, m);
  float lz = 0.66 + 0.1 * sin(p.x * 2.1 + 0.4), d = p.y - lz, along = smoothstep(${(X[0] - 0.02).toFixed(2)}, ${(X[0] + 0.05).toFixed(2)}, p.x) * smoothstep(hx + 0.01, hx - 0.05, p.x), near = exp(-d * d / 0.022) * along; y += 0.022 * g * on * (1.0 - near); y += along * (-0.075 * exp(-d * d / 0.0062) + 0.03 * exp(-(abs(d) - 0.135) * (abs(d) - 0.135) / 0.0022)); return y; }`;
export const makeSand = () => {
  const obj = group(), u = { lv: { value: 0 }, md: { value: 0 }, sl: { value: 0 }, hx: { value: -2 }, rk: { value: 0 } }, r = rng("zen9");
  const grain = canvasTex("grain9", 512, 512, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 30000; i++) { const v = r(); g.fillStyle = v < 0.5 ? "rgba(120,95,60,.16)" : v < 0.53 ? "rgba(70,55,40,.35)" : "rgba(255,252,240,.4)"; g.fillRect(r() * 512, r() * 512, 1.5, 1.5); } });
  const sandy = (side: boolean) => { const m = mat("#E9D7B2", { roughness: 1, map: grain, envMapIntensity: 0.2, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = GLSL + "\nvarying vec2 vS;\n" + s.vertexShader.replace("#include <begin_vertex>", side ? `vec3 transformed = vec3(position.x, mix(${F0.toFixed(3)}, H9(position.xz), position.y), position.z); vS = position.xz;` : "vec3 transformed = vec3(position.x, H9(position.xz), position.z); vS = position.xz;");
    if (!side) s.fragmentShader = GLSL + "\nvarying vec2 vS; uniform mat3 normalMatrix;\n" + s.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n { float v9 = H9(vS) - bed(vS); diffuseColor.rgb *= 1.0 + clamp(v9 * (v9 < 0.0 ? 9.5 : 5.0), -0.5, 0.16); }").replace("#include <normal_fragment_maps>", "{ float e = 0.004; vec3 n9 = normalize(vec3(H9(vS - vec2(e, 0.0)) - H9(vS + vec2(e, 0.0)), 2.0 * e, H9(vS - vec2(0.0, e)) - H9(vS + vec2(0.0, e)))); normal = normalize(normalMatrix * n9); }\n#include <normal_fragment_maps>"); }; m.customProgramCacheKey = () => `sand9${side}`; return m; };
  const N = 240, sg = new THREE.PlaneGeometry(2, 2, N, N); sg.rotateX(-Math.PI / 2); const p = sg.getAttribute("position"); for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); const m = Math.max(Math.abs(x), Math.abs(z)), h = Math.hypot(x, z) || 1; x *= (m / h) * R; z *= (m / h) * R; p.setXYZ(i, x, 0, z); }
  const top = mesh(sg, sandy(false)), wallG = new THREE.CylinderGeometry(R, R, 1, 160, 1, true); wallG.translate(0, 0.5, 0); const wall = mesh(wallG, sandy(true)); top.frustumCulled = wall.frustumCulled = false; top.castShadow = wall.castShadow = false; const floor = mesh(new THREE.CircleGeometry(R, 64).rotateX(-Math.PI / 2), mat("#E9D7B2", { roughness: 1, map: grain }), [0, F0 + 0.002, 0]); const bed = group(top, wall, floor); obj.add(bed);
  const stones = ST.map(([x, z, s, t], i) => { const g = new THREE.IcosahedronGeometry(s, 20), q = g.getAttribute("position"); for (let k = 0; k < q.count; k++) { const v = new THREE.Vector3().fromBufferAttribute(q, k), w = 1 + 0.13 * noise2((v.x / s) * 1.2 + i * 7, (v.y / s) * 1.2 + v.z / s, "zs9"); q.setXYZ(k, v.x * w * 1.08, v.y * w * [0.86, 0.7, 0.75][i], v.z * w); } g.computeVertexNormals(); const m = mesh(g, mat(["#5B605E", "#7C776D", "#8d8a83"][i], { roughness: 0.8, bumpMap: fibre("stone"), bumpScale: 1.1 })); obj.add(m); return { m, x, z, s, t }; });
  const ball = appMarble("spotify" as App, "gloss"), br = 0.19; ball.scale.setScalar(br / 0.5); obj.add(ball);
  const stream = mesh(new THREE.CylinderGeometry(0.075, 0.055, 1, 20, 40), mat("#E2CC9F", { roughness: 1, map: grain })); obj.add(stream);
  const NG = 90, grains = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), mat("#E2CC9F", { roughness: 1 }), NG), M = new THREE.Matrix4(), G = Array.from({ length: NG }, () => [r() * 6.283, r(), r(), r()]); grains.frustumCulled = false; grains.castShadow = false; obj.add(grains);
  const update = (t: number) => {
    obj.visible = t > 96.5; const a = t > POUR.a + 0.1; bed.visible = a; u.lv.value = level(t); u.md.value = mound(t); u.sl.value = slope(t); u.rk.value = -0.05 + 2.3 * ease(t, RAKE.a, RAKE.b, "out"); u.hx.value = t > LINE.a - 0.05 ? go(t) - 0.02 : -2;
    stones.forEach((s) => { const y = bedAt(s.x, s.z, Math.max(t, s.t)) + s.s * 0.28, q = t - s.t; s.m.visible = q > -0.8; s.m.position.set(s.x * clamp(1 - (q < -0.25 ? -q - 0.25 : 0) * 0.3), q < 0 ? y - 8 * q : y - 0.03 * Math.exp(-q * 20) + 0.03, s.z * clamp(1 - (q < -0.25 ? -q - 0.25 : 0) * 0.3)); s.m.rotation.y = 0.6 * Math.min(0, q); });
    const td = 98.86, q = t - td, x = go(t), z = lineZ(x), y0 = bedAt(x, z, t) + br - 0.045; ball.visible = q > -0.7; const b = q < 0 ? -7.5 * q : 0.16 * Math.abs(Math.sin(q * 17)) * Math.exp(-q * 14); const inn = clamp((b - 2.2) / 1.2); ball.position.set(x * (1 - inn * 0.35), y0 + b, z * (1 - inn * 0.35));
    ball.rotation.set(-0.35 + 0.0, 0, (X[1] - x) / br, "XYZ"); if (q < 0) ball.rotation.z += -3 * q;
    const tp = 9 - 14 * Math.max(0, t - (POUR.b - 0.28)), bt = Math.max(bedAt(0, 0, t) - 0.04, 9 - 17 * Math.max(0, t - (POUR.a - 0.42))); stream.visible = tp > bt && t > POUR.a - 0.42; stream.scale.y = Math.max(0.01, tp - bt); stream.position.set(0.012 * Math.sin(t * 40), (tp + bt) / 2, 0);
    G.forEach(([an, v, k, ph], i) => { const life = 0.3, n = ((t * 1.0 + ph * life) % life), y = bedAt(0, 0, t) + (0.8 + 1.4 * k) * n - 9 * n * n, w = (0.35 + 1.5 * v) * n, on = t - n > POUR.a + 0.12 && t - n < POUR.b + 0.1 && y > bedAt(w, 0, t); const s = on ? 0.012 + 0.01 * k : 0; M.makeScale(s, s, s).setPosition(Math.cos(an) * w, y, Math.sin(an) * w); grains.setMatrixAt(i, M); }); grains.instanceMatrix.needsUpdate = true;
  };
  return { obj, update };
};
