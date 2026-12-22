// The render engine: plain three.js, many jittered passes averaged into one frame.
// Averaging gives true soft shadows, ambient occlusion, lens blur, motion blur and anti-aliasing with ordinary materials.
import * as THREE from "three";
import { rng } from "./noise";

export type V3 = [number, number, number];
export type Cam = { pos: V3; tgt: V3; fov: number; /** radians, positive = horizon tips clockwise */ roll?: number; /** sharp point; default tgt */ focus?: V3; /** lens radius in world units, 0 = all sharp */ lens?: number };
export type Panel = { dir: V3; w: number; h: number; c?: string; i: number; roll?: number };
export type Mood = {
  /** what the camera sees behind everything */
  bg: string;
  /** bottom colour of a vertical backdrop gradient (optional) */
  bg2?: string;
  /** reflections: a dome gradient plus softboxes */
  env: { top: string; mid: string; bot: string; i: number; panels: Panel[] };
  key: { c: string; i: number; dir: V3; /** size of the light: 0.02 = sun, 0.2 = big softbox */ soft: number };
  /** sky light with real occlusion */
  dome: { top: string; side: string; i: number };
  bounce?: { c: string; i: number };
  rim?: { c: string; i: number; dir: V3 };
  fog?: [string, number, number];
  exposure?: number;
  vignette?: number;
  /** centre and half-size of the shadow box */
  shadow?: { at: V3; area: number };
};
export type World = {
  scene: THREE.Scene;
  cam: Cam;
  mood: Mood;
  /** u in [0,1) is the shutter position inside the frame: move things here to get real motion blur */
  shutter?: (u: number) => void;
  /** bake the surroundings into the reflections, seen from here; `hide` is left out of the bake */
  probe?: { at: V3; hide?: THREE.Object3D[] };
  mirrors?: Mirror[];
  /** openings that show another World (film/portal.ts); drawn before the main picture on every pass */
  portals?: { draw: (e: Engine, cam: THREE.PerspectiveCamera, pass: number, passes: number) => void }[];
  samples?: number;
};

/* Environment light keeps its reflections, but most of its diffuse part is dropped: the dome light below does that job, with occlusion. */
const ENV_DIFFUSE = 0.22;
let patched = false;
const patchChunks = () => {
  if (patched) return;
  patched = true;
  const C = THREE.ShaderChunk as unknown as Record<string, string>;
  C.lights_fragment_maps = C.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );", `iblIrradiance += ${ENV_DIFFUSE} * getIBLIrradiance( geometryNormal );`);
  // The dome light (second shadow light) only fills: no glints from it, or every pass would leave a dot on glossy balls.
  C.lights_fragment_begin = C.lights_fragment_begin.replace(/(getDirectionalLightInfo\( directionalLight, directLight \);[\s\S]*?)(RE_Direct\( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight \);)/, `$1
		#if UNROLLED_LOOP_INDEX == 1
		vec3 keepSpec = reflectedLight.directSpecular;
		#ifdef USE_CLEARCOAT
		vec3 keepCoat = clearcoatSpecularDirect;
		#endif
		#endif
		#if defined( USE_CLEARCOAT ) && UNROLLED_LOOP_INDEX == 0
		float keepRough = material.clearcoatRoughness; material.clearcoatRoughness = max( keepRough, 0.17 );
		#endif
		#if UNROLLED_LOOP_INDEX == 0
		float keepBase = material.roughness; material.roughness = max( keepBase, 0.2 );
		#endif
		$2
		#if defined( USE_CLEARCOAT ) && UNROLLED_LOOP_INDEX == 0
		material.clearcoatRoughness = keepRough;
		#endif
		#if UNROLLED_LOOP_INDEX == 0
		material.roughness = keepBase;
		#endif
		#if UNROLLED_LOOP_INDEX == 1
		reflectedLight.directSpecular = keepSpec;
		#ifdef USE_CLEARCOAT
		clearcoatSpecularDirect = keepCoat;
		#endif
		#endif`);
  // The key's glint is softened a little, so its separate passes blend into one highlight.
  if (!C.lights_fragment_begin.includes("keepSpec")) throw new Error("dome patch missed");
};

const quadVS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const addFS = "uniform sampler2D t; uniform float k; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb; gl_FragColor = vec4(min(c, vec3(24.0)) * k, 1.0); }";
const outFS = `uniform sampler2D t; uniform float ex; uniform float vig; uniform float asp; varying vec2 vUv;
vec3 shoulder(vec3 x){ vec3 a = vec3(0.72); vec3 h = a + (1.0 - a) * (1.0 - exp(-(x - a) / (1.0 - a))); return mix(x, h, step(a, x)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
void main(){
  vec3 c = texture2D(t, vUv).rgb * ex;
  vec2 q = (vUv - 0.5) * vec2(asp, 1.0) / max(asp, 1.0) * 2.0;
  c *= 1.0 - vig * smoothstep(0.35, 1.25, length(q));
  // very bright colours lose a little saturation, as film does
  float m = max(c.r, max(c.g, c.b)); c = mix(c, vec3(m), 0.35 * smoothstep(1.0, 4.0, m));
  c = shoulder(c);
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0/2.4)) - 0.055, step(0.0031308, c));
  c += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}`;

const domeVS = "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }";
const domeFS = "uniform vec3 a; uniform vec3 b; uniform vec3 c; varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 k = h > 0.0 ? mix(b, a, smoothstep(0.0, 0.8, h)) : mix(b, c, smoothstep(0.0, 0.35, -h)); gl_FragColor = vec4(k, 1.0); }";

const envScene = (e: Mood["env"]) => {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), new THREE.ShaderMaterial({ vertexShader: domeVS, fragmentShader: domeFS, side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(e.top) }, b: { value: new THREE.Color(e.mid) }, c: { value: new THREE.Color(e.bot) } } })));
  for (const p of e.panels) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), new THREE.MeshBasicMaterial({ color: new THREE.Color(p.c ?? "#ffffff").multiplyScalar(p.i), side: THREE.DoubleSide }));
    m.position.set(...p.dir).normalize().multiplyScalar(20);
    m.lookAt(0, 0, 0);
    if (p.roll) m.rotateZ(p.roll);
    s.add(m);
  }
  return s;
};

/** A flat mirror floor (ice, wet stone). Give `material` to a flat mesh lying in the plane y = `y`. */
export class Mirror {
  rt = new THREE.WebGLRenderTarget(1920, 1080, { type: THREE.HalfFloatType, samples: 0 });
  cam = new THREE.PerspectiveCamera();
  matrix = new THREE.Matrix4();
  constructor(public material: THREE.MeshPhysicalMaterial, public mesh: THREE.Object3D, public y = 0, public blur = 0.004, strength = 1, f0 = 0.05) {
    material.envMapIntensity = 0;
    material.onBeforeCompile = (s) => {
      s.uniforms.tMir = { value: this.rt.texture };
      s.uniforms.mMir = { value: this.matrix };
      s.uniforms.kMir = { value: strength };
      s.vertexShader = "uniform mat4 mMir; varying vec4 vMir;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n vMir = mMir * modelMatrix * vec4(transformed, 1.0);");
      s.fragmentShader = "uniform sampler2D tMir; uniform float kMir; varying vec4 vMir;\n" + s.fragmentShader.replace("#include <opaque_fragment>", `
        { float fr = ${f0.toFixed(3)} + ${(1 - f0).toFixed(3)} * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 5.0);
          vec2 mu = vMir.xy / vMir.w + (normal.xy - normalize(vNormal).xy) * 0.06;
          outgoingLight = outgoingLight * (1.0 - fr * 0.8) + texture2D(tMir, mu).rgb * fr * kMir; }
        #include <opaque_fragment>`);
    };
  }
  render(gl: THREE.WebGLRenderer, scene: THREE.Scene, main: THREE.PerspectiveCamera, jx: number, jz: number) {
    const n = new THREE.Vector3(jx * this.blur, 1, jz * this.blur).normalize();
    const o = new THREE.Vector3(0, this.y, 0);
    const p = main.position.clone().sub(o).reflect(n).add(o);
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(main.quaternion).reflect(n);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(main.quaternion).reflect(n);
    const c = this.cam;
    c.position.copy(p); c.up.copy(up); c.lookAt(p.clone().add(fwd)); c.near = main.near; c.far = main.far; c.updateMatrixWorld();
    c.projectionMatrix.copy(main.projectionMatrix);
    this.matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // oblique near plane: nothing below the floor shows in the reflection
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, this.y + 0.002, 0)).applyMatrix4(c.matrixWorldInverse);
    const cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = c.projectionMatrix.elements;
    const q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    cp.multiplyScalar(2 / cp.dot(q));
    e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.mesh.visible = false;
    const old = gl.getRenderTarget();
    gl.setRenderTarget(this.rt); gl.clear(); gl.render(scene, c); gl.setRenderTarget(old);
    this.mesh.visible = true;
  }
}

/** low-discrepancy pairs, so few passes already look smooth */
const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const disk = (u: number, v: number): [number, number] => { const r = Math.sqrt(u), a = v * Math.PI * 2; return [r * Math.cos(a), r * Math.sin(a)]; };

export class Engine {
  gl: THREE.WebGLRenderer;
  private sample: THREE.WebGLRenderTarget;
  private acc: THREE.WebGLRenderTarget;
  private quad: THREE.Mesh;
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private add: THREE.ShaderMaterial;
  private out: THREE.ShaderMaterial;
  private envs = new WeakMap<World, THREE.Texture>();
  constructor(canvas: HTMLCanvasElement, public w: number, public h: number) {
    patchChunks();
    const gl = (this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }));
    gl.setPixelRatio(1); gl.setSize(w, h, false);
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
    gl.localClippingEnabled = true;
    this.sample = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
    this.acc = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, depthBuffer: false });
    this.add = new THREE.ShaderMaterial({ vertexShader: quadVS, fragmentShader: addFS, uniforms: { t: { value: this.sample.texture }, k: { value: 1 } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, depthTest: false, depthWrite: false, transparent: true });
    this.out = new THREE.ShaderMaterial({ vertexShader: quadVS, fragmentShader: outFS, uniforms: { t: { value: this.acc.texture }, ex: { value: 1 }, vig: { value: 0 }, asp: { value: w / h } }, depthTest: false, depthWrite: false, toneMapped: false });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.add);
    this.quad.frustumCulled = false;
  }
  private lights = new WeakMap<World, { key: THREE.DirectionalLight; dome: THREE.DirectionalLight; rim?: THREE.DirectionalLight }>();
  private setup(w: World) {
    const m = w.mood, at = new THREE.Vector3(...(m.shadow?.at ?? w.cam.tgt)), area = m.shadow?.area ?? 8;
    const mk = (size: number) => {
      const l = new THREE.DirectionalLight("#fff", 1);
      l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.012; l.shadow.radius = 1;
      const c = l.shadow.camera; c.left = c.bottom = -area; c.right = c.top = area; c.near = 1; c.far = 40 + area * 4; c.updateProjectionMatrix();
      l.target.position.copy(at); w.scene.add(l, l.target); return l;
    };
    const L = { key: mk(3072), dome: mk(1536), rim: undefined as THREE.DirectionalLight | undefined };
    if (m.bounce) w.scene.add(new THREE.HemisphereLight("#000000", m.bounce.c, m.bounce.i));
    if (m.rim) { const r = (L.rim = new THREE.DirectionalLight(m.rim.c, m.rim.i)); r.position.copy(at).add(new THREE.Vector3(...m.rim.dir).normalize().multiplyScalar(30)); r.target.position.copy(at); w.scene.add(r, r.target); }
    if (m.fog) w.scene.fog = new THREE.Fog(m.fog[0], m.fog[1], m.fog[2]);
    // casters are drawn by the side that faces the light, so no light leaks in where a ball touches the ground
    w.scene.traverse((o) => { const q = (o as THREE.Mesh).material; if (q) for (const x of Array.isArray(q) ? q : [q]) x.shadowSide = x.side === THREE.DoubleSide ? THREE.DoubleSide : x.side === THREE.BackSide ? THREE.BackSide : THREE.FrontSide; });
    this.lights.set(w, L);
    this.pose(w, 0, 1);
    // reflections
    const pm = new THREE.PMREMGenerator(this.gl);
    let env = pm.fromScene(envScene(m.env), 0.004, 0.1, 100).texture;
    w.scene.environment = env; w.scene.environmentIntensity = m.env.i;
    const bg = (): THREE.Color | THREE.Texture => {
      if (!m.bg2) return new THREE.Color(m.bg);
      const c = document.createElement("canvas"); c.width = 4; c.height = 512; const g = c.getContext("2d")!;
      const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, m.bg); gr.addColorStop(1, m.bg2); g.fillStyle = gr; g.fillRect(0, 0, 4, 512);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    };
    if (w.probe) {
      const hid = (w.probe.hide ?? []).filter((o) => o.visible); hid.forEach((o) => (o.visible = false));
      w.scene.background = env; w.scene.backgroundIntensity = m.env.i;
      const baked = pm.fromScene(w.scene, 0, 0.05, 200, { size: 512, position: new THREE.Vector3(...w.probe.at) }).texture;
      hid.forEach((o) => (o.visible = true));
      env = baked; w.scene.environment = env; w.scene.environmentIntensity = 1; w.scene.backgroundIntensity = 1;
    }
    w.scene.background = bg();
    pm.dispose();
    this.envs.set(w, env);
  }
  /** put both shadow lights in their place for pass i of n */
  pose(w: World, i: number, n: number) {
    const L = this.lights.get(w)!, m = w.mood, at = L.key.target.position, area = m.shadow?.area ?? 8, D = 20 + area * 1.5;
    if (m.shadow) { at.set(...m.shadow.at); L.dome.target.position.copy(at); L.key.target.updateMatrixWorld(); L.dome.target.updateMatrixWorld(); }
    for (const l of [L.key, L.dome]) { const c = l.shadow.camera; if (c.right !== area) { c.left = c.bottom = -area; c.right = c.top = area; c.far = 40 + area * 4; c.updateProjectionMatrix(); } }
    const d = new THREE.Vector3(...m.key.dir).normalize();
    const a = new THREE.Vector3(0, 1, 0.01).cross(d).normalize(), b = d.clone().cross(a);
    const [x, y] = disk(halton(i + 1, 2), halton(i + 1, 3));
    d.addScaledVector(a, x * m.key.soft).addScaledVector(b, y * m.key.soft).normalize();
    L.key.position.copy(at).addScaledVector(d, D); L.key.color.set(m.key.c); L.key.intensity = m.key.i;
    // uniform over the upper half: height is the first number, compass angle the second
    const h = 0.06 + 0.94 * ((i + 0.5) / n), an = halton(i + 1, 5) * Math.PI * 2, s = Math.sqrt(1 - h * h);
    L.dome.position.copy(at).add(new THREE.Vector3(Math.cos(an) * s, h, Math.sin(an) * s).multiplyScalar(D));
    L.dome.color.set(m.dome.side).lerp(new THREE.Color(m.dome.top), h); L.dome.intensity = m.dome.i * 2;
    L.key.updateMatrixWorld(); L.dome.updateMatrixWorld();
  }
  /** wait until the GPU has really finished, so that timings are true */
  sync() { this.gl.getContext().readPixels(0, 0, 1, 1, 6408, 5121, new Uint8Array(4)); }
  /** set up lights and reflections now, with the scene as it stands (film calls this at a fixed moment, so frames can be drawn in any order) */
  prepare(w: World) { if (!this.lights.has(w)) this.setup(w); }
  /** `live(u, d)` replaces the shutter for film: it sets the scene for shutter position u and returns the World to draw on this pass. d in [0,1) is a second, unrelated number for dissolves. */
  render(w: World, samples = w.samples ?? 96, live?: (u: number, d: number) => World) {
    const gl = this.gl, cam = new THREE.PerspectiveCamera(w.cam.fov, this.w / this.h, 0.05, 400);
    if (!live && !this.lights.has(w)) { w.shutter?.(1); this.setup(w); }
    const rnd = rng("pix"), right = new THREE.Vector3(), up = new THREE.Vector3(), fwd = new THREE.Vector3(), base = new THREE.Vector3();
    let fd = 1;
    const aim = (c: Cam) => {
      cam.fov = c.fov; cam.position.set(...c.pos); cam.lookAt(...c.tgt); if (c.roll) cam.rotateZ(c.roll); cam.updateMatrixWorld();
      right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1); fwd.setFromMatrixColumn(cam.matrixWorld, 2).negate();
      base.copy(cam.position); fd = new THREE.Vector3(...(c.focus ?? c.tgt)).sub(base).dot(fwd);
    };
    gl.autoClear = false; gl.setClearColor(0x000000, 0); gl.setRenderTarget(this.acc); gl.clear();
    this.add.uniforms.k.value = 1 / samples;
    for (let i = 0; i < samples; i++) {
      // the shutter runs in a shuffled order so it does not line up with the light or the lens
      const u = (i * 0.6180339887) % 1;
      if (live) { w = live(u, (i * 0.5698402909 + 0.5) % 1); this.prepare(w); } else w.shutter?.(u);
      this.pose(w, i, samples); aim(w.cam);
      cam.setViewOffset(this.w, this.h, halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5, this.w, this.h);
      const [lx, ly] = disk((i + rnd()) / samples, (i * 0.7548776662) % 1).map((v) => v * (w.cam.lens ?? 0));
      cam.position.copy(base).addScaledVector(right, lx).addScaledVector(up, ly); cam.updateMatrixWorld();
      const e = cam.projectionMatrix.elements; e[8] -= (e[0] * lx) / fd; e[9] -= (e[5] * ly) / fd; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const [mx, mz] = disk(halton(i + 1, 7), halton(i + 1, 11));
      w.mirrors?.forEach((m) => m.render(gl, w.scene, cam, mx, mz));
      w.portals?.forEach((p) => p.draw(this, cam, i, samples));
      gl.setRenderTarget(this.sample); gl.clear(); gl.render(w.scene, cam);
      this.quad.material = this.add; gl.setRenderTarget(this.acc); gl.render(this.quad, this.quadCam);
    }
    this.quad.material = this.out; this.out.uniforms.ex.value = w.mood.exposure ?? 1; this.out.uniforms.vig.value = w.mood.vignette ?? 0.12;
    gl.setRenderTarget(null); gl.clear(); gl.render(this.quad, this.quadCam);
    gl.getContext().finish();
  }
}
