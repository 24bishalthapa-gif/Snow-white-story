# Narration: Kokoro (af_heart) line by line, trimmed, joined with fixed gaps -> voice.wav + lines.json (line timings).
import json, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
D = "/tmp/claude-0/s/003706241635/scratchpad/tts/"
k = Kokoro(D + "kokoro-v1.0.onnx", D + "voices-v1.0.bin")
SR = 24000
lines = [l.strip() for l in open("lines.txt") if l.strip()]
GAP = {0: 0.55, 1: 0.3, 7: 0.35, 8: 0.45, 11: 0.3, 13: 0.4, 14: 0.35, 15: 0.3, 16: 0.25, 17: 0.5}
out, meta, t = [np.zeros(int(0.25 * SR))], [], 0.25
for i, l in enumerate(lines):
    a, sr = k.create(l, voice="af_heart", speed=1.08, lang="en-us")
    assert sr == SR
    e = np.abs(a) > 0.01
    i0, i1 = np.argmax(e), len(a) - np.argmax(e[::-1])
    a = a[max(0, i0 - 240): min(len(a), i1 + 960)]
    meta.append({"i": i, "text": l, "a": round(t, 3), "b": round(t + len(a) / SR, 3)})
    out.append(a); t += len(a) / SR
    g = GAP.get(i, 0.22); out.append(np.zeros(int(g * SR))); t += g
out.append(np.zeros(int(1.2 * SR))); t += 1.2
v = np.concatenate(out).astype(np.float32)
v *= 0.5 / max(1e-6, np.abs(v).max())
sf.write("voice.wav", v, SR, subtype="PCM_16")
json.dump({"dur": round(len(v) / SR, 3), "lines": meta}, open("lines.json", "w"), indent=1)
for m in meta: print(f'{m["a"]:6.2f}-{m["b"]:6.2f}  {m["text"]}')
print("total", len(v) / SR)
