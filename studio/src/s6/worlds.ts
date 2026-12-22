// Beat 7b: the ring becomes a record, its sleeve opens into a cradle, the ball floats off into the sky, a balloon drifts by and it is evening at the fair. One lens, no cuts.
import * as THREE from "three";
import type { World } from "../kit/engine";
import type { Live } from "../film/segment";
import { ease, mix } from "../film/anim";
import { Portal } from "../film/portal";
import { mat, mesh, rbox } from "../kit/parts";
import { makeSpace, PLANETS, planetAt } from "../s5/seams";
import { toCam } from "../s2/rig";
import { makeCradle } from "./cradle";
import { makeFerris } from "./ferris";
import { bigAt, camS, camV, faceAt, orbV, S_TO_F, SLEEVE, turnV, V_TO_S, W_SLEEVE, X_F, X_S } from "./moves";
import { flatRing, makeVinyl } from "./vinyl";

/** the record runs outwards from the label, groove by groove */
export const SPREAD = { a: 41.72, b: 42.3 };
export const X_V = 42.42;
const front = (t: number) => { const x = Math.max(0, (t - SPREAD.a) / (SPREAD.b - SPREAD.a)); return 5.9 * Math.pow(Math.min(x, 1), 1.25) + 260 * Math.pow(Math.max(0, (t - 42.04) / (X_V - 42.04)), 4); };
export const run6 = (): Live => {
  const A = makeSpace(), V = makeVinyl(), S = makeCradle(), F = makeFerris(), q = new THREE.Quaternion();
  // 1. a flat opening just above the ring, growing out of the sun
  const w1 = new Portal(V.world, flatRing(0, 1, 0, 180)), m1 = new THREE.ShaderMaterial({ toneMapped: false, uniforms: { t: { value: w1.rt.texture }, f: { value: 0 }, L: { value: 1 } }, vertexShader: "varying vec4 vC; varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; vC = gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: "uniform sampler2D t; uniform float f; uniform float L; varying vec4 vC; varying vec3 vP; float h(float x){ return fract(sin(x * 91.17) * 4371.3); } void main(){ float r = length(vP.xz), g = floor(r * 15.0), e = f - 0.95 * h(g) * smoothstep(0.2, 1.4, f) * (1.0 - smoothstep(6.0, 9.0, f)); if (r > e) discard; vec3 c = texture2D(t, vC.xy / vC.w * 0.5 + 0.5).rgb; float k = smoothstep(0.22, 0.0, e - r) * L; gl_FragColor = vec4(c + vec3(1.0, 0.62, 0.24) * k * 0.55, 1.0); }" });
  w1.material = m1; w1.mesh.material = m1; w1.mesh.castShadow = w1.mesh.receiveShadow = false; w1.mesh.frustumCulled = false; w1.mesh.position.y = 0.13; A.world.scene.add(w1.mesh); A.world.portals = [w1];
  // what the space World keeps for itself: the sun and the planets, so that they can set into the record
  A.update(41.7); const kids = A.world.scene.children as THREE.Mesh[], sun = kids.find((k) => (k.material as THREE.ShaderMaterial)?.uniforms?.uT && k.geometry.type !== "PlaneGeometry")!, halo = kids.find((k) => k.isMesh && k.geometry.type === "PlaneGeometry")!, lamp = kids.find((k) => (k as unknown as THREE.PointLight).isPointLight) as unknown as THREE.PointLight;
  const near = (p: number[]) => kids.filter((k) => k !== sun && k.isMesh && Math.hypot(k.position.x - p[0], k.position.y - p[1], k.position.z - p[2]) < 1e-3), planets = PLANETS.map((p) => near(planetAt(p, 41.7)));
  const space = (t: number): World => {
    const f = front(t), W = A.update(Math.min(t, 42.75)); w1.on = w1.mesh.visible = f > 0.01; w1.mesh.scale.set(f + 1.2, 1, f + 1.2); m1.uniforms.f.value = f; m1.uniforms.L.value = 1 - ease(t, 42.12, 42.24);
    sun.position.y = -1.75 * ease(t, 41.72, 42.16); halo.position.y = sun.position.y; halo.scale.setScalar(1); (halo.material as THREE.ShaderMaterial).uniforms.on.value = 1 - ease(t, 41.78, 42.08); lamp.intensity = 30 * (1 - 0.7 * ease(t, 41.8, 42.3)); lamp.position.y = Math.max(-0.6, sun.position.y);
    planets.forEach((l) => l.forEach((k) => { const r = Math.hypot(k.position.x, k.position.z); k.position.y -= 3.4 * ease(f, r - 2.6, r + 0.6); }));
    const c = camV(t), p = orbV(t); A.orb.obj.position.set(...p); turnV(t, q); A.orb.obj.quaternion.copy(q); A.orb.face(faceAt(t)); W.cam = toCam(c, p); W.mood.vignette = mix(0.3, 0.32, ease(t, 41.7, 42.4)); if (w1.on) vinyl(t); return W;
  };
  // 2. the sleeve, standing behind the record with the cradle on it
  const w2 = new Portal(S.world, new THREE.PlaneGeometry(SLEEVE.w, SLEEVE.w), V_TO_S), card = mat("#d9c6a4", { roughness: 0.85 }), frame = new THREE.Group(); w2.mesh.castShadow = false;
  const h = SLEEVE.w / 2, b = 0.16; for (const [x, y, a, d] of [[0, h + b / 2, SLEEVE.w + b * 2, b], [0, -h - b / 2, SLEEVE.w + b * 2, b], [h + b / 2, 0, b, SLEEVE.w], [-h - b / 2, 0, b, SLEEVE.w]]) frame.add(mesh(rbox(a, d, 0.14, 0.03), card, [x, y, -0.03])); const back = mesh(rbox(SLEEVE.w, SLEEVE.w, 0.05, 0.02), card, [0, 0, -0.12]); frame.add(back, w2.mesh); frame.applyMatrix4(W_SLEEVE.m); V.world.scene.add(frame); V.world.portals = [w2];
  const vinyl = (t: number): World => { const W = V.update(t), p = orbV(t), n = W_SLEEVE.n, c = W_SLEEVE.p, d = (p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[1] + (p[2] - c[2]) * n[2]; V.orb.obj.visible = d > -0.62; w2.on = t > 41.9; w2.material.uniforms.gain.value = mix(0.42, 1, ease(t, 42.8, 43.5)); S.update(t); return W; };
  // 3. behind the big balloon it is evening already
  const w3 = new Portal(F.world, new THREE.PlaneGeometry(120, 120).translate(60, 0, 0), S_TO_F); w3.mesh.castShadow = false; w3.mesh.frustumCulled = false; S.world.scene.add(w3.mesh); S.world.portals = [w3];
  const cradle = (t: number, d: number): World => { const W = S.update(t); w3.on = w3.mesh.visible = t > 47.15; if (w3.on) { const c = camS(t), p = bigAt(t); w3.mesh.position.set(...p); w3.mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(c[0], c[1], c[2]), new THREE.Vector3(c[3], c[4], c[5]), new THREE.Vector3(0, 1, 0))); F.update(t);
      S.orb.obj.visible = d >= ease(t, 47.84, 48.12); } return W; };
  /** on the fast record the shutter closes sooner, so the Orb keeps its face */
  const crisp = (t: number) => { const f = Math.round(t * 30) / 30; return f + (t - f) * (0.4 + 0.08 * ease(f, 43.6, 43.9) + 0.25 * ease(f, 45.8, 46.1)); };
  const update = (t0: number, d: number): World => { const t = crisp(t0); return t < X_V ? space(t) : t < X_S ? vinyl(t) : t < X_F ? cradle(t, d) : F.update(t); };
  return { update, bake: [{ t: 41.7, world: A.world }, { t: 42.9, world: V.world }, { t: 44.6, world: S.world }, { t: 48.6, world: F.world }] };
};
