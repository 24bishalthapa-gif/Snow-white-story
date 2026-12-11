#!/bin/bash
# Renders the short as a JPEG frame sequence in chunks (resumable: finished chunks are skipped), then encodes.
cd "$(dirname "$0")/.."
CH=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
mkdir -p out/frames
TOTAL=1971; STEP=200
for ((a=0; a<TOTAL; a+=STEP)); do
  b=$((a+STEP-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  [ -f out/frames/.done_$a ] && continue
  echo "chunk $a-$b $(date +%T)"
  npx remotion render src/index.ts SnowWhiteShort out/frames --sequence --image-format=jpeg --jpeg-quality=94 \
    --frames=$a-$b --concurrency=4 --gl=swangle --browser-executable=$CH --log=error 2>&1 | grep -v -i "memory\|docker\|lower amount" | tail -3
  n=$(ls out/frames/*.jpeg 2>/dev/null | wc -l); echo "frames so far: $n"
  touch out/frames/.done_$a
done
echo "ALL DONE $(date +%T)"
