// R6: inside a lava lamp. The Orb sinks and stretches like a drop between columns of warm wax.
import * as THREE from "three";
import type { V3, World } from "../kit/engine";
import { ballGeo, mat, mesh, orb } from "../kit/parts";
import { blobs, sdfMesh, smin, smoothNormals } from "../kit/sdf";
import { scene } from "./common";

/** wax lit from below: light soaks in, undersides and thin parts glow, tops go deep */
export const wax = () => {
  const m = mat("#F2A65E", { roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 0.5 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = "varying vec3 vW; varying vec3 vWN;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n vW = (modelMatrix * vec4(transformed,1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);");
    s.fragmentShader = "varying vec3 vW; varying vec3 vWN;\n" + s.fragmentShader.replace("#include <emissivemap_fragment>", `
      { float h = smoothstep(4.6, -3.2, vW.y); float un = 0.5 - 0.5 * normalize(vWN).y; float nv = saturate(dot(normalize(vNormal), normalize(vViewPosition)));
        vec3 hot = vec3(1.0, 0.70, 0.28), deep = vec3(0.62, 0.13, 0.03);
        vec3 g = mix(deep, hot, clamp(h * 0.65 + un * 0.55, 0.0, 1.0));
        totalEmissiveRadiance += g * (0.16 + 0.62 * h * (0.35 + un) + 0.30 * un + 0.22 * pow(1.0 - nv, 2.5)); }`);
  };
  return m;
};
/** the lamp: a tapered glass body full of glowing liquid, darker where the wall turns away, with a window mirrored in it */
export const lampWall = () => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 5.2, 13, 128, 1, true), new THREE.ShaderMaterial({
    side: THREE.BackSide, fog: false,
    vertexShader: "varying vec3 w; void main(){ vec4 q = modelMatrix * vec4(position,1.0); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }",
    fragmentShader: `varying vec3 w; float win(float a, float c, float k){ return smoothstep(k, k * 0.55, abs(a - c)); }
      void main(){ float h = smoothstep(-3.6, 5.2, w.y); vec3 a = vec3(1.0,0.72,0.22), b = vec3(0.93,0.33,0.05), c = vec3(0.24,0.035,0.012);
        vec3 col = mix(mix(a, b, smoothstep(0.0, 0.5, h)), c, smoothstep(0.42, 1.0, h)); float an = atan(w.x, -w.z);
        col = mix(col, vec3(0.30,0.05,0.012) * (1.2 - h), 0.8 * smoothstep(0.4, 1.3, abs(an))); col += vec3(1.0,0.5,0.15) * 0.35 * exp(-pow(length(vec2(an * 1.1, (w.y + 1.2) * 0.32)), 2.0) * 1.6);
        col += vec3(1.0,0.8,0.55) * 0.07 * win(an, -0.92, 0.1) * smoothstep(-2.0, 0.0, w.y) * smoothstep(6.0, 3.0, w.y);
        col += vec3(1.0,0.8,0.55) * 0.035 * win(an, 1.02, 0.05) * smoothstep(-2.0, 0.0, w.y);
        gl_FragColor = vec4(col * 1.05, 1.0); }`,
  }));
  m.position.y = 1.6; return m;
};

export const lava = (): World => {
  const cam: V3 = [0.35, 0.55, 4.1], at: V3 = [-0.25, 0.05, 0.9];
  // the drop: a ball below, drawn out to a thread above
  const g = ballGeo(0.5, 2, 1, 160), p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = Math.max(0, (y - 0.2) / 0.3), k = 1 - 0.3 * Math.pow(t, 1.2); p.setXYZ(i, p.getX(i) * k * 1.02, y + 1.55 * Math.pow(t, 2.1), p.getZ(i) * k * 1.02); }
  smoothNormals(g);
  const o = orb({ mood: "calm", look: [0.1, -0.35], at, geo: g, lean: -0.1, skin: { roughness: 0.22, emissive: "#ff3a1c", emissiveIntensity: 0.13 } }); o.rotation.y = 0.12;
  const W = wax(), blob = (l: { at: V3; r: number; sy?: number }[], lo: V3, hi: V3, k = 1.1, st = 0.075) => mesh(sdfMesh(blobs(l, k), lo, hi, st), W);
  const hills = blobs([{ at: [-1.9, -3.5, -0.9], r: 1.25 }, { at: [2.2, -3.3, -1.2], r: 1.5, sy: 1.25 }, { at: [2.45, -1.6, -1.35], r: 0.75, sy: 1.3 }, { at: [2.55, -0.35, -1.4], r: 0.42 }, { at: [0.2, -3.6, -2.2], r: 1.1 }], 1.5);
  const s = scene(
    lampWall(), o,
    mesh(sdfMesh((x, y, z) => smin(y + 3.05 + 0.14 * Math.sin(x * 1.3) * Math.cos(z), hills(x, y, z), 1.3), [-5.4, -4.4, -5.4], [5.4, 1, 3.6], 0.1), W),
    blob([{ at: [2.7, 2.0, -1.5], r: 1.02, sy: 1.12 }, { at: [2.45, 3.1, -1.4], r: 0.6 }], [1, 0.4, -3.2], [4.4, 4.6, 0.2]),
    blob([{ at: [-2.6, 1.05, -0.9], r: 0.92, sy: 1.3 }, { at: [-2.45, -0.5, -0.9], r: 0.36, sy: 1.6 }], [-4.2, -2, -2.4], [-1, 3, 0.6]),
    blob([{ at: [-0.9, 4.0, -1.6], r: 1.3, sy: 0.8 }, { at: [0.4, 4.3, -1.6], r: 1.1 }, { at: [-0.85, 2.75, -1.5], r: 0.38, sy: 1.5 }], [-3, 1.5, -3.6], [2.4, 6, 0.4]),
    blob([{ at: [0.95, 0.75, -3.0], r: 0.55, sy: 1.15 }], [0, -0.4, -4], [2, 2, -2]),
    blob([{ at: [1.55, -1.1, 0.5], r: 0.26, sy: 1.1 }], [1, -1.7, 0], [2, -0.5, 1], 0.5, 0.04),
    blob([{ at: [-1.35, 2.2, -2.8], r: 0.34 }], [-2, 1.6, -3.4], [-0.6, 2.8, -2.2], 0.5, 0.05),
  );
  return {
    scene: s, probe: { at: [0, 0.4, 1.6], hide: [o] },
    cam: { pos: cam, tgt: [0.12, 0.62, 0], fov: 60, roll: 0.09, focus: [at[0], at[1], at[2] + 0.45], lens: 0.04 },
    mood: {
      bg: "#1c0905",
      env: { top: "#5a1a08", mid: "#e0701c", bot: "#ffd27a", i: 0.9, panels: [{ dir: [-1, 0.5, 0.8], w: 3, h: 12, c: "#ffe9c4", i: 5 }, { dir: [0.1, -1, 0.3], w: 16, h: 16, c: "#ffc45e", i: 3 }] },
      key: { c: "#ffc27a", i: 1.5, dir: [-0.5, 0.35, 1], soft: 0.2 }, dome: { top: "#a8401a", side: "#f0893a", i: 0.5 }, bounce: { c: "#ffb347", i: 1.9 }, rim: { c: "#ffd9a0", i: 1.3, dir: [0.5, -0.5, -1] },
      shadow: { at: [0, 0, 0], area: 6 }, vignette: 0.4,
    },
  };
};
