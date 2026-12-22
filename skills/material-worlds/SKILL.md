---
name: material-worlds
description: The "Material Worlds" 3D video style, built in code with Remotion and three.js. Calm paper ground, one hero object, the same hero re-cast in many materials and worlds (paper, glass, clay, plush, water, brass, vinyl). One unbroken camera dives through portals from world to world, then pulls back to show every world was a miniature in a glass globe on a shelf. Almost no text, a real voice, sounds that match each material. Use for "material worlds", "snow-globe worlds", "style multiverse", or a 3D product, brand or app promo video in this look.
---

# Material Worlds

One hero object on calm Studio Paper. The camera pushes in, passes through something (a marble, a button eye, a bubble, a window) and lands in a world made of another material. It never cuts. At the end it pulls back, and every world turns out to be a small globe on a shelf.

The feeling we want: *"Wait, this is code?"* Wonder first, information second.

**Look first.** View `assets/look/` here and `docs/images/` at the repo root before you design anything.

## Two code bases
| | Where | Use it for |
|---|---|---|
| **The film engine** (newer, better) | `studio/` at the repo root. Read `studio/src/film/README.md`, then `studio/src/kit/README.md` | New videos. Plain three.js, many passes averaged per frame: real soft shadows, lens blur and motion blur; baked ball physics; live portals; phone screens |
| **The house kit** | `assets/house-code/` in this skill | The seven material kits (`getMats`), and the paper city, glass ocean, clay desert and globes. React Three Fiber; reference code, not a project of its own |

A complete example is in the repo: `docs/film-spec.md` (beats), `docs/build-rules.md`, `studio/src/s1` to `s10` (scenes) and `studio/src/short` (the vertical cut).

## Hard rules
1. **Almost no text.** No captions or labels in the 3D scenes. A name at the end, and real screens on a phone, are the only exceptions. Watch for shapes that read as letters or digits by accident.
2. **Every frame works as a poster:** one focal point, real composition, deliberate light. No glowing blobs, stock gradients, lens flares or random particles.
3. **Few objects, each made with care:** bevels, contact shadows, true material response. Nothing floats without a reason.
4. **One continuous camera.** Worlds join through portals, or where the hero fills the frame. No dissolves.
5. **Everything in code.** No stock footage, no AI pictures, no `Math.random` (seeded noise only).
6. **Movement from frame 0.** A still opening loses people.

## Workflow
1. **Brief to spec.** Choose the hero, one signal colour, three to seven worlds and the portals between them. Write the beats next to the script lines.
2. **Voice first.** Time every word of the recording (forced alignment). All picture times come from that file; nothing is hand-timed.
3. **Stills before motion.** One still per beat. Is it a poster? Fix it before animating.
4. **Build scene by scene.** Each scene exports its first and last state, so the next one joins without a cut.
5. **Sound from the picture.** Every scene lists its hits (time, kind, strength); the mix is built from those lists. See `references/sound.md`.
6. **Check the frames, not only the frame count.** A crashed GPU can save blank pictures silently. Compare large renders with a small approved version.

More: `references/look.md` (palette, materials, light, camera, motion) and `references/worlds.md` (worlds, portals, structure).
