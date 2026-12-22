// A small explicit-camera stage for the multiverse worlds (camera = position + target + fov).
// Each world brings its own light mood; the CSS background sits behind a transparent canvas.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type V3 = [number, number, number];
export type GCam = { pos: V3; tgt: V3; fov: number; roll?: number };
export type DirL = { c: string; i: number; dir: V3 };
export type Mood = {
  bg: string; // CSS background (gradient allowed)
  key: DirL & { shadow?: boolean; area?: number; radius?: number; bias?: number };
  rim?: DirL;
  fill?: DirL;
  hemi: [string, string, number];
  env: number;
  fog?: [string, number, number];
  exposure?: number;
};

/** vertical fov that keeps the 16:9 horizontal framing in portrait */
export const fovFor = (fov: number, aspect: number) => {
  if (aspect >= 16 / 9 - 0.01) return fov;
  const h = Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (16 / 9));
  return Math.min(100, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(h) / aspect)));
};

const camCache = new THREE.PerspectiveCamera();
export const setCam = (c: THREE.PerspectiveCamera, cam: GCam, aspect: number) => {
  c.fov = fovFor(cam.fov, aspect);
  c.aspect = aspect;
  const d = new THREE.Vector3(...cam.pos).distanceTo(new THREE.Vector3(...cam.tgt));
  c.near = Math.max(0.004, d * 0.02);
  c.far = 400;
  c.position.set(...cam.pos);
  c.up.set(0, 1, 0);
  c.lookAt(...cam.tgt);
  if (cam.roll) c.rotateZ(cam.roll);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
};
/** project a world point to screen fractions [x 0..1, y 0..1 from top, depth] */
export const project = (cam: GCam, aspect: number, p: V3): [number, number, number] => {
  setCam(camCache, cam, aspect);
  const v = new THREE.Vector3(...p).project(camCache);
  return [(v.x + 1) / 2, (1 - v.y) / 2, v.z];
};
/** projected radius (fraction of screen height) of a sphere */
export const projRadius = (cam: GCam, aspect: number, p: V3, r: number) => {
  setCam(camCache, cam, aspect);
  const dist = camCache.position.distanceTo(new THREE.Vector3(...p));
  const f = THREE.MathUtils.degToRad(camCache.fov / 2);
  return Math.atan(r / Math.max(r * 1.0001, dist)) / f / 2; // fraction of height
};

export const lerpCam = (a: GCam, b: GCam, t: number): GCam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * t) as V3,
  tgt: a.tgt.map((v, i) => v + (b.tgt[i] - v) * t) as V3,
  fov: a.fov + (b.fov - a.fov) * t,
  roll: (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * t,
});

const Rig: React.FC<{ cam: GCam }> = ({ cam }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const apply = () => setCam(camera, cam, size.width / size.height);
  useLayoutEffect(apply);
  useFrame(apply);
  return null;
};

const Env: React.FC<{ intensity: number }> = ({ intensity }) => {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const env = useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    return tex;
  }, [gl]);
  useLayoutEffect(() => {
    scene.environment = env;
    scene.environmentIntensity = intensity;
    gl.localClippingEnabled = true;
  }, [env, intensity, scene, gl]);
  return null;
};

const Key: React.FC<{ k: Mood["key"]; tgt: V3 }> = ({ k, tgt }) => {
  const ref = useRef<THREE.DirectionalLight>(null);
  const area = k.area ?? 8;
  const apply = () => {
    const l = ref.current;
    if (!l) return;
    const d = new THREE.Vector3(...k.dir).normalize().multiplyScalar(40);
    l.position.set(tgt[0] + d.x, tgt[1] + d.y, tgt[2] + d.z);
    l.target.position.set(...tgt);
    l.target.updateMatrixWorld();
    const c = l.shadow.camera as THREE.OrthographicCamera;
    c.left = -area; c.right = area; c.top = area; c.bottom = -area;
    c.near = 1; c.far = 90;
    c.updateProjectionMatrix();
  };
  useLayoutEffect(apply);
  useFrame(apply);
  return (
    <>
      <directionalLight ref={ref} intensity={k.i} color={k.c} castShadow={k.shadow !== false}
        shadow-mapSize={[4096, 4096]} shadow-radius={k.radius ?? 6} shadow-blurSamples={20} shadow-bias={k.bias ?? -0.0003} />
      {ref.current && <primitive object={ref.current.target} />}
    </>
  );
};

const at = (tgt: V3, d: V3, s = 30): V3 => {
  const v = new THREE.Vector3(...d).normalize().multiplyScalar(s);
  return [tgt[0] + v.x, tgt[1] + v.y, tgt[2] + v.z];
};

export const GStage: React.FC<{ cam: GCam; mood: Mood; children: React.ReactNode; shadowTgt?: V3; style?: React.CSSProperties }> = ({ cam, mood, children, shadowTgt, style }) => {
  const { width, height } = useVideoConfig();
  const st = shadowTgt ?? cam.tgt;
  return (
    <AbsoluteFill style={{ background: mood.bg, ...style }}>
      <ThreeCanvas width={width} height={height} flat shadows="variance"
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
        camera={{ fov: cam.fov, near: 0.05, far: 400, position: [0, 2, 10] }} style={{ position: "absolute", inset: 0 }}>
        <Rig cam={cam} />
        <Env intensity={mood.env} />
        {mood.fog && <fog attach="fog" args={mood.fog} />}
        <hemisphereLight args={mood.hemi} />
        <Key k={mood.key} tgt={st} />
        {mood.rim && <directionalLight position={at(st, mood.rim.dir)} intensity={mood.rim.i} color={mood.rim.c} />}
        {mood.fill && <directionalLight position={at(st, mood.fill.dir)} intensity={mood.fill.i} color={mood.fill.c} />}
        {children}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** projected circle of a sphere (centre p, radius r): [x px, y px, radius px, inFront] */
export const projCircle = (cam: GCam, w: number, h: number, p: V3, r: number): [number, number, number, boolean] => {
  setCam(camCache, cam, w / h);
  const c = new THREE.Vector3(...p);
  const up = new THREE.Vector3().setFromMatrixColumn(camCache.matrixWorld, 1).normalize();
  const a = c.clone().project(camCache), b = c.clone().addScaledVector(up, r).project(camCache);
  const ax = ((a.x + 1) / 2) * w, ay = ((1 - a.y) / 2) * h, by = ((1 - b.y) / 2) * h, bx = ((b.x + 1) / 2) * w;
  const inFront = c.clone().applyMatrix4(camCache.matrixWorldInverse).z < 0;
  return [ax, ay, Math.hypot(bx - ax, by - ay), inFront];
};
/** projected polygon of world points, as a CSS clip-path polygon() in px */
export const projPoly = (cam: GCam, w: number, h: number, pts: V3[]) => {
  setCam(camCache, cam, w / h);
  return "polygon(" + pts.map((p) => { const v = new THREE.Vector3(...p).project(camCache); return `${(((v.x + 1) / 2) * w).toFixed(1)}px ${(((1 - v.y) / 2) * h).toFixed(1)}px`; }).join(", ") + ")";
};

/** keyed camera path: Catmull-Rom through the keys; `e` eases the segment that ends at that key */
export type CamKey = { t: number; cam: GCam; e?: (u: number) => number };
const cr = (p0: number, p1: number, p2: number, p3: number, u: number) =>
  0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
export const camPath = (keys: CamKey[], t: number): GCam => {
  if (t <= keys[0].t) return keys[0].cam;
  const L = keys.length;
  if (t >= keys[L - 1].t) return keys[L - 1].cam;
  let i = 0;
  while (t > keys[i + 1].t) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(L - 1, i + 2)];
  let u = (t - k1.t) / (k2.t - k1.t);
  u = (k2.e ?? ((x: number) => x))(u);
  const v3 = (f: (c: GCam) => V3): V3 => [0, 1, 2].map((j) => cr(f(k0.cam)[j], f(k1.cam)[j], f(k2.cam)[j], f(k3.cam)[j], u)) as V3;
  return { pos: v3((c) => c.pos), tgt: v3((c) => c.tgt), fov: cr(k0.cam.fov, k1.cam.fov, k2.cam.fov, k3.cam.fov, u) };
};
