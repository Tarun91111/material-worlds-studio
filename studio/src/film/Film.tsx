// Draws one frame of a Segment. The scene is built once per browser tab; every frame only moves it.
import React, { useLayoutEffect, useRef } from "react";
import { cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { Engine } from "../kit/engine";
import { loadAssets, loadExtra } from "../kit/assets";
import { FPS } from "./anim";
import { loadMissing } from "./clip";
import type { Live, Segment } from "./segment";

type State = { eng: Engine; live: Live };
export const frames = (s: Segment) => ({ first: Math.round(s.from * FPS), end: Math.round(s.to * FPS) });
export const Film: React.FC<{ seg: Segment; samples?: number; /** quick looks only: draw these frames instead, one after another */ pick?: number[] }> = ({ seg, samples, pick }) => {
  const ref = useRef<HTMLCanvasElement>(null), st = useRef<Promise<State> | null>(null), queue = useRef<Promise<unknown>>(Promise.resolve());
  const { width, height } = useVideoConfig(), now = useCurrentFrame(), frame = pick ? pick[now] : now + frames(seg).first;
  useLayoutEffect(() => {
    const h = delayRender(`frame ${frame}`, { timeoutInMilliseconds: 200000 });
    const boot = async (): Promise<State> => {
      await loadAssets(); await loadExtra(seg.assets ?? {});
      const eng = new Engine(ref.current!, width, height), live = seg.build();
      for (const b of live.bake ?? [{ t: seg.from }]) { live.update(b.t, 0); await loadMissing(); eng.prepare(b.world ?? live.update(b.t, 0)); }
      return { eng, live };
    };
    st.current ??= boot();
    const go = async () => {
      const { eng, live } = await st.current!, s0 = performance.now(), open = seg.shutter ?? 0.5, at = (u: number) => (frame + (u - 0.5) * open) / FPS;
      for (const u of [0, 0.25, 0.5, 0.75, 1]) for (const d of [0, 0.5, 0.9999]) live.update(at(u), d);
      await loadMissing();
      const n = samples || (typeof seg.samples === "number" ? seg.samples : Math.round(seg.samples(frame / FPS)));
      const w = live.update(at(0.5), 0.5);
      eng.render(w, n, (u, d) => live.update(at(u), d)); eng.sync();
      console.log(`film ${frame} passes ${n} ms ${Math.round(performance.now() - s0)}`);
      continueRender(h);
    };
    queue.current = queue.current.then(go).catch(cancelRender);
  }, [frame, seg, samples, width, height]);
  return <canvas ref={ref} width={width} height={height} style={{ width, height, display: "block" }} />;
};
