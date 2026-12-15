#!/bin/bash
# usage: sheet.sh out.jpg cols img...  (labels each tile with its file name)
out=$1; cols=$2; shift 2
args=(); filt=""; i=0
for f in "$@"; do args+=(-i "$f"); n=$(basename "$f" .jpg); filt+="[$i:v]scale=270:480,drawtext=text='$n':x=6:y=6:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6[v$i];"; i=$((i+1)); done
rows=$(( (i + cols - 1) / cols )); lay=""
for ((k=0;k<i;k++)); do lay+="[v$k]"; done
pos=""; for ((k=0;k<i;k++)); do x=$((k%cols)); y=$((k/cols)); pos+="$((x*270))_$((y*480))|"; done
ffmpeg -v error -y "${args[@]}" -filter_complex "${filt}${lay}xstack=inputs=$i:layout=${pos%|}:fill=black" -frames:v 1 "$out"
