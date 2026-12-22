# Sound for the "Day 2" generator scene (numpy/scipy only). Frame cues match src/Gen.tsx (T and BO_STEPS).
# Writes video/public/gen_mix.wav (stereo, -16 LUFS).
import numpy as np, soundfile as sf, subprocess, os, math
from scipy.signal import butter, sosfilt
SR, FPS, N = 48000, 30, 432
D = os.path.dirname(os.path.abspath(__file__)); T = N / FPS; n = int(T * SR); rng = np.random.default_rng(11)
t = np.arange(n) / SR; L = np.zeros(n); R = np.zeros(n)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def at(fr): return int(round(fr / FPS * SR))
def put(x, fr, g, pan=0.0):
    i = at(fr); j = min(n, i + len(x)); a = x[:j - i] * g
    L[i:j] += a * math.cos((pan + 1) * math.pi / 4) * 1.41; R[i:j] += a * math.sin((pan + 1) * math.pi / 4) * 1.41
def env(L_, a, d): x = np.arange(L_) / SR; return np.minimum(1, x / max(a, 1e-4)) * np.exp(-x / d)
def noise(sec): return rng.standard_normal(int(sec * SR))
T_ = dict(walkEnd=52, lift=60, slam=64, whip1=78, crouch=90, nell=92, yank1=124, pimZoom=150, pim=154, wind2=182, yank2=192, catch=196, lamp=207, wide=216, cough=282, dies=304, mags=324, whip2=360, rook=366, end=396)
# Bo's footfalls, as in Gen.tsx
boX = lambda f: 3.2 - 3.1 * (1 - (1 - min(1, max(0, f / 52))) ** 1.7)
ph = lambda f: (3.2 - boX(f)) / 0.48 * math.pi
steps = [f for f in range(1, 53) if math.floor((ph(f) - math.pi / 2) / math.pi) > math.floor((ph(f - 1) - math.pi / 2) / math.pi)]
# --- beds: wind, fire, a distant dog-less quiet city
w = lp(np.cumsum(rng.standard_normal(n)) * 0.002, 500); w -= lp(w, 20); w /= np.abs(w).max() + 1e-9
L += w * 0.04 * (0.7 + 0.3 * np.sin(t * 0.6)); R += np.roll(w, 4000) * 0.04 * (0.7 + 0.3 * np.sin(t * 0.6 + 1))
roar = bp(rng.standard_normal(n), 200, 1400) * 0.016 * (1 + 0.3 * np.sin(t * 9) * np.sin(t * 2.3)); L += roar * 1.2; R += roar * 0.8
for _ in range(int(T * 8)):
    i = rng.integers(0, n - 2000); l = int(rng.integers(80, 600)); c = bp(rng.standard_normal(l), 1500, 9000) * np.exp(-np.arange(l) / (l / 4)); L[i:i + l] += c * rng.uniform(0.02, 0.08)
# --- Bo: heavy steps, then the lift grunt-less creak and the SLAM
def thud(f0=60, sec=0.8, tone=1.0): x = np.arange(int(sec * SR)) / SR; return (np.sin(2 * np.pi * f0 * x * (1 - x * 0.35)) * np.exp(-x * 7) * tone + lp(noise(sec), 400) * np.exp(-x * 14) * 0.7)
for i, s in enumerate(steps): put(thud(70, 0.35, 0.6) + bp(noise(0.35), 300, 3000) * env(int(0.35 * SR), 0.002, 0.04) * 0.4, s, 0.35, 0.6 - i * 0.12)
def clank(sec=0.9):
    x = np.arange(int(sec * SR)) / SR; out = np.zeros_like(x)
    for fr, a, d in [(412, 1, 0.25), (731, 0.7, 0.18), (1093, 0.5, 0.12), (1687, 0.35, 0.09), (2311, 0.25, 0.06)]: out += np.sin(2 * np.pi * fr * x) * a * np.exp(-x / d)
    return out * 0.4 + bp(noise(sec), 2000, 8000) * np.exp(-x * 40) * 0.5
put(thud(48, 1.4, 1.3), T_['slam'], 0.9); put(clank(), T_['slam'], 0.35, -0.1)
put(bp(noise(0.8), 200, 2000) * env(int(0.8 * SR), 0.01, 0.25), T_['slam'] + 1, 0.15)  # dust whoosh
# --- whooshes on whip pans and the snap zoom
def whoosh(sec=0.45, lo=300, hi=3500):
    x = np.linspace(0, 1, int(sec * SR)); y = np.zeros_like(x); src = noise(sec)
    for k in range(6): seg = slice(int(k * len(x) / 6), int((k + 1) * len(x) / 6)); c = lo + (hi - lo) * math.sin(math.pi * (k + 0.5) / 6); y[seg] = bp(src, c * 0.6, min(c * 1.6, 20000))[seg]
    return y * np.sin(np.pi * x) ** 2
put(whoosh(), T_['whip1'] - 4, 0.22, -0.4); put(whoosh(), T_['whip2'] - 4, 0.22, 0.4); put(whoosh(0.25, 800, 6000), T_['pimZoom'] - 2, 0.18)
# --- the pull cord: a zip, the engine tries (sputter), then the big pull and the engine catching
def zip_(sec=0.22): x = np.linspace(0, 1, int(sec * SR)); y = bp(noise(sec), 900, 7000) * (1 - x) ** 0.5; tick = (np.sin(2 * np.pi * (40 + 200 * x) * x * sec) > 0.6); return y * (0.5 + 0.5 * tick)
def pulse(f0=45, sec=0.12, a=1.0): x = np.arange(int(sec * SR)) / SR; return (np.sign(np.sin(2 * np.pi * f0 * x)) * 0.6 + lp(noise(sec), 1200)) * np.exp(-x * 30) * a
put(zip_(), T_['yank1'], 0.35, 0.2)
for k, fr in enumerate([T_['yank1'] + 3, 127, 130, 134, 137, 141, 144]): put(lp(pulse(40, 0.14, 1 - k * 0.11), 1500), fr, 0.5, -0.1)
put(zip_(0.3), T_['yank2'], 0.5, 0.2)
# engine: firing pulses whose rate comes up, holds, coughs, dies
rate = np.zeros(n); amp = np.zeros(n)
for i in range(n):
    f = i / SR * FPS
    if f < T_['catch']: continue
    if f < T_['catch'] + 10: rate[i] = 12 + (f - T_['catch']) * 2.2; amp[i] = 1.0
    elif f < T_['cough']: rate[i] = 32 + 1.5 * math.sin(f * 0.3); amp[i] = 0.8
    elif f < T_['dies']: rate[i] = 30 - (f - T_['cough']) * 0.5; amp[i] = 0.75 * (0 if any(c <= f < c + 4 for c in (286, 294, 300)) else 1)
    elif f < T_['dies'] + 14: rate[i] = max(3, 19 - (f - T_['dies']) * 1.2); amp[i] = 0.7 * (1 - (f - T_['dies']) / 14)
phase = np.cumsum(rate) / SR; fire_ = np.diff(np.floor(phase), prepend=0) > 0
eng = np.zeros(n); idx = np.nonzero(fire_)[0]; kern = pulse(52, 0.06, 1.0)
for i in idx: j = min(n, i + len(kern)); eng[i:j] += kern[:j - i] * amp[i]
eng = lp(eng, 1800) + bp(rng.standard_normal(n), 800, 3000) * amp * 0.08
L += eng * 0.32; R += eng * 0.26
for c in (286, 294, 300): put(lp(pulse(38, 0.18, 1.2), 900), c, 0.5)
put(thud(52, 0.9, 0.8), T_['dies'], 0.4)
# --- the work light: a clunk, a hum while lit, flickers on the coughs
put(clank(0.4) * 0.6, T_['lamp'], 0.4, 0.5); put(thud(90, 0.3, 0.5), T_['lamp'], 0.4, 0.5)
lit = np.array([(1 if (T_['lamp'] <= i / SR * FPS < T_['dies'] and not any(c <= i / SR * FPS < c + 4 for c in (286, 294, 300))) else 0) for i in range(0, n, 480)])
lit = np.repeat(lit, 480)[:n]; hum = (np.sin(2 * np.pi * 120 * t) + 0.4 * np.sin(2 * np.pi * 240 * t)) * lp(lit.astype(float), 60) * 0.012
L += hum * 0.7; R += hum * 1.2
# a warm pluck chord when the light comes on, a low note when it dies
def pluck(freqs, sec=1.6):
    x = np.arange(int(sec * SR)) / SR; return sum(np.sin(2 * np.pi * fq * x) * np.exp(-x * (2.5 + k)) + 0.3 * np.sin(4 * np.pi * fq * x) * np.exp(-x * 6) for k, fq in enumerate(freqs)) / len(freqs)
put(pluck([261.6, 329.6, 392.0, 523.3]), T_['lamp'] + 1, 0.22); put(pluck([392, 523.3, 659.3], 1.2), T_['wide'] + 16, 0.12)
x = np.arange(int(3.5 * SR)) / SR; put((np.sin(2 * np.pi * 55 * x) + 0.5 * np.sin(2 * np.pi * 82.4 * x)) * np.minimum(1, x * 2) * np.exp(-x * 0.6), T_['dies'] + 2, 0.1)
# --- Pim's hops: pops up, taps down
for fr in (T_['slam'] + 1, T_['wide'] + 12, T_['wide'] + 31): x = np.linspace(0, 1, int(0.12 * SR)); put(np.sin(2 * np.pi * (300 + 500 * x) * x * 0.12) * np.exp(-x * 5), fr, 0.1, 0.7)
for fr in (T_['slam'] + 10, T_['wide'] + 24, T_['wide'] + 40): put(bp(noise(0.12), 400, 4000) * env(int(0.12 * SR), 0.001, 0.02), fr, 0.2, 0.7)
put(whoosh(0.3, 600, 3000), 6, 0.1)  # the title
# --- voices
for name, fr, pan in [('nell1', T_['nell'], 0.25), ('pim1', T_['pim'], 0.45), ('mags1', T_['mags'], -0.45), ('rook1', T_['rook'], -0.1)]:
    v, sr = sf.read(f'{D}/voice/{name}.wav'); put(v, fr, 0.95, pan)
fade = np.ones(n); fade[-at(0.6):] = np.linspace(1, 0, at(0.6)); L *= fade; R *= fade
out = np.stack([L, R], 1); out = out / (np.abs(out).max() + 1e-9) * 0.8
sf.write(f'{D}/video/public/gen_mix_raw.wav', out, SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{D}/video/public/gen_mix_raw.wav', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', f'{D}/video/public/gen_mix.wav'], check=True)
os.remove(f'{D}/video/public/gen_mix_raw.wav'); print('mix', T, 's, steps', steps)
