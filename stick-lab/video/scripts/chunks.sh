#!/usr/bin/env bash
# Resumable full render: scripts/chunks.sh <Comp> <frames> <out.mp4> [chunk=60] [concurrency=4]
# Renders <frames> in pieces into out/<Comp>_parts/, skips pieces already done, then joins them and adds
# public/<comp lower>_mix.wav if it exists. SCALE (default 1) and CRF (default 16) as for render.mjs.
set -euo pipefail
C=$1; N=$2; OUT=$3; K=${4:-60}; J=${5:-4}; P=out/${C}_parts; mkdir -p "$P"
for ((a=0; a<N; a+=K)); do
  b=$((a+K-1)); [ $b -ge $N ] && b=$((N-1)); f=$(printf "%s/p_%05d.mp4" "$P" $a)
  [ -s "$f" ] && continue
  t0=$(date +%s); SCALE=${SCALE:-1} CRF=${CRF:-16} node scripts/render.mjs "$C" "$f.tmp.mp4" "$a-$b" "$J" > "$P/log_$a.txt" 2>&1 && mv "$f.tmp.mp4" "$f"
  echo "frames $a-$b $(( $(date +%s)-t0 ))s"
done
ls "$P"/p_*.mp4 | sed 's/^/file /' | sed "s|file $P/|file |" > "$P/list.txt"
ffmpeg -loglevel error -y -f concat -safe 0 -i "$P/list.txt" -c copy "$P/video.mp4"
M=public/$(echo "$C" | tr 'A-Z' 'a-z')_mix.wav
if [ -f "$M" ]; then ffmpeg -loglevel error -y -i "$P/video.mp4" -i "$M" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart "$OUT"; else cp "$P/video.mp4" "$OUT"; fi
echo "done $OUT"
