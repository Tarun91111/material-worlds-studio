# Build rules (every part)

Rules every scene of the film was built by.

1. **Your part only.** Own folder `studio/src/s<part>/`. Small additions to `kit/` or `film/` are fine if they help everyone and break nothing; note them in the kit README.
2. **Timing** comes from `audio/lines.json` and `audio/words.json`. 30 fps, frame = round(seconds x 30), 1920x1080. The picture lands on the spoken word, or up to 3 frames before it. Never after.
3. **Stills first.** Make one still per key moment, look, improve, then animate. Then watch your motion: contact sheets every few frames, and close steps around fast moves. Check for popping, objects passing through each other, sliding without rolling, jumps in the camera, flicker.
4. **Motion:** real weight. Balls roll without slipping, bounce with decreasing height, squash very little. Eased cameras, one continuous move. No dead holds longer than about 0.7 s: something small always lives (a blink, a settling ball, light).
5. **The Orb** leads: it is found first in every frame it appears in, and it reacts.
6. **Text:** only real app icons, real app screens and the RollingVerse name in the last scene. No captions, digits or made-up interface. No purple, neon, lens flares, glowing blobs, stock pictures or AI images. No Math.random.
7. **Phones show real captures.** Never a drawn screen. Nine of the apps are staged with real names and icons; that is fine.
8. **Speed:** under about 2 s a frame all in. Build each world once and move things by frame. Use the lowest pass count that has no visible noise or strobing; fast shots may need more.
9. **Output:** `out/seg/<part>_<name>.mp4`, no sound, H.264, crf 12 or better, yuv420p, BT.709, exact frame count. Also `out/review/<part>.jpg` (contact sheet, about 24 frames, in order) and `out/review/<part>_audio.mp4` (half size, with `audio/vo_timeline.wav` cut to the same range).
10. **Seams.** Join the neighbouring part without a cut. Export your first and last state (camera, light, Orb, objects) as code from your folder, and note it for the next part. If the neighbour isn't built yet, your exported state is the contract.
11. **Long renders:** run in the background, GPU only (`--gl=angle`), port 3260 (Windows has reserved 3149 to 3248). Render in chunks if that makes a retry cheaper. Only one render at a time on this PC. Check that a render moves forward; if it hangs, fix it and go on.
13. **Finish** with: `npx tsc --noEmit` passing, frame count checked with ffprobe, and an honest report: a rating per beat, what is weak, what you didn't check. If something can't be done well, simplify the shot rather than ship something ugly.

If you must choose between more things on screen and one thing done beautifully, choose the second.
