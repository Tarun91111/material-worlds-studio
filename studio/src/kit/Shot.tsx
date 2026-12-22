// Remotion component that draws one World per frame.
import React, { useEffect, useRef, useState } from "react";
import { cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { Engine, World } from "./engine";
import { loadAssets } from "./assets";

/** `build(frame)` returns the World for a frame. Stills ignore the frame. For video, build once and move things by frame. */
export const Shot: React.FC<{ build: (frame: number) => World; samples?: number; /** log the time for these pass counts */ bench?: number[] }> = ({ build, samples, bench }) => {
  const ref = useRef<HTMLCanvasElement>(null), eng = useRef<Engine | null>(null);
  const { width, height } = useVideoConfig(), frame = useCurrentFrame();
  const [boot] = useState(() => delayRender("assets", { timeoutInMilliseconds: 240000 }));
  const [ready, setReady] = useState(false);
  useEffect(() => { loadAssets().then(() => setReady(true)).catch(cancelRender); }, []);
  useEffect(() => {
    if (!ready || !ref.current) return;
    try {
      eng.current ??= new Engine(ref.current, width, height);
      const e = eng.current, t = performance.now(), w = build(frame), b = performance.now();
      if (bench) { // passes only: the scene is built, its shaders are compiled and its reflections baked before the clock starts
        e.render(w, 4); e.sync();
        const ms = bench.map((n) => { const s = performance.now(); e.render(w, n); e.sync(); return `${n}:${Math.round(performance.now() - s)}`; });
        console.log(`frame bench build ${Math.round(b - t)} ms | passes:ms ${ms.join(" ")} | ${JSON.stringify(e.gl.info.render)}`);
      }
      e.render(w, samples); e.sync();
      console.log(`frame ${frame}: ${Math.round(performance.now() - t)} ms, build ${Math.round(b - t)} ms`);
      continueRender(boot);
    } catch (e) { cancelRender(e); }
  }, [ready, frame, build, samples, bench, width, height, boot]);
  return <canvas ref={ref} width={width} height={height} style={{ width, height, display: "block" }} />;
};
