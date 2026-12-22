// The phone's screen: real captures only, lit from inside. A second capture can slide up over the first, as the app drawer does.
import * as THREE from "three";
import type { V3 } from "../kit/engine";
import { group, mat, mesh, phone, rbox } from "../kit/parts";
import { clipScreen, type ClipName, type Src } from "../film/clip";
import { tex } from "../kit/assets";
import { FPS } from "../film/anim";
import { ease, H, HALF, phoneAt, SHEET, TURN } from "./moves";

const sheetMat = (m: THREE.MeshPhysicalMaterial) => {
  const u = { m2: { value: tex("drawer_cloud") as THREE.Texture }, k: { value: 0 } };
  m.onBeforeCompile = (s) => { s.uniforms.m2 = u.m2; s.uniforms.k2 = u.k; s.fragmentShader = "uniform sampler2D m2; uniform float k2;\n" + s.fragmentShader.replace("#include <emissivemap_fragment>", `
    { vec2 q = vEmissiveMapUv; vec3 c = texture2D(emissiveMap, q).rgb; float top = k2 * 1.02; if (k2 > 0.0) { vec2 a = vec2(q.x * 0.45, q.y); float r = 0.03 * (1.0 - smoothstep(0.9, 1.0, k2)); vec2 d = abs(a - vec2(0.225, top - 0.5)) - vec2(0.225, 0.5) + r; float sd = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
      c *= mix(1.0, 0.72, smoothstep(0.0, 0.9, k2)) * (1.0 - 0.35 * exp(-max(sd, 0.0) * 28.0)); vec3 b = texture2D(m2, vec2(q.x, min(1.0, q.y + 1.0 - min(top, 1.0)))).rgb; c = mix(b, c, smoothstep(-0.0008, 0.0008, sd)); } totalEmissiveRadiance *= c; }`); };
  m.customProgramCacheKey = () => "sheet8"; return u;
};
/** true speed: whole frames. clip frame c0 is on screen at film time t0 */
const run = (n: ClipName, t: number, t0: number, c0: number): Src => [n, Math.max(0, Math.floor(t * FPS + 0.5) - Math.round(t0 * FPS) + c0) / FPS];
const mid = (k: "tank" | "room" | "space" | "road" | "table") => (TURN[k].a + TURN[k].b) / 2;
export const screenAt = (t: number): Src => {
  if (t < mid("tank")) return t > SHEET.b + 0.05 ? "drawer_cloud" : "home_closed";
  if (t < mid("room")) return "drawer_drift"; if (t < mid("space")) return run("drawer_shelf", t, 72.44, 21);
  if (t < mid("road")) return run("drawer_orbit", t, 74.0, 12); if (t < mid("table")) return run("drawer_road", t, 76.2, 12);
  return run("drawer_rack", t, 81.27, 16);
};
export const PIX = Object.fromEntries(["home_closed", ...["dial", "shelf", "drift", "cloud", "crate", "orbit", "road", "rack", "strings", "magnet"].map((k) => `drawer_${k}`)].map((k) => [k, `screens/${k}.png`]));
/** a phone standing on its foot. pose() puts it where phoneAt says, `off` = where phone space lies in this world */
export const phone8 = () => {
  const s = clipScreen(); s.material.envMapIntensity = 0.1; s.material.specularIntensity = 0.12; s.material.roughness = 0.25; const u = sheetMat(s.material);
  const body = phone(s.material, H), cam = mat("#26262b", { metalness: 0.8, roughness: 0.3 }), glass = mat("#07070a", { roughness: 0.05, clearcoat: 1 }); body.add(mesh(rbox(0.72, 1.62, 0.1, 0.05), cam, [0.95, 2.4, -0.22])); for (const y of [2.78, 2.02]) { const l = mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 40).rotateX(Math.PI / 2), glass, [0.95, y, -0.28]); body.add(l); } // the back, seen when it turns
  const tip = group(body), obj = group(tip); body.position.y = HALF; body.rotation.order = "YXZ";
  const show = (src: Src, d: number) => s.show(src, d);
  const pose = (t: number, d: number, off: V3) => { const q = phoneAt(t); obj.position.set(q.p[0] + off[0], q.p[1] + off[1], q.p[2] + off[2]); tip.rotation.x = q.tilt; body.rotation.set(q.flip, q.spin, 0); show(screenAt(t), d); u.k.value = t > SHEET.b + 0.05 ? 0 : ease(t, SHEET.a, SHEET.b, "out"); };
  return { obj, tip, body, show, pose, material: s.material };
};
