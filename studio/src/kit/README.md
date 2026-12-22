# Kit

**Making film, not stills? Read `../film/README.md` first.**

Everything the worlds share. Plain three.js (no react-three-fiber), drawn into one canvas by a Remotion component.

## How a frame is made
`Engine` renders a `World` many times (default 96 passes, finals 160) with a slightly different lens point, light position and moment, and averages them. That is where the soft shadows, contact darkening, lens blur and motion blur come from. The materials are ordinary three.js ones.

```ts
export const myWorld = (): World => ({
  scene, cam: { pos, tgt, fov, roll, focus, lens }, mood,
  shutter: (u) => {},              // u 0..1 inside the frame: move things here for motion blur
  probe: { at, hide: [hero] },     // bakes the surroundings into the reflections
  mirrors: [new Mirror(mat, mesh)] // flat mirror floor (ice, wet stone)
});
```
Add it to a list like `src/a/index.ts`; the still id becomes the file name. `Shot` calls `build(frame)`. For video, build the scene once, move objects by frame, and keep the smear in `shutter`.

## Parts (`parts.ts`). Every ball has radius 0.5
| Part | Call |
|---|---|
| App marble | `appMarble("chrome", skin, at, rot)`. Icon on +z; `m.lookAt(...camera)` makes it readable. `skin`: `gloss` `matte` `satin` `metal` `glass`, or your own `MeshPhysicalMaterial` settings |
| App tile | `appTile("chrome")`, a matte card lying flat |
| The Orb | `orb({ mood, look, at, facing, lean, skin, geo })`. Moods: `calm` `startled` `happy`, plus `asleep` for the grid. `look` is x right, y up, -1 to 1 |
| Hero jar | `plinth()`, `glassJar()` (y = 0 is its foot), `jarFill(balls, eye, skin)` for 15 balls at rest: 14 apps and the Orb. See `jarPhone` in `src/a/paper.ts` |
| Phone | `phone("home", height)`. `home` is the real 0.2.0 capture. The first argument is a picture name or a screen material (`film/clip.ts`); load more pictures with `loadExtra` |
| Ground | `paperSweep()` |

Index 8 in `jarFill` is the front ball on top (the Orb). Bottom front are 6 and 3, middle front 5 and 12.

## Other files
- `moods.ts`: `PAPER_MOOD` (the film's home light), `orbit()` camera, `streak()` for a solid object with a smear behind it, `dull()`.
- `palette.ts`: Paper, Ink, red `#D0342C`, candy colours.
- `tex.ts`: drawn paper fibre and wood. `sdf.ts`: smooth blobs (wax, water). `noise.ts`: seeded random; never use Math.random.
- `settled.ts`: resting positions, made by `node scripts/settle.mjs`. `public/marbles`: ball textures, made by `python scripts/make_marble_tex.py`.

## Things that cost a round
- Clear glass vanishes on paper. `glassEdge` draws the dark line that makes it read; keep a dark side in the environment.
- Moving an object itself in `shutter` makes it see-through. Use `streak()`, and pass it the camera position (`eye`) so the trail stays behind the ball. Keep trails of near balls short, or they cross the balls behind.
- Balls near the lens at fov 60 stretch towards the frame edge. Keep the Orb near the middle.
- One world per canvas: `Engine` sets its lights once per `World` object, so reuse the object between frames.

## Render (from `studio/`)
```
node scripts/stills.mjs ../storyboard/a 1 192 R4,R5     one or more finals (use `all` for the set)
sh scripts/review.sh 24 2 R4,R5                         quick half-scale test, sheet in out/v.jpg
sh scripts/contact.sh                                   storyboard/a/contact.jpg
npx tsc --noEmit
```
`BENCH=32,64 node scripts/stills.mjs out/bench 1 64 R3` also logs the time for those pass counts.
GPU and port 3260 are set in the script (Windows reserves 3149 to 3248); `PORT=...` changes it.

Changed in part 1: lights, shadow box and camera are read on every pass (`Engine.render(w, n, live)`); the key light's glint on clear glass is softened so it no longer breaks into dots; phones are 1080 x 2400 and have no camera hole.
