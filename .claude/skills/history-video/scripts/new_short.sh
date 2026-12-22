#!/usr/bin/env bash
# Starts a new Short from the newest 3D Lantern Box engine (onoda-1974): copies the engine, tools and scripts,
# links node_modules, and makes the voice/ folder. The scene file is left for you to replace.
#   bash .claude/skills/history-video/scripts/new_short.sh <slug, e.g. beer-flood-1814> [template=onoda-1974]
set -euo pipefail
slug=$1; tpl=${2:-onoda-1974}
root=$(git rev-parse --show-toplevel); cd "$root"
[ -e "$slug" ] && { echo "$slug already exists"; exit 1; }
mkdir -p "$slug/voice" "$slug/tools"
mkdir -p "$slug/video"; (cd "$tpl/video" && tar cf - --exclude=./node_modules --exclude=./out .) | (cd "$slug/video" && tar xf -)
cp "$tpl"/tools/*.py "$tpl"/tools/*.mjs "$slug/tools/" 2>/dev/null || true
ln -s "$root/$tpl/video/node_modules" "$slug/video/node_modules" 2>/dev/null || (cd "$slug/video" && npm ci)
printf 'node_modules\nout/\n__pycache__/\n' > "$slug/video/.gitignore"
printf 'narration48.wav\n' > "$slug/voice/.gitignore"
echo "made $slug/. Next: SCRIPT.md, owner's voiceover in $slug/voice/, then tools/align.py and tools/build_voice.py."
echo "Rename src/Onoda.tsx to your scene file and update Root.tsx; scripts/cues.mjs needs the new module name."
