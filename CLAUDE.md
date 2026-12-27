# Notes for Claude: the owner's preferences for videos in this repo

Before choosing a story, read `CHANNEL.md` (what has worked on the channel so far). For any new history video, Short, thumbnail or upload kit, follow the skill in `.claude/skills/history-video/SKILL.md`, and use `onoda-1974/` (the newest engine, 3D Lantern Box Shorts; start one with `.claude/skills/history-video/scripts/new_short.sh`) or `turk-1770/` (2D puppets) as the working template. Before every render, run the checks in step 7 of the skill (planes nose first, counters the right way, real maps, no literal text props). Other animation styles (3D paper diorama, ink maps and more) are in `.claude/skills/history-video/references/styles.md`.

## Identity: a unique angle first
- The owner wants the channel to have its **own identity**. What matters most is a **unique angle** on each story (how it is told and shown), not one fixed style.
- Paper cutout is **not** required as the main look. Any look is fine if it serves the angle: paper puppets, the Lantern Box paper diorama, 3D toon, maps, or a new mix. Mixing styles inside one video is welcome where a look gets boring.
- The identity guide is `.claude/skills/history-video/references/identity.md`. Never copy another channel's characters, look, text or format.

## Host and camera (December 2026)
- **No Historian Gutan in Shorts.** The owner tried him as a desk host and as a pop-up explainer: both broke the flow. Shorts have no host. He may be tried later in long-form only, and only when the owner asks.
- **Voices (owner's choice, December 2026):** the owner records the narration himself. Always give the script as a **copy-paste block** of the narrator lines. Characters may speak: Claude makes those lines with free voices (Kokoro and similar), matching gender and age, tuned so they don't sound robotic. The owner's narration stays the main voice. Don't use ElevenLabs credits.
- **Keep it dynamic and crisp:** a camera event on most sentences (dive, whip pan with motion blur, snap zoom, punch-in with a little shake), gentle depth of field, MSAA, and a high-quality master with one final encode. See section 3c of `identity.md`.

## Narration
- **Third person, never "you".** Tell the story about the real people ("he", "they"). The owner dislikes the second-person "you are…" angle.

## Humour
- No stock "AI-style" gag jokes, like the belly-and-popping-belt analogy in the Beer Flood short. The owner dislikes these.
- Analogies should come from the subject itself and be explained plainly. They should not be cartoon body or slapstick gags.

## What doesn't work with the cartoon toolkit (mromidev/claude-animated-shorts)
- Large fluids and waves don't look good: floods, tidal waves, ocean, molasses, a city flooding. Both the molasses flood and the beer flood looked bad. Don't pick stories whose key visual is a wave or flood.
- What does work: characters, rooms, single objects, close-ups, simple props and diagrams.
- Calm water is fine (a lake, moat, river or harbour with ripples and reflections): use `lib/water.tsx` in 2D or the 3D diorama template. Contained moving water is fine too (a whirlpool, waterfall, draining lake, a mine or room filling): use `lib/flow.tsx`; the owner liked it on Lake Peigneur. Floods through towns and big waves are still out.

## Workflow that worked
- Write the script with the toolkit's story formula and check the facts. Give the narrator lines as a copy-paste block, then stop and wait for the owner's voiceover MP3. Character lines are Claude's job (free voices).
- Time everything to the voiceover. A longer runtime is fine; never speed the voice up.
- Use punchy word-by-word captions (Remotion captions).

## On-screen text and arrows (labels)
- Use a label and arrow only for a **name the first time it appears** (a person, a place, a family). Don't label it again later.
- Don't label objects or ordinary things (a window seat, the floor, a beam, the pit, and so on).
- Add an arrow for an explanation only when the picture really can't be understood without it. Usually it isn't needed.
- Keep it professional: few labels, clean, no clutter.

## Formats
- Long-form: 1920×1080, no burned-in captions; upload an .srt instead.
- Shorts: 1080×1920, under 3 minutes, word-by-word captions placed above the Shorts UI.

## Shorts first (owner's plan from December 2026)
- **Shorts are the main focus.** Aim for Shorts **longer than one minute** (about 1:10–2:30, always under 3:00).
- **Every Short is its own video,** with its own script and its own voiceover. Don't cut a Short down from a long video.
- **Long-form is about once a week.** It gets its own script too; a story can appear in both, told differently.
