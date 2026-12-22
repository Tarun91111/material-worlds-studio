// R3: the Orb carried in the gap between two giant brass wheels, camera rolled over.
import * as THREE from "three";
import type { V3, World } from "../kit/engine";
import { group, lathe, mat, mesh, orb } from "../kit/parts";
import { canvasTex } from "../kit/tex";
import { rng } from "../kit/noise";
import { deg, scene } from "./common";

export const ROOT = 5, TIP = 6.2, TEETH = 16, TH = 0.8;
/** turned-metal finish: fine rings over the wheel's face */
export const turned = () => canvasTex("turned", 1024, 1024, (g) => {
  g.fillStyle = "#808080"; g.fillRect(0, 0, 1024, 1024); const r = rng("turn");
  for (let i = 0; i < 1500; i++) { const v = Math.floor(100 + r() * 60); g.strokeStyle = `rgba(${v},${v},${v},.55)`; g.lineWidth = 0.5 + r() * 1.3; g.beginPath(); g.arc(512, 512, r() * 720, 0, 7); g.stroke(); }
}, false, false);
export const brass = (c = "#C8963E", rough = 0.3) => mat(c, { metalness: 1, roughness: rough, bumpMap: turned(), bumpScale: 0.35, clearcoat: 0.15, clearcoatRoughness: 0.2 });

export const wheel = (o: { root?: number; tip?: number; teeth?: number; th?: number; spokes?: number; color?: string; rough?: number; hub?: number } = {}) => {
  const { root = ROOT, tip = TIP, teeth = TEETH, th = TH, spokes = 6, color, rough, hub = 1.15 } = o;
  const s = new THREE.Shape(), pa = (Math.PI * 2) / teeth, h = tip - root, f = 0.16 * h, d = (1.15 / 2 / ROOT) * (TEETH / teeth), t = (0.75 / 2 / TIP) * (TEETH / teeth);
  const P = (r: number, a: number) => [r * Math.cos(a), r * Math.sin(a)] as [number, number];
  for (let k = 0; k < teeth; k++) {
    const a = k * pa, m = d - t;
    if (!k) s.moveTo(...P(root, a - d - 0.012));
    s.quadraticCurveTo(...P(root, a - d), ...P(root + f, a - d + m * 0.22)); s.lineTo(...P(tip - f, a - t - m * 0.1));
    s.quadraticCurveTo(...P(tip, a - t), ...P(tip, a - t * 0.55)); s.lineTo(...P(tip, a)); s.lineTo(...P(tip, a + t * 0.55));
    s.quadraticCurveTo(...P(tip, a + t), ...P(tip - f, a + t + m * 0.1)); s.lineTo(...P(root + f, a + d - m * 0.22)); s.quadraticCurveTo(...P(root, a + d), ...P(root, a + d + 0.012));
    const last = k === teeth - 1 ? 7 : 8;
    for (let i = 1; i <= last; i++) s.lineTo(...P(root, a + d + 0.012 + ((pa - d * 2 - 0.024) * i) / 8));
  }
  s.closePath();
  const ri = root - 0.95, rh = hub + 0.35;
  for (let k = 0; k < spokes; k++) { const a0 = (k * Math.PI * 2) / spokes, q = (Math.PI * 2) / spokes, w = 0.24, p = new THREE.Path(), ao = w / ri, ai = w / rh; p.absarc(0, 0, ri, a0 + ao, a0 + q - ao, false); p.absarc(0, 0, rh, a0 + q - ai, a0 + ai, true); p.closePath(); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: th - 0.14, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelOffset: -0.07, bevelSegments: 5, curveSegments: 60 }); g.translate(0, 0, -th / 2 + 0.07);
  const uv = g.getAttribute("uv"), q = g.getAttribute("position"); for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + q.getX(i) / (tip * 2.05), 0.5 + q.getY(i) / (tip * 2.05));
  const G = group(mesh(g, brass(color, rough)));
  for (const r of [root - 0.16, root - 0.78]) { const c = mesh(new THREE.TorusGeometry(r, 0.03, 10, 200), mat("#5d3d14", { metalness: 1, roughness: 0.5 }), [0, 0, th / 2]); c.castShadow = false; G.add(c); }
  const turnedPart = (pts: [number, number][], m: THREE.Material, at: V3 = [0, 0, 0]) => { const x = mesh(lathe(pts, 96), m, at); x.rotation.x = Math.PI / 2; G.add(x); };
  const z = th / 2;
  turnedPart([[hub, -th], [hub, z + 0.2], [hub - 0.1, z + 0.3], [0.42, z + 0.3], [0.42, z + 0.47], [0.34, z + 0.55], [0, z + 0.55]], brass("#D9AE5C", 0.22));
  // blued-steel screws round the hub
  for (let k = 0; k < 3; k++) {
    const a = k * 120 * deg + 0.5, x = Math.cos(a) * 0.76, y = Math.sin(a) * 0.76;
    turnedPart([[0.17, 0], [0.17, 0.1], [0.13, 0.15], [0, 0.16]], mat("#27508f", { metalness: 1, roughness: 0.25 }), [x, y, z + 0.29]);
    const sl = mesh(new THREE.BoxGeometry(0.3, 0.045, 0.02), mat("#0c1522", { roughness: 0.8 }), [x, y, z + 0.445]); sl.rotation.z = a * 1.7; G.add(sl);
  }
  return G;
};

export const gears = (): World => {
  const d = 24 * deg, dir = (r: number): V3 => [Math.cos(d) * r, Math.sin(d) * r, 0], RIDE = ROOT + 0.52, roll = 2.55;
  const A = wheel(), B = wheel({ color: "#BC8A38" }), aM = dir(-RIDE);
  A.position.set(...aM); B.position.set(...dir(0.5 + TIP + 0.01));
  const back1 = wheel({ root: 3.2, tip: 3.9, teeth: 18, th: 0.5, spokes: 5, color: "#9b7434", rough: 0.4, hub: 0.8 }); back1.position.set(2.2, -4.0, -2.4); back1.rotation.z = 0.1;
  const back2 = wheel({ root: 6.4, tip: 7.2, teeth: 30, th: 0.6, spokes: 7, color: "#8a672e", rough: 0.45, hub: 1.3 }); back2.position.set(-2.6, 5.6, -4.2);
  const cam: V3 = [1.35, -1.55, 3.55], o = orb({ mood: "startled", look: [0.35, 0.55], at: [0, 0, 0.12], facing: [cam[0] * 0.8, cam[1] * 0.75, cam[2]], lean: roll - 0.35 });
  const s = scene(A, B, back1, back2, o, mesh(new THREE.PlaneGeometry(60, 60), mat("#2b2a2c", { metalness: 0.85, roughness: 0.5 }), [0, 0, -6.5]));
  // steel pillars of the movement
  for (const [x, y] of [[4.6, -5.8], [-1.2, -6.5]]) { const p = mesh(new THREE.CylinderGeometry(0.4, 0.4, 7, 48), mat("#b9bcc0", { metalness: 1, roughness: 0.2 }), [x, y, -3.2]); p.rotation.x = Math.PI / 2; s.add(p); }
  return {
    scene: s, probe: { at: [0.1, -0.1, 0.9], hide: [o] },
    // a gap of A holds the Orb, a tooth of B closes on it; all three turn together
    shutter: (u) => { const t = (u - 1) * 0.007; A.rotation.z = d + Math.PI / TEETH + t; B.rotation.z = d + Math.PI - t; o.position.set(aM[0] + Math.cos(d + t) * RIDE, aM[1] + Math.sin(d + t) * RIDE, 0.12); },
    cam: { pos: cam, tgt: [-0.05, 0.12, 0], fov: 60, roll, focus: [0, 0, 0.55], lens: 0.05 },
    mood: {
      bg: "#120e0a",
      env: { top: "#6b4a26", mid: "#2a1f16", bot: "#0b0a0c", i: 1.15, panels: [{ dir: [0.7, -0.9, 0.9], w: 9, h: 9, c: "#ffdca6", i: 7 }, { dir: [-1, 0.6, 0.5], w: 4, h: 14, c: "#bfe0e6", i: 3.2 }, { dir: [-0.2, 0.1, 1], w: 7, h: 3, c: "#fff0d8", i: 1.6 }, { dir: [0.4, 1, 0.2], w: 12, h: 3, c: "#ffb866", i: 2.5 }] },
      key: { c: "#ffe2b4", i: 3.3, dir: [0.75, -0.75, 1], soft: 0.07 }, dome: { top: "#8fa6b0", side: "#c79055", i: 0.7 }, bounce: { c: "#ffb45e", i: 0.4 },
      fog: ["#120e0a", 5, 17], shadow: { at: [0, 0, 0], area: 10 }, vignette: 0.45, exposure: 1.05,
    },
  };
};
