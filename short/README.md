# "The Girl Who Broke the Mirror" — a YouTube Short

A 66-second vertical (1080x1920, 30 fps) animated short made from the story in `../SnowWhiteStory.cpp`
(the "secret ending" path: flee the Queen, the forest, the hollow log, the cottage, the odd apple, the slap,
the chamber under the forest, and the girl who broke a thousand-year-old spell with a rock).

It uses the workflow and look of [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts):
2D cartoon characters drawn on canvases, standing in a colourful three.js world with ink outlines, lens blur,
bloom, gliding cameras and impact kicks, all rendered inside Remotion. Its post chain (`ink.ts`, `lensblur.ts`,
`grade.ts`), lighting (`shade.ts`, `cardshade.ts`, `lights.ts`), textures (`paint.ts`), drawing kit (`toon.ts`)
and audio DSP kit (`audio/dsp.py`, `instruments.py`, `sfx_gen.py`) come from the template (MIT); the story,
characters, sets, shots and score are new.

## Files
| Path | What |
|---|---|
| `voice/lines.txt`, `voice/make_voice.py` | narration script; voice made with Kokoro TTS (af_heart), line timings in `lines.json` |
| `src/story.ts` | shot list timed to the voice, story beats `K`, cameras, kicks, depth of field |
| `src/sets.ts` | castle mirror room, castle wall, forest path, glowing flowers, hollow log, crooked cottage, interior, chamber |
| `src/cast.ts` | staging per shot: Snow White, the Queen, the old woman, guards + effect cards |
| `src/toon.ts` | character drawing (adds bob hair + ribbon, crown, hood, helmets, apple, rock, shrug, slap...) |
| `src/world.ts`, `src/Short.tsx` | per-frame world update and the post-processing composition |
| `audio/soundtrack.py` | original synthesized score + SFX + mix (-14 LUFS) -> `public/mix.wav` |
| `scripts/stills.mjs`, `scripts/render_all.sh` | test stills / full render as a frame sequence |

## Build
```bash
npm install
python3 voice/make_voice.py          # needs kokoro-onnx + model files
python3 audio/soundtrack.py          # needs numpy + scipy
node scripts/stills.mjs out/x_ 100,600,1600 0.5
./scripts/render_all.sh               # frames -> out/frames
ffmpeg -framerate 30 -i out/frames/element-%04d.jpeg -i public/mix.wav -c:v libx264 -crf 16 -pix_fmt yuv420p -c:a aac -b:a 256k -shortest snow_white_short.mp4
```
