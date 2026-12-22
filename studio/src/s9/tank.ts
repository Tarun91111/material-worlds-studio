// Jar 1: the Home jar becomes an aquarium. Water rises, app marbles drop in and grow fins, weeds shoot up. Local space: the jar's foot is y = 0.
import * as THREE from "three";
import type { App } from "../kit/assets";
import { group, JAR, lathe, mat, mesh } from "../kit/parts";
import { noise2, rng } from "../kit/noise";
import { fibre } from "../kit/tex";
import { clock, fishy, wet } from "../s5/tank";
import { clamp, ease, keys, WATER } from "./moves";

const R = JAR.inner, F0 = JAR.floor, TOP = 3.02;
export const levelAt = (t: number) => F0 + (TOP - F0) * ease(t, WATER.a + 0.1, WATER.b) ;
const SCHOOL: [App, string, number][] = [["chrome", "#F4B62B", 1.95], ["whatsapp", "#55C878", 1.12], ["messages", "#5BB3F2", 2.45], ["instagram", "#F2A03A", 1.3], ["photos", "#F2883A", 2.05], ["telegram", "#57B8E8", 0.98], ["youtube", "#EFA27C", 2.55]];
/** marble i meets the water */
export const dive = (i: number) => 92.36 + i * 0.085;
const swim = keys([[91, 0], [93.2, 1.15], [94.2, 1.95], [97, 3.6], [99.5, 4.7], [101, 5.05], [103, 5.3]]), S = 0.56;
export const makeAquarium = () => {
  const obj = group(), lv = { value: 0 }, uT = clock, Rn = rng("tank9");
  // what you see through the water: the far side of the jar, lit from above
  const back = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.02, R - 0.02, 3.4, 96, 1, true), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { lv, uT }, vertexShader: "varying vec3 p; void main(){ p = position + vec3(0.0, 1.87, 0.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float lv; uniform float uT; varying vec3 p; void main(){ if (p.y > lv) discard; float a = atan(p.x, -p.z), h = clamp((p.y - 0.2) / 2.8, 0.0, 1.0); vec3 c = mix(vec3(0.018,0.17,0.25), vec3(0.11,0.52,0.60), smoothstep(0.0, 0.95, h)); float r = 0.5 + 0.5 * sin(a * 9.0 + 0.8 * sin(uT * 0.9) + p.y * 0.55); r *= 0.5 + 0.5 * sin(a * 5.3 - uT * 0.7 + 1.0); c += vec3(0.55,0.85,0.75) * 0.30 * pow(r, 2.0) * h; c += vec3(0.3,0.5,0.45) * 0.5 * exp(-(lv - p.y) * 9.0); gl_FragColor = vec4(c, 1.0); }` })); back.position.y = 1.87; obj.add(back);
  // the skin of the water
  const sg = new THREE.CircleGeometry(R - 0.015, 96); sg.rotateX(-Math.PI / 2); const skinM = new THREE.ShaderMaterial({ uniforms: { uT, k: { value: 0 } }, vertexShader: "varying vec3 p; varying vec3 v; void main(){ p = position; v = cameraPosition - (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float uT; uniform float k; varying vec3 p; varying vec3 v; void main(){ float r = length(p.xz); float w = sin(p.x * 5.0 + uT * 2.1) * cos(p.z * 6.0 - uT * 1.7) + k * 2.2 * sin(r * 16.0 - uT * 15.0); vec3 c = mix(vec3(0.17,0.60,0.66), vec3(0.62,0.90,0.90), 0.45 + 0.22 * w); c += vec3(0.5) * smoothstep(1.40, 1.50, r); gl_FragColor = vec4(c, 1.0); }" }), skin = new THREE.Mesh(sg, skinM); obj.add(skin);
  // a tint over the whole jar: water in front of the fish too
  const o = R + JAR.wall + 0.006, tint = new THREE.Mesh(lathe([[0.9, 0.05], [o - 0.3, 0.03], [o - 0.12, 0.09], [o - 0.02, 0.22], [o, 0.34], [o, JAR.h - 0.95]], 96), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { lv }, vertexShader: "varying vec3 p; varying vec3 n; varying vec3 v; void main(){ p = position; vec4 m = modelViewMatrix * vec4(position,1.0); n = normalMatrix * normal; v = -m.xyz; gl_Position = projectionMatrix * m; }",
    fragmentShader: "uniform float lv; varying vec3 p; varying vec3 n; varying vec3 v; void main(){ if (p.y > lv || p.y < 0.16) discard; float f = 1.0 - abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(mix(vec3(0.10,0.52,0.60), vec3(0.02,0.20,0.27), f), 0.13 + 0.45 * pow(f, 2.2)); }" })); tint.renderOrder = 14; obj.add(tint);
  // sand, stones, weeds
  const bg = new THREE.PlaneGeometry(3.04, 3.04, 60, 60); bg.rotateX(-Math.PI / 2); const bp = bg.getAttribute("position"); for (let i = 0; i < bp.count; i++) { let x = bp.getX(i), z = bp.getZ(i); const m = Math.max(Math.abs(x), Math.abs(z)), h = Math.hypot(x, z) || 1; x *= m / h; z *= m / h; bp.setXYZ(i, x * 0.985, 0.41 + (0.12 * noise2(x * 1.4, z * 1.4, "bed9") - 0.05 * z + 0.02 * Math.sin(z * 16 + 2 * x)) * Math.min(1, (1.5 - Math.hypot(x, z)) / 0.25), z * 0.985); } bg.computeVertexNormals();
  const sandM = wet(mat("#E6CB95", { roughness: 1, bumpMap: fibre("sand"), bumpScale: 0.6, envMapIntensity: 0.2 }), 0.7), bed = group(mesh(bg, sandM), mesh(new THREE.CylinderGeometry(R - 0.025, R - 0.25, 0.24, 80, 1, true), sandM, [0, 0.29, 0])); obj.add(bed);
  const rock = (x: number, z: number, r: number, c: string, k: string) => { const g = new THREE.IcosahedronGeometry(r, 12), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), w = 1 + 0.22 * noise2((v.x / r) * 1.7 + 5, (v.y / r) * 1.7 + (v.z / r) * 1.3, k); p.setXYZ(i, v.x * w, v.y * w * 0.75, v.z * w); } g.computeVertexNormals(); const m = mesh(g, wet(mat(c, { roughness: 0.95 }), 0.7), [x, 0.42, z]); bed.add(m); }; rock(0.72, 0.28, 0.27, "#7D9183", "k1"); rock(0.98, -0.2, 0.36, "#6F8A86", "k2"); rock(-0.82, 0.55, 0.2, "#A89F86", "k3");
  const wm = [wet(mat("#3E9B5F", { roughness: 0.6, side: THREE.DoubleSide, emissive: "#1d6b46", emissiveIntensity: 0.3 }), 0.5, 0.13), wet(mat("#8DB84A", { roughness: 0.6, side: THREE.DoubleSide, emissive: "#4d7a25", emissiveIntensity: 0.3 }), 0.5, 0.13)];
  const weeds = Array.from({ length: 20 }, (_, i) => { const c = [[-1.0, -0.45], [0.95, -0.62], [-0.35, -1.08], [0.35, -1.15]][i % 4], x = c[0] + (Rn() - 0.5) * 0.4, z = c[1] + (Rn() - 0.5) * 0.3, h = 1.0 + 1.45 * Rn(), g = new THREE.PlaneGeometry(0.1 + 0.07 * Rn(), h, 2, 24), p = g.getAttribute("position"), k = Rn() * 6; for (let j = 0; j < p.count; j++) { const y = (p.getY(j) + h / 2) / h; p.setX(j, p.getX(j) * Math.sqrt(Math.max(0, Math.sin(Math.PI * (0.12 + 0.88 * y)))) + 0.05 * Math.sin(y * 8 + k)); p.setZ(j, 0.05 * Math.cos(y * 7 + k)); p.setY(j, y * h); } g.computeVertexNormals(); const m = mesh(g, wm[i % 3 ? 0 : 1], [x, 0.32, z]); m.rotation.y = (Rn() - 0.5) * 1.4; obj.add(m); return { m, t: 92.3 + 0.3 * Rn() }; });
  // fish
  const fish = SCHOOL.map(([app, fin, y], i) => { const f = fishy({ app, fin, dir: 1, s: S }); obj.add(f.obj); return { ...f, y, i, ph: 1.2 + (i * Math.PI * 2) / 7 }; });
  // the pour, splashes, bubbles
  const pour = mesh(new THREE.CylinderGeometry(0.1, 0.075, 1, 24, 30), new THREE.MeshPhysicalMaterial({ color: "#a8e2e6", roughness: 0.08, clearcoat: 1, emissive: "#3f9aa5", emissiveIntensity: 0.35 })); pour.castShadow = false; obj.add(pour);
  const NB = 70, bub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhysicalMaterial({ color: "#c9f3f2", roughness: 0.05, clearcoat: 1, emissive: "#7cc9cc", emissiveIntensity: 0.35 }), NB), M = new THREE.Matrix4(), B = Array.from({ length: NB }, (_, i) => ({ a: Rn() * 6.28, r: Math.sqrt(Rn()), s: 0.018 + 0.03 * Rn() ** 2, v: 0.7 + 0.8 * Rn(), ph: Rn() * 3, kind: i < 28 ? 0 : 1, k: i % 7, u: Rn() })); bub.frustumCulled = false; bub.castShadow = false; obj.add(bub);
  const update = (t: number) => {
    obj.visible = t > WATER.a - 0.5; clock.value = t; const L = levelAt(t), on = t > WATER.a + 0.1; lv.value = L; back.visible = tint.visible = skin.visible = on; skin.position.y = L; skinM.uniforms.k.value = ease(t, 92.0, 92.2) * (1 - ease(t, 93.0, 94.0));
    const g = ease(t, WATER.a, WATER.a + 0.4); bed.visible = g > 0; bed.scale.set(1, Math.max(0.001, g), 1); bed.position.y = F0 * (1 - g);
    weeds.forEach((w) => { const k = ease(t, w.t, w.t + 0.7, "out"); w.m.visible = k > 0; w.m.scale.set(0.4 + 0.6 * k, Math.max(0.001, k), 1); });
    const top = 9 - 14 * Math.max(0, t - 92.75), bot = Math.max(L - 0.05, 9 - 16 * Math.max(0, t - 91.55)); pour.visible = top > bot && t > 91.55; pour.scale.set(1 + 0.05 * Math.sin(t * 31), Math.max(0.01, top - bot), 1 + 0.05 * Math.cos(t * 27)); pour.position.set(0.02 * Math.sin(t * 12), (top + bot) / 2, -0.25);
    const w = swim(t);
    fish.forEach((f) => {
      const td = dive(f.i), u = t - td, Ld = levelAt(td), a = f.ph + w, r = 0.86, sx = r * Math.cos(a), sz = r * Math.sin(a) * 0.95, sy = f.y + 0.07 * Math.sin(t * 1.9 + f.ph), dx = 0.42 * Math.cos(f.i * 2.4), dz = 0.42 * Math.sin(f.i * 2.4); f.obj.visible = u > -0.75;
      const k = ease(u, 0.06, 0.85), y = u < 0 ? Ld - 9.5 * u + 0 * u : Ld - 0.75 * (1 - Math.exp(-7 * u)); f.obj.position.set(dx + (sx - dx) * k, Math.min(y + (sy - y) * k, u > 0 ? Math.max(L - 0.3, 0.5) : 99), dz + (sz - dz) * k);
      const wag = Math.sin(t * 11 + f.ph), hd = Math.atan2(-Math.cos(a), -Math.sin(a)); f.obj.rotation.set((1 - k) * -5 * Math.min(0, u - 0.1), hd * k + 0.09 * wag * k, 0, "YXZ"); f.tail.rotation.y = 0.5 * wag; f.sides.forEach((e, i) => { e.rotation.x = (i ? -1 : 1) * (0.9 + 0.3 * Math.sin(t * 8 + f.ph)); });
      const fin = ease(u, 0.12, 0.6, "back"); f.obj.children.forEach((c, i) => { if (i) c.scale.setScalar(Math.max(0.001, fin) * (i === 3 ? 0.7 : 1)); });
    });
    B.forEach((b, i) => { let x = 0, y = 0, z = 0, s = b.s; if (b.kind === 0) { const u = t - dive(b.k), v = 2.2 + 1.6 * b.u, Ld = levelAt(dive(b.k)); y = Ld + v * u - 9 * u * u; x = 0.42 * Math.cos(b.k * 2.4) + Math.cos(b.a) * (0.12 + 0.9 * u); z = 0.42 * Math.sin(b.k * 2.4) + Math.sin(b.a) * (0.12 + 0.9 * u); if (u < 0 || y < Ld - 0.05 || Math.hypot(x, z) > 1.35) s = 0; } else { const q = (b.v * t + b.ph) % 2.6; y = 0.45 + q; x = [0.85, -0.6][i % 2] + 0.05 * Math.sin(q * 6 + b.ph) + 0.1 * (b.u - 0.5); z = 0.1 + 0.5 * (b.r - 0.5); s *= clamp(q / 0.2) * (i % 3 ? 0.8 : 0.5) * ease(t, 92.8, 93.4); if (y > L - 0.04) s = 0; } M.makeScale(s, s, s).setPosition(x, y, z); bub.setMatrixAt(i, M); }); bub.instanceMatrix.needsUpdate = true;
  };
  return { obj, update };
};
