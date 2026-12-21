#!/usr/bin/env bash
# Final upload file from the high-quality master (render.mjs writes CRF 12, BT.709) and the sound mix.
#   scripts/deliver.sh <master.mp4> <mix.wav> <out.mp4> [LUFS=-14]
# One lossy step only: x264 slow, CRF 16, more bits to dark flat areas (aq-mode 3) and less colour smear in the
# darks (chroma-qp-offset -2), BT.709 tags so YouTube shows the colours as rendered; audio loudness-normalised.
# Ideas from GerardKampos/remotion-motion (MIT), reference/delivery.md.
set -euo pipefail
master=$1; mix=$2; out=$3; lufs=${4:--14}
X264="aq-mode=3:aq-strength=1.0:chroma-qp-offset=-2:deadzone-inter=8:deadzone-intra=6"
ffmpeg -v error -y -i "$master" -i "$mix" -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 16 -profile:v high -x264-params "$X264" -pix_fmt yuv420p \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -af "loudnorm=I=${lufs}:TP=-1.0:LRA=11" -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart "$out"
ffprobe -v error -show_entries format=duration,size:stream=codec_name,color_space -of compact "$out"
ffmpeg -nostats -i "$out" -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
