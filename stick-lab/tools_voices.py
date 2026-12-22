# Character lines with free Kokoro voices, then a light natural pass (trim, EQ, a short room) and a per-frame
# mouth-open curve for lip sync. Writes voice/<id>.wav and voice/mouth.json.
#   python3 tools_voices.py <dir with kokoro-v1.0.onnx and voices-v1.0.bin> [scene]   (scene: night | gen)
# Each line: id, Kokoro voice, speed, pitch factor (1 = as is; >1 higher, for the kid), text.
import json, os, subprocess, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
M = sys.argv[1]; V = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'voice')
k = Kokoro(os.path.join(M, 'kokoro-v1.0.onnx'), os.path.join(M, 'voices-v1.0.bin'))
SCENES = {
  'night': [('juno1', 'af_heart', 1.0, 1, 'Day one without power. The whole city just went dark.'),
            ('teo1', 'am_puck', 1.02, 1, "Relax. It'll be back by morning.")],
  'gen': [('nell1', 'af_kore', 1.0, 1, 'Give it a second.'),
          ('pim1', 'af_sky', 1.08, 1.22, 'Is it working?'),
          ('mags1', 'bf_isabella', 0.88, 0.9, "It's out of fuel."),
          ('rook1', 'bm_george', 0.92, 0.97, 'Told you.')],
}
SCENES['ant'] = [('n1', 'af_heart', 1.0, 1, 'This is Pim.'),
          ('n2', 'af_heart', 1.06, 1, "In three seconds, he'll be the size of an ant."),
          ('n3', 'af_heart', 0.98, 1, 'Suddenly, every blade of grass is taller than a building.'),
          ('n4', 'af_heart', 1.0, 1, 'A single drop of dew could swallow him whole.'),
          ('n5', 'af_heart', 0.96, 1, 'And the locals?'),
          ('n6', 'af_heart', 1.02, 1, 'Four times his size.'),
          ('pim2', 'af_sky', 0.92, 1.24, 'Uh... hi?')]
SCENE = sys.argv[2] if len(sys.argv) > 2 else 'night'
LINES = SCENES[SCENE]
ROOM = 'aecho=0.8:0.5:30:0.12'
mouth = {}
for n, v, sp, pitch, t in LINES:
    a, sr = k.create(t, voice=v, speed=sp, lang='en-us'); sf.write(f'{V}/{n}_raw.wav', a, sr)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{V}/{n}_raw.wav', '-af', (f'asetrate={int(24000 * pitch)},aresample=24000,atempo={1 / pitch:.4f},' if pitch != 1 else '') + 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,highpass=f=100,equalizer=f=3000:t=q:w=1:g=1.5,' + ROOM, '-ar', '48000', '-ac', '1', f'{V}/{n}.wav'], check=True)
    x, sr = sf.read(f'{V}/{n}.wav'); hop = sr // 30
    rms = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x), hop)])
    m = np.clip((rms / (rms.max() + 1e-9) - 0.12) * 1.6, 0, 1)
    mouth[n] = [round(float(v), 2) for v in m]; os.remove(f'{V}/{n}_raw.wav')
    print(n, round(len(x) / sr, 2), 's')
json.dump(mouth, open(f'{V}/mouth_{SCENE}.json' if SCENE != 'night' else f'{V}/mouth.json', 'w'))
