// The one phone of part 9 and what is on its screen: real captures only. The shader only moves them: a slide from jar to jar, the bar sliding off, the settings sheet sliding up.
import * as THREE from "three";
import { tex } from "../kit/assets";
import { FPS } from "../film/anim";
import { clipScreen } from "../film/clip";
import { phone8 } from "../s8/screen";
import { ease, FADE, FLIP, GATHER, H, HIDE, PICK, phoneAt, SHEET, SLIDE, spinMid, W } from "./moves";

export const PIX9: Record<string, string> = { ...Object.fromEntries(["jar_home", "jar_work", "jar_focus", "status_on", "status_off", "weather_c", "weather_f", "settings"].map((k) => [k, `screens/${k}.png`])), ...Object.fromEntries(["calendar", "camera", "clock", "contacts"].map((k) => [`ball/${k}9`, `marbles9/${k}.png`])) };
/** the weather marble in weather_c.png: middle and radius, in pixels of the 1080 x 2400 capture */
export const WX = { x: 742.4, y: 1793.9, r: 239 };
const FS = `{ vec2 q = vEmissiveMapUv; float yt = 1.0 - q.y; vec3 c = texture2D(emissiveMap, q).rgb;
  if (md9 == 1) { if (q.x > 0.9125) c = texture2D(m29, q).rgb; }
  else if (md9 == 2) { float s = 0.0258 * (1.0 - k9) * (1.0 - smoothstep(0.065, 0.1, yt)); c = texture2D(m29, vec2(q.x, min(0.9995, q.y + s))).rgb; float up = 0.03 * k9; if (yt + up < 0.0228) { float sx = q.x < 0.5 ? max(0.0, q.x - 0.04) : min(1.0, q.x + 0.03); c = texture2D(emissiveMap, vec2(sx, q.y - up)).rgb; } }
  else if (md9 == 3) { float x = q.x + k9 * 1.03; if (x > 1.03) c = texture2D(m29, vec2(x - 1.03, q.y)).rgb; else if (x > 1.0) c = vec3(0.004); else c = texture2D(emissiveMap, vec2(x, q.y)).rgb; }
  else if (md9 == 4) { vec3 b = texture2D(m29, q).rgb; float lo = 0.045, hi = 0.8105, w = 0.0345; vec2 u = vec2(q.x, q.y + (1.0 - k9) * 0.82); vec2 a = vec2(u.x * 0.45, u.y), m = vec2(0.225, (lo + hi) * 0.5), h = vec2(0.225 - w * 0.45, (hi - lo) * 0.5); float r = 0.024; vec2 d = abs(a - m) - h + r; float sd = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
    vec3 bg = k9 < 0.999 ? c * mix(1.0, 0.3, smoothstep(0.0, 0.7, k9)) : b; bg = mix(bg, b, smoothstep(0.55, 1.0, k9)); c = k9 >= 0.999 ? b : mix(texture2D(m29, u).rgb, bg, smoothstep(-0.0008, 0.0008, sd)); }
  else if (md9 == 5) { vec2 p = (vec2(q.x * 1080.0, yt * 2400.0) - vec2(${WX.x.toFixed(1)}, ${WX.y.toFixed(1)})) / ${WX.r.toFixed(1)}; float d = length(p); if (d < 0.985) c = vec3(0.80, 0.76, 0.66) * mix(0.42, 0.78, smoothstep(0.55, 1.0, d) * 0.4 + 0.35 * smoothstep(-0.6, 0.9, p.y)); }
  totalEmissiveRadiance *= c; }`;
const patch = (m: THREE.MeshPhysicalMaterial) => {
  const u = { m29: { value: tex("jar_home") as THREE.Texture }, k9: { value: 0 }, md9: { value: 0 } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.fragmentShader = "uniform sampler2D m29; uniform float k9; uniform int md9;\n" + s.fragmentShader.replace("#include <emissivemap_fragment>", FS); }; m.customProgramCacheKey = () => "screen9"; return u;
};
/** true speed, whole frames: clip frame c0 is on screen at film time t0 */
const real = (t: number, t0: number, c0: number) => Math.max(0, Math.floor(t * FPS + 0.5) - Math.round(t0 * FPS) + c0) / FPS;
export const phone9 = () => {
  const p = phone8(), aux = clipScreen(), u = patch(p.material);
  const two = (mode: number, a: string, b: string, k: number, d: number) => { p.show(a, d); u.m29.value = tex(b); u.md9.value = mode; u.k9.value = k; };
  const show = (t: number, d: number) => {
    u.md9.value = 0;
    if (t < spinMid("jars")) {
      if (t < PICK) p.show("drawer_cloud", d); // the letter goes red when the Orb touches it; the apps gather on "comes": both parts are the clip's own pictures, only the wait between them is ours
      else if (t < GATHER) { p.show(["letter", 21 / FPS], d); aux.show(["letter", 22 / FPS], d); u.m29.value = aux.material.emissiveMap!; u.md9.value = 1; }
      else p.show(["letter", real(t, GATHER, 22)], d);
    } else if (t < SLIDE.focus.a) two(3, "jar_home", "jar_work", ease(t, SLIDE.work.a, SLIDE.work.b), d);
    else if (t < spinMid("status")) two(3, "jar_work", "jar_focus", ease(t, SLIDE.focus.a, SLIDE.focus.b), d);
    else if (t < spinMid("disc")) two(2, "status_on", "status_off", ease(t, HIDE.a, HIDE.b), d);
    else if (t < spinMid("weather")) p.show(["disc_fade", (27 + 66 * ease(t, FADE.a, FADE.b, "lin")) / FPS], d);
    else if (t < SHEET.a) { p.show("weather_c", d); u.md9.value = t > FLIP.a && t < FLIP.b ? 5 : 0; if (t >= FLIP.b) p.show("weather_f", d); }
    else two(4, "weather_f", "settings", ease(t, SHEET.a, SHEET.b, "out"), d);
  };
  const pose = (t: number, d: number) => { const q = phoneAt(t); p.obj.position.set(...q.p); p.obj.rotation.z = q.lean; p.tip.rotation.x = q.tilt; p.body.rotation.set(0, q.spin, 0); show(t, d); };
  return { ...p, pose };
};
/** the weather marble lifts off the glass and turns over like a coin: 9 degrees in front, 48 behind. Both faces are cut from the captures; add it to phone9().body */
export const coin = () => {
  const k = (H - 0.21) / 2400, r = WX.r * k, SW = ((H - 0.21) * 1080) / 2400, x = WX.x * k - SW / 2, y = (H - 0.21) / 2 - WX.y * k; void W;
  const g = new THREE.SphereGeometry(r, 96, 64).toNonIndexed(), pos = g.getAttribute("position"), uv = g.getAttribute("uv"), n = pos.count, front: number[] = [], back: number[] = [], P: number[] = [], U: number[] = [];
  for (let i = 0; i < n; i += 3) { const z = pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2); (z >= 0 ? front : back).push(i, i + 1, i + 2); }
  for (const [l, s] of [[front, 1], [back, -1]] as const) for (const i of l) { P.push(pos.getX(i), pos.getY(i), pos.getZ(i) * 0.34); const e = Math.min(1, (236 * k) / Math.max(1e-6, Math.hypot(pos.getX(i), pos.getY(i)))); U.push((WX.x + (s * pos.getX(i) * e) / k) / 1080, 1 - (WX.y - (pos.getY(i) * e) / k) / 2400); } void uv;
  const G = new THREE.BufferGeometry(); G.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); G.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); G.computeVertexNormals(); G.addGroup(0, front.length, 0); G.addGroup(front.length, back.length, 1);
  const m = (t: string) => new THREE.MeshPhysicalMaterial({ color: "#000", emissive: "#fff", emissiveMap: tex(t), roughness: 0.2, specularIntensity: 0.25, envMapIntensity: 0.25 }), o = new THREE.Mesh(G, [m("weather_c"), m("weather_f")]);
  const update = (t: number) => { o.visible = t > FLIP.a && t < FLIP.b; const q = ease(t, FLIP.a, FLIP.b, "smooth"), l = Math.sin(Math.PI * q); o.position.set(x, y, 0.21 + 0.95 * l); o.rotation.y = Math.PI * q; };
  return { obj: o, update };
};
