# Handoff: continuing the tiny-world channel on the owner's laptop

Read this first, then `WORLD.md` (the world bible) and `LAPTOP.md` (setup and rendering).

## What this is
`stick-lab/` is a **new, separate channel** from the history videos (paper cutout, onoda-1974, turk-1770). The root
`CLAUDE.md` and the history-video skill are for the history channel; from them only these owner rules carry over:
third-person narration (never "you"), no stock "AI-style" gag jokes, labels only for a name the first time it
appears, Shorts 1080×1920 under 3:00, long-form 1920×1080, show stills before full renders, report render times,
give narrator scripts as a copy-paste block.

## Decisions so far
- Style: **Ink & Glow** (black silhouettes, glowing eyes, one accent colour each) in a **true-scale 3D tiny world**
  (the grass forest from `video/src/Tiny.tsx`). Cast and drawing code: `video/src/InkCast.tsx`
  (`INK_CAST`, `inkCanvas`, expressions neutral/happy/angry/shock/sad/sleepy/sly, glowing mouth 0–4 for lip sync).
  Sheets: `ink_cast_sheet.png`, `ink_cast_expressions.png`, `ink_cast_in_world.jpg`.
- World and story: `WORLD.md`. The hero (now "Wisp") and the villain (now "The Hush") must be **renamed** before
  launch; names are being chosen. Check new names with a web search.
- Voices: the **owner** records the narrator with ElevenLabs and sends the MP3. Claude makes the **character**
  lines with free Kokoro voices (`tools_voices.py`), never with the owner's ElevenLabs credits.
- Mixing: voices on their own track, effects duck under them (see the end of `tools_mix_tiny.py`); the owner noticed
  words being covered before this was added.
- Plan: Shorts first (standalone, fun without knowing the characters), long-form once there are 15–20 Shorts;
  long-form 1 is the origin story.

## Reusable pieces
- `video/src/stage.tsx`: camera shots (FShot, dive, shake, scale-aware near/far), Actor cards, Puffs.
- `video/src/cine.tsx`: Lens (depth of field, bloom, motion blur, grain, vignette).
- `video/src/Tiny.tsx`: the tiny world (Blades, Grains, Clumps, Lawn, Sun), dew drop, procedural ant.
- `tools_mix_tiny.py`: a full sound design example (ambience, whooshes, ducking, loudness).
- `video/scripts/render.mjs`, `stills.mjs`, `chunks.sh`: they use the GPU automatically off the cloud.

## Laptop-only setup notes
- Kokoro: `pip install kokoro-onnx soundfile numpy scipy`, then download `kokoro-v1.0.onnx` and `voices-v1.0.bin`
  from the kokoro-onnx GitHub releases into a folder outside the repo; pass that folder to `tools_voices.py`.
- ffmpeg must be installed and on PATH (for the mixes and muxing).
- Poly Haven assets are gitignored; re-fetch with `tools_get_ph.py` (command list in `LAPTOP.md`).
- A `.env` file may exist at the repo root: never open or print it.

## Next steps (owner's go-ahead pending)
1. Run the speed test from `LAPTOP.md` and report the time (cloud: 165 s for 60 frames).
2. Help the owner pick names for the hero, the villain and the world (`Undergrass` and `Mosswick` were free).
3. Write the first three Shorts (one "hero tries it", one silent gag, one where Pip first appears), facts checked,
   narrator lines as a copy-paste block; then wait for the owner's narration MP3.
