// The house's stage: shared Stage's camera/light rig, extended with per-style environments (dusk, neon, glass, blueprint),
// a follow-the-action shadow camera and rain. Same recomposition rules as the shared Stage (16:9 and 9:16).
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mixHex, rand } from "../shared";
import { Env, ENVS } from "./styles";

export type Cam = {
  az: number; azP?: number; el: number; t: [number, number, number]; r: number; rp?: number; fov?: number; shiftP?: [number, number]; dolly?: number; fill?: number;
};

const Rig: React.FC<{ cam: Cam }> = ({ cam }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const apply = () => {
    const aspect = size.width / size.height;
    const portrait = aspect < 1;
    const fov = cam.fov ?? 24;
    const fill = cam.fill ?? 0.5;
    const radius = portrait ? cam.rp ?? cam.r * 2.05 : cam.r;
    const fillP = Math.min(0.76, fill * 1.2);
    const t = Math.tan(THREE.MathUtils.degToRad(fov / 2));
    const half = portrait ? Math.atan(fillP * t * aspect) : Math.atan(fill * t);
    const dist = (radius / Math.sin(half)) * (cam.dolly ?? 1);
    const sh = portrait ? cam.shiftP ?? [0, 0.1] : [0, 0];
    const az = THREE.MathUtils.degToRad(portrait ? cam.azP ?? cam.az : cam.az), el = THREE.MathUtils.degToRad(cam.el);
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const tgt = new THREE.Vector3(...cam.t);
    camera.fov = fov;
    camera.aspect = aspect;
    camera.near = dist * 0.04;
    camera.far = dist * 24;
    camera.position.copy(tgt).addScaledVector(dir, dist);
    camera.up.set(0, 1, 0);
    camera.lookAt(tgt);
    camera.clearViewOffset();
    if (sh[0] || sh[1]) camera.setViewOffset(size.width, size.height, (-sh[0] * size.width) / 2, (sh[1] * size.height) / 2, size.width, size.height);
    camera.updateProjectionMatrix();
  };
  useLayoutEffect(apply);
  useFrame(apply);
  return null;
};

const ClipEnable: React.FC = () => {
  const gl = useThree((x) => x.gl);
  useLayoutEffect(() => { gl.localClippingEnabled = true; }, [gl]);
  return null;
};

const Environment: React.FC<{ intensity: number }> = ({ intensity }) => {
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
  }, [env, intensity, scene]);
  return null;
};

/** Key light whose shadow box follows the camera target, so shadows stay crisp from the plinth to the whole shelf. */
const Key: React.FC<{ env: Env; tgt: [number, number, number]; area: number; scale: number }> = ({ env, tgt, area, scale }) => {
  const ref = useRef<THREE.DirectionalLight>(null);
  const apply = () => {
    const l = ref.current;
    if (!l) return;
    l.position.set(tgt[0] + env.keyFrom[0] * scale, tgt[1] + env.keyFrom[1] * scale, tgt[2] + env.keyFrom[2] * scale);
    l.target.position.set(tgt[0], 0, tgt[2]);
    l.target.updateMatrixWorld();
    const c = l.shadow.camera as THREE.OrthographicCamera;
    c.left = -area; c.right = area; c.top = area; c.bottom = -area;
    c.near = 0.5 * scale; c.far = 60 * scale;
    c.updateProjectionMatrix();
  };
  useLayoutEffect(apply);
  useFrame(apply);
  return (
    <>
      <directionalLight
        ref={ref}
        intensity={env.keyI}
        color={env.keyColor}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-radius={Math.max(4, 10 * (6 / area) ** 0.5)}
        shadow-blurSamples={24}
        shadow-bias={-0.0004}
      />
      {ref.current && <primitive object={ref.current.target} />}
    </>
  );
};

const gridTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(156,196,255,0.55)";
    g.lineWidth = 3;
    g.strokeRect(1.5, 1.5, 509, 509); // major line at the tile edge
    g.strokeStyle = "rgba(156,196,255,0.22)";
    g.lineWidth = 2;
    for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(i * 102.4, 0); g.lineTo(i * 102.4, 512); g.moveTo(0, i * 102.4); g.lineTo(512, i * 102.4); g.stroke(); }
    t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();

const Rain: React.FC<{ frame: number; tgt: [number, number, number] }> = ({ frame, tgt }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const N = 260;
  const seeds = useMemo(() => Array.from({ length: N }, (_, i) => ({ x: rand("rx", i) * 2 - 1, z: rand("rz", i) * 2 - 1, p: rand("rp", i), s: 0.8 + rand("rs", i) * 0.6 })), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const d = new THREE.Object3D();
    seeds.forEach((s, i) => {
      const H = 5;
      const y = H - (((frame * 0.19 * s.s + s.p * H) % H) + H) % H;
      d.position.set(tgt[0] + s.x * 4.2 + y * 0.12, y, tgt[2] + s.z * 3.4);
      d.rotation.set(0, 0, -0.12);
      d.scale.set(1, 0.7 + s.s * 0.5, 1);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false} renderOrder={5}>
      <boxGeometry args={[0.0045, 0.34, 0.0045]} />
      <meshBasicMaterial color="#C6D6F2" transparent opacity={0.5} toneMapped={false} depthWrite={false} />
    </instancedMesh>
  );
};

export type Stage05Props = {
  env?: Env | keyof typeof ENVS;
  cam: Cam;
  children: React.ReactNode;
  /** shadow box half-size */
  area?: number;
  /** universe scale (the final shot scales the world up around the cube) */
  scale?: number;
  rainOn?: number; // 0..1
  hideGround?: boolean;
};

export const Stage05: React.FC<Stage05Props> = ({ env: envIn = "clay", cam, children, area = 6, scale = 1, rainOn = 0, hideGround }) => {
  const { width, height } = useVideoConfig();
  const frame = useCurrentFrame();
  const env = typeof envIn === "string" ? ENVS[envIn] : envIn;
  const gc = new THREE.Color(env.ground);
  const dark = gc.r + gc.g + gc.b < 1.6;
  const grid = useMemo(() => { const t = gridTex(); t.repeat.set(200, 200); return t; }, []);
  const bg = env.ground;
  const light = mixHex(bg, "#ffffff", 0.07);
  const edge = mixHex(bg, "#000000", env.vignette * 0.5);
  return (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      {!hideGround && (
        <AbsoluteFill
          style={{
            backgroundImage: dark
              ? `radial-gradient(ellipse 85% 75% at 50% 46%, ${light} 0%, ${bg} 55%, ${edge} 100%)`
              : `radial-gradient(ellipse 85% 75% at 45% 42%, rgba(255,253,248,${env.vignette * 1.6}) 0%, rgba(255,253,248,0) 55%, rgba(60,50,40,${env.vignette}) 100%)`,
          }}
        />
      )}
      <ThreeCanvas
        width={width}
        height={height}
        flat
        shadows="variance"
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
        camera={{ fov: cam.fov ?? 24, near: 0.1, far: 400, position: [0, 2, 10] }}
        style={{ position: "absolute", inset: 0 }}
      >
        <ClipEnable />
        <Rig cam={cam} />
        {!(env.ground === ENVS.clay.ground) && <fog attach="fog" args={[env.ground, 22 * scale, 80 * scale]} />}
        <Environment intensity={env.envI} />
        <hemisphereLight args={[env.fillSky, env.fillGround, env.fillI]} />
        <Key env={env} tgt={cam.t} area={area} scale={scale} />
        <directionalLight position={[5 * scale, 4 * scale, -7 * scale]} intensity={env.rimI} color={env.rimColor} />
        <directionalLight position={[7 * scale, 2.5 * scale, 4 * scale]} intensity={env.fillI * 0.9} color={env.fillSky} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[400 * scale, 400 * scale]} />
          <shadowMaterial color={env.shadowColor} opacity={env.shadowOp} transparent depthWrite={false} />
        </mesh>
        {env.grid && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]}>
            <planeGeometry args={[200, 200]} />
            <meshBasicMaterial map={grid} transparent opacity={0.9} depthWrite={false} toneMapped={false} />
          </mesh>
        )}
        {env.rain && rainOn > 0 && <Rain frame={frame} tgt={cam.t} />}
        {children}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
