// World 3: the clockwork. A hands the Orb to B; B and C press it out through the round port in the back plate.
import * as THREE from "three";
import type { World } from "../kit/engine";
import { group, mat, mesh, roundRect } from "../kit/parts";
import { canvasTex } from "../kit/tex";
import { scene } from "../a/common";
import { brass, wheel } from "../a/gears";
import { G, GA, GB, GC, PORT, PORT_R, turns } from "./moves";
/** watchmaker's stripes on the plate */
const stripes = () => { const t = canvasTex("geneva", 512, 512, (g) => { for (let x = 0; x < 512; x++) { const k = (x % 128) / 128, v = 70 + 120 * k; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, 512); } }, false); t.repeat.set(0.09, 0.09); return t; };
export const makeWorks = (): { world: World; update: (t: number) => void } => {
  const o = { root: G.root, tip: G.tip, teeth: G.teeth }, A = wheel(o), B = wheel({ ...o, color: "#BC8A38" }), C = wheel({ ...o, color: "#D0A04C" }); A.position.set(...GA); B.position.set(...GB); C.position.set(...GC);
  const b1 = wheel({ root: 3.2, tip: 3.9, teeth: 18, th: 0.5, spokes: 5, color: "#9b7434", rough: 0.4, hub: 0.8 }), b2 = wheel({ root: 5.4, tip: 6.2, teeth: 26, th: 0.5, spokes: 7, color: "#8a672e", rough: 0.45, hub: 1.3 }), b3 = wheel({ root: 3.2, tip: 3.9, teeth: 18, th: 0.5, spokes: 5, color: "#a67c38", rough: 0.4, hub: 0.8 });
  b1.position.set(2.0, 9.0, -1.95); b2.position.set(10.2, -1.6, -1.95); b3.position.set(22.6, 9.6, -1.95);
  // the back plate with its port
  const [px, py, pz] = PORT, sh = roundRect(90, 90, 1, 8, 4); const h = new THREE.Path(); h.absarc(px, py, PORT_R, 0, Math.PI * 2, true); sh.holes.push(h);
  const pg = new THREE.ExtrudeGeometry(sh, { depth: 0.36, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelOffset: 0, bevelSegments: 4, curveSegments: 96 }); pg.translate(0, 0, pz - 0.42);
  const plate = mesh(pg, mat("#55524e", { metalness: 0.95, roughness: 0.42, bumpMap: stripes(), bumpScale: 2.2 }));
  const ring = (r: number, w: number, z: number, c: string) => { const m = mesh(new THREE.TorusGeometry(r, w, 24, 160), brass(c, 0.18), [px, py, z]); return m; };
  const s = scene(A, B, C, b1, b2, b3, plate, ring(PORT_R + 0.16, 0.17, pz + 0.02, "#D9AE5C"), ring(PORT_R + 0.5, 0.05, pz + 0.02, "#B98B3E"));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3, q = group(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 40), mat("#27508f", { metalness: 1, roughness: 0.25 }))); q.rotation.x = Math.PI / 2; q.position.set(px + Math.cos(a) * (PORT_R + 0.85), py + Math.sin(a) * (PORT_R + 0.85), pz + 0.07); s.add(q); }
  const world: World = {
    scene: s, cam: { pos: [0, 0, 0], tgt: [0, 0, 1], fov: 60 }, probe: { at: [9.0, 2.2, 1.6] },
    mood: {
      bg: "#120e0a",
      env: { top: "#6b4a26", mid: "#2a1f16", bot: "#0b0a0c", i: 1.15, panels: [{ dir: [0.7, -0.9, 0.9], w: 9, h: 9, c: "#ffdca6", i: 7 }, { dir: [-1, 0.6, 0.5], w: 4, h: 14, c: "#bfe0e6", i: 3.2 }, { dir: [-0.2, 0.1, 1], w: 7, h: 3, c: "#fff0d8", i: 1.6 }, { dir: [0.4, 1, 0.2], w: 12, h: 3, c: "#ffb866", i: 2.5 }] },
      key: { c: "#ffe2b4", i: 3.0, dir: [-0.9, 0.85, 0.5], soft: 0.07 }, dome: { top: "#8fa6b0", side: "#c79055", i: 0.7 }, bounce: { c: "#ffb45e", i: 0.4 },
      fog: ["#120e0a", 7, 24], shadow: { at: [0, 0, 0], area: 10 }, vignette: 0.42, exposure: 1.08,
    },
  };
  return { world, update: (t) => { const r = turns(t); A.rotation.z = r.a; B.rotation.z = r.b; C.rotation.z = r.c; b1.rotation.z = t * 1.7; b2.rotation.z = -t * 1.2; b3.rotation.z = t * 1.7; } };
};
