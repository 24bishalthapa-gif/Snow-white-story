#!/bin/bash
# Re-renders any missing frames (e.g. chunks cut short by a timeout at a crossfade), longer timeout, until complete.
cd "$(dirname "$0")/.."
CH=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
for pass in 1 2 3; do
  ranges=$(python3 - <<'PY'
import os,re
have={int(re.sub(r'\D','',f)) for f in os.listdir('out/frames') if f.endswith('.jpeg')}
miss=[i for i in range(1971) if i not in have]
out=[];
for i in miss:
    if out and i==out[-1][1]+1 and i-out[-1][0]<40: out[-1][1]=i
    else: out.append([i,i])
print(' '.join(f'{a}-{b}' for a,b in out))
PY
)
  [ -z "$ranges" ] && { echo "COMPLETE"; exit 0; }
  echo "pass $pass missing: $ranges"
  for r in $ranges; do
    mkdir -p out/tmpseq && rm -f out/tmpseq/*
    npx remotion render src/index.ts SnowWhiteShort out/tmpseq --sequence --image-format=jpeg --jpeg-quality=94 --frames=$r \
      --concurrency=2 --timeout=300000 --gl=swangle --browser-executable=$CH --log=error 2>&1 | grep -i "error" | head -2
    for f in out/tmpseq/*.jpeg; do [ -e "$f" ] || continue; n=$(echo "$f" | sed 's/.*element-0*//;s/.jpeg//'); [ -z "$n" ] && n=0; cp "$f" out/frames/element-$(printf %04d $n).jpeg; done
  done
done
echo "STILL MISSING"
