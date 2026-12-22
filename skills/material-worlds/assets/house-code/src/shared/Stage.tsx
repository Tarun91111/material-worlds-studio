// Reusable R3F stage: Studio Paper cyclorama, soft key + rim, env reflections, soft shadows,
// and a camera that recomposes for 16:9 vs 9:16 (never crops).
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { PAPER } from "./palette";
import { contactTexture } from "./textures";

export const useAspect = () => {
  const { width, height } = useVideoConfig();
  const aspect = width / height;
  return { width, height, aspect, portrait: aspect < 1, square: Math.abs(aspect - 1) < 0.05 };
};

export type CameraSpec = {
  /** degrees around Y, 0 = looking at the +Z face, positive = camera moves to +X */
  azimuth?: number;
  /** degrees above the horizon */
  elevation?: number;
  /** look-at point */
  target?: [number, number, number];
  /** radius of the subject's bounding sphere (world units) */
  radius?: number;
  /** fraction of frame height the subject fills in landscape */
  fill?: number;
  /** fraction of frame width the subject fills in portrait (default fill*1.2, capped by portraitMargin) */
  fillPortrait?: number;
  /** minimum empty margin on each side in portrait, as a fraction of frame width (default 0.12) */
  portraitMargin?: number;
  /** screen shift used in portrait instead of `shift` (default [0, 0.1]: subject centre sits ~45% from the top) */
  shiftPortrait?: [number, number];
  /** vertical field of view (deg); narrow = near-isometric, premium product look */
  fov?: number;
  /** multiply final distance (dolly), 1 = fitted */
  dolly?: number;
  /** shift the subject on screen, in fractions of half-frame ([.2,0] = subject sits right of centre) */
  shift?: [number, number];
  roll?: number;
};

const CameraRig: React.FC<{ spec: CameraSpec }> = ({ spec }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const apply = () => {
    const {
      azimuth = 32, elevation = 24, target = [0, 0, 0], radius = 1, fill = 0.5, fov = 24, dolly = 1, shift = [0, 0], roll = 0,
    } = spec;
    const aspect = size.width / size.height;
    const portrait = aspect < 1;
    const fillP = Math.min(1 - 2 * (spec.portraitMargin ?? 0.12), spec.fillPortrait ?? fill * 1.2);
    const t = Math.tan(THREE.MathUtils.degToRad(fov / 2));
    // exact sphere fit (perspective): the sphere's silhouette spans atan(f * tan(halfFov)) of the frame
    const halfAngle = portrait ? Math.atan(fillP * t * aspect) : Math.atan(fill * t);
    const dist = (radius / Math.sin(halfAngle)) * dolly;
    const shiftUsed = portrait ? spec.shiftPortrait ?? [0, 0.1] : shift;
    const az = THREE.MathUtils.degToRad(azimuth), el = THREE.MathUtils.degToRad(elevation);
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const tgt = new THREE.Vector3(...target);
    camera.fov = fov;
    camera.aspect = aspect;
    camera.near = dist * 0.05;
    camera.far = dist * 20;
    camera.position.copy(tgt).addScaledVector(dir, dist);
    camera.up.set(0, 1, 0);
    camera.lookAt(tgt);
    if (roll) camera.rotateZ(THREE.MathUtils.degToRad(roll));
    // screen-space shift without changing perspective: film offset
    camera.filmOffset = 0;
    camera.clearViewOffset();
    if (shiftUsed[0] || shiftUsed[1]) {
      const W = size.width, H = size.height;
      camera.setViewOffset(W, H, (-shiftUsed[0] * W) / 2, (shiftUsed[1] * H) / 2, W, H);
    }
    camera.updateProjectionMatrix();
  };
  useLayoutEffect(apply);
  useFrame(apply);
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

/** Soft blurred contact shadow on the floor (y = floorY), footprint w × d. */
export const ContactShadow: React.FC<{
  width: number; depth: number; position?: [number, number, number]; opacity?: number; spread?: number; shape?: "square" | "circle"; rotationY?: number;
}> = ({ width, depth, position = [0, 0, 0], opacity = 0.5, spread = 1.5, shape = "square", rotationY = 0 }) => (
  <mesh position={[position[0], position[1] + 0.002, position[2]]} rotation={[-Math.PI / 2, 0, rotationY]} renderOrder={1}>
    <planeGeometry args={[width * spread, depth * spread]} />
    <meshBasicMaterial map={contactTexture(shape, 0.16)} color="#2a2530" transparent opacity={opacity} depthWrite={false} toneMapped={false} />
  </mesh>
);

export type StageProps = {
  camera?: CameraSpec;
  children: React.ReactNode;
  /** paper colour behind everything (default Studio Paper) */
  ground?: string;
  /** key light direction (from), world space */
  keyFrom?: [number, number, number];
  keyIntensity?: number;
  rimIntensity?: number;
  fillIntensity?: number;
  envIntensity?: number;
  /** cast-shadow opacity on the paper */
  shadowOpacity?: number;
  /** shadow softness (VSM blur radius) */
  shadowSoftness?: number;
  /** half-size of the shadow camera box (world units) */
  shadowArea?: number;
  /** subtle paper light falloff (0 = flat) */
  vignette?: number;
};

/** Paper backdrop: flat Studio Paper with a gentle key-light falloff (not a decorative gradient). */
export const PaperBackdrop: React.FC<{ color?: string; vignette?: number }> = ({ color = PAPER, vignette = 0.06 }) => (
  <AbsoluteFill
    style={{
      backgroundColor: color,
      backgroundImage: vignette
        ? `radial-gradient(ellipse 85% 75% at 45% 42%, rgba(255,253,248,${vignette * 1.6}) 0%, rgba(255,253,248,0) 55%, rgba(60,50,40,${vignette}) 100%)`
        : undefined,
    }}
  />
);

export const Stage: React.FC<StageProps> = ({
  camera = {},
  children,
  ground = PAPER,
  keyFrom = [-4.5, 9, 6],
  keyIntensity = 2.4,
  rimIntensity = 1.6,
  fillIntensity = 0.55,
  envIntensity = 0.55,
  shadowOpacity = 0.22,
  shadowSoftness = 10,
  shadowArea = 6,
  vignette = 0.06,
}) => {
  const { width, height } = useVideoConfig();
  const keyRef = useRef<THREE.DirectionalLight>(null);
  return (
    <AbsoluteFill>
      <PaperBackdrop color={ground} vignette={vignette} />
      <ThreeCanvas
        width={width}
        height={height}
        flat
        shadows="variance"
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
        camera={{ fov: camera.fov ?? 24, near: 0.1, far: 200, position: [0, 2, 10] }}
        style={{ position: "absolute", inset: 0 }}
      >
        <CameraRig spec={camera} />
        <Environment intensity={envIntensity} />
        <hemisphereLight args={["#fffaf2", "#d8d0c2", fillIntensity]} />
        <directionalLight
          ref={keyRef}
          position={keyFrom}
          intensity={keyIntensity}
          color="#fff6ea"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-radius={shadowSoftness}
          shadow-blurSamples={24}
          shadow-bias={-0.0004}
          shadow-camera-left={-shadowArea}
          shadow-camera-right={shadowArea}
          shadow-camera-top={shadowArea}
          shadow-camera-bottom={-shadowArea}
          shadow-camera-near={0.5}
          shadow-camera-far={40}
        />
        <directionalLight position={[5, 4, -7]} intensity={rimIntensity} color="#ffffff" />
        <directionalLight position={[7, 2.5, 4]} intensity={fillIntensity * 0.9} color="#f3efe8" />
        {/* infinite paper floor that only receives shadow */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[200, 200]} />
          <shadowMaterial color="#3a3040" opacity={shadowOpacity} transparent depthWrite={false} />
        </mesh>
        {children}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
