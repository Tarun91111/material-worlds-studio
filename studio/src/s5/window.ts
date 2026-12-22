// Looks for the three windows between worlds. The picture itself comes from film/portal.ts; these only decide how it sits in the surface.
import * as THREE from "three";
import type { Portal } from "../film/portal";
const VS = "varying vec3 vN; varying vec3 vV; varying vec4 vC; varying vec3 vL; void main(){ vec4 m = modelViewMatrix * vec4(position,1.0); vN = normalMatrix * normal; vV = -m.xyz; vL = position; vC = gl_Position = projectionMatrix * m; }";
/** a ball you can look into. bend: how strongly it widens the view; rim: darkening or tint at the edge */
export const ballWindow = (p: Portal, rim = "#0a2016") => {
  const m = new THREE.ShaderMaterial({ toneMapped: false, vertexShader: VS, uniforms: { t: { value: p.rt.texture }, bend: { value: 0 }, edge: { value: 0 }, rim: { value: new THREE.Color(rim) } },
    fragmentShader: `uniform sampler2D t; uniform float bend; uniform float edge; uniform vec3 rim; varying vec3 vN; varying vec3 vV; varying vec4 vC;
    void main(){ vec3 n = normalize(vN); float f = 1.0 - abs(dot(n, normalize(vV))); vec2 u = vC.xy / vC.w * 0.5 + 0.5 + n.xy * vec2(0.5625, 1.0) * bend * (0.35 + f);
      vec3 c = texture2D(t, clamp(u, 0.002, 0.998)).rgb; gl_FragColor = vec4(mix(c, rim, edge * f * f * f), 1.0); }` });
  p.material = m; p.mesh.material = m; p.mesh.castShadow = false; return m.uniforms;
};
/** still water in a round frame of radius r: `open` clears it from the middle, `age` = seconds since something fell in */
export const waterWindow = (p: Portal, r: number) => {
  const m = new THREE.ShaderMaterial({ toneMapped: false, vertexShader: VS, uniforms: { t: { value: p.rt.texture }, open: { value: 0 }, age: { value: -1 }, amp: { value: 0 }, r: { value: r } },
    fragmentShader: `uniform sampler2D t; uniform float open; uniform float age; uniform float amp; uniform float r; varying vec4 vC; varying vec3 vL;
    void main(){ float d = length(vL.xy) / r; if (d > open) discard; vec2 dir = vL.xy / max(1e-4, length(vL.xy)); float w = sin(d * 21.0 - age * 26.0) * smoothstep(age * 3.6, age * 3.6 - 0.5, d) * amp;
      vec2 u = vC.xy / vC.w * 0.5 + 0.5 + dir * vec2(0.5625, 1.0) * w * 0.035; vec3 c = texture2D(t, clamp(u, 0.002, 0.998)).rgb;
      c += vec3(0.75, 0.95, 1.0) * max(0.0, w) * 0.22; c *= 1.0 + 0.6 * smoothstep(open - 0.12, open, d) * step(open, 0.999); gl_FragColor = vec4(c, 1.0); }` });
  p.material = m; p.mesh.material = m; p.mesh.castShadow = false; return m.uniforms;
};
/** thin clear film: bright rim, one window glint high up, a soft one low down. For bubbles and the glass over the marble */
export const filmMat = (tint = "#dffaff", k = 1) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(tint) }, k: { value: k } },
  vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 p = vec4(position,1.0); vec3 n = normal;\n#ifdef USE_INSTANCING\n p = instanceMatrix * p; n = mat3(instanceMatrix) * n;\n#endif\n vec4 m = modelViewMatrix * p; vN = normalMatrix * n; vV = -m.xyz; gl_Position = projectionMatrix * m; }",
  fragmentShader: `uniform vec3 c; uniform float k; varying vec3 vN; varying vec3 vV; float spot(vec3 n, vec3 d, float a, float b){ return smoothstep(a, b, dot(n, normalize(d))); }
    void main(){ vec3 n = normalize(vN); float nv = abs(dot(n, normalize(vV))), f = pow(1.0 - nv, 3.0); vec3 o = c * f * 0.95; o += vec3(1.0) * 0.95 * spot(n, vec3(-0.5, 0.62, 0.6), 0.965, 0.985) * step(abs(n.x + 0.5), 0.9); o += c * 0.35 * spot(n, vec3(0.5, -0.62, 0.55), 0.95, 0.99); gl_FragColor = vec4(o * k, 1.0); }` });
