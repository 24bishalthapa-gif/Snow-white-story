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
DAY = {1, 2, 3, 4, 6, 8, 9, 10, 11, 12, 13, 14, 15, 19, 20, 21, 27, 28, 30, 31}
NIGHT = {16, 17, 22, 23, 24}
DESK = {18, 26, 29}
MAPS = {5, 25}
XF = 0.25
cw27 = cue('walked', 128.8)
for i, s in enumerate(SC, 1):
    a, b = F(s['a']), F(s['b'])
    if i == 27:
        place(buf, widen(lp(colored(ns(F(cw27) - a), r, slope=-1.2), 300) * 0.006, r), a)  # the map part
        a = F(cw27)
    d = b - a + XF
    env = curve(ns(d), [(0, 0), (XF, 1), (d - XF, 1), (d, 0)])
    if i in DAY or i == 7:
        bed = insects(d, i, 17 + i % 5, 4300 + 90 * (i % 7)) * 0.010 + lp(colored(ns(d), r, slope=-1.0), 700) * 0.010
        place(buf, widen(bed * env, r, 15, 0.8), a)
        for kk in range(int(d / 2.3)):
            place(buf, widen(bird(r.uniform(0.3, 0.6)), r, 5, 0.4), a + 0.4 + kk * 2.3 + r.uniform(0, 1), 0.012)
    if i in NIGHT:
        bed = insects(d, i, 32, 4900) * 0.012 + insects(d, i + 1, 27, 3800) * 0.006 + lp(colored(ns(d), r, slope=-1.0), 500) * 0.010
        place(buf, widen(bed * env, r, 15, 0.8), a)
    if i in DESK:
        place(buf, widen(lamp_hum(d, r) * env * 0.02, r), a)
    if i in MAPS:
        place(buf, widen(lp(colored(ns(d), r, slope=-1.2), 300) * env * 0.006, r), a)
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
def pop():
    """a bubble popping open: a soft round blip with a papery edge"""
    m = ns(0.12); t = np.arange(m) / SR
    blip = np.sin(2 * np.pi * (380 + 900 * t / 0.12) * t) * np.exp(-t / 0.03)
    return fades(norm(blip * 0.8 + bp(colored(m, r), 2000, 7000) * np.exp(-t / 0.01) * 0.3, 0.8))


def scribble(dur):
    """a felt pen circling a line"""
    m = ns(dur); t = np.arange(m) / SR
    am = 0.55 + 0.45 * np.sin(2 * np.pi * 7 * t) ** 2
    return fades(norm(bp(colored(m, r, slope=-0.3), 1500, 6500) * am * curve(m, [(0, 0), (0.05, 1), (dur - 0.05, 1), (dur, 0)]), 0.7))


def bolt():
    """a rifle bolt worked: two short metal clacks"""
    a_ = modal(0.08, [(1900, 1.0, 0.01), (3200, 0.6, 0.006), (700, 0.5, 0.02)], r)
    x = np.zeros(ns(0.3)); x[:len(a_)] += a_; x[ns(0.17):ns(0.17) + len(a_)] += a_ * 0.8
    return fades(norm(x, 0.7))


def map_flight(dur):
    """the plane on the map: a small distant engine, a little brighter than the jungle plane"""
    return plane(dur) * 0.8


# 2. the counter runs back, 1974 -> 1945
s0, s1 = cue('ended', 6), cue('earlier', 7.5)
for f in range(s0, s1, 2):
    place(buf, tick(), F(f), 0.06)
# 3. the rifle still works
place(buf, bolt(), F(cue('worked', 9.5)), 0.12)
# name tags drop on their threads
for w, after in [('hiroo', 12.5), ('norio', 87), ('major', 118.5), ('marcos', 137.5)]:
    place(buf, card_drop(r), F(cue(w, after) + 10), 0.18)
# 5. the flight from Tokyo to Lubang, the landing ring, the snap into the island
cs5, cl5, cm5 = cue('sent', 17.5), cue('lubang', 21), cue('small', 22)
place(buf, widen(map_flight(F(cl5 - cs5) + 0.4), r, 9, 0.5), F(cs5), 0.05)
place(buf, pop(), F(cl5), 0.14)
place(buf, whoosh(0.3, 500, 6000), F(cm5) - 0.25, 0.08)
# 6. the officer's bubble opens and his words type out
ORD = [cue('never', 25.5), cue('surrender', 25.9), cue('never', 27), cue('take', 27.4), cue('his', 27.7), cue('own', 28), cue('life', 28.1)]
place(buf, pop(), F(ORD[0] - 6), 0.16)
for f in ORD:
    place(buf, tick(), F(f), 0.05)
# 9. the note
place(buf, page_flip(r, 0.4), F(SC[8]['shots'][1]['a']), 0.12)
# shots fired
place(buf, gunshot(1.4), F(cue('shot', 43.9)), 0.28)
place(buf, gunshot(1.2), F(cue('shot', 69.9)), 0.3)
cg = cue('gunfight', 72.8)
place(buf, gunshot(1.0), F(cg), 0.32)
place(buf, gunshot(1.3), F(cg + 7), 0.24)
place(buf, gunshot(1.6), F(cg + 16), 0.16)
# scene 17: ten shots while thirty paper figures fall (a soft paper tick for each)
a17 = SC[16]['shots'][0]['a'] + 14
for i in range(10):
    place(buf, gunshot(1.1 + 0.05 * i), F(a17 + i * 10), 0.2 - 0.008 * i)
for i in range(0, 30, 2):
    place(buf, card_drop(r), F(a17 + 2 + i * 3.3 + 5), 0.05)
# thought bubbles open, verdict stamps land
place(buf, pop(), F(SC[10]['a'] + 3), 0.14)
place(buf, pop(), F(cue('studied', 55.8) + 2), 0.14)
place(buf, pop(), F(cue('a', 65.1) + 2), 0.14)
for w, after in [('propaganda', 49.3), ('fake', 57.8), ('trick', 65.5), ('dead', 86.2)]:
    place(buf, stamp(r), F(cue(w, after)), 0.22)
place(buf, scribble(F(cue('decided', 57) - cue('them', 56.5))), F(cue('them', 56.5)), 0.07)
# 12 and 14. planes over the jungle, paper fluttering down
place(buf, widen(plane(F(SC[11]['b'] - SC[11]['a'])), r, 9, 0.5), F(SC[11]['a']), 0.05)
place(buf, widen(plane(F(70)), r, 9, 0.5), F(SC[13]['a']), 0.05)
for kk in range(6):
    place(buf, page_flip(r, 0.3), F(SC[11]['a'] + 40) + kk * 0.45, 0.05)
for kk in range(7):
    place(buf, page_flip(r, 0.3), F(cue('letters', 60)) + kk * 0.5, 0.05)
# 18. the clerk raises the stamp
place(buf, whoosh(0.2, 800, 5000), F(cue('dead', 86.2) - 4) - 0.1, 0.04)
# 20. the search bubble and its three pop-ups
# 20. three paper stand-ups flip up out of the ground, one per name
for w, t in [('lieutenant', 95.5), ('panda', 96.8), ('abominable', 98)]:
    place(buf, whoosh(0.22, 700, 6000), F(cue(w, t)) - 0.12, 0.05)
    place(buf, card_drop(r), F(cue(w, t)) + 0.12, 0.2)
place(buf, gold_glint(r), F(cue('order', 99.8)), 0.05)
# days and nights spin
for kk in range(8):
    place(buf, whoosh(0.18, 900, 7000), F(SC[20]['a']) + 0.12 + kk * 0.22, 0.025)
# 25. Suzuki flies home; the photo pops up at Tokyo
cf25, ca25 = cue('flew', 116), cue('proof', 117.5)
place(buf, widen(map_flight(F(ca25 - cf25) + 0.5), r, 9, 0.5), F(cf25) - 0.25, 0.05)
place(buf, shutter(), F(ca25 + 2), 0.18)
# 27. Taniguchi's flight
cm27, cl27 = cue('march', 125.2), cue('lubang', 128)
place(buf, widen(map_flight(F(cl27 - cm27) + 0.4), r, 9, 0.5), F(cm27), 0.05)
place(buf, pop(), F(cl27), 0.1)
# 28. his bubble
tw0 = [w for w in TL['words'] if w.get('who') == 'taniguchi'][0]['s']
place(buf, pop(), tw0 - 4 / FPS, 0.14)
place(buf, gold_glint(r), [c for c in TL['chars'] if c['who'] == 'taniguchi'][0]['e'] - 0.1, 0.06)
# 29. sword handed over
place(buf, card_slide(r, 0.5), F(cue('sword', 137.5)), 0.07)
# 30. the counter runs forward; three things thrown at him bounce off and fall
for f in range(SC[29]['a'] + 4, cue('years', 144) + 4, 2):
    place(buf, tick(), F(f), 0.05)
for w, t in [('leaflets', 145), ('letters', 146), ('family', 147.5)]:
    c = cue(w, t)
    place(buf, whoosh(0.3, 400, 5000), F(c - 8), 0.07)
    place(buf, card_drop(r), F(c), 0.18)
    place(buf, card_drop(r), F(c) + 0.9, 0.08)
# 31. the order appears, he salutes
place(buf, pop(), F(cue('reading', 152)), 0.14)
place(buf, gold_glint(r), F(cue('could', 153.3)), 0.1)

mix = voice * 1.0 + buf
mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.89
os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)
write_wav(os.path.join(ROOT, 'out', 'onoda_mix.wav'), mix)
print('mix', round(n / SR, 2), 's')
