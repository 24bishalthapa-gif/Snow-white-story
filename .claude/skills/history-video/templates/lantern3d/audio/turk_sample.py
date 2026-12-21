# Sound for the 18 s style sample (The Turk, 1770): two Kokoro voices (narrator + Gutan), whooshes on the whips,
# paper flaps for Gutan's pop-up, door clacks, clockwork ticks, a low bed. Writes the mix and a timing JSON
# (word times for captions, Gutan's mouth per frame) that the composition reads.
#   python3 audio/turk_sample.py <dir with n1t.wav n2t.wav g1t.wav>
import json
import os
import sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
from dsp import SR, ns, tt, rng, lp, hp, bp, colored, curve, fades, modal, place, widen, write_wav
from paper_sfx import page_flip, card_drop, stamp, norm

HERE = os.path.dirname(os.path.abspath(__file__))
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'sample_voice')
FPS = 30
TOTAL = 534
# where each line starts (s), and its phrases (start, end inside the line, text) from silencedetect
LINES = {
    'n1': (0.30, [(0.0, 2.37, 'Vienna, 1770.'), (2.90, 5.74, "A wooden Turk plays chess against the empress's court.")]),
    'n2': (6.35, [(0.0, 3.18, 'Its maker, Wolfgang von Kempelen, opens the doors.'), (3.60, 5.25, 'Nothing inside but clockwork.')]),
    'g1': (11.95, [(0.0, 0.61, 'Not quite.'), (0.95, 2.36, 'A strong player hid in there,'), (2.65, 5.0, 'and slid his seat along as each door opened.')]),
}
SPOKEN = {'1770.': 'seventeenseventy'}  # weight words by how long they take to say


def load(name):
    sr, x = wavfile.read(os.path.join(src, name + 't.wav'))
    x = x.astype(np.float64)
    if x.dtype.kind == 'i' or np.max(np.abs(x)) > 2:
        x /= 32768.0
    return resample_poly(x, SR, sr)


buf = np.zeros((2, ns(TOTAL / FPS)))
voice = np.zeros((2, buf.shape[1]))
words = []
for name, (t0, phrases) in LINES.items():
    x = load(name)
    place(voice, x, t0, 1.0)
    for a, b, text in phrases:
        ws = text.split()
        wt = [len(SPOKEN.get(w, w)) + 2 for w in ws]
        acc = 0
        for w, k in zip(ws, wt):
            s = t0 + a + (b - a) * acc / sum(wt); acc += k
            e = t0 + a + (b - a) * acc / sum(wt)
            words.append({'w': w, 's': round(s, 3), 'e': round(e, 3)})

# Gutan's mouth: loudness of his line per frame -> 0 closed, 1 talk, 2 open 'o'
g = load('g1'); g0 = LINES['g1'][0]
mouth = [0] * TOTAL
for f in range(TOTAL):
    i = ns(f / FPS - g0)
    if 0 <= i < len(g):
        rms = np.sqrt(np.mean(g[i:i + ns(1 / FPS)] ** 2) + 1e-12)
        mouth[f] = 0 if rms < 0.03 else (2 if rms > 0.12 else 1)

r = rng(7)
def F(f): return f / FPS


def whoosh(dur=0.45, lo=300, hi=5000, peak_at=0.6):
    n = ns(dur)
    env = curve(n, [(0, 0), (dur * peak_at, 1.0), (dur, 0)])
    x = bp(colored(n, r, slope=-0.6), lo, hi) * env
    return widen(fades(norm(x, 0.8)), r, 9, 0.8)


def thump():
    return fades(norm(modal(0.5, [(55, 1.0, 0.18), (90, 0.6, 0.1), (160, 0.3, 0.05)], r), 0.9))


def tick():
    return fades(norm(modal(0.05, [(2400, 1.0, 0.008), (3900, 0.5, 0.005), (900, 0.4, 0.01)], r), 0.5))


def clack():
    return fades(norm(modal(0.25, [(180, 1.0, 0.05), (420, 0.6, 0.03), (1300, 0.3, 0.01)], r), 0.8))


# the bed: a low warm drone that swells into the reveal
n = buf.shape[1]; t = np.arange(n) / SR
drone = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(55, 1.0, 0), (82.4, 0.5, 1), (110, 0.35, 2), (164.8, 0.12, 3)])
drone *= curve(n, [(0, 0), (1.0, 0.6), (F(352), 0.7), (F(360), 0.35), (F(390), 0.9), (TOTAL / FPS - 0.6, 0.9), (TOTAL / FPS, 0)])
place(buf, widen(lp(drone, 400) * 0.05, r, 13, 0.6), 0)
room = lp(colored(n, r, slope=-1.0), 900) * 0.006
place(buf, widen(room, r), 0)

# whips and punches
for f, d, g_ in [(78, 0.5, 0.42), (146, 0.3, 0.3), (186, 0.35, 0.3), (296, 0.3, 0.32), (383, 0.4, 0.3)]:
    place(buf, whoosh(d), F(f) - d * 0.6, g_)
for f, g_ in [(150, 0.35), (302, 0.3)]:
    place(buf, thump(), F(f), g_)
# name tags and sign land
place(buf, card_drop(r), F(14), 0.25)
place(buf, card_drop(r), F(205), 0.25)
# the Turk moves a piece
place(buf, tick(), F(134), 0.35); place(buf, card_drop(r), F(136), 0.15)
# doors
for f in (255, 268, 272):
    place(buf, clack(), F(f), 0.22)
# clockwork under "nothing inside but clockwork"
for k in range(28):
    place(buf, tick(), F(300) + k * 0.115, 0.12 + 0.05 * (k % 2))
# Gutan pops up and folds away: paper flaps
place(buf, page_flip(r, 0.35), F(350), 0.5)
place(buf, page_flip(r, 0.3), F(503), 0.4)
# the cutaway reveal: a stamp-like hit
place(buf, stamp(r) * 0.6, F(388), 0.35)
# seat sliding on its rail
sl = bp(colored(ns(1.8), r, slope=-0.4), 300, 2500) * curve(ns(1.8), [(0, 0), (0.2, 0.6), (1.6, 0.6), (1.8, 0)])
place(buf, sl, F(445), 0.08)

mix = voice * 0.9 + buf
mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.89
os.makedirs(os.path.join(HERE, '..', 'out'), exist_ok=True)
write_wav(os.path.join(HERE, '..', 'out', 'turk_sample_mix.wav'), mix)
with open(os.path.join(HERE, '..', 'src', 'samples', 'turk_timing.json'), 'w') as fh:
    json.dump({'words': words, 'mouth': mouth}, fh)
print('words', len(words), 'mouth frames talking', sum(1 for m in mouth if m))
