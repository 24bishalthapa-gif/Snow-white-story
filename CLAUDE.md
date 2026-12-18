# Notes for Claude: the owner's preferences for videos in this repo

For any new history video, Short, thumbnail or upload kit, follow the skill in `.claude/skills/history-video/SKILL.md`, and use `turk-1770/` (the newest engine) as the working template. Other animation styles (3D paper diorama, ink maps and more) are in `.claude/skills/history-video/references/styles.md`.

## Humour
- No stock "AI-style" gag jokes, like the belly-and-popping-belt analogy in the Beer Flood short. The owner dislikes these.
- Analogies should come from the subject itself and be explained plainly. They should not be cartoon body or slapstick gags.

## What doesn't work with the cartoon toolkit (mromidev/claude-animated-shorts)
- Large fluids and waves don't look good: floods, tidal waves, ocean, molasses, a city flooding. Both the molasses flood and the beer flood looked bad. Don't pick stories whose key visual is a wave or flood.
- What does work: characters, rooms, single objects, close-ups, simple props and diagrams.
- Calm water is fine (a lake, moat, river or harbour with ripples and reflections): use `lib/water.tsx` in 2D or the 3D diorama template. Contained moving water is fine too (a whirlpool, waterfall, draining lake, a mine or room filling): use `lib/flow.tsx`; the owner liked it on Lake Peigneur. Floods through towns and big waves are still out.

## Workflow that worked
- Write the script with the toolkit's story formula and check the facts. Stop, then wait for the owner's voiceover MP3 (ElevenLabs clone of their voice).
- Time everything to the voiceover. A longer runtime is fine; never speed the voice up.
- Use punchy word-by-word captions (Remotion captions).

## On-screen text and arrows (labels)
- Use a label and arrow only for a **name the first time it appears** (a person, a place, a family). Don't label it again later.
- Don't label objects or ordinary things (a window seat, the floor, a beam, the pit, and so on).
- Add an arrow for an explanation only when the picture really can't be understood without it. Usually it isn't needed.
- Keep it professional: few labels, clean, no clutter.

## Formats
- Long-form: 1920×1080, no burned-in captions; upload an .srt instead.
- Shorts: 1080×1920, under 3 minutes, word-by-word captions placed above the Shorts UI. Ending on an earlier line of the voiceover is fine.
