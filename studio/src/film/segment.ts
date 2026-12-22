import type { World } from "../kit/engine";
/** What `build()` gives back: everything is made once, then moved. */
export type Live = {
  /**
   * Put the whole scene where it is at time t (seconds on the video's clock) and return the World to draw. Called once per pass, dozens of times a frame,
   * with t spread over the open shutter: that is the motion blur. Must depend on t only. `d` (0..1) differs on every pass: `d < k` shows a thing, a picture or a World k% strong.
   */
  update: (t: number, d: number) => World;
  /** Worlds whose reflections are baked, and the moment to bake them at. Default: the World of the segment's first frame, at that moment. */
  bake?: { t: number; world?: World }[];
};
export type Segment = {
  /** also the file name: out/seg/<id>.mp4 */
  id: string;
  /** seconds on the video's clock, as in lines.json. Frames run from round(from * 30) up to, not including, round(to * 30) */
  from: number; to: number;
  /** passes per frame, or a function of time. See README for what to use */
  samples: number | ((t: number) => number);
  /** how much of a frame the shutter is open, default 0.5 */
  shutter?: number;
  /** picture size, default 1920 x 1080 */
  size?: [number, number];
  /** extra pictures: name -> path in public/ */
  assets?: Record<string, string>;
  build: () => Live;
};
