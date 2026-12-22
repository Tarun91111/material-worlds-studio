// R5: black ice at first light. The Orb leans into a curve and throws a fan of ice at the lens.
import * as THREE from "three";
import { Mirror, type V3, type World } from "../kit/engine";
import { appMarble, mat, mesh, orb } from "../kit/parts";
import { canvasTex } from "../kit/tex";
import { rng } from "../kit/noise";
import { App } from "../kit/assets";
import { face, scene, seeded } from "./common";

export const cracks = () => canvasTex("cracks", 2048, 2048, (g) => {
  g.fillStyle = "#04090b"; g.fillRect(0, 0, 2048, 2048); const r = rng("crack");
  const go = (x: number, y: number, a: number, n: number, w: number) => {
    for (let i = 0; i < n; i++) {
      const l = 12 + r() * 26, nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l;
      g.strokeStyle = `rgba(150,196,205,${0.1 + w * 0.1})`; g.lineWidth = w;
      for (const ox of [0, 2048, -2048]) for (const oy of [0, 2048, -2048]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(nx + ox, ny + oy); g.stroke(); }
      if (r() < 0.35) { g.fillStyle = `rgba(150,196,205,${0.03 + r() * 0.05})`; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.lineTo(nx + (r() - 0.5) * 50, ny + (r() - 0.5) * 50); g.fill(); }
      x = nx; y = ny; a += (r() - 0.5) * 0.6;
      if (r() < 0.06 && w > 0.8) go(x, y, a + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.7), n * 0.45, w * 0.6);
    }
  };
  for (let i = 0; i < 9; i++) go(r() * 2048, r() * 2048, r() * 6.28, 70, 1.4 + r() * 2.4);
  for (let i = 0; i < 260; i++) { const b = 1 + r() * r() * 9; g.fillStyle = `rgba(170,210,215,${0.06 + r() * 0.12})`; g.beginPath(); g.arc(r() * 2048, r() * 2048, b, 0, 7); g.fill(); }
});
export const scratch = () => canvasTex("scratch", 1024, 1024, (g) => {
  g.fillStyle = "#808080"; g.fillRect(0, 0, 1024, 1024); const r = rng("scr");
  for (let i = 0; i < 420; i++) { g.strokeStyle = r() < 0.5 ? "rgba(60,60,60,.25)" : "rgba(210,210,210,.22)"; g.lineWidth = 0.6 + r(); const x = r() * 1024, y = r() * 1024, R = 200 + r() * 900, a = r() * 6.28; g.beginPath(); g.arc(x + Math.cos(a) * R, y + Math.sin(a) * R, R, a + 2.89, a + 3.14 + 0.25 * r()); g.stroke(); }
}, false);
/** a flat ribbon on the ice along (x, z) points */
export const ribbon = (p: [number, number][], w: (t: number) => number, y: number) => {
  const pos: number[] = [], ix: number[] = [];
  p.forEach(([x, z], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), h = w(i / (p.length - 1)) / 2; pos.push(x - (dz / L) * h, y, z + (dx / L) * h, x + (dz / L) * h, y, z - (dx / L) * h); if (i) { const k = i * 2; ix.push(k - 2, k, k - 1, k - 1, k, k + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(ix); return g;
};
/** one irregular chip of ice */
export const chipGeo = () => {
  const g = new THREE.IcosahedronGeometry(1, 0), p = g.getAttribute("position"), r = rng("chip"), seen = new Map<string, number>();
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join(); if (!seen.has(k)) seen.set(k, 0.45 + r() * 0.75); const q = seen.get(k)!; p.setXYZ(i, p.getX(i) * q, p.getY(i) * q, p.getZ(i) * q); }
  g.computeVertexNormals(); return g;
};

export const ice = (): World => {
  const cam: V3 = [0.55, 0.42, 3.15], at: V3 = [-0.55, 0.5, 0], S = seeded("ice");
  // the Orb's curve: a big arc that comes from the far distance and bends towards the lens
  const cx = at[0] + 7.2, cz = at[2] + 2.1, a0 = Math.atan2(at[2] - cz, at[0] - cx), R = Math.hypot(at[0] - cx, at[2] - cz);
  const arc = (a: number, r: number): [number, number] => [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
  const track = (a: number, r: number, len: number) => Array.from({ length: 90 }, (_, i) => arc(a + len * (1 - i / 89), r));
  const vel = new THREE.Vector3(Math.sin(a0), 0, -Math.cos(a0)); // direction of travel, towards the lens
  const map = cracks(), bump = scratch(); map.repeat.set(5, 5); bump.repeat.set(9, 9);
  const m = mat("#ffffff", { map, roughness: 0.6, bumpMap: bump, bumpScale: 0.25, specularIntensity: 0, emissive: "#7fb4c0", emissiveMap: map, emissiveIntensity: 2.6 });
  const floor = mesh(new THREE.PlaneGeometry(90, 90), m); floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
  const white = mat("#dff0f2", { roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(120, 64, 48), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `varying vec3 d; void main(){ vec3 n = normalize(d); float h = max(n.y, 0.0); vec3 hor = vec3(1.0,0.50,0.24), low = vec3(0.20,0.27,0.29), mid = vec3(0.018,0.095,0.135), top = vec3(0.003,0.016,0.028);
      float east = 0.35 + 0.65 * pow(max(dot(normalize(vec3(n.x, 0.0, n.z)), normalize(vec3(0.62, 0.0, -0.85))), 0.0), 3.0);
      vec3 c = mix(low, mid, smoothstep(0.03, 0.2, h)); c = mix(c, top, smoothstep(0.12, 0.62, h)); c = mix(c, hor, east * (1.0 - smoothstep(0.0, 0.15, h))); gl_FragColor = vec4(c, 1.0); }` })); sky.renderOrder = -10;
  const s = scene(sky, floor), cut = (a: number, r: number, len: number, w: number) => { const c = mesh(ribbon(track(a, r, len), (t) => w * (0.35 + 0.65 * t), 0.004), white); c.castShadow = false; s.add(c); };
  cut(a0, R, 1.9, 0.14);
  const o = orb({ mood: "happy", at, facing: [cam[0] + 0.1, 0.62, cam[2]], lean: -0.34 }); s.add(o);
  const rivals: [App, number, number][] = [["chrome", 2.05, -1.75], ["whatsapp", -2.55, -1.55], ["youtube", 0.75, -3.4], ["messages", 3.9, -3.9], ["claude", -1.35, -4.7], ["spotify", -4.9, -4.3], ["maps", 1.9, -6.6]];
  for (const [app, x, z] of rivals) { const b = appMarble(app, "gloss", [x, 0.5, z]); face(b, [cam[0], 0.9, cam[2]], [S.range(-0.3, 0.2), S.range(-0.3, 0.3), S.range(-0.5, 0.5)]); s.add(b); cut(Math.atan2(z - cz, x - cx), Math.hypot(x - cx, z - cz), 1.2, 0.06); }
  // the spray: chips leave the contact line in one sheet, outwards from the curve and up
  const N = 3600, im = new THREE.InstancedMesh(chipGeo(), mat("#eef9fb", { roughness: 0.12, clearcoat: 1, flatShading: true, emissive: "#9fc9d2", emissiveIntensity: 0.16 }), N); im.castShadow = false; im.frustumCulled = false; s.add(im);
  const out = new THREE.Vector3(-1, 0, 0), chips = Array.from({ length: N }, () => {
    const t = Math.pow(S.r(), 0.75) * 0.62, up = 1.3 + 3.6 * Math.pow(S.r(), 1.4) + S.range(-0.3, 0.3);
    const v = new THREE.Vector3().addScaledVector(out, 0.9 + 3.6 * S.r()).addScaledVector(vel, 2.6 + 4.2 * S.r()); v.y = up;
    const p = new THREE.Vector3(at[0] - 0.16, 0.02, at[2] + 0.12).addScaledVector(vel, -t * 1.6 + S.range(-0.05, 0.05)).addScaledVector(v, t); p.y -= 4.6 * t * t; v.y -= 9.2 * t;
    if (p.y < 0.01) { p.y = 0.012; v.y = 0; }
    return { p, v, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(S.r() * 6, S.r() * 6, S.r() * 6)), k: (0.006 + 0.03 * Math.pow(S.r(), 3.2)) * (1 + t * 0.6) };
  });
  const T = new THREE.Matrix4(), q = new THREE.Vector3(), sc = new THREE.Vector3();
  const put = (u: number) => { chips.forEach((c, i) => { q.copy(c.p).addScaledVector(c.v, (u - 0.5) * 0.02); im.setMatrixAt(i, T.compose(q, c.q, sc.setScalar(c.k))); }); im.instanceMatrix.needsUpdate = true; };
  put(0.5);
  // far shore: a low dark line of firs
  const F = 260, firs = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 7), mat("#0c1d22", { roughness: 1 }), F);
  for (let i = 0; i < F; i++) { const h = 2 + S.r() * 3.4; firs.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(-46 + (i / F) * 92 + S.range(-0.3, 0.3), h / 2 - 0.1, -34 - S.r() * 5), new THREE.Quaternion(), new THREE.Vector3(1.6 + S.r(), h, 1.6))); }
  firs.castShadow = false; firs.frustumCulled = false; s.add(firs);
  return {
    scene: s, mirrors: [new Mirror(m, floor, 0, 0.008, 1, 0.08)], probe: { at: [-0.4, 0.9, 1.2], hide: [o, im, floor] }, shutter: put,
    cam: { pos: cam, tgt: [0.05, 0.62, 0], fov: 62, roll: -0.21, focus: [at[0], 0.5, 0.45], lens: 0.035 },
    mood: {
      bg: "#0c2a38", bg2: "#f3c9a0",
      env: { top: "#0f3344", mid: "#e2b48c", bot: "#04090b", i: 0.9, panels: [{ dir: [-0.8, 0.9, 0.8], w: 8, h: 8, c: "#e6f6ff", i: 3.2 }, { dir: [0.9, 0.25, -1], w: 14, h: 3, c: "#ffc58a", i: 6 }, { dir: [0.8, 0.5, 0.9], w: 3, h: 9, c: "#bfe3f0", i: 2 }] },
      key: { c: "#ffcf9c", i: 3.4, dir: [0.75, 0.42, -0.85], soft: 0.03 }, dome: { top: "#8fc0d6", side: "#c9b9a8", i: 0.95 }, rim: { c: "#e4f5ff", i: 1.5, dir: [-0.6, 0.8, 1] },
      fog: ["#7d5b45", 14, 75], shadow: { at: [0, 0, -1], area: 8 }, vignette: 0.35, exposure: 1.05,
    },
  };
};
