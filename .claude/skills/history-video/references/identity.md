# Channel identity: the angle comes first

The owner wants a channel that looks and sounds like nobody else. The rule (December 2026): **a unique angle on each story matters more than any one art style.** The look serves the angle. Paper puppets are one option, not a must.

This guide sets the angle, the visual system that carries it, and the rules that keep it ours. **The owner approved "The Case Files" on 21 December 2026.** Change this file when the owner changes the plan.

---

## 1. The angle: "The Case Files"

**One line:** every story is a case file on a real, absurd moment in history, told in the third person about the real people in it.

How a video works:
- **Told in the third person, never "you".** The owner rejected the second-person angle (December 2026). The narrator tells what the real people did ("His name was Hiroo Onoda…"), and the viewer follows them through the event.
- **No host in Shorts.** Historian Gutan was tried as a desk host and as a pop-up explainer (December 2026); the owner dropped both because they break the flow. The story carries itself. He may come back in long-form later, only if the owner asks.
- **The world is on the desk.** The place of the story is a handmade paper diorama standing on the archivist's desk, filmed like a real miniature: warm lamp light, long shadows, haze, shallow focus. Because everything is an object on the desk, **any other style fits in naturally**: an ink map unrolled on the desk, a period painting as a photo in the file, 2D puppets on a page, a toon-3D "model" built by the archivist. Mixing styles reads as one world, not as a patchwork.
- **The camera is alive.** Paper can feel static, so the camera does the work: dives, whip pans with motion blur, snap zooms, punch-ins with a hit of shake, handheld drift (section 3c).

Why this is ours and not borrowed:
- Toon-3D story channels put flat cartoon people in a slick 3D city. Paper-cutout channels slide flat pieces on a table. **We film real-light paper dioramas with a fast, living camera, and no host in the way.** None of the reference channels do that.
- The hard choice is a common storytelling tool, not anyone's property. Our version is tied to the case-file device (see beats below), and we never copy another channel's characters, text, chapter format or logo.

### Alternative angles (if the owner prefers)
- **The Receipt:** every story is told as the bill for it: a till receipt that prints down the screen as events cost money, days, lives or dignity, ending on the total. Strong for "the most expensive mistake" stories.
- **Wrong Map:** each story starts from a map someone got badly wrong (a border, a route, a date) and walks into the mistake.
Both still use the desk and the Lantern Box look; only the framing device changes.

---

## 2. The beats of a Short (1:10 to 2:30)

Use these as a skeleton, not a formula. Drop any beat that doesn't help the story.

1. **Cold open inside the world (0–3 s).** The first line says the whole absurd thing plainly. Picture: the diorama, already moving. No logo, no "welcome".
2. **The case card (about 3–6 s).** A filing card on the desk: real date, real place, the person's name. A red stamp (the place or the year). Rack focus from the card up into the diorama: this is the channel's signature move.
3. **Build-up.** Three or four beats, each bigger. A new picture or camera move every 2–4 s. A fresh turn in the story about every 20 s.
4. **The choice.** Stop on the hard decision the real person faced. Two cards on the desk ("He goes back in" / "He walks away"). One beat of silence. (This also invites comments.)
5. **What really happened.** The true outcome, checked against sources.
6. **The gold.** One object in each story is gilded (gold leaf): the thing that matters most (the forged seal, the coin, the key, the letter). It glints once when its moment comes. Gold appears nowhere else in the video.
7. **Filed.** A final stamp on the case card (CLOSED, UNSOLVED, REPEATED IN 1921…). The case is filed. The last line can loop back to the first.

Long-form (about weekly, 4–5 min) uses the same beats with more build-up and two or three cases of the same kind in one video.

---

## 3. The visual system

| Part | Rule |
|---|---|
| **Constant frame** | The desk (dark wood), the lamp (warm), the case card. Every video opens and closes here. |
| **Default world** | **Lantern Box**: the paper diorama in 3D (`templates/lantern3d/`). Cut-out flats in depth like a toy theatre, puppets with a white scissor edge and brass pins, a painted sky card, the moon and clouds hanging on threads. |
| **Other worlds** (chosen per scene, as objects on the desk) | 2D Vellum & Gall puppets on a page (fast explanations), ink map unrolled on the desk, period painting as a photo in the file (2.5D parallax), engraving lines for sea and storms, toon 3D for a "model" or reconstruction. See `styles.md`. |
| **Light** | One warm practical light (lamp, window, candle) plus a cool fill. Long shadows that show the cut-outs are real. Haze in depth. Lamps glow and bloom. |
| **Lens** | Shallow depth of field on close-ups and medium shots (it reads as a real miniature). Wides stay mostly sharp. Dust drifts in the lamp light. |
| **Accent** | Gold leaf: one object per story (see beat 6). |
| **Palette** | Vellum #EDE0C4, ink #1E1712, madder #A3302A, woad #3E5872, verdigris #5E7F5A, gold #C9A23A. Dusk sky: ink-blue to mauve to peach. Shift per story, keep gold rare. |
| **Type** | IM Fell (documents, the case card), Fell SC (headings on cards), UnifrakturMaguntia (dates when they need weight), Anton (Shorts captions only). |
| **Motion** | Puppets pose on twos; ink lines "boil" (redraw slightly) every 4 frames, like the 2D engine; the cards themselves never bounce or squash. The camera never sits still for more than about a second: slow creeps on holds, smooth glides inside a shot, hard cuts between shots. Rack focus is the signature transition. |
| **Captions** | Word by word, 1–3 words, cream with thick ink outline, the spoken word in yellow, low in the frame (top ≈ 1430 of 1920). |
| **Labels** | Names on first appearance only (CLAUDE.md). In the Lantern Box, a name can be a small paper tag on a pin or thread next to the person, instead of an arrow. |
| **Sound** | Paper foley as the signature: card slides, a stamp thump, a page turn, the lamp's hum. Music sits well under the voice (SKILL.md step 6). |

---

## 3b. The Case Files kit (ready to use)

In `templates/lantern3d/` (demo composition `KitDemo`, preview `previews/kit_demo.mp4`):

| Beat | Piece | Sound (`audio/paper_sfx.py`) |
|---|---|---|
| Case card | `CaseCardArt` (No., Where, When, Who) with `stamps` that slam in on their frame | `stamp`, `card_drop` |
| The choice | two `ChoiceArt` cards slid onto the desk with `slide()`; the picked one is pushed forward | `card_slide`, `card_drop` |
| Filed | a second stamp on the same card (CLOSED, UNSOLVED, …) | `stamp`, `file_close` |
| A name's first appearance | `NameTagArt` hanging on a `Thread` next to the person (replaces an arrow label in 3D) | `pin_push` |
| The gold | `GoldSeal` in `Demo.tsx` (metal, env reflections, one glint) | `gold_glint` |
| Constant frame | the desk, the desk lamp's warm pool of light, the lamp hum | `lamp_hum` (very low) |

`audio/kit_mix.py` shows how to place the sounds on the same frames as the picture.

## 3c. Dynamic and crisp (camera kit, December 2026)

In `lantern3d/src/stage/world.tsx`:
- **Key easing** (`ease` on a key, how the camera arrives): `out` = a snap or punch-in (fast start, soft landing), `in` = speeding up into a whip, `whip`, `smooth` (default), `linear`. `roll` tilts the frame for whip exits and entries.
- **Whip pan between shots:** the last key of shot A swings the look point far to one side with `ease: 'in'` and a roll; shot B starts swung the other way and lands with `ease: 'out'`. The cut hides inside the blur.
- **Shake:** a shot's `hand` (handheld drift, about 0.004–0.008) and `hits` (`{f, a}`: a decaying jolt on a slam, a reveal or a punch-in, a about 0.01–0.02).
- **Motion blur:** `motionAt(shot, f)` measures how the picture moves during the frame (a 180° shutter); `Lens motion={...}` smears along that direction and for zooms. Held shots get a light sharpen instead.
- **Crisp:** 4× MSAA on the scene buffer (`REMOTION_MSAA`), lighter grain (0.16), depth of field kept gentle (blur 1.5–2.5) except for a deliberate rack focus, and a CRF 12 BT.709 master with one final encode (`scripts/deliver.sh`).
- **Rhythm:** a camera event on most sentences (dive, whip, punch-in, snap zoom, push), each landing on a stressed word. Between events the camera still drifts; it never freezes.

## 4. The host: not in Shorts (on hold)

- Tried and dropped for Shorts (December 2026): Gutan at a desk ("typical AI") and Gutan popping up to explain ("destroys the flow"). Shorts have **no host**.
- Kept for a possible long-form trial, only when the owner asks: the design in `templates/lantern3d/src/host/gutan.tsx` (`GUTAN.logo`, the owner's logo colours), the sheet in `previews/gutan_sheet.jpg`, and the pop-up code in `src/host/PopUp.tsx`.

---

## 5. Voice

- **Narrator (owner's choice, December 2026):** the owner's ElevenLabs voice **"Demon"**. Characters may speak a line in their own ElevenLabs voice (matching gender and age; natural voices, never robotic). **Lock the script, then generate every line exactly once**: no test takes, no regenerations, to save credits. If a line comes out wrong, ask the owner before spending more.
- **Own recording:** also fine (free, most natural). Clean it with `scripts/voice_clean.sh` (noise reduction, de-ess, level, loudness). The ElevenLabs clone is a fallback; it uses paid credits, and the saved key was rejected as invalid in December 2026, so it needs replacing in the environment settings before use.
- **Other voices** (side characters, a line or two each), all free on the owner's laptop: voice-convert the owner's own acted lines with RVC, or type short lines into Kokoro or Chatterbox text-to-speech. These download models from Hugging Face, which cloud sessions can't reach, so they run on the laptop. ElevenLabs stock voices are a paid backup.
- **Note:** a local clone of the narrator's voice was rejected before (SKILL.md step 4). RVC here is only for side characters, from the owner's own acted lines, and only once the owner agrees to try it.
- **Tested in the cloud (December 2026):** Kokoro runs here offline through `kokoro-onnx` (pip) with the v1.0 model files from the kokoro-onnx GitHub release (Apache-2.0 weights); no Hugging Face needed. The style sample used `am_michael` (narrator) and `bm_george` (Gutan). Fine for samples and side voices; the owner's own voice stays the narrator for real uploads.
- Every line becomes its own clip; scenes are timed to the clips (SKILL.md step 2). Never speed a voice up.

---

## 6. Ideas we took from free GitHub skills (December 2026)

We read these skills and kept only ideas that suit the angle. Licences are in `resources.md`.
- **joshpocock/paper-cutout** (MIT): "shadows are the only depth": flat fills look digital until there is fibre, a lamp in one corner and a shadow; a thin white scissor line around every cut-out; no bouncing words. → The white cut edge and paper fibre in `lantern3d/src/stage/paper.tsx`; captions keep the 2D engine's pop, but cards and props never bounce.
- **mromidev/claude-animated-shorts** (MIT): measured camera rules (every hold creeps, smooth glides inside a shot, hard cuts on big jumps), depth of field on about a third of screen time with the focus on the eyes, bloom only on light sources, fog the colour of the horizon. → The `Shot`/`Key` camera, `Lens` and `LIGHT` presets in `lantern3d/src/stage/world.tsx`.
- **scottstts/Threejs-Awesome-Graphics-Agent-Skills** (MIT): judge 3D in motion, not only in stills (flicker, shimmering edges). → Check a moving preview before every full render.
- **GerardKampos/remotion-motion** (MIT): delivery done right: one high-quality master, then a single final encode with BT.709 colour tags and x264 settings that protect dark, flat areas; measured that in-browser motion blur (stacked copies) adds tints and banding. → `lantern3d/scripts/render.mjs` writes a CRF 12 BT.709 master and `scripts/deliver.sh` makes the upload file. We blur with a camera-driven shader instead of stacking frames, because software GL renders are too slow for sub-frames.
- **remotion-dev/skills** (official Remotion skills, no licence file): read for current Remotion practice only; nothing copied.

---

## 7. Never

- Never copy another channel's characters, locations, story, logo, text or chapter format. Study technique only.
- Never use stock "AI-style" jokes (CLAUDE.md). Humour comes from the facts, and the owner writes it; Claude reviews it.
- Never state a historical claim that hasn't been checked against a source.
- Never let style mixing look random: every other style enters as an object on the desk.
