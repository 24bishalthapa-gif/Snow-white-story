# Sound for the Night sample (numpy/scipy only): wind, city hum that dies with the power, barrel fire, footsteps,
# voices, relay clicks as windows go dark, a lamp flicker buzz, title hits. Writes video/public/night_mix.wav.
import numpy as np, soundfile as sf, subprocess, os
from scipy.signal import butter, sosfilt
SR, FPS, N = 48000, 30, 390
D = os.path.dirname(os.path.abspath(__file__)); T = N / FPS; n = int(T * SR); rng = np.random.default_rng(7)
t = np.arange(n) / SR; out = np.zeros(n)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def at(fr): return int(fr / FPS * SR)
def put(x, fr, g):
    i = at(fr); j = min(n, i + len(x)); out[i:j] += x[:j - i] * g
OUT0 = 300
# wind: brown-ish noise, slow swell
w = lp(np.cumsum(rng.standard_normal(n)) * 0.002, 500); w -= lp(w, 20); out += w / (np.abs(w).max() + 1e-9) * 0.05 * (0.7 + 0.3 * np.sin(t * 0.7))
# city hum, gone when the power fails (with a falling pitch)
cut = at(OUT0 + 30); hum = (np.sin(2 * np.pi * 60 * t) + 0.5 * np.sin(2 * np.pi * 120 * t) + 0.2 * np.sin(2 * np.pi * 180 * t)) * 0.02
fall = np.ones(n); fall[cut:] = np.exp(-(t[cut:] - t[cut]) * 6); out += hum * fall
# fire: soft roar plus crackles
roar = bp(rng.standard_normal(n), 200, 1400) * 0.02 * (1 + 0.3 * np.sin(t * 9) * np.sin(t * 2.3)); out += roar
for _ in range(int(T * 9)):
    i = rng.integers(0, n - 2000); L = rng.integers(80, 600); c = bp(rng.standard_normal(L), 1500, 9000) * np.exp(-np.arange(L) / (L / 4)); out[i:i + L] += c * rng.uniform(0.03, 0.12)
# footsteps on grit while Teo walks (frames 24-110)
ph = np.arange(N) * 0.38; s = np.sin(ph)
for fr in range(25, 110):
    if s[fr - 1] * s[fr] < 0:
        L = 3000; st = bp(rng.standard_normal(L), 300, 5000) * np.exp(-np.arange(L) / 500); put(st, fr, 0.14 * (0.5 + 0.5 * (fr - 24) / 86))
# voices
for name, fr in [('juno1', 126), ('teo1', 244)]:
    v, sr = sf.read(f'{D}/voice/{name}.wav'); put(v, fr, 0.9)
# power failing: a deep thunk, then a relay click per window, a lamp flicker buzz, a final thunk
def thunk(f0=55, L=0.9): x = np.arange(int(L * SR)) / SR; return np.sin(2 * np.pi * f0 * x * (1 - x * 0.3)) * np.exp(-x * 5) + lp(rng.standard_normal(len(x)), 300) * np.exp(-x * 9) * 0.6
put(thunk(), OUT0, 0.4)
for k in range(10):
    L = 900; c = bp(rng.standard_normal(L), 1200, 7000) * np.exp(-np.arange(L) / 120); put(c, OUT0 + k * 4, 0.25)
L = at(12); x = np.arange(L) / SR; buzz = (np.sign(np.sin(2 * np.pi * 120 * x)) * 0.5) * (np.sin(2 * np.pi * 9 * x) > 0) ; put(lp(buzz, 3000) * 0.08, 340, 1)
put(thunk(42, 1.4), 352, 0.5)
# title hits: a soft whoosh for DAY 1, a low boom for IT WASN'T
L = at(0.6); x = np.arange(L) / SR; wh = bp(rng.standard_normal(L), 400, 3000) * np.sin(np.pi * x / x[-1]) ** 2; put(wh, 16, 0.12)
put(thunk(38, 1.8), 336, 0.6)
# a low pad that rises at the end
pad = sum(np.sin(2 * np.pi * f * t) for f in (55, 82.4, 110)) / 3 * np.clip((t - 9.6) / 2.5, 0, 1) * 0.05; out += pad
out[-at(1):] *= np.linspace(1, 0, at(1))
sf.write(f'{D}/video/public/night_mix_raw.wav', out / (np.abs(out).max() + 1e-9) * 0.8, SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{D}/video/public/night_mix_raw.wav', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', f'{D}/video/public/night_mix.wav'], check=True)
os.remove(f'{D}/video/public/night_mix_raw.wav'); print('mix', T, 's')
