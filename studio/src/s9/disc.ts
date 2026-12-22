// The record that stands beside the phone: black vinyl that turns to clear glass. Its middle is the origin, it looks along +z.
import * as THREE from "three";
import { glassEdge, glassFilm, group, lathe, mat, mesh } from "../kit/parts";
import { flatRing, grooveTex, labelTex } from "../s6/vinyl";
import { DISC, DR, ease, FADE } from "./moves";
const LB = 0.82, HALF = 0.05, HOLE = 0.09;
export const makeDisc = () => {
  const flat = (o: THREE.Object3D) => { o.rotation.x = Math.PI / 2; return o; };
  const vinyl = mat("#ffffff", { map: grooveTex(false), bumpMap: grooveTex(true), bumpScale: 1.2, roughness: 0.26, clearcoat: 0.3, clearcoatRoughness: 0.3, anisotropy: 0.85, anisotropyRotation: Math.PI / 2 }), ink = mat("#08080a", { roughness: 0.25, clearcoat: 1 });
  const lab = mesh(new THREE.RingGeometry(HOLE, LB, 128), mat("#ffffff", { map: labelTex(), roughness: 0.55, clearcoat: 0.25 }), [0, 0, HALF + 0.004]);
  const black = group(flat(mesh(flatRing(LB, DR - 0.05, HALF), vinyl)), flat(mesh(lathe([[LB, -HALF], [DR - 0.05, -HALF], [DR, -0.02], [DR, 0.02], [DR - 0.05, HALF]], 256), ink)), lab);
  // the same record in glass: rim, groove lines and a pale label ring
  const rimG = lathe([[DR - 0.09, -HALF], [DR - 0.03, -HALF], [DR, -0.02], [DR, 0.02], [DR - 0.03, HALF], [DR - 0.09, HALF]], 256), body = new THREE.CircleGeometry(DR - 0.04, 192);
  const clear = group(flat(mesh(rimG, glassEdge(0.8, "#3d5a55", 1.1))), flat(mesh(rimG, glassFilm(THREE.FrontSide, 2.2))), mesh(body, mat("#dff0ec", { transparent: true, opacity: 0.13, roughness: 0.04, clearcoat: 1, depthWrite: false, envMapIntensity: 0.9 }), [0, 0, HALF]));
  const line = (r: number, o: number, w = 0.006) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, w, 6, 200), new THREE.MeshBasicMaterial({ color: "#5f7d77", transparent: true, opacity: o, depthWrite: false })); m.position.z = HALF; clear.add(m); };
  for (let i = 0; i < 11; i++) line(LB + 0.14 + i * 0.122, i % 3 ? 0.16 : 0.34); line(LB, 0.6, 0.012); line(HOLE, 0.6, 0.012); clear.traverse((o) => { o.castShadow = o.receiveShadow = false; });
  const sheen = new THREE.Mesh(new THREE.CircleGeometry(DR - 0.05, 128), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {}, vertexShader: "varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }", fragmentShader: "varying vec2 p; void main(){ float d = dot(p, normalize(vec2(1.0, -0.75))); float a = smoothstep(0.30, 0.34, d + 0.75) * smoothstep(0.86, 0.82, d + 0.75) + 0.7 * smoothstep(1.0, 1.03, d + 0.75) * smoothstep(1.16, 1.13, d + 0.75); gl_FragColor = vec4(vec3(0.16) * a, 1.0); }" })); sheen.position.z = HALF + 0.01; const still = group(sheen);
  const spin = group(black, clear), obj = group(spin, still);
  const ROLL = 7.6;
  const update = (t: number, d: number) => {
    obj.visible = t > 104.55 && t < 107.3; const x = -ROLL * (1 - ease(t, 104.6, 105.3, "out")), rock = t > 105.3 ? -0.03 * Math.exp(-(t - 105.3) * 6) * Math.sin((t - 105.3) * 16) : 0; obj.position.set(DISC[0] + x + rock * DR, DR, DISC[2]); obj.rotation.y = 0.1;
    spin.rotation.z = -(x + rock * DR) / DR; const k = ease(t, FADE.a, FADE.b), glass = d < k; black.visible = !glass; clear.visible = glass; still.visible = glass;
  };
  return { obj, update };
};
