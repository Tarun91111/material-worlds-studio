// An opening that shows another World: a marble you can look into, a window, a drop.
import * as THREE from "three";
import type { Engine, World } from "../kit/engine";

/**
 * Put `mesh` (or `material` on your own mesh) in World A, list the portal in A's `portals`, and it shows World B as seen by the same camera, moved by `toB`.
 * Fly through: when the opening fills the frame, return B from update() with its cam = `portal.camB(camA)`; nothing jumps.
 */
export class Portal {
  rt = new THREE.WebGLRenderTarget(1920, 1080, { type: THREE.HalfFloatType });
  cam = new THREE.PerspectiveCamera();
  material: THREE.ShaderMaterial;
  mesh: THREE.Mesh;
  /** set false when nobody sees it: it costs one more picture per pass */
  on = true;
  constructor(public world: World, geo: THREE.BufferGeometry, public toB = new THREE.Matrix4(), /** bends the view like a glass ball, 0 = flat hole */ refract = 0, /** darkens towards the edge */ edge = 0) {
    this.material = new THREE.ShaderMaterial({
      uniforms: { t: { value: this.rt.texture }, res: { value: new THREE.Vector2(1920, 1080) }, k: { value: refract }, e: { value: edge }, gain: { value: 1 } },
      vertexShader: "varying vec3 vN; varying vec3 vV; varying vec4 vC; void main(){ vec4 m = modelViewMatrix * vec4(position,1.0); vN = normalMatrix * normal; vV = -m.xyz; vC = gl_Position = projectionMatrix * m; }",
      fragmentShader: "uniform sampler2D t; uniform float k; uniform float e; uniform float gain; varying vec3 vN; varying vec3 vV; varying vec4 vC; void main(){ vec3 n = normalize(vN); float f = 1.0 - abs(dot(n, normalize(vV))); vec2 u = vC.xy / vC.w * 0.5 + 0.5 - n.xy * k * f; gl_FragColor = vec4(texture2D(t, u).rgb * gain * (1.0 - e * f * f), 1.0); }",
      toneMapped: false,
    });
    this.mesh = new THREE.Mesh(geo, this.material);
  }
  /** how strongly the view bends; ease it to 0 before flying through */
  set refract(k: number) { this.material.uniforms.k.value = k; }
  set edge(k: number) { this.material.uniforms.e.value = k; }
  camB(c: World["cam"]): World["cam"] { const f = (v: [number, number, number]) => new THREE.Vector3(...v).applyMatrix4(this.toB).toArray() as [number, number, number]; return { ...c, pos: f(c.pos), tgt: f(c.tgt), focus: c.focus && f(c.focus), lens: (c.lens ?? 0) * this.toB.getMaxScaleOnAxis() }; }
  draw(e: Engine, main: THREE.PerspectiveCamera, pass: number, passes: number) {
    if (!this.on) return;
    if (this.rt.width !== e.w) this.rt.setSize(e.w, e.h);
    e.prepare(this.world); e.pose(this.world, pass, passes);
    const c = this.cam, m = this.toB.clone().multiply(main.matrixWorld), s = new THREE.Vector3(); m.decompose(c.position, c.quaternion, s);
    c.near = main.near; c.far = main.far; c.updateMatrixWorld(); c.projectionMatrix.copy(main.projectionMatrix); c.projectionMatrixInverse.copy(main.projectionMatrixInverse);
    this.world.mirrors?.forEach((q) => q.render(e.gl, this.world.scene, c, 0, 0));
    this.world.portals?.forEach((q) => q.draw(e, c, pass, passes));
    const old = e.gl.getRenderTarget(); e.gl.setRenderTarget(this.rt); e.gl.clear(); e.gl.render(this.world.scene, c); e.gl.setRenderTarget(old);
  }
}
