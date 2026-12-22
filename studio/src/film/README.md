# Film: how a part becomes a clip

Time is always **seconds on the video's clock** (`audio/lines.json`). 30 fps, frame = round(seconds x 30). Example to copy: `src/s1/jar.ts`.

## 1. Write a segment
```ts
// src/s2/index.ts, then add S2 to src/film/segments.ts, and the times to src/film/times.json
export const S2: Segment[] = [{ id: "2_run", from: 8.59, to: 16.1, samples: (t) => (t > 13 ? 64 : 48), build: run }];

export const run = (): Live => {
  const o = orbActor(), world: World = { scene: scene(paperSweep(), o.obj), cam: cam(8.59), mood: { ...PAPER_MOOD } };  // everything is made ONCE
  return { update: (t, d) => { o.obj.position.set(...); world.cam = cam(t); return world; } };                            // then only moved
};
```
- `update(t, d)` runs **once per pass** (dozens of times a frame) with `t` spread over the open shutter. That is the motion blur: just place things for `t`. No `streak()`, no `shutter`.
- It must depend on `t` alone: no counters, no "last frame". Frames are drawn in any order.
- `d` (0..1) differs on every pass. `obj.visible = d < k` fades a thing in; `return d < k ? B : A` dissolves two Worlds.
- Create every object in `build()`; hide what isn't needed yet with `visible`. Shadows and lights are set up once per World. `mood` (key, dome, bounce excepted), `mood.shadow`, `scene.fog` and `cam` may change every frame.
- Reflections (`probe`) are baked once, at the segment's first frame. Another moment, or several Worlds: `bake: [{ t: 26.2, world: A }, { t: 30, world: B }]` next to `update`.
- `shutter` in the segment: part of the frame it is open, default 0.5.

## 2. Tools
| File | What |
|---|---|
| `anim.ts` | `keys([[t, v]...])` smooth, never overshoots; `keys3`; `ease(t, a, b, kind)`; `orbitCam` one continuous camera from keys; `drop()` bouncing height; `rollBy()` rolling turn. A key after your last frame keeps the camera moving at the seam |
| `orb.ts` | `orbActor()`: `.obj`, `.face({ look, open, wide, happy, smile, sleep })` at any moment, `blinks(t, [times])`. `{ tile: true }` starts as the flat tile, `.morph(0..1)` |
| `morph.ts` | `appMorph("chrome")`: `.obj`, `.set(0..1)` app tile to marble in one shape |
| `clip.ts` | `clipScreen()` for `phone(screen.material, h)`; `screen.show(["letter", seconds], d)` or `show("stillName", d)`. First cut the clip: `node scripts/clip.mjs letter`. Stills: copy to `public/screens/`, list in the segment's `assets` |
| `portal.ts` | `new Portal(worldB, geometry, toB)`: a mesh that shows another World live. Add to `worldA.portals`. Tested: `node scripts/film.mjs 0_portal --preview --every 7` pushes into a marble and through it (code in `test.ts`) |
| `bake.ts` + `scripts/lib/physics.mjs` | ball physics, below |

**Clip speed.** At true speed show whole frames, or fast marbles look double: `Math.round(t * 30 - filmFrame + clipFrame) / 30` (see `clipAt` in `s1/jar.ts`). Slower than true speed: pass plain seconds, neighbours are blended; for strong slow motion cut the clip with `node scripts/clip.mjs letter 120` (in-between frames; look at them first, not tried yet).

## 3. Ball physics
Write `src/s<part>/bake.mjs` (copy `src/s1/bake.mjs`), run it with node, import the `.json`.
```js
import { simulate, plane, box, post, vessel, save, report, seeded } from "../../scripts/lib/physics.mjs";
const s = simulate({ t0: 8.59, t1: 12, balls: [{ p: [0, 3, 0], v: [0, 0, 0] }], colliders: [plane([0, 0, 0], [0, 1, 0]), vessel(profile, { pose: (t) => ({ p, q }) })] });
console.log(report(s)); save("src/s2/run.json", s);          // in the scene: const b = readBake(DATA); b.at(i, t, obj)
```
- Real spin and friction, bounces, 15 balls for 10 s in about 1.3 s. `pose` moves a container (tilt, shake). `kick` on a collider makes a bumper. `force(i, ball, t)` lets the Orb steer itself. `born` lets balls appear later.
- `onHit(t, i, j, speed)` in `simulate` hears every knock (j = -1: a collider): use it for the sound list.
- `report` gives the worst overlap (want < 0.02) and the speed at the end. Try several seeds and score them (see `s1/bake.mjs`).
- A ball looks the same however it is turned, so its picture may be set once for free: `s1/bake.mjs` picks the turn that is readable when the balls rest.

## 4. Render (from `studio/`)
```
node scripts/film.mjs 2_run --preview --every 10 --cols 6      sheet out/v.jpg: every 10th frame, half size, 10 passes (about 15 s)
node scripts/film.mjs 2_run --preview --range 9-10.5           quick film out/2_run_preview.mp4
node scripts/film.mjs 2_run --range 9-12 --every 30 --cols 2 --width 960    a few frames at full quality
node scripts/film.mjs 2_run                                    the real one: ../out/seg/2_run.mp4. Run in the background
node scripts/film.mjs 2_run --list 290,306,331 --passes 24 --scale 0.5   just these frames, on one sheet
node scripts/review.mjs 2_run                                  ../out/review/2_run.jpg and 2_run_audio.mp4
```
- Finished frames stay in `out/work/`. The same line again goes on where it stopped; if kit, film or your folder changed, it starts over. Delete `out/work/<id>*` when the part is approved.
- **Port 3260.** Windows has reserved 3149 to 3248, so 3160 and 3150 fail with "not available" though nobody uses them. `PORT=...` changes it.
- `--tabs 2` is not faster (measured).

## 5. Passes
Measured on R4, moving, 1080p, against 256 passes (`film/test.ts`): the error between frames that shows as flicker.

| Passes | Time per frame, drawing | Flicker (mean, worst 1%) | Use |
|---|---|---|---|
| 32 | 0.67 s | 2.2, 27 | calm shots; still objects have no flicker at all, the pattern is the same in every frame |
| 48 | 0.86 s | 1.9, 22 | normal movement |
| 64 | 1.05 s | 1.6, 19 | fast shots |
| 96 | 1.42 s | 1.2, 14 | dust, spray, tiny glints: below this they look like dots |

Saving adds about 0.4 s. Strobing: a thing that crosses P pixels in half a frame needs about P / 3 passes. If that is over 96, shorten `shutter`.
