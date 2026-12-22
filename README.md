# Material Worlds Studio

A 3D video style built entirely in code with [Remotion](https://remotion.dev) and [three.js](https://threejs.org): one hero, many materials, one unbroken camera.

![A shelf of 32 worlds in glass globes](docs/images/shelf.jpg)

| | | |
|---|---|---|
| ![](docs/images/orb.jpg) | ![](docs/images/gears.jpg) | ![](docs/images/jar.jpg) |

It holds the engine, a complete example (a two-minute film for the RollingVerse Android launcher, and its vertical cut), and a Claude Code skill that teaches the style.

## Run it
You need Node 20 or newer, Python 3 with `numpy` and `pillow`, `ffmpeg`, and a graphics card.

```
git clone https://github.com/Tarun91111/material-worlds-studio
cd material-worlds-studio/studio
npm install
npm run setup
node scripts/film.mjs 2_run --preview --range 9-10.5
```

The last line makes a quick preview film in `studio/out/`. `npm run setup` draws stand-in app icons and phone screens; replace them with your own (see `studio/scripts/make_placeholders.py`).

Full quality: `node scripts/film.mjs 2_run`. In 4K: add `--scale 2`. All commands: `studio/src/film/README.md`.

## Use the style in Claude Code
```
/plugin marketplace add Tarun91111/material-worlds-studio
/plugin install material-worlds@material-worlds-studio
```
Then ask for a video "in the Material Worlds style".

## What is where
| Folder | What |
|---|---|
| `studio/src/film` | The engine: segments, motion blur, physics, portals, phone clips |
| `studio/src/kit` | Shared parts: the Orb, marbles, jar, plinth, phone, light |
| `studio/src/s1` to `s10`, `short` | The scenes of the film and of the vertical cut |
| `audio` | Word times, and the scripts that make the sound effects and the mix |
| `skills/material-worlds` | The style guide for Claude Code, and the material kits of the first videos |
| `docs` | The film's spec and build rules |

## Not included
- The app icons and app screenshots seen in the finished film: they belong to their owners.
- The voice recording and six recorded sounds. The sound scripts run without the six recordings, but the mix needs your own voice file at `audio/vo_timeline.wav`.

The name "RollingVerse" and its app icon belong to the RollingVerse launcher. The letters in the end card are drawn from [Inter](https://rsms.me/inter/) (SIL Open Font License).
