---
name: history-video
description: Make an animated history video (YouTube long-form 16:9 and/or a vertical Short) in the owner's "Vellum & Gall" paper-puppet style, from topic to script, voiceover timing, animation, labels, captions, sound mix, thumbnails and upload text. Use when the owner asks for a new history video, short, script, thumbnail or upload kit, or says "use the history-video skill".
---

# History video pipeline (owner-approved; used on Erfurt 1184 and Köpenick 1906)

Two finished examples live in this repo, each with script, voice, Remotion project, audio mixer and release files:
- `erfurt-1184/`: the first video.
- `kopenick-1906/`: the newest engine. It adds lower Shorts captions, `note` labels for foreign words, quieter effects, more puppet hats and looks (`LOOKS` in `puppet.tsx`), and thumbnail compositions (`Thumbs.tsx`).

**Start a new video by copying `kopenick-1906/video` and `kopenick-1906/audio` into a new folder** (`<topic-year>/`), then replace the scenes. Don't rebuild the engine from scratch.

Read `CLAUDE.md` at the repo root first: it holds the owner's standing preferences. `references/lessons.md` holds every bug we hit and its fix, `references/upload.md` holds the YouTube settings, and `references/resources.md` lists outside GitHub tools that suit this style.

## 0. The rules that matter most
- **No AI-style gag jokes.** Analogies come from the subject itself, said plainly.
- **Avoid stories whose key visual is a flood or wave.** Rooms, people, objects, diagrams and maps work well.
- **Never speed up the voice.** Time every picture to the voiceover.
- **Labels and arrows only for a name on its first appearance** (person, place, family or title). Never label objects (a window seat, the floor, a beam). Use an arrow for an explanation only when the picture can't be understood without it. Keep it professional and uncluttered.
- **Sound effects never cover the voice.** Keep them clearly quieter than the voice, but don't remove them (see step 6).
- **Plain, strong hooks.** No "typical AI" patterns like "One man. One uniform. Zero questions." Say what happened in plain words, then a short tagline line such as "This is the craziest heist in German history."
- **Unfamiliar foreign words get on-screen text, with no arrow** (e.g. Köpenickiade, pfennig). See step 4.
- **Shorts captions sit low** (top ≈ 1430 of 1920), not mid-frame.
- **Thumbnails: 1 to 3 punchy words** (e.g. FAKE CAPTAIN). The long hook line goes in the title, never on the thumbnail. Offer about 4 options.
- **Make each video's look its own.** Keep the paper-puppet craft, but vary palette, props and transitions per story. For explanations, pick a fitting method from `references/explainers.md`, and vary them across videos.

## 1. Topic, facts, script → STOP
1. Check the facts (a Wikipedia article plus one more source). Note which numbers are estimates ("about 60").
2. Write `SCRIPT.md` with:
   - a facts block;
   - a short style note for this story (palette tweak, key props);
   - numbered voiceover lines, each with a shot note.
   Use a hook in the first line, plain words and short sentences. End on a twist or a question.
   - Length: 4 to 5 minutes at most (about 600 to 700 words), fast and exciting. A 13-minute draft was rejected.
   - Hook: say the whole crazy story in one or two plain sentences, then a tagline line. Avoid triplet slogans and "Nobody. Nothing. Zero." patterns.
3. **Stop and wait** for the owner to approve the script.
4. **Voiceover (ElevenLabs, paid credits).** The owner's cloned voice is "Demonishere" (voice_id `PK7zmK67HuzEl4CD6Hdu`). Don't make a new clone, and don't use a local voice clone (rejected).
   - Only after the script is approved, generate the **full read once**: model `eleven_v4`, stability 0.5, similarity 0.75, `mp3_44100_128`. No extra takes or test clips unless the owner asks, because credits are paid.
   - Send only the voiceover lines (strip shot notes and brackets).
   - The owner may also upload their own MP3 instead. Use whichever they give.

## 2. Voice timing
Hugging Face is blocked in cloud sessions, so use the model from GitHub releases:
```bash
pip install -q sherpa-onnx soundfile scipy pillow
curl -sL -o /tmp/m.tar.bz2 https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8.tar.bz2 && tar xjf /tmp/m.tar.bz2 -C /tmp
python3 .claude/skills/history-video/scripts/asr.py /tmp/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8 <topic>/voice/vo.mp3 <topic>/voice/words_raw.json
python3 .claude/skills/history-video/scripts/lines.py <topic>/voice/words_raw.json <topic>/voice/lines.txt <topic>/voice/timing.json
```
Then:
- Compare the ASR text against the script, and list misspelled names and numbers (e.g. "eleven eighty four" → 1184). These fixes go into the captions and the .srt.
- In `src/timing.ts`, `L[n]` is a line's start time and `wt(word, after)` finds a word's time. Key every animation to these, never to guessed seconds.

## 3. Picture: Remotion + rough.js, the "Vellum & Gall" look
Engine files are in `video/src/lib/`:
- `ink.tsx`: rough.js shapes, hatching, and "boil" (the redraw changes every 4 frames).
- `cam.tsx`: keyed camera moves with `camAt`, parallax `Layer`s, and `useVertical()`.
- `fx.tsx`: paper, grain, vignette, page-turn and ink-bleed transitions.
- `puppet.tsx`: paper puppets with brass pins, poses, and a shocked face when `mouth >= 5`.
- `props.tsx`: crowns, shields, buildings, horses and other props.
- `labels.tsx`: the name labels.
- `captions.tsx`: the Shorts captions.

The look:
- Vellum paper, ink outlines, and flat colour fills printed slightly off-register.
- Animation on twos.
- Palette: vellum #EDE0C4, ink #1E1712, madder #A3302A, woad #3E5872, verdigris #5E7F5A, gold #C9A23A. Shift it per story.

How to build it:
- Scenes are functions of voice time `T`. In `Main.tsx`, the `SCENES` list sets each scene's start and end and its transition (page, bleed, dissolve or cut).
- One big "set" scene (like the Erfurt hall cutaway) can be reused at several points with different camera keys.
- Every scene has camera keys for 16:9, and vertical keys selected with `useVertical()`.
- Fonts must be local woff2 files in `public/fonts`, loaded with `FontFace` plus `delayRender`. Headless Chrome cannot fetch Google Fonts. Download each from `fonts.gstatic.com` with curl.
- Check your work before a full render:
  - Render stills with `node scripts/still.mjs <Comp> <prefix> <frames> 0.35`.
  - Make a contact sheet with `scripts/sheet.py`, then look at it.
  - Look especially at label positions, frame edges and anything showing before its reveal.

## 4. Labels (names only)
- Long-form labels are in `src/labels.json`, and Short labels in `src/labels_short.json`. Each entry has `scene`, `t0`/`t1`, `kind: name|title|note`, `text`, an optional `sub` (with `subT` to time it), an `at` position, an arrow target `to`, and optionally `screen: true` for screen pixels.
- **Foreign or unheard words** (Köpenickiade, pfennig): use a `note` or `title` label with a short plain meaning in `sub` (e.g. "a German penny"), `screen: true`, and **no `to`, so there is no arrow**. Time it to the word with `wt()`. Show it once.
- The animation: the arrow draws itself, the arrowhead pops, the letters land one by one in gold and dry to ink, then the underline wipes in.
- Text sits on the far side of the arrow. With a mostly vertical arrow, the text is centred above it.
- Check every label in a still. Keep it inside the frame and clear of the captions band in Shorts.

## 5. Shorts version (1080×1920, under 3:00)
- Use the same project: the `ErfurtShort` composition with `short: true`. That means no lead-in (OFF = 0) and an end time set by `SHORT_END`, so ending on an earlier line of the voiceover is fine.
- Captions:
  - Word by word, in chunks of at most 3 words.
  - Anton font, cream with a thick ink outline. Only the current word is yellow.
  - Placed low: `top: 1430` in `captions.tsx` (owner feedback; 1190 was too central). Keep labels and key action above y ≈ 1350 so they don't clash.
  - Fix ASR spellings in the `FIX` map and merge spelled-out numbers.
- Reframe every camera key for the tall frame. Pan between items instead of zooming out.
- Audio: `SHORT=1 python3 audio/erfurt_audio.py`. It cuts the voice before the next line and writes `out/short_mix.wav`.

## 6. Sound (audio/erfurt_audio.py; numpy/scipy only)
- **Music:** hurdy-gurdy drone, frame drum and plucked line from `instruments.py`, ducked under the voice.
- **Effects:** made in code with `sfx_gen.py`. Each label gets a soft quill-scratch sound.
- **Voice priority:** while speech is active, effects and music both stay ≥14 dB under the voice envelope (`voice_priority(..., margin_db=14.0)`), and effects get an extra −4.5 dB dip during speech. Effects overall sit about 14 LU under the voice. Measure it, then listen to the busiest moment.
- The owner likes the effects, just quieter: lower them, don't delete them.
- **Master:** −14 LUFS integrated, true peak ≤ −1 dBTP, with a 1 s fade at the end.

## 7. Render, mux, QA
```bash
cd <topic>/video && node scripts/render.mjs <Comp> out/picture.mp4 all 4   # run in background; ~15 min for 3 min of video
ffmpeg -i out/picture.mp4 -i ../audio/out/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart out/final.mp4
```
QA before delivering:
- ffprobe: size, fps and duration.
- `blackdetect` and `freezedetect`. Ink-bleed transitions give about 0.45 s of "black" in vertical, which is expected.
- `ebur128` loudness.
- A contact sheet of about 36 frames.
- Re-encode at crf 20 for a smaller upload file.

## 8. Thumbnails (look human-made, not AI)
- Render stills in Remotion from a real scene of the video, posed for the moment (shocked faces), with saturation and contrast pushed.
- Keep the paper-puppet look (it's the channel's signature).
- Text: **1 to 3 huge, punchy words** (FAKE CAPTAIN was the winner), in Anton with a thick ink outline and a hard shadow. Make one word red or yellow. The thumbnail shows *who or what*; the title says the hook. Never put the long tagline on the thumbnail.
- Study what works on strong history thumbnails: one face with a clear emotion, one idea, high contrast, few words.
- Make **about 4 options** (different text and pose) and let the owner choose; save the pick as `release/thumbnail_final.jpg`.
- Add a hand-drawn marker circle or arrow, with a small "1184"-style date in blackletter.
- Long-form: 1280×720. Spare options can go into YouTube's Test & Compare.
- Shorts cover: 1080×1920, with text and action inside the middle 4:5 area, because the feed crops it.
- Check at small size (168×94) to confirm it's still readable.

## 9. Deliver
- Commit and push to the session branch.
- Send the MP4, thumbnails and `release/` files as thread attachments. MP4s over 25 MB can't be copied to the owner's laptop folder, so attach them; the small files can go to the laptop too.
- Titles: the long-form title carries the hook line (e.g. "The Craziest Heist in German History"); the Short gets its own plain curiosity title.
- Give the upload kit from `references/upload.md`.
