---
name: history-video
description: Make an animated history video (YouTube long-form 16:9 and/or a vertical Short) in the owner's "Vellum & Gall" paper-and-ink style (2D puppets by default; 3D paper diorama, ink maps, silhouettes, painted parallax or engraving styles when the story needs lakes, landscapes or journeys), from topic to script, voiceover timing, animation, labels, captions, sound mix, thumbnails and upload text. Use when the owner asks for a new history video, short, script, thumbnail or upload kit, or says "use the history-video skill".
---

# History video pipeline (owner-approved; used on Erfurt 1184, Köpenick 1906, The Turk 1770, Lake Peigneur 1980 and Onoda 1974)

Two finished examples live in this repo, each with script, voice, Remotion project, audio mixer and release files:
- `erfurt-1184/`: the first video.
- `kopenick-1906/`: lower Shorts captions, `note` labels for foreign words, quieter effects, puppet `LOOKS`, thumbnail compositions (`Thumbs.tsx`).
- `turk-1770/`: **the newest engine.** Adds a separate Short with its own voiceover (`TL`/`TS` in `timing.ts`, `voice/long` and `voice/short`), two-bone IK arms, more hats (tricorne, bicorne, bonnet), a calm-water `Lake` component (`lib/water.tsx`, example `LakeTest.tsx`), a **moving-water and cutaway kit** (`lib/flow.tsx`, example `FlowTest.tsx`), and a harpsichord/clockwork music set in `audio/turk_audio.py`.

- `onoda-1974/`: **the newest engine, for 3D Lantern Box Shorts** (the owner approved it, December 2026). One scene file (`src/Onoda.tsx`) of 3D paper cards with the dynamic camera kit (dives, whips, punch-ins, depth of field), real Natural Earth maps with flights (`tools/map_gen.mjs`, `art2.tsx`), speech and thought bubbles typed to the narration, the owner's narration with Kokoro character lines (`tools/build_voice.py`, `tools/onoda_chars.py`), a code-made sound mix (`audio/mix.py`), and the one-command scripts below.

**Session setup (once per cloud session):** `bash .claude/skills/history-video/scripts/setup_env.sh` installs the Python tools (Vosk without its broken `srt` build, Kokoro) and downloads the voice models to `~/hv-models`.

**A new 3D Short:** `bash .claude/skills/history-video/scripts/new_short.sh <topic-year>` copies the Onoda engine, links `node_modules` and makes `voice/`; then replace the scenes. In its `video/` folder: `node scripts/cues.mjs` (sound cues), `bash scripts/sheet.sh <Comp>` (contact sheet), `bash ../../.claude/skills/history-video/scripts/render_chunks.sh` (resumable render), `scripts/deliver.sh` (upload file).

**A 2D puppet video: start by copying `turk-1770/video` and `turk-1770/audio` into a new folder** (`<topic-year>/`), then replace the scenes (drop `LakeTest` and `FlowTest` from `Root.tsx` unless you need them). Don't rebuild the engine from scratch.

**Identity first:** `references/identity.md` sets the channel's angle (the Case Files: a paper world on a desk, told in the third person, no host in Shorts, and a fast living camera) and the visual system. The default world is the **Lantern Box** paper diorama in real light (`templates/lantern3d/`). **Other animation styles** (2D puppets, toon 3D, 3D landscape diorama, ink maps, shadow puppets, painted parallax, engraving lines, a Blender plate) are in `references/styles.md`, with starters in `templates/`. Pick the angle and styles in step 1.

Read `CLAUDE.md` at the repo root first: it holds the owner's standing preferences. `references/lessons.md` holds every bug we hit and its fix, `references/upload.md` holds the YouTube settings, `references/resources.md` lists outside GitHub tools, and `references/styles.md` is the style menu.

## 0. The rules that matter most
- **No AI-style gag jokes.** Analogies come from the subject itself, said plainly.
- **Avoid stories whose key visual is a flood or wave.** Rooms, people, objects, diagrams and maps work well. **Calm water is fine** (a lake, moat, river or harbour with ripples and reflections): use `lib/water.tsx` in 2D or the 3D diorama (`references/styles.md`). **Contained moving water is fine too** (a whirlpool, a draining lake, a waterfall, a shaft flooding, water rising in a room): the owner liked it on Lake Peigneur. Use `lib/flow.tsx`. A wave hitting a town, open sea storms and flooded streets are still out.
- **Never speed up the voice.** Time every picture to the voiceover.
- **Labels and arrows only for a name on its first appearance** (person, place, family or title). Never label objects (a window seat, the floor, a beam). Use an arrow for an explanation only when the picture can't be understood without it. Keep it professional and uncluttered.
- **Sound effects never cover the voice.** Keep them clearly quieter than the voice, but don't remove them (see step 6).
- **Plain, strong hooks.** No "typical AI" patterns like "One man. One uniform. Zero questions." Say what happened in plain words, then a short tagline line such as "This is the craziest heist in German history."
- **Unfamiliar foreign words get on-screen text, with no arrow** (e.g. Köpenickiade, pfennig). See step 4.
- **Shorts captions sit low** (top ≈ 1430 of 1920), not mid-frame.
- **Thumbnails: 1 to 3 punchy words** (e.g. FAKE CAPTAIN). The long hook line goes in the title, never on the thumbnail. Offer about 4 options.
- **The angle comes first, not a fixed look (owner, December 2026).** Every video needs a unique angle on its story: a way of telling it that is the channel's own. The look is whatever serves that angle best: paper puppets (Vellum & Gall), the Lantern Box paper diorama, 3D toon, ink maps, or a new mix. Start from the identity guide `references/identity.md`. Never use a stock template look or copy another channel's look.
- **If this skill or a file it names can't be found, stop and tell the owner** before making anything in another style.
- **Make each video's look its own.** Keep the paper-puppet craft, but vary palette, props and transitions per story. For explanations, pick a fitting method from `references/explainers.md`, and vary them across videos.

## 1. Topic, facts, script → STOP
1. Check the facts (a Wikipedia article plus one more source). Note which numbers are estimates ("about 60").
2. Write `SCRIPT.md` with:
   - a facts block;
   - a short style note for this story (palette tweak, key props);
   - numbered voiceover lines, each with a shot note.
   Use a hook in the first line, plain words and short sentences. End on a twist or a question.
   - **Style choice:** find the hardest shot in the shot notes and pick a style from `references/styles.md` (default: 2D puppets). Say it in the style note, e.g. "2D puppets; the lake crossing in 3D diorama".
   - **Shorts first (owner's plan, December 2026):** most videos are now standalone Shorts of **more than one minute** (about 1:10–2:30, about 180–380 words, always under 3:00), each with its own script and voiceover. Never cut a Short down from a long video.
   - **Long-form about once a week:** 4 to 5 minutes at most (about 600 to 700 words), fast and exciting. A 13-minute draft was rejected. If a story gets both, write two separate scripts (`SCRIPT_LONG.md`, `SCRIPT_SHORT.md`) with different openings and no repeated sentences; the Short must stand on its own.
   - Hook: say the whole crazy story in one or two plain sentences, then a tagline line. Avoid triplet slogans and "Nobody. Nothing. Zero." patterns.
3. **Stop and wait** for the owner to approve the script.
4. **Voiceover: the owner records the narration (owner's choice, December 2026).** Give the narrator lines as one copy-paste block, then stop and wait for the MP3. Character lines are Claude's job, with free Kokoro voices matched to gender and age and processed so they don't sound robotic (pitch, EQ, a short room: see `onoda-1974/tools/build_voice.py`). **Don't use ElevenLabs credits.** Word timings for captions: `onoda-1974/tools/align.py` (Vosk model from `get_models.sh`). The old ElevenLabs notes below are kept only for reference:
   **(Old) Voiceover (ElevenLabs, paid credits).** The owner's cloned voice is "Demonishere" (voice_id `PK7zmK67HuzEl4CD6Hdu`). Don't make a new clone, and don't use a local voice clone (rejected).
   - Only after the script is approved, generate the **full read once**: model `eleven_v4`, stability 0.5, similarity 0.75, `mp3_44100_128`. No extra takes or test clips unless the owner asks, because credits are paid.
   - Send only the voiceover lines (strip shot notes and brackets).
   - The owner may also upload their own recording instead (they did for the Turk, and it is now preferred). Clean it with `bash .claude/skills/history-video/scripts/voice_clean.sh raw.m4a voice/vo.wav`. Side-character voices: see `references/identity.md` section 5. Use whichever they give; with a pair, there is one file per script.
   - The cloud network must allow `api.elevenlabs.io` (environment "snow-white-story" does). The key is a network secret saved through the credential form, never pasted in chat. If the API answers 401 "invalid key", say so and offer the script text for the owner to voice themselves.

## 2. Voice timing
Hugging Face is blocked in cloud sessions, so use the model from GitHub releases:
```bash
pip install -q sherpa-onnx soundfile scipy pillow
curl -sL -o /tmp/m.tar.bz2 https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8.tar.bz2 && tar xjf /tmp/m.tar.bz2 -C /tmp
python3 .claude/skills/history-video/scripts/asr.py /tmp/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8 <topic>/voice/vo.mp3 <topic>/voice/words_raw.json
python3 .claude/skills/history-video/scripts/lines.py <topic>/voice/words_raw.json <topic>/voice/lines.txt <topic>/voice/timing.json
```
If `lines.py` stops with "no match": the ASR spelled a line's first words differently (numbers, names). Put the ASR spellings in `voice/anchors.txt` (e.g. "In eighteen oh nine"). If two lines start alike, match more words: `ANCHOR_WORDS=4 python3 .../lines.py ...` (default 3).

**No speech model available?** `scripts/pauses.py <vo.mp3> <lines.txt> <timing.json>` needs only ffmpeg. It finds each line's start from the pauses and writes the same JSON shape. Write one sentence per row, with numbers spelled out as they are spoken. Line starts are real, but word times are only spread evenly (`"approx": true`), so use `asr.py` for anything keyed to one exact word and for word-by-word captions. Look at any row it marks `CHECK`.

With a Long + Short pair, time each voiceover on its own: `voice/long/` and `voice/short/` each hold `vo.mp3`, `lines.txt`, `anchors.txt` and `timing.json`; `timing.ts` builds `TL` (long, 1 s lead-in) and `TS` (short, no lead-in) with `mk()`.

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
- **Cutaway world:** for a story that happens above and below ground, build one tall section with `Section` + `Level` from `lib/flow.tsx` and drive it all from voice time (water level, hole width, crater size, flooding). Then move the camera through that one world instead of drawing separate pictures, so the viewer always knows where they are.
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

## 5. Shorts (1080×1920, over 1:00 and under 3:00; the main format)
- A Short has its own voiceover (like the Turk): its own scene list keyed to `TS`, and `labels_short.json`. For a Short with no long video, `T` from `timing.json` is enough. (Older projects cut the Short from the long voiceover with `short: true` and `SHORT_END`; don't do that for new Shorts.)
- Over one minute, keep the pace up: a new picture or camera move every 2–4 s, and a fresh turn in the story about every 20 s so viewers don't swipe away.
- Keep subjects above the captions: in the Turk Short a helper shifts each camera key down so the action sits in the top two-thirds.
- Captions:
  - Word by word, in chunks of at most 3 words.
  - Anton font, cream with a thick ink outline. Only the current word is yellow.
  - Placed low: `top: 1430` in `captions.tsx` (owner feedback; 1190 was too central). Keep labels and key action above y ≈ 1350 so they don't clash.
  - Fix ASR spellings in the `FIX` map and merge spelled-out numbers.
- Reframe every camera key for the tall frame. Pan between items instead of zooming out.
- Audio: `SHORT=1 python3 audio/turk_audio.py` mixes the Short's own voiceover to `out/mix_short.wav` (older projects: it cuts the long voice before the next line).

## 6. Sound (audio/erfurt_audio.py; numpy/scipy only)
- **Music:** hurdy-gurdy drone, frame drum and plucked line from `instruments.py`, ducked under the voice.
- **Effects:** made in code with `sfx_gen.py`. Each label gets a soft quill-scratch sound.
- **Voice priority:** while speech is active, effects and music both stay ≥14 dB under the voice envelope (`voice_priority(..., margin_db=14.0)`), and effects get an extra −4.5 dB dip during speech. Effects overall sit about 14 LU under the voice. Measure it, then listen to the busiest moment.
- The owner likes the effects, just quieter: lower them, don't delete them.
- **Master:** −14 LUFS integrated, true peak ≤ −1 dBTP, with a 1 s fade at the end.

## 7. Render, mux, QA
**Before any render, check the owner's standing list** (each one came from a rejected preview, see `references/lessons.md`):
- Every plane, boat or vehicle moves nose first: two stills a few frames apart.
- Every year counter runs the way the narration runs (back in time = counting down).
- Maps are real (named countries and seas), never zoom out to a blank edge; journeys are a route with the plane on it.
- No literal text props for orders or lists: show the people (an officer giving the order, typed in a speech bubble) and pop things up in the scene.
- Every scene stays in the story's world: no stand-alone pictures on plain backgrounds.
- Run `bash scripts/sheet.sh <Comp>` and look at every scene.

**3D Lantern Box projects** (no GPU: about 1.5 s a frame for a half-size preview, 3 s for the full master; tell the owner the time first):
```bash
cd <topic>/video && node scripts/cues.mjs && python3 audio/mix.py
PRESET=preview bash ../../.claude/skills/history-video/scripts/render_chunks.sh <Comp> <frames> out/<topic>_mix.wav out/preview.mp4
PRESET=full    bash ../../.claude/skills/history-video/scripts/render_chunks.sh <Comp> <frames> out/<topic>_mix.wav out/master.mp4
scripts/deliver.sh out/master.mp4 out/<topic>_mix.wav out/<Topic>_final.mp4 -14
```
Start each render with `run_in_background` and `timeout: 7200000`. A background job stops at 2 hours; run the same command again and it carries on from the finished pieces. To show one changed scene, render only its frame range (about 5 min) and mux it with the mix.

**2D puppet projects:**
```bash
cd <topic>/video && node scripts/render.mjs <Comp> out/picture.mp4 all 4   # run in background; ~15 min for 3 min of video
ffmpeg -i out/picture.mp4 -i ../audio/out/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart out/final.mp4
```
QA before delivering:
- ffprobe: size, fps and duration.
- `blackdetect` and `freezedetect` (`freezedetect=n=0.003:d=2`). Ink-bleed transitions give about 0.45 s of "black" in vertical, which is expected. Any freeze of 2 s or more is a held shot: add a slow camera drift key (a few % zoom or pan) across it, and re-check.
- `ebur128` loudness.
- A contact sheet of about 36 frames.
- Re-encode at crf 20 for a smaller upload file.
- **One bad shot in a finished render?** Don't render everything again. `scripts/splice.py plan` gives the frame range, render only that with `render.mjs <Comp> out/patch.mp4 <A-B>`, then `scripts/splice.py join` puts it in without re-encoding the rest and checks that nothing else changed.

## 8. Thumbnails (look human-made, not AI)
- Render stills in Remotion from a real scene of the video, posed for the moment (shocked faces), with saturation and contrast pushed.
- Use the video's own look and angle, so the thumbnail matches what the viewer gets.
- Text: **1 to 3 huge, punchy words** (FAKE CAPTAIN was the winner), in Anton with a thick ink outline and a hard shadow. Make one word red or yellow. The thumbnail shows *who or what*; the title says the hook. Never put the long tagline on the thumbnail.
- Study what works on strong history thumbnails: one face with a clear emotion, one idea, high contrast, few words.
- Make **about 4 options** (different text and pose) and let the owner choose; save the pick as `release/thumbnail_final.jpg`.
- Add a hand-drawn marker circle or arrow, with a small "1184"-style date in blackletter.
- Long-form: 1280×720. Spare options can go into YouTube's Test & Compare.
- Shorts cover: 1080×1920, with text and action inside the middle 4:5 area, because the feed crops it.
- Check at small size (168×94) to confirm it's still readable.

**How the Onoda covers were made (3D projects):** render full-size stills without captions (`REMOTION_NOCAP=1 SCALE=1 node scripts/stills.mjs <Comp> out/th <frames>`), pick a close-up with a clear face, then `onoda-1974/tools/thumbs.py` adds the Anton text, marker circle and blackletter date with Pillow. Pillow cannot read woff2: convert `public/fonts/*.woff2` to .ttf once with `pip install fonttools brotli` (see the script). Keep small dates off the face and the cap; check all four side by side.

## 9. Deliver
- Commit and push to the session branch.
- Send the MP4, thumbnails and `release/` files as thread attachments. MP4s over 25 MB can't be copied to the owner's laptop folder, so attach them; the small files can go to the laptop too.
- Titles: the long-form title carries the hook line (e.g. "The Craziest Heist in German History"); the Short gets its own plain curiosity title.
- Give the upload kit from `references/upload.md`.
