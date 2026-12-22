#!/usr/bin/env bash
# Clean a home-recorded voiceover with ffmpeg only (no paid service).
#   bash voice_clean.sh <raw.wav|mp3|m4a> <out.wav> [noise_floor_db=-28]
# Steps: mono 48 kHz -> rumble cut (80 Hz) -> hiss cut (15 kHz) -> FFT noise reduction -> de-ess
#        -> gentle compressor -> loudness to -16 LUFS (the mixer brings the final master to -14 LUFS).
# Record in a small room with soft things around (bed, curtains), mic a hand-width from the mouth, slightly off-axis.
set -euo pipefail
in="$1"; out="$2"; nf="${3:--28}"
ffmpeg -hide_banner -loglevel error -y -i "$in" -ac 1 -ar 48000 -af "\
highpass=f=80,lowpass=f=15000,\
afftdn=nf=${nf}:tn=1,\
deesser=i=0.4:m=0.5:f=0.5,\
acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=2,\
loudnorm=I=-16:TP=-1.5:LRA=9" "$out"
ffmpeg -hide_banner -nostats -i "$out" -af ebur128 -f null - 2>&1 | grep -E "^\s+I:|Peak:" | head -2
echo "saved $out"
