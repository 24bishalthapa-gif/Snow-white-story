#!/usr/bin/env bash
# Downloads the free voice models to $HV_MODELS (default ~/hv-models), skipping files already there.
# Kokoro (character voices) from GitHub releases; Vosk (word timings for captions) from alphacephei.
#   bash .claude/skills/history-video/scripts/get_models.sh
set -euo pipefail
M=${HV_MODELS:-$HOME/hv-models}; mkdir -p "$M"; cd "$M"
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  [ -s "$f" ] || curl -fsSL -o "$f" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"
done
V=vosk-model-en-us-0.22-lgraph
if [ ! -d "$V" ]; then curl -fsSL -o vosk.zip "https://alphacephei.com/vosk/models/$V.zip" && unzip -q vosk.zip && rm vosk.zip; fi
ls -la "$M"
echo "models in $M (pass $M/$V to align.py)"
