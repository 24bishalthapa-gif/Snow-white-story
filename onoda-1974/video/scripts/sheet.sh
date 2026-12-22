#!/usr/bin/env bash
# Contact sheet of every scene before any render: two stills per scene (at 30% and 80% of it), numbered, tiled 8 across.
# Look at it for cropped text, things showing before their reveal, wrong directions (planes nose first, counters).
#   bash scripts/sheet.sh <CompId> [out/sheet]      (needs audio/cues.json: run node scripts/cues.mjs first)
set -euo pipefail
comp=$1; dir=${2:-out/sheet}; rm -rf "$dir"; mkdir -p "$dir"
frames=$(python3 -c "
import json; c = json.load(open('audio/cues.json'))
print(','.join(str(int(s['a'] + (s['b'] - s['a']) * p)) for s in c['scenes'] for p in (0.3, 0.8)))")
REMOTION_DRAFT=1 SCALE=${SCALE:-0.25} node scripts/stills.mjs "$comp" "$dir" "$frames" 2>&1 | grep -iE "error|fail" || true
i=0; for f in $(ls "$dir"/f*.png); do
  ffmpeg -loglevel error -y -i "$f" -vf "drawtext=text='$((i / 2 + 1))':x=8:y=8:fontsize=28:fontcolor=yellow:box=1:boxcolor=black@0.6" "$dir/n_$(printf %03d $i).png"; i=$((i + 1))
done
ffmpeg -loglevel error -y -pattern_type glob -i "$dir/n_*.png" -vf "tile=8x$(( (i + 7) / 8 )):padding=4" -frames:v 1 -q:v 3 "$dir/sheet.jpg"
echo "$dir/sheet.jpg ($i stills, scene numbers in yellow)"
