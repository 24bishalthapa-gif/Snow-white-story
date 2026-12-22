#!/usr/bin/env bash
# One-time tool setup for a new cloud session: Python audio/voice tools and the model files.
#   bash .claude/skills/history-video/scripts/setup_env.sh
# Vosk's normal install fails because its `srt` dependency will not build here, so vosk is installed without
# dependencies and srt (a single file) is copied in from its source package.
set -euo pipefail
pip install -q numpy scipy soundfile kokoro-onnx 2>&1 | grep -v WARN || true
pip install -q --no-deps vosk 2>&1 | grep -v WARN || true
pip install -q cffi requests tqdm websockets 2>&1 | grep -v WARN || true
if ! python3 -c "import srt" 2>/dev/null; then
  d=$(mktemp -d); pip download -q --no-deps srt -d "$d"; tar xzf "$d"/srt-*.tar.gz -C "$d"
  cp "$d"/srt-*/srt.py "$(python3 -c 'import site; print(site.getsitepackages()[0])')/"
fi
python3 -c "import vosk, srt, kokoro_onnx, scipy; print('python tools ok')"
bash "$(dirname "$0")/get_models.sh"
