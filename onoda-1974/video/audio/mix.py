# Sound for the Onoda Short: the owner's narration + character lines (voice/voice_track.wav), jungle and night
# beds, a low drone, cut whooshes, punch-in thumps, gunshots, stamps, paper foley, plane, fire, shutter.
# Scene and hit frames come from audio/cues.json (exported from src/Onoda.tsx); word cues from src/timeline.json.
#   python3 audio/mix.py   -> out/onoda_mix.wav
import json
import os
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
from dsp import SR, ns, tt, rng, lp, hp, bp, colored, smooth_noise, curve, fades, modal, place, widen, make_ir, convolve_st, write_wav
from paper_sfx import page_flip, card_drop, card_slide, stamp, gold_glint, file_close, lamp_hum, norm

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')
FPS = 30
CUES = json.load(open(os.path.join(HERE, 'cues.json')))
TL = json.load(open(os.path.join(ROOT, 'src', 'timeline.json')))
TOTAL = CUES['frames']
SC = CUES['scenes']
r = rng(1974)


def F(f): return f / FPS


def nrm(w): return ''.join(c for c in w.lower() if c.isalnum())


def cue(w, after=0.0):
    for x in TL['words']:
        if x['s'] >= after - 0.05 and nrm(x['w']) == nrm(w):
            return round(x['s'] * FPS)
    return round(after * FPS)


n = ns(TOTAL / FPS)
buf = np.zeros((2, n))

# ---- voice ----
sr, v = wavfile.read(os.path.join(ROOT, '..', 'voice', 'voice_track.wav'))
v = v.astype(np.float64)
if v.dtype.kind == 'i' or np.max(np.abs(v)) > 2:
    v /= 32768.0
if v.ndim == 2:
    v = v.mean(axis=1)
if sr != SR:
    v = resample_poly(v, SR, sr)
voice = np.zeros((2, n))
place(voice, v, 0.0, 1.0)

# ---- sound makers ----
def whoosh(dur=0.4, lo=250, hi=4500, peak_at=0.6):
    m = ns(dur)
    env = curve(m, [(0, 0), (dur * peak_at, 1.0), (dur, 0)]) ** 1.5
    return widen(fades(norm(bp(colored(m, r, slope=-0.6), lo, hi) * env, 0.8)), r, 9, 0.8)


def thump():
    return fades(norm(modal(0.45, [(52, 1.0, 0.16), (88, 0.5, 0.09), (150, 0.25, 0.05)], r), 0.9))


def tick():
    return fades(norm(modal(0.05, [(2300, 1.0, 0.008), (3700, 0.5, 0.005), (850, 0.5, 0.01)], r), 0.5))


JUNGLE_IR = make_ir(1.6, 11, hf=0.5)


def gunshot(dist=1.0):
    """a rifle shot heard across a valley: crack, body, long echo tail"""
    m = ns(0.35)
    crack = hp(colored(m, r), 1500) * np.exp(-tt(0.35) / 0.006)
    body = lp(colored(m, r, slope=-0.5), 1200) * np.exp(-tt(0.35) / 0.05)
    boom = modal(0.35, [(70, 1.0, 0.09), (120, 0.6, 0.06)], r)
    x = crack * (0.9 / dist) + body + boom * 0.7
    x = lp(x, 6000 / dist)
    wet = convolve_st(np.stack([x, x]), JUNGLE_IR)
    out = np.stack([x, x]) * 0.8 + wet * 0.6
    return out / (np.max(np.abs(out)) + 1e-9) * 0.95


def shutter():
    a = modal(0.04, [(3100, 1.0, 0.005), (5200, 0.5, 0.003)], r)
    b = modal(0.06, [(1800, 1.0, 0.008), (2900, 0.4, 0.005)], r)
    x = np.zeros(ns(0.16)); x[:len(a)] += a; x[ns(0.07):ns(0.07) + len(b)] += b * 0.8
    return fades(norm(x, 0.7))


def insects(dur, seed_f, rate=19.0, f0=4700):
    m = ns(dur); t = np.arange(m) / SR
    puls = (0.5 + 0.5 * np.sin(2 * np.pi * rate * t)) ** 6
    swell = smooth_noise(m, r, 0.3) * 0.5 + 0.6
    x = np.sin(2 * np.pi * (f0 + 60 * np.sin(2 * np.pi * 0.2 * t + seed_f)) * t) * puls * swell
    return x


def bird(dur=0.5):
    m = ns(dur); t = np.arange(m) / SR
    f = 2600 + 1200 * np.sin(2 * np.pi * 7 * t) * np.exp(-t / 0.2) + 500 * t / dur
    ph = 2 * np.pi * np.cumsum(f) / SR
    return fades(np.sin(ph) * curve(m, [(0, 0), (0.02, 1), (dur * 0.6, 0.6), (dur, 0)]) * 0.6)


def crackle(dur):
    m = ns(dur)
    x = lp(colored(m, r, slope=-1.0), 600) * 0.5
    pops = np.zeros(m)
    for _ in range(int(dur * 14)):
        i = int(r.uniform(0, m - ns(0.02)))
        p = bp(colored(ns(0.02), r), 1500, 7000) * np.exp(-tt(0.02) / 0.003) * r.uniform(0.2, 1)
        pops[i:i + len(p)] += p
    return x + pops


def plane(dur):
    m = ns(dur); t = np.arange(m) / SR
    eng = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(92, 1.0), (184, 0.5), (276, 0.3)])
    eng = eng * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t)) + bp(colored(m, r), 200, 1500) * 0.5
    return eng * curve(m, [(0, 0), (dur * 0.45, 1), (dur, 0)])


def surf(dur):
    m = ns(dur); t = np.arange(m) / SR
    return lp(colored(m, r, slope=-0.8), 900) * (0.4 + 0.6 * np.sin(2 * np.pi * t / 4.5) ** 2)


# ---- beds per scene ----
DAY = {1, 8, 9, 10, 15, 19, 21, 27}
NIGHT = {16, 17, 22, 23, 24}
DESK = {2, 3, 4, 5, 6, 11, 13, 14, 18, 20, 25, 26, 28, 30, 31}
XF = 0.25
for i, s in enumerate(SC, 1):
    a, b = F(s['a']), F(s['b'])
    d = b - a + XF
    env = curve(ns(d), [(0, 0), (XF, 1), (d - XF, 1), (d, 0)])
    if i in DAY or i == 7 or i == 12 or i == 29:
        bed = insects(d, i, 17 + i % 5, 4300 + 90 * (i % 7)) * 0.010 + lp(colored(ns(d), r, slope=-1.0), 700) * 0.010
        place(buf, widen(bed * env, r, 15, 0.8), a)
        for k in range(int(d / 2.3)):
            place(buf, widen(bird(r.uniform(0.3, 0.6)), r, 5, 0.4), a + 0.4 + k * 2.3 + r.uniform(0, 1), 0.012)
    if i in NIGHT:
        bed = insects(d, i, 32, 4900) * 0.012 + insects(d, i + 1, 27, 3800) * 0.006 + lp(colored(ns(d), r, slope=-1.0), 500) * 0.010
        place(buf, widen(bed * env, r, 15, 0.8), a)
    if i in DESK:
        place(buf, widen(lamp_hum(d, r) * env * 0.02, r), a)
    if i == 7:
        place(buf, widen(surf(d) * env * 0.05, r, 13, 0.7), a)
    if i == 16 or i in (22, 23, 24):
        place(buf, widen(crackle(d) * env * (0.05 if i == 16 else 0.035), r, 7, 0.5), a)

# drone that runs under it all, darker in the night scenes, opening up at the surrender
t = np.arange(n) / SR
drone = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(49, 1.0, 0), (73.4, 0.5, 1), (98, 0.3, 2), (146.8, 0.1, 3)])
end = TOTAL / FPS
dc = curve(n, [(0, 0), (1.2, 0.6), (F(SC[25]['a']), 0.6), (F(SC[26]['b']), 0.9), (F(SC[27]['b']), 1.0), (end - 1.5, 0.8), (end, 0)])
place(buf, widen(lp(drone, 380) * dc * 0.035, r, 13, 0.6), 0)

# ---- cuts and punch-ins ----
for s in SC[1:]:
    place(buf, whoosh(0.35), F(s['a']) - 0.22, 0.07)
for s in SC:
    for h in s['shots']:
        if h['a'] != s['a']:
            place(buf, whoosh(0.25, 600, 6000), F(h['a']) - 0.15, 0.05)
        for f in h['hits']:
            place(buf, thump(), F(f), 0.13)

# ---- events ----
# year counter clicking 1945 -> 1974
s0, s1 = SC[1]['a'] + 8, cue('earlier', 5.3)
for f in range(s0, s1, 2):
    place(buf, tick(), F(f), 0.06)
# rifle and rounds
place(buf, card_slide(r, 0.5), F(SC[2]['a']) + 0.1, 0.08)
# name tags drop on their threads
for w, after in [('hiroo', 12.5), ('norio', 87), ('major', 118.5), ('marcos', 137.5)]:
    place(buf, card_drop(r), F(cue(w, after) + 10), 0.18)
# map route and Lubang mark
place(buf, card_slide(r, 0.6), F(SC[4]['a'] + 30), 0.05)
# gold orders
for f in (cue('surrender', 24.5), cue('life', 24.5)):
    place(buf, gold_glint(r), F(f), 0.07)
# the note
place(buf, page_flip(r, 0.4), F(SC[8]['shots'][1]['a']), 0.12)
# shots fired
place(buf, gunshot(1.4), F(cue('shot', 43.9)), 0.28)
place(buf, gunshot(1.2), F(cue('shot', 69.9)), 0.3)
cg = cue('gunfight', 72.8)
place(buf, gunshot(1.0), F(cg), 0.32)
place(buf, gunshot(1.3), F(cg + 7), 0.24)
place(buf, gunshot(1.6), F(cg + 16), 0.16)
# stamps
for w, after in [('propaganda', 48.5), ('fake', 55), ('dead', 84)]:
    place(buf, stamp(r), F(cue(w, after)), 0.22)
place(buf, file_close(r), F(SC[17]['a']) + 0.1, 0.08)
# planes
place(buf, widen(plane(F(SC[11]['b'] - SC[11]['a'])), r, 9, 0.5), F(SC[11]['a']), 0.05)
pl = SC[26]['shots'][1]['a'] - SC[26]['a']
place(buf, widen(plane(F(pl) + 0.6), r, 9, 0.5), F(SC[26]['a']), 0.05)
# leaflets falling, letters flipping
for k in range(6):
    place(buf, page_flip(r, 0.3), F(SC[11]['a'] + 40) + k * 0.45, 0.05)
place(buf, page_flip(r, 0.45), F(SC[12]['a']) + 0.1, 0.1)
for f in (cue('letters', 59), cue('photographs', 59)):
    place(buf, card_drop(r), F(f), 0.14)
place(buf, page_flip(r, 0.4), F(SC[13]['shots'][1]['a']), 0.13)
# list, panda, snowman
for f in (cue('lieutenant', 94), cue('panda', 94), cue('abominable', 94)):
    place(buf, card_drop(r), F(f), 0.12)
# days and nights spin
for k in range(8):
    place(buf, whoosh(0.18, 900, 7000), F(SC[20]['a']) + 0.12 + k * 0.22, 0.025)
# camera shutter
cp = cue('photos', 115.5)
place(buf, shutter(), F(cp), 0.2)
place(buf, shutter(), F(cp) + 0.35, 0.14)
# the cease order glints
tc = TL['chars']; ce = [c for c in tc if c['who'] == 'taniguchi'][0]['e']
place(buf, gold_glint(r), ce - 10 / FPS, 0.08)
place(buf, card_slide(r, 0.5), F(SC[28]['a']) + 0.4, 0.07)  # sword handed over
for f in (cue('leaflets', 145), cue('letters', 145), cue('family', 145)):
    place(buf, card_drop(r), F(f), 0.1)
place(buf, gold_glint(r), F(cue('could', 151) + 6), 0.1)

mix = voice * 1.0 + buf
mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.89
os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)
write_wav(os.path.join(ROOT, 'out', 'onoda_mix.wav'), mix)
print('mix', round(n / SR, 2), 's')
