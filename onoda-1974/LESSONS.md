# Onoda build: problems hit, and their fixes (all done, December 2026)

Every item below is now fixed in the skill and the template; the full list with the owner's feedback is in
`.claude/skills/history-video/references/lessons.md`. Scripts: `.claude/skills/history-video/scripts/`
(`setup_env.sh`, `get_models.sh`, `render_chunks.sh`, `new_short.sh`) and `onoda-1974/video/scripts/`
(`cues.mjs`, `sheet.sh`, `deliver.sh`). Item 2: the preview preset is `PRESET=preview` in `render_chunks.sh`.

1. **Renders killed at 30 min.** A background command stops at its default time limit and the whole render was lost.
   Fix: `render.mjs` gets a resumable chunk mode (renders 800-frame pieces, skips finished ones, joins them at the end);
   the skill says to always start long renders with the 2-hour limit.
2. **Previews are slow** (about 1 frame/s at half size, draft). Fix: a `preview` preset (one third size, every other
   frame at 15 fps, no MSAA or depth of field) so the owner sees a cut in about 20 minutes.
3. **Vosk failed to install** (the `srt` package would not build). Fix: write down `pip install --no-deps vosk` plus
   `srt`, and put it in the environment's setup script with `kokoro-onnx`.
4. **Kokoro model files and the voice script lived in the scratchpad**, which can be wiped. Fix: a `tools/get_models.sh`
   that downloads them, and keep the character-voice script in the repo (done for Onoda: `tools/onoda_chars.py`).
5. **Sound cues had to be pulled out of the scene code** with an esbuild hack (browser globals stubbed). Fix: a
   `scripts/cues.mjs` in the template that writes `audio/cues.json` (scene cuts, punch-ins, word cues) in one command.
6. **`node_modules` symlink slipped past `.gitignore`** (`node_modules/` does not match a link). Fix: ignore `node_modules`
   without the slash in the template.
7. **New project setup was by hand** (copy template, link node_modules, align voice, build timeline). Fix: one
   `scripts/new_short.sh <slug>` that does all of it.
8. **Framing mistakes only showed up in stills** (cropped year, bullets overlapping into bars, cut-off name tags).
   Fix: `stills.mjs` makes a contact sheet of every scene's middle frame automatically; check it before any render.
9. **Wikipedia's API rate-limited us (429).** Fix: the skill says to check facts through the web-fetch agent.
