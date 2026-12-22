# Character lines with free Kokoro voices, then a light natural pass (trim, EQ, a short room) and a per-frame
# mouth-open curve for lip sync. Writes voice/<id>.wav and voice/mouth.json.
#   python3 tools_voices.py <dir with kokoro-v1.0.onnx and voices-v1.0.bin>
import json, os, subprocess, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
M = sys.argv[1]; V = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'voice')
k = Kokoro(os.path.join(M, 'kokoro-v1.0.onnx'), os.path.join(M, 'voices-v1.0.bin'))
LINES = [('juno1', 'af_heart', 1.0, 'Day one without power. The whole city just went dark.'),
         ('teo1', 'am_puck', 1.02, "Relax. It'll be back by morning.")]
FX = {'juno1': 'highpass=f=120,equalizer=f=3200:t=q:w=1:g=2,aecho=0.8:0.5:30:0.12', 'teo1': 'highpass=f=90,equalizer=f=250:t=q:w=1:g=1.5,aecho=0.8:0.5:30:0.12'}
mouth = {}
for n, v, sp, t in LINES:
    a, sr = k.create(t, voice=v, speed=sp, lang='en-us'); sf.write(f'{V}/{n}_raw.wav', a, sr)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{V}/{n}_raw.wav', '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,' + FX[n], '-ar', '48000', '-ac', '1', f'{V}/{n}.wav'], check=True)
    x, sr = sf.read(f'{V}/{n}.wav'); hop = sr // 30
    rms = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x), hop)])
    m = np.clip((rms / (rms.max() + 1e-9) - 0.12) * 1.6, 0, 1)
    mouth[n] = [round(float(v), 2) for v in m]; os.remove(f'{V}/{n}_raw.wav')
    print(n, round(len(x) / sr, 2), 's')
json.dump(mouth, open(f'{V}/mouth.json', 'w'))
