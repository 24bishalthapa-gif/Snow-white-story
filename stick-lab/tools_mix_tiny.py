# Sound for "What if you were as small as an ant?" (numpy/scipy only). Cues match src/Tiny.tsx (T).
# Up top the world sounds normal (birds, a plucky tune); once Pim is tiny everything gets deeper and bigger.
import numpy as np, soundfile as sf, subprocess, os, math
from scipy.signal import butter, sosfilt
SR, FPS, N = 48000, 30, 495
D = os.path.dirname(os.path.abspath(__file__)); n = int(N / FPS * SR); t = np.arange(n) / SR; rng = np.random.default_rng(5)
L = np.zeros(n); R = np.zeros(n)
T = dict(n1=6, n2=34, shrink=90, pop=100, macro=124, n3=130, tilt=156, drop=210, n4=222, at1=238, poke=246, pull=260, snap=276, land=289, rumble=300, n5=306, antIn=312, zoom=352, n6=356, stop=382, two=392, tap=396, hi=406, out=436, title=452)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def at(fr): return int(round(fr / FPS * SR))
def put(x, fr, g, pan=0.0):
    i = at(fr); j = min(n, i + len(x)); a = x[:j - i] * g
    L[i:j] += a * math.cos((pan + 1) * math.pi / 4) * 1.41; R[i:j] += a * math.sin((pan + 1) * math.pi / 4) * 1.41
def noise(sec): return rng.standard_normal(int(sec * SR))
def ar(sec, a, d): x = np.arange(int(sec * SR)) / SR; return np.minimum(1, x / max(a, 1e-4)) * np.exp(-x / d)
def sweep(f0, f1, sec, shape='exp'):
    x = np.linspace(0, 1, int(sec * SR)); fr = f0 * (f1 / f0) ** x if shape == 'exp' else f0 + (f1 - f0) * x
    return np.sin(2 * np.pi * np.cumsum(fr) / SR)
def whoosh(sec, lo, hi, up=True):
    x = np.linspace(0, 1, int(sec * SR)); src = noise(sec); y = np.zeros_like(x)
    for k in range(8):
        seg = slice(int(k * len(x) / 8), int((k + 1) * len(x) / 8)); u = (k + 0.5) / 8; c = lo * (hi / lo) ** (u if up else 1 - u)
        y[seg] = bp(src, c * 0.6, min(c * 1.6, 20000))[seg]
    return y * np.sin(np.pi * x) ** 1.5
big = np.clip((t * FPS - T['shrink'] - 4) / 20, 0, 1) * (1 - np.clip((t * FPS - T['out'] - 6) / 14, 0, 1))  # 0 = normal world, 1 = tiny world
# --- ambience: normal (birds, light wind) crossfading into tiny (deep wind, slow low hum)
wind = lp(np.cumsum(rng.standard_normal(n)) * 0.002, 900); wind -= lp(wind, 30); wind /= np.abs(wind).max() + 1e-9
deep = lp(wind, 160); deep /= np.abs(deep).max() + 1e-9
amb = wind * 0.05 * (1 - big) + deep * 0.12 * big + np.sin(2 * np.pi * 48 * t + np.sin(t * 0.7)) * 0.012 * big
L += amb; R += np.roll(amb, 3000)
for _ in range(14):  # birds in the normal world
    fr = rng.uniform(0, 95); sec = rng.uniform(0.08, 0.2); f0 = rng.uniform(2500, 4200)
    x = np.linspace(0, 1, int(sec * SR)); ch = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.35 * np.sin(x * math.pi * rng.uniform(2, 5)))) / SR) * np.sin(np.pi * x) ** 2
    put(ch, fr, 0.05, rng.uniform(-0.8, 0.8)); put(ch, fr + 300 / FPS * 0 + 470 - 95 + rng.uniform(0, 20), 0.035, rng.uniform(-0.8, 0.8)) if fr < 25 else None
for i in range(int(N / FPS * 2)):  # slow giant-world creaks and a passing insect drone
    fr = rng.uniform(T['macro'], T['out'])
    put(lp(noise(0.5), 300) * ar(0.5, 0.05, 0.15), fr, 0.04 * (1 if T['macro'] < fr < T['out'] else 0), rng.uniform(-1, 1))
bee = (np.sign(np.sin(2 * np.pi * 165 * t)) * 0.3 + np.sin(2 * np.pi * 330 * t) * 0.2) * np.exp(-((t * FPS - 175) / 40) ** 2) * 0.03
L += lp(bee, 1200) * np.clip(1 - (t * FPS - 140) / 70, 0, 1); R += lp(bee, 1200) * np.clip((t * FPS - 140) / 70, 0, 1)
# --- a plucky little tune for the opening (stops dead on the shrink)
def pluck(fq, sec=0.5): x = np.arange(int(sec * SR)) / SR; return (np.sin(2 * np.pi * fq * x) + 0.4 * np.sin(4 * np.pi * fq * x) + 0.15 * np.sin(6 * np.pi * fq * x)) * np.exp(-x * 9)
mel = [(0, 523.3), (6, 659.3), (12, 784.0), (18, 659.3), (24, 587.3), (33, 523.3), (39, 659.3), (45, 784.0), (51, 880.0), (57, 784.0), (66, 698.5), (72, 659.3), (78, 587.3), (84, 523.3)]
for fr, fq in mel: put(pluck(fq), 2 + fr, 0.07, 0.2); put(pluck(fq / 2, 0.4), 2 + fr, 0.04, -0.2) if fr % 12 == 0 else None
# --- the shrink: a wind-up, a falling "zwoop" with sparkles, then the long dive whoosh
put(sweep(300, 900, 0.18) * np.linspace(0, 1, int(0.18 * SR)) ** 2, T['shrink'] - 4, 0.12)
zw = sweep(1400, 70, 0.55) * np.exp(-np.linspace(0, 3, int(0.55 * SR))) * (1 + 0.2 * np.sin(np.linspace(0, 60, int(0.55 * SR)))); put(zw, T['shrink'] + 2, 0.3)
for k in range(10): put(np.sin(2 * np.pi * rng.uniform(3000, 7000) * np.arange(int(0.25 * SR)) / SR) * ar(0.25, 0.002, 0.06), T['shrink'] + 2 + k * 0.8, 0.04, rng.uniform(-0.7, 0.7))
put(whoosh(1.0, 2500, 180, False), T['shrink'] + 4, 0.3)
put(lp(noise(0.4), 200) * ar(0.4, 0.002, 0.08) + sweep(90, 40, 0.4) * ar(0.4, 0.002, 0.1), T['pop'] + 24, 0.35)  # landing thump (big, at this scale)
# --- the look up: an airy chord swells
x = np.arange(int(2.0 * SR)) / SR; pad = sum(np.sin(2 * np.pi * fq * x + np.sin(x * 3 + k)) for k, fq in enumerate([261.6, 392.0, 523.3, 659.3])) / 4
put(pad * np.sin(np.pi * x / x[-1]) ** 2, T['tilt'], 0.08)
# --- the drop: a whip, small steps, bloop, wobble, a rubbery stretch, the snap, the thud
put(whoosh(0.4, 400, 4000), T['drop'] - 3, 0.18, -0.5)
for k in range(6): put(bp(noise(0.08), 600, 4000) * ar(0.08, 0.001, 0.012), T['drop'] + 3 + k * 5.6, 0.1, 0.2)
def bloop(f0, f1, sec): return sweep(f0, f1, sec) * ar(sec, 0.004, sec / 3)
put(bloop(300, 900, 0.18), T['poke'], 0.25, 0.3); put(bloop(500, 260, 0.25) * 0.6, T['poke'] + 5, 0.18, 0.3)
st = sweep(120, 420, (T['snap'] - T['pull']) / FPS) * (0.6 + 0.4 * np.sin(np.linspace(0, 70, int((T['snap'] - T['pull']) / FPS * SR)))) * np.linspace(0.3, 1, int((T['snap'] - T['pull']) / FPS * SR)); put(lp(st, 2000), T['pull'], 0.14, 0.3)
put(bloop(700, 180, 0.22), T['snap'], 0.35, 0.2); x = np.arange(int(0.7 * SR)) / SR; put(np.sin(2 * np.pi * (180 + 60 * np.sin(2 * np.pi * 9 * x) * np.exp(-x * 5)) * x) * np.exp(-x * 5), T['snap'] + 1, 0.2, 0.2)
put(whoosh(0.35, 800, 3000), T['snap'] + 1, 0.12, -0.2)
put(lp(noise(0.3), 400) * ar(0.3, 0.001, 0.05) + sweep(110, 50, 0.3) * ar(0.3, 0.001, 0.08), T['land'], 0.3, -0.2)
# --- the ant: rumble, six-legged ticking that grows, a tense drone, the snap-zoom sting, antenna taps
for k in range(36):
    fr = T['rumble'] + k * 2.3
    if fr > T['stop'] + 4: break
    g = 0.06 + 0.22 * min(1, (fr - T['rumble']) / 70)
    put(lp(noise(0.12), 250) * ar(0.12, 0.002, 0.03), fr, g * 0.9, -0.3); put(bp(noise(0.03), 1500, 6000) * ar(0.03, 0.0005, 0.006), fr + 0.7, g * 0.5, -0.3)
x = np.arange(int(4.5 * SR)) / SR; dr = (np.sin(2 * np.pi * 55 * x) + 0.7 * np.sin(2 * np.pi * 58.3 * x) + 0.3 * np.sin(2 * np.pi * 110 * x)) * np.minimum(1, x / 1.5)
put(dr * np.exp(-np.maximum(0, x - 3.8) * 4), T['rumble'], 0.06)
put(whoosh(0.3, 600, 6000), T['zoom'] - 3, 0.2, -0.3)
x = np.arange(int(1.2 * SR)) / SR; sting = sum(np.sign(np.sin(2 * np.pi * fq * x)) * 0.25 for fq in (73.4, 87.3, 103.8)) * np.exp(-x * 2.2); put(lp(sting, 900), T['zoom'] + 2, 0.22)
for k in range(2): put(bp(noise(0.05), 1200, 5000) * ar(0.05, 0.0008, 0.01), T['tap'] + 3 + k * 5, 0.25, -0.1)
# --- out: the rocket up and the title hits
put(whoosh(0.8, 150, 4000, True), T['out'], 0.35)
boom = sweep(70, 32, 1.8) * np.exp(-np.linspace(0, 6, int(1.8 * SR))) + lp(noise(1.8), 300) * np.exp(-np.linspace(0, 12, int(1.8 * SR))) * 0.6
put(boom, T['title'], 0.55); put(bp(noise(1.2), 3000, 12000) * np.exp(-np.linspace(0, 6, int(1.2 * SR))), T['title'], 0.08)
put(sweep(60, 40, 1.0) * np.exp(-np.linspace(0, 5, int(1.0 * SR))), T['title'] + 7, 0.35)
for fr, fq in [(T['title'] + 8, 523.3), (T['title'] + 12, 659.3), (T['title'] + 16, 784.0), (T['title'] + 20, 1046.5)]: put(pluck(fq, 0.7), fr, 0.07)
# --- voices: the narrator a touch warmer, Pim's line close
def warm(v): return v + lp(v, 250) * 0.25
# the voices go on their own track; everything else ducks under them (about -10 dB while anyone speaks), so
# no effect can cover a word
FX_L, FX_R = L.copy(), R.copy(); L[:] = 0; R[:] = 0
for name, fr, g, pan in [('n1', T['n1'], 1, 0), ('n2', T['n2'], 1, 0), ('n3', T['n3'], 1, 0), ('n4', T['n4'], 1, 0), ('n5', T['n5'], 1, 0), ('n6', T['n6'], 1, 0), ('pim2', T['hi'], 0.9, 0.15)]:
    v, sr = sf.read(f'{D}/voice/{name}.wav'); put(warm(v) if name[0] == 'n' else v, fr, g, pan)
VL, VR = L.copy(), R.copy()
env = lp(np.abs(VL) + np.abs(VR), 6, 1); env = np.convolve(env, np.ones(int(0.25 * SR)) / int(0.25 * SR), 'same'); env = np.clip(env / (env.max() + 1e-9) * 6, 0, 1)
duck = 1 - 0.68 * env
# voices: gentle compression for a steady, present level, then add the ducked effects bed
L = FX_L * duck * 0.55 + VL * 1.6; R = FX_R * duck * 0.55 + VR * 1.6
fade = np.ones(n); fade[-at(0.5):] = np.linspace(1, 0, at(0.5)); L *= fade; R *= fade
out = np.stack([L, R], 1); out = out / (np.abs(out).max() + 1e-9) * 0.8
sf.write(f'{D}/video/public/tiny_mix_raw.wav', out, SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{D}/video/public/tiny_mix_raw.wav', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', '48000', f'{D}/video/public/tiny_mix.wav'], check=True)
os.remove(f'{D}/video/public/tiny_mix_raw.wav'); print('mix ok', N / FPS, 's')
