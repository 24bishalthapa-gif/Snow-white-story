#!/usr/bin/env bash
# Resumable render in pieces, so a stopped background job loses at most one piece.
#   (run from the project's video/ folder; start it with run_in_background and timeout 7200000)
#   PRESET=preview|full bash render_chunks.sh <CompId> <total frames> <mix.wav> <out.mp4> [chunk=400]
# preview: half size, draft, no MSAA, CRF 20 (about 1.5 s a frame for a 3D Lantern Box Short)
# full:    full size, MSAA, CRF 12 master (about 3 s a frame); then run scripts/deliver.sh on the result
# Finished pieces are kept in out/<CompId>_<PRESET>/; run the same command again after a stop and it carries on.
set -uo pipefail
comp=$1; total=$2; mix=$3; out=$4; step=${5:-400}; preset=${PRESET:-preview}
dir=out/${comp}_${preset}; mkdir -p "$dir"
if [ "$preset" = preview ]; then export SCALE=0.5 CRF=20 REMOTION_DRAFT=1 REMOTION_MSAA=0; fi
ranges=""; for s in $(seq 0 "$step" $((total - 1))); do e=$((s + step - 1)); [ $e -ge $total ] && e=$((total - 1)); ranges="$ranges $s-$e"; done
for r in $ranges; do
  [ -f "$dir/c_$r.mp4" ] && continue
  t0=$(date +%s)
  node scripts/render.mjs "$comp" "$dir/tmp_$r.mp4" "$r" 4 > "$dir/log_$r.txt" 2>&1 && mv "$dir/tmp_$r.mp4" "$dir/c_$r.mp4"
  echo "$r $(( $(date +%s) - t0 ))s" | tee -a "$dir/times.txt"
done
for r in $ranges; do [ -f "$dir/c_$r.mp4" ] || { echo "missing piece $r: run again"; exit 1; }; echo "file 'c_$r.mp4'"; done > "$dir/list.txt"
ffmpeg -loglevel error -y -f concat -safe 0 -i "$dir/list.txt" -i "$mix" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart "$out"
n=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 "$out")
[ "$n" = "$total" ] && echo "DONE $out ($n frames)" || echo "WARNING: $out has $n frames, expected $total"
