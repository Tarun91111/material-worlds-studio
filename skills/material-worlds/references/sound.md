# Voice and sound

- **Real voice.** Synthetic voices are fine as timing placeholders only.
- **Word times drive everything.** Align the recording to the script and save start and end for every word (`audio/words.json`). A picture lands on its word or up to three frames before it, never after.
- If the spoken words differ from the script, what was said becomes the script.
- **One sound per visible hit**, in the true sound of its material: brass, felt, glass, wax, paper. Vary pitch and level so no two neighbours are the same.
- Under the voice, keep effects sparse and at least 10 dB below it. Where nobody speaks, sound is the star.
- **Silence is an effect.** Stop everything before the moment that matters.
- Aim for about -16 LUFS and at most -1.5 dBTP. No music in the mix; write a cue sheet with exact accent times instead.

Example: `audio/build_mix.py` builds the whole mix from the hit lists in `out/review/`, with sounds made in code (`audio/sounds.py`).
