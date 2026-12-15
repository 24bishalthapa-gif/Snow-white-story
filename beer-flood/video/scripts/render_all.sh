#!/bin/bash
# renders BeerFlood in chunks (a crash only costs one chunk), then joins them losslessly
cd "$(dirname "$0")/.."
mkdir -p out/final
for r in 0-719 720-959 960-1199 1200-1439 1440-1679 1680-1919 1920-2159 2160-2399 2400-2639 2640-2869; do
  f=out/final/part_$r.mp4
  [ -s "$f" ] && { echo "skip $r"; continue; }
  node scripts/render.mjs BeerFlood "$f.tmp.mp4" 1 "$r" 4 2>&1 | grep -E "frames|done|rror" && mv "$f.tmp.mp4" "$f"
done
ls out/final/part_*.mp4 | sort -t_ -k2 -n | sed "s|^|file '$PWD/|; s|$|'|" > out/final/list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/final/list.txt -c copy out/final/video_silent.mp4 && echo JOINED
