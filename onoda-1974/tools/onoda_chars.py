import soundfile as sf
from kokoro_onnx import Kokoro
import os
M = os.environ.get("HV_MODELS", os.path.expanduser("~/hv-models"))  # filled by scripts/get_models.sh
k = Kokoro(os.path.join(M, "kokoro-v1.0.onnx"), os.path.join(M, "voices-v1.0.bin"))
L = [("suzuki", "am_liam", 0.95, "Onoda-san... the Emperor and the people of Japan are worried about you."),
     ("onoda", "am_onyx", 0.9, "I am a soldier. I remain true to my duties."),
     ("taniguchi", "bm_george", 0.86, "The Fourteenth Area Army... has ceased all combat activity.")]
for n, v, sp, t in L:
    a, sr = k.create(t, voice=v, speed=sp, lang="en-us" if v[0] == 'a' else "en-gb")
    sf.write(n + ".wav", a, sr); print(n, round(len(a) / sr, 2))
