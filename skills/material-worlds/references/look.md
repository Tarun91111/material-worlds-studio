# Material Worlds: the look

Source of truth: `assets/house-code/src/gig05/styles.ts` (materials + light environments), `src/shared/palette.ts`, `src/gig05/gigset/*` (world moods).

## Palette

| Role | Hex | Use |
|---|---|---|
| Studio Paper | `#EFEBE3` | Ground and backdrop. Every video opens and closes here. |
| Ink | `#17161C` | Plinth sides, cube, lines, deep shadows |
| Graphite | `#5B5966` | Metal, secondary darks |
| Bone | `#D9D3C7` | Secondary surfaces |
| Signal | Tangerine `#FF6A2B` | ≤10% of a frame: roof ridge caps, door, plinth ring |
| Other signals | Cobalt `#2F5BFF`, Acid Lime `#C8F03A` (outline it in Ink on paper), Red `#D0342C` (the film in `studio/`) | Swap in for another brand |
| Warm window glow | `#FFC47E` / interior emissive `#ff9a4a` | Lit windows: the "life" in every world |

For a client brand, replace Signal with their colour and keep the neutrals. The calm, light ground is the point.

## The hero

- A small house of 0.2-unit rounded blocks (3 shades of the block material), a shingle roof with vertex-colour variation, signal ridge caps, a door (plain panel with a thin Ink split line and a dot knob), and lit and dim windows with an interior glow.
- It stands on an **Ink plinth** (radius ~1.22, height 0.22, clearcoat) with a **signal ring**, on an infinite paper sweep (no table edge).
- Alternative heroes built from the same blocks: a machine with meshing gears (`MachineDetails`), and a product/speaker/bottle (`BottleDetails`). Blocks fly and re-lock between them, so "built in code" reads visually.

## The seven material kits (`getMats(id)`)

Each kit re-skins the *same* geometry. The model never changes, only the material.

| id | Read | Blocks | Accents | Ground / env |
|---|---|---|---|---|
| `clay` | warm matte clay, the default | `#D6CFC1`, roughness 0.82 | Tangerine ridge/door, Ink clearcoat plinth | Paper; warm key `#fff6ea` from upper left, shadow opacity 0.22 |
| `dusk` | rain at blue hour, wet | `#6B7592` clearcoat 0.8 | ridge/door `#E8622A`, windows `#FFB561` ×3.4 | `#232a3b`, mirror plinth top + deck, rain, key `#ffb27a` low from the left, rim `#6f8fd8` |
| `neon` | night street | `#17142A` clearcoat | emissive Tangerine ridge, windows cyan `#3DF2E0` + magenta `#FF3EA5`, edge lines in both | `#0b0915`, reflective, vignette 0.65 |
| `glass` | frosted glass | transmission 0.88, ior 1.45, attenuation `#7fb0e6` | Tangerine ridge/door, white hairline edges | `#B7C6D6`, soft key |
| `blueprint` | wireframe drawing on Ink | dark fill `#1B2234` | hairline edges `#9CC4FF` / `#E8F1FF`, emissive Tangerine ridge | Ink ground with grid, no shadows |
| `pop` | all-signal toy | Tangerine blocks | Ink ridge/door | Paper |
| `mono` | graphite study | `#2A2933` | paper hairlines at 55% | Paper |

Edge lines use `LineMaterial` in world units (width ~0.006–0.012, `toneMapped=false`).

## The house's worlds (each has its own `Mood` in `gigset/`)

| World | Material idea | Detail that sells it |
|---|---|---|
| Paper city (`PaperCity.tsx`) | pop-up book street, die-cut cards in 4 paper tones `#F4F0E8…#DAD2C4`, fibre texture | real window holes, so the low sun throws window-shaped light; cards hinge up in a wave away from the camera |
| Glass ocean (`GlassOcean.tsx`) | waves frozen mid-curl in clear glass over pale sand, calm dawn sky dome | swept wave profile with a curling lip and barrel; droplets on the lip; one drop lets go and becomes the next portal |
| Clay desert (`Desert.tsx`) | terraced dunes of instanced rounded voxels (same 0.2 block), adobe house, long low-sun shadows | a tiny block caravan walks the ridge; two blocks land on the spoken "block… block" |
| Snow globes (`Globes.tsx`) | Ink base + Tangerine ring + thin glass dome, each holding a miniature world | the pull-back reveals every world was a globe on a shelf; the rings light one after another |

## Light and camera

- **Light:** one warm key from the upper left (`[-4.5, 9, 6]`), a cool rim behind, a hemisphere fill (sky warm, ground Bone), RoomEnvironment PMREM at 0.25–0.6, and soft VSM shadows on an invisible floor. Night worlds drop the key, raise the rim and let the window glow carry the frame.
- **Camera:** long lens (fov 24–36 on the hero; 40–44 inside worlds), slow orbits and pushes, `ease.inOutSine`/`inOutCubic` and `inCubic` into a portal. The hero sits on thirds with generous negative space.
- **Aspect-agnostic:** scenes read `useVideoConfig()` and recompose for 9:16. Use a larger radius and `shiftPortrait` [0, 0.1] to lift the subject to ~45% from the top, keep a ≥12% side margin, and `fovFor()` to keep the horizontal framing. Never just crop.
- **Portals:** the camera flies into the window quad. While outside, the next world is drawn behind a CSS `clipPath` polygon from `projPoly(camera, W, H, windowQuad)`, so the window *is* the next world. Once the camera passes the window plane, the next world takes over the whole frame. A drop uses `projCircle` in the same way.

## Motion

- Ease everything. Linear motion is only for mechanical things (gears, conveyor).
- Landings: `landBounce`, `ease.outBack`, `settle`. A block lands with a small squash and a contact-shadow pulse and a click SFX.
- Restyle between materials with a sweeping light-wipe across the scene, never a crossfade. "Mix" means one style per scene with a clean transition, not a blended hybrid.
- Secondary motion: rain streaks, a turning gear, a caravan step, window flicker. Each is small, and each has a reason.
