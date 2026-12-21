# Free voices for samples and side characters: Kokoro (Apache-2.0) via kokoro-onnx, runs offline on CPU.
# Then trim silences with ffmpeg silenceremove (see turk_sample.py notes) to get <name>t.wav.
import soundfile as sf, numpy as np, sys
from kokoro_onnx import Kokoro
# model files: github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0); pip install kokoro-onnx soundfile
k = Kokoro("kokoro-v1.0.onnx", "voices-v1.0.bin")
lines = [("n1","am_michael","Vienna, 1770. A wooden Turk plays chess against the empress's court."),
         ("n2","am_michael","Its maker, Wolfgang von Kempelen, opens the doors. Nothing inside but clockwork."),
         ("g1","bm_george","Not quite. A strong player hid in there, and slid his seat along as each door opened.")]
for name, v, t in lines:
    a, sr = k.create(t, voice=v, speed=1.1 if v.startswith("a") else 1.06, lang="en-us" if v.startswith("a") else "en-gb")
    sf.write(name+".wav", a, sr); print(name, sr, round(len(a)/sr,2))
