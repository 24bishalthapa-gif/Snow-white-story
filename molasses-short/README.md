# The Sticky Flood (Boston, 1919)

A 40 s vertical animated short in the "flat 2D characters in a colourful 3D world" style
(ink outlines, painted textures, lens blur, gliding cameras), rendered with three.js inside Remotion.
Built on the look modules of [claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts)
(ink, lens blur, grade, toon characters, painted textures); the story, world, cast, cameras and sound are new.

## Layout
| Path | What |
|---|---|
| `voice/voice.mp3`, `voice/words.json` | the voiceover and its word timings (everything is timed to these) |
| `src/molasses/story.ts` | shots, flood physics (tank burst, wave front, settling), cameras, kicks, depth of field |
| `src/molasses/world.ts` | harbour, street, brick blocks, elevated railway + train, the tank, the crushed house, the molasses mesh |
| `src/molasses/cast.ts` | people (runners, workers, survivors, the company man) and 2D effects |
| `src/molasses/Short.tsx` | Remotion composition `MolassesShort` (1080x1920, 30 fps, 1215 frames) and the post chain |
| `audio/soundtrack.py` | synthesized score + SFX, ducked under the voice, mastered to -15 LUFS -> `audio/mix.wav` |
| `scripts/stills.mjs` | render test stills: `node scripts/stills.mjs out/x_ 100,400 0.5` |

## Render
```bash
npm install
pip install numpy scipy
(cd audio && python3 soundtrack.py)
npx remotion render src/index.ts MolassesShort out/video_silent.mp4 --gl=angle --crf=18
ffmpeg -i out/video_silent.mp4 -i audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest out/molasses_short.mp4
```
