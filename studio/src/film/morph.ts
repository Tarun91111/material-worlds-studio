// A flat app tile that swells into a ball, in one unbroken shape: k = 0 is the kit's appTile, k = 1 the kit's marble.
import * as THREE from "three";
import { App, tex } from "../kit/assets";
import { canvasTex, fibre } from "../kit/tex";
import { appMarble, mat, SKINS } from "../kit/parts";
import { clamp, mix } from "./anim";

/** face along +z, like every ball in the kit. For a tile lying flat, turn it by rotation.x = -90 degrees */
export class MorphGeo extends THREE.BufferGeometry {
  constructor(public A = 64, public B = 24) {
    super(); const n = (A + 1) * (B + 1) * 2, ix: number[] = [];
    for (const a of ["position", "normal"]) this.setAttribute(a, new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (const s of [0, 1]) { const o = (s * n) / 2; for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = o + j * (A + 1) + i, b = a + 1, c = a + A + 1, e = c + 1; if (s === 0) ix.push(a, c, b, b, c, e); else ix.push(a, b, c, b, e, c); } }
    this.setIndex(ix); this.addGroup(0, ix.length / 2, 0); this.addGroup(ix.length / 2, ix.length / 2, 1); this.set(0.23, 0.02, 0.12);
    this.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.8);
  }
  /** rc = corner radius seen from above, re = radius of the edge, h = thickness, of a 1 x 1 tile. (0.5, 0.5, 1) is a ball */
  set(rc: number, re: number, h: number) {
    re = Math.min(re, h / 2, rc); const { A, B } = this, P = this.getAttribute("position") as THREE.BufferAttribute, N = this.getAttribute("normal") as THREE.BufferAttribute, U = this.getAttribute("uv") as THREE.BufferAttribute;
    const flat = 1 - re / 0.5, jf = Math.round(flat * B * 0.5), ball = clamp((re - 0.02) / 0.48);
    for (let i = 0; i <= A; i++) {
      // a ray from the middle to the rounded-square outline, for the outline shrunk by `ins`
      const f = (i / A) * Math.PI * 2, c = Math.cos(f), s = Math.sin(f), ac = Math.abs(c), as = Math.abs(s), hi = Math.max(ac, as), lo = Math.min(ac, as);
      const line = (ins: number) => {
        const H = 0.5 - ins, r = Math.max(0, rc - ins), a = H - r; let k = H / hi, nx = 1, ny = 0;
        if ((k * lo) > a) { const b = a * (hi + lo), q = b + Math.sqrt(Math.max(0, b * b - 2 * a * a + r * r)); k = q; nx = r > 1e-6 ? (hi * k - a) / r : hi; ny = r > 1e-6 ? (lo * k - a) / r : lo; }
        const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L; const [gx, gy] = ac >= as ? [nx, ny] : [ny, nx]; return [k, gx * Math.sign(c || 1), gy * Math.sign(s || 1)];
      };
      const [k0] = line(re);
      for (let j = 0; j <= B; j++) {
        let R: number, z: number, nr = 0, nz = 1, gx = c, gy = s;
        if (j < jf) { R = (k0 * j) / jf; z = h / 2; }
        else { const e = ((j - jf) / (B - jf)) * (Math.PI / 2), l = line(re * (1 - Math.sin(e))); R = l[0]; gx = l[1]; gy = l[2]; z = h / 2 - re + re * Math.cos(e); nr = Math.sin(e); nz = Math.cos(e); if (re < 0.499 && j === jf) { nr = 0; nz = 1; } }
        // picture: laid flat on the tile, wrapped round the ball (as in ballGeo)
        const q = mix(R * 2, Math.atan2(R, Math.max(1e-6, z)) / (Math.PI / 2), ball);
        for (const side of [0, 1]) { const v = side * (A + 1) * (B + 1) + j * (A + 1) + i, m = side ? -1 : 1; P.setXYZ(v, R * c, R * s, z * m); N.setXYZ(v, gx * nr, gy * nr, nz * m); U.setXY(v, 0.5 + 0.5 * q * c * m, 0.5 + 0.5 * q * s); }
      }
    }
    P.needsUpdate = N.needsUpdate = U.needsUpdate = true;
  }
  /** k 0..1: corners round off first, then it swells. Skips the work if k did not change */
  k(k: number) { k = Math.round(k * 2000) / 2000; if (k === this.last) return this; this.last = k; const e = (a: number, b: number) => { const x = clamp((k - a) / (b - a)); return x * x * (3 - 2 * x); }; this.set(mix(0.23, 0.5, e(0, 0.45)), mix(0.02, 0.5, e(0.25, 1)), mix(0.12, 1, e(0.25, 1))); return this; }
  private last = -1;
}
/** thickness of the morph at k, so that you can stand it on the ground */
export const morphH = (k: number) => { const x = clamp((k - 0.25) / 0.75); return mix(0.12, 1, x * x * (3 - 2 * x)); };

/** An app that is a tile at k = 0 and the kit's gloss marble at k = 1. `obj` is what you place and turn; call `set(k)` in update(). */
export const appMorph = (app: App) => {
  const geo = new MorphGeo(48, 16), k = { value: 0 }, obj = new THREE.Group(), marble = appMarble(app);
  const m = mat("#ffffff", { map: tex(`ball/${app}`), ...SKINS.gloss, bumpMap: fibre("card"), bumpScale: 0.5 });
  const card = canvasTex(`tile-${app}`, 512, 512, (g) => { g.fillStyle = "#fbf8f2"; g.fillRect(0, 0, 512, 512); g.filter = "saturate(.82) brightness(1.02)"; g.drawImage(tex(`tile/${app}`).image as CanvasImageSource, 0, 0, 512, 512); g.filter = "none"; g.fillStyle = "rgba(239,235,227,.10)"; g.fillRect(0, 0, 512, 512); }, true, false);
  m.onBeforeCompile = (s) => { s.uniforms.tCard = { value: card }; s.uniforms.kCard = k; s.fragmentShader = "uniform sampler2D tCard; uniform float kCard;\n" + s.fragmentShader.replace("#include <map_fragment>", "diffuseColor *= mix(texture2D(tCard, vMapUv), texture2D(map, vMapUv), kCard);"); };
  const tile = new THREE.Mesh(geo, [m, m]); tile.castShadow = tile.receiveShadow = true; obj.add(tile, marble);
  return { obj, set: (x: number) => { const done = x >= 0.999; tile.visible = !done; marble.visible = done; if (done) return; geo.k(x); k.value = clamp((x - 0.3) / 0.5); m.roughness = mix(1, SKINS.gloss.roughness!, x); m.clearcoat = Math.max(0.001, SKINS.gloss.clearcoat! * x); m.envMapIntensity = mix(0.3, 1, x); m.bumpScale = 0.5 * (1 - x); } };
};
