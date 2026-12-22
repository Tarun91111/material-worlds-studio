// Worlds 5 and 6 share one space: a Newton's cradle on cream paper, and the soft sky with balloons above it.
import * as THREE from "three";
import type { App } from "../kit/assets";
import type { V3, World } from "../kit/engine";
import { appMarble, ballGeo, group, mat, mesh, rbox } from "../kit/parts";
import { canvasTex, wood } from "../kit/tex";
import { noise2 } from "../kit/noise";
import { scene } from "../a/common";
import { ease, mix } from "../film/anim";
import { orbActor } from "../film/orb";
import { toCam } from "../s2/rig";
import { add3, ballAt, BIG, bigAt, camS, faceAt, L, N, orbS, rowX, sink, swing, T_OFF, T_REL, turnS } from "./moves";
import { balloon, bar, blend, cord, knot, rod } from "./util";

export const CRADLE_APPS: App[] = ["chrome", "chrome", "messages", "photos", "whatsapp"], WIDE = 1.25, FLOOR = -1.75;
/** the frame, the strings and the app marbles. Ball 0 is the Orb's place (left out unless `first` names an app) */
export const cradle = (first?: App) => {
  const obj = group(), brass = mat("#c99a49", { metalness: 1, roughness: 0.22 }), steel = mat("#6e6a63", { metalness: 0.6, roughness: 0.4 }), wt = wood("ash6", "#e2bd8b", "#b98449", 0.9), tim = mat("#ffffff", { map: wt, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.3, bumpMap: wt, bumpScale: 0.3 }), X = 6.25;
  obj.add(mesh(rbox(14.2, 0.42, 4.1, 0.14), tim, [0, FLOOR + 0.21, 0]));
  for (const z of [-WIDE, WIDE]) { obj.add(mesh(rbox(X * 2 + 0.55, 0.3, 0.3, 0.1), tim, [0, L + 0.14, z])); for (const x of [-X, X]) { obj.add(rod([x, FLOOR + 0.4, z], [x, L + 0.05, z], 0.075, brass)); obj.add(mesh(ballGeo(0.13, 2, 1, 24), brass, [x, L + 0.36, z])); } for (let i = 0; i < N; i++) obj.add(mesh(ballGeo(0.055, 2, 1, 16), brass, [rowX(i), L - 0.03, z])); }
  for (const x of [-X, X]) obj.add(rod([x, L + 0.14, -WIDE], [x, L + 0.14, WIDE], 0.07, brass));
  const balls = Array.from({ length: N }, (_, i) => { const m = i || first ? appMarble(i ? CRADLE_APPS[i] : first!, { roughness: 0.3, specularIntensity: 0.6, clearcoat: 1, clearcoatRoughness: 0.03 }) : null, cap = mesh(ballGeo(0.07, 2, 1, 16), brass), s = [bar(0.017, steel), bar(0.017, steel)]; if (m) obj.add(m); obj.add(cap, s[0].o, s[1].o); return { m, cap, s }; });
  /** ball i at angle th, or anywhere (`at`) with its strings going to it; k = how much of the string is there, from the top */
  const pose = (i: number, th: number, at?: V3, k = 1) => { const b = balls[i], p = at ?? ballAt(i, th), top: V3 = [rowX(i), L, 0], d = Math.hypot(top[0] - p[0], top[1] - p[1], p[2]) || 1, e = add3(p, add3(top, p, -1), 0.5 / d); if (b.m) { b.m.position.set(...p); b.m.rotation.set(0, 0, th); } b.cap.position.set(...e); b.cap.visible = k >= 1; b.s.forEach((s, j) => { const a: V3 = [rowX(i), L, j ? WIDE : -WIDE]; s.o.visible = k > 0.01; s.set(a, add3(a, add3(e, a, -1), k)); }); };
  return { obj, balls, pose };
};
/** the balloons: app, place next to the Orb's way (x, y, z), size, own rhythm */
type Bal = [App, number, number, number, number, number];
const SKY0: Bal[] = [["photos", 2.9, -1.3, -1.9, 1.25, 0.4], ["maps", 5.0, 1.5, -3.4, 1.35, 1.7], ["whatsapp", 1.6, 2.4, -4.6, 1.3, 2.9], ["messages", 4.6, -1.9, -4.8, 1.3, 4.1], ["chrome", -2.6, 0.9, -4.2, 1.3, 5.2], ["calendar", -4.6, -1.5, -6.0, 1.35, 0.9], ["gmail", 7.8, 0.2, -6.2, 1.4, 2.2], ["claude", 8.6, 3.3, -8.5, 1.4, 3.4], ["telegram", -2.6, 4.0, -8.0, 1.4, 4.6], ["youtube", 3.2, 4.6, -9.5, 1.4, 5.7], ["play", 1.0, -2.6, -8.5, 1.35, 1.2], ["photos", -8.4, 2.4, -10.5, 1.4, 2.6], ["maps", -6.4, -3.6, -12, 1.4, 0.2], ["whatsapp", 9.4, -3.2, -12, 1.4, 3.9]];
/** all of them stand further off than the big one, which passes in front */
export const SKY = SKY0.map(([a, x, y, z, k, p]): Bal => { const d = 6.2 - z, f = (d + 6.2) / d; return [a, 0.9 + (x - 0.9) * f, 0.2 + (y - 0.2) * f, z - 6.2, k * f, p]; });
const cloudTex = (i: number) => canvasTex(`cloud6-${i}`, 512, 256, (g) => { // cotton: soft heaps of noise, lit from the upper left
  const im = g.createImageData(512, 256), den = (x: number, y: number) => { const u = (x - 256) / 230, v = (y - 150) / (y > 150 ? 58 : 118); let n = 0, a = 0.55, f = 1 / 72; for (let k = 0; k < 5; k++) { n += a * noise2(x * f, y * f, `c${i}${k}`); a *= 0.52; f *= 2.05; } return 0.98 - Math.pow(Math.abs(u), 1.7) * 1.05 - v * v + n * 0.78; };
  for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x++) { const d = den(x, y), a = Math.min(1, Math.max(0, d * 1.9 - 0.12)), up = den(x - 16, y - 26), l = Math.min(1, Math.max(0, 0.98 - Math.max(0, up) * 0.42)), q = (y * 512 + x) * 4; im.data[q] = 176 + 79 * l; im.data[q + 1] = 200 + 54 * l; im.data[q + 2] = 226 + 28 * l; const e = Math.min(1, Math.min(x, 511 - x, y, 255 - y) / 26); im.data[q + 3] = 255 * a * a * (3 - 2 * a) * e; } g.putImageData(im, 0, 0); }, true, false);
const CLOUDS: [number, number, number, number][] = [[-14, 19, -34, 17], [9, 25, -38, 20], [22, 16, -44, 22], [-2, 13.5, -30, 13], [-26, 27, -46, 24], [12, 12, -48, 26], [-13, 9.5, -42, 22], [1, 33, -50, 24]];

export const makeCradle = () => {
  const s = scene(), set = group(), C = cradle(), o = orbActor(), q = new THREE.Quaternion(); s.add(set, o.obj); set.add(C.obj);
  const skyU = { k: { value: 0 } }, dome = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: skyU, vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform float k; varying vec3 p; void main(){ float h = normalize(p).y; vec3 cr = mix(vec3(0.80,0.735,0.625), vec3(0.70,0.635,0.53), smoothstep(-0.1, 0.55, h)); vec3 lo = vec3(0.72,0.855,0.93), hi = vec3(0.185,0.475,0.80); vec3 sk = mix(lo, hi, smoothstep(-0.25, 0.75, h)); float w = smoothstep(0.0, 1.0, k * 2.4 - 1.0 + h * 1.7 + 0.15 * k); gl_FragColor = vec4(mix(cr, sk, w), 1.0); }" })); dome.renderOrder = -10; dome.frustumCulled = false; s.add(dome);
  const fade = canvasTex("floor6", 512, 512, (g) => { const r = g.createRadialGradient(256, 256, 40, 256, 256, 256); r.addColorStop(0, "#fff"); r.addColorStop(0.35, "#ddd"); r.addColorStop(1, "#000"); g.fillStyle = r; g.fillRect(0, 0, 512, 512); }, false, false);
  const fl = mesh(new THREE.CircleGeometry(34, 96), mat("#e9dfcd", { roughness: 1, envMapIntensity: 0.25, transparent: true, alphaMap: fade }), [0, FLOOR, 0]); fl.rotation.x = -Math.PI / 2; fl.castShadow = false; set.add(fl);
  const clouds = CLOUDS.map(([x, y, z, w], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: cloudTex(i % 4), transparent: true, depthWrite: false, toneMapped: false, color: "#ffffff" })); m.position.set(x, y, z); if (i % 2) m.scale.x = -1; (m.material as THREE.MeshBasicMaterial).side = THREE.DoubleSide; m.renderOrder = -5; set.add(m); return m; });
  const P0 = orbS(47.0), bals = SKY.map(([app, x, y, z, k, ph]) => { const b = balloon(app, k, k * (1.0 + 0.28 * Math.sin(ph * 3))); s.add(b.obj); return { b, x, y, z, ph }; });
  const big = balloon("whatsapp", BIG.r * 2, 6); s.add(big.obj);
  // the Orb's own knot and string
  const kn = knot("#b81f19", 1.15), st = cord(16, 0.013, mat("#f7f3ea", { roughness: 0.8 })); s.add(kn, st.o);
  const DAY = { key: "#fff6e2", dome: "#cfe6ff", side: "#eaf4fb" }, PAPER = { key: "#fff0da", dome: "#fff6ea", side: "#f3e4cd" };
  const world: World = { scene: s, cam: { pos: [0, 2, 9], tgt: [0, 2, 0], fov: 44 }, probe: { at: [0, 2.2, 3.5], hide: [o.obj, big.obj, ...bals.map((b) => b.b.obj)] }, mood: {
    bg: "#e6dccb", env: { top: "#fffaf0", mid: "#b9b0a3", bot: "#8d8375", i: 0.8, panels: [{ dir: [-1, 0.7, 0.8], w: 8, h: 14, c: "#fff6e8", i: 5.5 }, { dir: [1, 0.4, 0.3], w: 3, h: 16, c: "#eaf2ff", i: 3 }, { dir: [0.8, 0.1, 1], w: 7, h: 20, c: "#3a3732", i: 0.5 }] },
    key: { c: PAPER.key, i: 2.5, dir: [-0.6, 1.1, 0.75], soft: 0.09 }, dome: { top: PAPER.dome, side: PAPER.side, i: 1.05 }, bounce: { c: "#d9cdb9", i: 0.35 }, shadow: { at: [0, 1.5, 0], area: 9 }, vignette: 0.2 } };
  const pull = swing(0, T_REL), free = (t: number) => { const x = t - T_REL; return pull * Math.exp(-x * 1.6) * Math.cos(x * 6.2); };
  const update = (t: number): World => {
    const c = camS(t), p = orbS(t), k = ease(t, 45.8, 46.55), dn = sink(t), up = t >= T_REL; world.cam = toCam(c, p); dome.position.set(c[0], c[1], c[2]);
    set.position.y = -dn; set.visible = true; C.obj.visible = fl.visible = dn < RISE_GONE; skyU.k.value = k; clouds.forEach((m, i) => { m.position.x = CLOUDS[i][0] + 0.35 * (t - 46.5); m.visible = k > 0.02; (m.material as THREE.MeshBasicMaterial).opacity = k; });
    for (let i = 1; i < N; i++) C.pose(i, swing(i, t));
    // the strings reach down from the rail and take the Orb; later they let it go and swing free
    if (!up) C.pose(0, swing(0, t), p, ease(t, 43.62, 43.74, "lin")); else C.pose(0, free(t));
    if (up) C.balls[0].cap.visible = true;
    o.obj.visible = t > T_OFF; turnS(t, q); o.obj.quaternion.copy(q); const g = up ? ease(t, 45.86, 46.2, "back") : 0, w = 1 + 0.05 * Math.sin((t - 46) * 15) * Math.exp(-Math.max(0, t - 46) * 4) * g; o.obj.position.set(...p); o.obj.scale.set((1 + 0.12 * g) / w, (1 + 0.19 * g) * w, (1 + 0.12 * g) / w); o.face(faceAt(t));
    kn.visible = st.o.visible = up && g > 0.02; if (up) { const y0 = p[1] - 0.5 * (1 + 0.19 * g) * w; kn.position.set(p[0], y0, p[2]); kn.scale.setScalar(Math.max(0.01, g)); st.set((u) => [p[0] + 0.12 * u * Math.sin(u * 5 - t * 4) + 0.18 * u * Math.exp(-(t - T_REL) * 2), y0 - 0.12 - u * 1.35 * Math.min(1, g), p[2] + 0.08 * u * Math.cos(u * 4 - t * 3)]); }
    const on = t > 45.6; bals.forEach(({ b, x, y, z, ph }) => { b.obj.visible = on; if (!on) return; const px = P0[0] + x + 0.18 * Math.sin(t * 1.3 + ph), py = P0[1] + y + 17.75 - dn + 1.15 * (t - 47), pz = z; b.obj.position.set(px, py, pz); b.obj.rotation.set(0.05 * Math.sin(t * 1.7 + ph), 0, 0.09 * Math.sin(t * 1.5 + ph * 2)); b.ball.rotation.set(-0.05, Math.atan2(c[0] - px, c[2] - pz) + 0.3 * Math.sin(t * 0.8 + ph), 0); b.sway(t, ph); });
    big.obj.visible = t > 46.9 && t < 48.3; if (big.obj.visible) { const w = bigAt(t); big.obj.position.set(...w); big.obj.rotation.z = 0.06 * Math.sin(t * 2.6); big.ball.rotation.y = Math.atan2(c[0] - w[0], c[2] - w[2]) + 0.35 - 0.7 * ease(t, 47.3, 48.1, "lin"); big.sway(t, 1); }
    const m = world.mood; m.key.c = blend(PAPER.key, DAY.key, k); m.key.i = mix(2.5, 2.7, k); m.dome.top = blend(PAPER.dome, DAY.dome, k); m.dome.side = blend(PAPER.side, DAY.side, k); m.shadow = { at: t < 45.9 ? [0, 1.5, 0] : [mix(0, p[0] + 1, ease(t, 45.9, 46.3)), mix(1.5, p[1], ease(t, 45.9, 46.3)), mix(0, -2, ease(t, 45.9, 46.3))], area: 9 }; m.vignette = mix(0.2, 0.14, k);
    return world;
  };
  return { world, update, orb: o, big };
};
const RISE_GONE = 16.6;
