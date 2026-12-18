# Soundtrack for "The Turk" (1770): the owner's voice (gain only, never time-stretched) + an original synthesized
# score (a harpsichord-like minuet, music box, a low drone, a soft clockwork tick) + synthesized SFX on the picture's events.
# Two separate voiceovers: SHORT=1 mixes the Short (voice/short), otherwise the long form (voice/long).
# Uses dsp / sfx_gen / instruments (numpy + scipy). Music is ducked under the voice. Output: out/mix_long.wav or out/mix_short.wav.
import json, os, subprocess, math
import numpy as np
from scipy import ndimage, signal
from dsp import SR, ns, dbg, rng, st, place, pan, write_wav, read_wav, integrated, true_peak, lp, hp, bp, fades, make_ir, convolve_st, colored, smooth_noise
import sfx_gen as S
import instruments as I

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SHORT = os.environ.get("SHORT") == "1"
KIND = "short" if SHORT else "long"
OFF = 0.0 if SHORT else 1.0
TIM = json.load(open(os.path.join(ROOT, "voice", KIND, "timing.json")))
words = TIM["words"]
LS = [0.0] + [l["s"] for l in TIM["lines"]]     # LS[n]: voice time line n starts
_W = [("".join(ch for ch in w["w"].lower() if ch.isalnum()), w["s"], w["e"]) for w in words]
def wt(w, after=0.0): return next(s for q, s, e in _W if q == w and s >= after - 0.01)
def we(w, after=0.0): return next(e for q, s, e in _W if q == w and s >= after - 0.01)
END_T = words[-1]["e"] + (1.6 if SHORT else 3.2)
DUR = math.ceil((END_T + OFF) * 30) / 30
N = ns(DUR)
R = rng(1770)
c = lambda T: T + OFF  # voice time -> film time

def norm(x):
    x = np.asarray(x, float); m = np.max(np.abs(x)) or 1.0
    return x / m
def put(buf, x, T, db=0.0, p=0.0):
    x = norm(x) * dbg(db)
    place(buf, pan(x, p) if np.ndim(x) == 1 else x, c(T))
def m2f(m): return 440.0 * 2 ** ((m - 69) / 12)

# ---------------------------------------------------------------- instruments of our own
def gurdy(f, dur, r, buzz=0.0, bright=2200):
    """hurdy-gurdy-like bowed drone: harmonic stack, wheel-noise, slow wobble, optional trompette buzz"""
    n = ns(dur); t = np.arange(n) / SR
    wob = 1 + 0.003 * np.sin(2 * np.pi * 0.31 * t + r.uniform(0, 6)) + 0.002 * smooth_noise(n, r, 1.5)
    ph = 2 * np.pi * np.cumsum(f * wob) / SR
    y = sum(np.sin(k * ph) / k ** 1.1 for k in range(1, 14))
    y += 0.08 * bp(colored(n, r), f * 2, f * 6)
    if buzz > 0:
        g = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 3.0 * t))
        y += buzz * g * np.sign(np.sin(ph * 2)) * 0.3
    y = lp(y, bright)
    env = np.minimum(1, np.minimum(t / 1.2, (dur - t) / 1.5).clip(0))
    return y * env
def drum(r, vel=0.8):
    n = ns(0.6); t = np.arange(n) / SR
    f = 62 + 40 * np.exp(-t * 18)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6)
    y += 0.25 * lp(colored(n, r), 900) * np.exp(-t * 30)
    return y * vel
def quill(r):
    n = ns(0.11); t = np.arange(n) / SR
    y = bp(colored(n, r), 2500, 7000) * np.exp(-((t - 0.05) / 0.035) ** 2)
    return y
def page(r, dur=0.6):
    return S.whoosh(dur, r, peak=0.45, f_lo=500, f_hi=3500, width=0.9, tail=0.2, air=0.4)
def thud(r, big=1.0):
    n = ns(1.2); t = np.arange(n) / SR
    y = np.sin(2 * np.pi * np.cumsum(48 + 30 * np.exp(-t * 10)) / SR) * np.exp(-t * 4)
    y += 0.5 * lp(colored(n, r), 400) * np.exp(-t * 8)
    return y * big
def rumble(dur, r):
    n = ns(dur); t = np.arange(n) / SR
    return lp(colored(n, r, slope=-1.0), 180) * np.exp(-t * 1.6)

# ---------------------------------------------------------------- a small court consort of our own
MAJ = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79]
MIN = [57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76]
MINUET = [[0, 2, 4, 7, 4, 2], [5, 4, 2, 4, None, None], [4, 5, 7, 9, 7, 5], [4, 2, 1, 0, None, None]]
def harpsi(f, vel=0.55, dur=0.9):
    """plucked, bright and short: a harpsichord-like string (two detuned plucks)"""
    a = I.pluck(f, vel=vel, r=R, dur=dur, bright=0.85, pos=0.11); b = I.pluck(f * 2.003, vel=vel * 0.5, r=R, dur=dur * 0.6, bright=0.9, pos=0.08)
    a[: len(b)] += 0.5 * b[: len(a)]
    return a
def minuet(buf, T0, T1, step=0.36, db=-16, scale=MAJ, key=0, bass=True):
    t, k = T0, 0
    while t < T1 - step:
        ph = MINUET[(k // 6) % len(MINUET)]; m = ph[k % 6]
        if m is not None: put(buf, harpsi(m2f(scale[m] + 12 + key)), t, db, 0.2)
        if bass and k % 3 == 0: put(buf, harpsi(m2f(scale[[0, 3, 4, 0][(k // 6) % 4]] - 12 + key), 0.5, 1.4), t, db - 2, -0.25)
        t += step; k += 1
def tick(buf, T0, T1, rate=0.5, db=-27):
    t, k = T0, 0
    while t < T1: put(buf, S.clink(R, f0=3200 if k % 2 else 2600, dur=0.05, bright=0.5), t, db - (2 if k % 2 else 0), 0.1); t += rate; k += 1
def padch(buf, T0, T1, notes, db=-17):
    put(buf, I.pad([m2f(n) for n in notes], T1 - T0, vel=0.5, r=R, att=1.0, rel=1.2), T0, db)
def mbox(buf, t, notes, db=-17, gap=0.22):
    for j, n in enumerate(notes): put(buf, I.musicbox(m2f(n), 0.6, R), t + j * gap, db, -0.2 + 0.1 * j)
def knock(r, f0=650):
    """a wooden chess piece set down"""
    n = ns(0.12); tt = np.arange(n) / SR
    return bp(colored(n, r), f0 * 0.8, f0 * 3) * np.exp(-tt * 55) + 0.4 * np.sin(2 * np.pi * f0 * tt) * np.exp(-tt * 40)
def door(r, dur=0.7):
    return S.creak(dur, r, rate0=90, rate1=150, scale=0.8)
def winding(buf, t, n=6, db=-20):
    for k in range(n): put(buf, S.clink(R, f0=1700 + (k % 2) * 300, dur=0.06, bright=0.7), t + k * 0.13, db)
def scatter(buf, t, n=22, db=-16):
    for k in range(n): put(buf, knock(R, R.uniform(500, 900)), t + R.uniform(0, 0.9) + k * 0.02, db - R.uniform(0, 6), R.uniform(-0.7, 0.4))
def murmur(dur, people=8, base=(95, 160)):
    out = np.zeros(ns(dur))
    for p in range(people):
        b = S.babble(dur, R, R.uniform(*base), R.uniform(0.95, 1.08), rate=R.uniform(3.6, 4.4), active=0.6)
        out[: len(b)] += norm(b) * R.uniform(0.5, 1.0)
    tt_ = np.arange(len(out)) / SR
    return lp(out, 2400) * np.clip(tt_ / 1.0, 0, 1) * np.clip((dur - tt_) / 0.6, 0, 1)
def crackle(dur, r):
    n = ns(dur); y = np.zeros(n)
    for k in range(int(dur * 40)):
        i = r.integers(0, max(1, n - ns(0.02))); m = ns(0.01)
        y[i:i + m] += bp(colored(m, r), 1500, 6000) * r.uniform(0.2, 1.0)
    return y + 0.6 * rumble(dur, r)

def build_music():
    m = np.zeros((2, N)); L = LS; E = words[-1]["e"]
    if SHORT:
        padch(m, -0.2, L[3], [45, 52, 57], -17); tick(m, 0.0, L[3], 0.5, -26)
        put(m, I.timpani(m2f(38), 0.9, R), L[2], -11); mbox(m, L[2] + 0.1, [81, 76], -16)
        minuet(m, L[3], L[5], step=0.34, db=-17, scale=MIN, bass=False)
        padch(m, L[5] - 0.2, L[8], [41, 48, 53, 57], -17); tick(m, L[5], L[8] - 0.2, 0.42, -25)
        put(m, I.timpani(m2f(36), 1.0, R), wt("swept", L[8]), -9)
        minuet(m, L[9] - 0.1, L[10], step=0.3, db=-18, scale=MAJ, key=-3)
        padch(m, L[10] - 0.2, E + 1.6, [40, 47, 52, 55], -16)
        mbox(m, L[11] - 0.1, [76, 72, 69, 64], -16, 0.28)
        return m
    # long form
    padch(m, -0.8, L[2], [48, 55, 60], -18); mbox(m, 1.6, [72, 76, 79, 84], -16)
    minuet(m, L[2], L[3] - 0.1, step=0.32, db=-17)
    put(m, I.timpani(m2f(36), 1.0, R), L[3], -10)
    for j, n in enumerate([48, 55, 60, 64]): put(m, harpsi(m2f(n), 0.7, 2.0), L[3] + j * 0.03, -12, -0.3 + 0.2 * j)
    minuet(m, L[4] + 0.3, L[8] - 0.3, step=0.4, db=-18, key=-5)
    mbox(m, L[8], [79, 76, 72], -16)
    padch(m, L[8], L[11], [43, 50, 55], -18); tick(m, L[10], L[14], 0.5, -27)
    minuet(m, L[14] - 0.1, L[18] - 0.4, step=0.34, db=-18, scale=MIN)
    minuet(m, L[19] + 0.2, L[22] - 0.3, step=0.32, db=-18, key=2)
    padch(m, L[22] - 0.2, L[24], [45, 52, 57, 60], -18)
    tick(m, L[24] - 0.2, wt("swipe", L[24]), 0.36, -24)
    put(m, I.timpani(m2f(38), 1.0, R), wt("swipe", L[24]), -9)
    padch(m, L[25] - 0.2, L[28], [41, 48, 53, 57], -18)
    put(m, I.timpani(m2f(36), 0.9, R), L[27], -11); mbox(m, L[27] + 0.15, [84, 79], -15)
    padch(m, L[28] - 0.3, L[34], [38, 45, 50, 53], -17); tick(m, L[28], L[34], 0.5, -27)
    padch(m, L[34] - 0.3, L[37], [36, 43, 48, 51], -17)
    padch(m, L[38] - 0.3, L[41], [41, 48, 53, 56], -17); tick(m, L[38], L[40], 0.5, -27)
    put(m, I.timpani(m2f(36), 0.9, R), wt("brain", L[40]), -11)
    padch(m, L[41] - 0.3, L[45], [40, 47, 52, 55], -17)
    minuet(m, L[45], L[46] - 0.2, step=0.36, db=-19, scale=MIN, key=-2, bass=False)
    padch(m, L[46] - 0.2, E + 3.0, [36, 43, 48, 55], -16)
    mbox(m, L[46] + 0.2, [72, 67, 64, 60], -15, 0.3)
    return m

def build_sfx():
    s = np.zeros((2, N)); L = LS
    if SHORT:
        put(s, knock(R), wt("cheat", 0) + 0.3, -16)
        put(s, S.whoosh(0.5, R, peak=0.4, f_lo=300, f_hi=1400), L[2] - 0.1, -20)
        tO = wt("opened", L[4]); put(s, door(R), tO - 0.1, -18, -0.3); put(s, door(R), tO + 0.5, -19, 0.3)
        put(s, S.whoosh(0.6, R, peak=0.5, f_lo=200, f_hi=900, air=0.1), wt("candle", L[4]) - 0.2, -22)
        put(s, knock(R), wt("illegal", L[6]) + 0.4, -16); put(s, S.creak(0.5, R, scale=1.3), wt("shook", L[6]), -20); put(s, knock(R), wt("back", L[6]) + 0.2, -15)
        put(s, knock(R), wt("cheated", L[7]) + 0.4, -16); put(s, knock(R, 520), wt("took", L[7]) + 0.5, -15)
        put(s, S.whoosh(0.6, R, peak=0.4, f_lo=200, f_hi=1600, air=0.2), wt("swept", L[8]) - 0.2, -13)
        scatter(s, wt("swept", L[8]) + 0.1, 24, -14)
        put(s, knock(R, 480), wt("lost", L[9]) + 0.05, -14)
        put(s, door(R, 0.6), L[10] - 0.2, -22)
    else:
        for T in [L[4], L[18], L[19], L[20], L[22], L[23], L[25], L[26], L[31], L[39], L[42], L[44]]: put(s, page(R), T - 0.35, -18)
        for T in [L[28], L[41]]: put(s, S.whoosh(0.9, R, peak=0.5, f_lo=120, f_hi=700, width=0.6, tail=0.3, air=0.05), T - 0.5, -16)
        # hook: murmuring court, the sheet pulled off, pieces set down, the losers
        put(s, murmur(L[2] + 1.0, 10), -1.0, -22)
        put(s, S.whoosh(1.0, R, peak=0.3, f_lo=300, f_hi=3000, air=0.6), 1.3, -14)
        for k in range(4): put(s, knock(R), L[2] + k * 1.9 + 0.7, -18); put(s, knock(R, 480), L[2] + k * 1.9 + 1.05, -16)
        # the dare: court murmur, the conjuror's cups
        put(s, murmur(L[8] - L[4], 8), L[4], -25)
        for k in range(int((L[7] - L[4]) / 0.45)): put(s, knock(R, 900), L[4] + 0.2 + k * 0.45, -26, -0.1)
        # the machine: wheels, the sheet, doors, back door, robes, the key, the head turning
        for k in range(12): put(s, S.clink(R, f0=R.uniform(300, 500), dur=0.1, bright=0.3), L[8] + k * 0.2, -27)
        put(s, S.whoosh(1.0, R, peak=0.3, f_lo=300, f_hi=3000, air=0.6), wt("turk", L[8]), -15)
        put(s, S.clink(R, f0=1400, dur=0.15), wt("unlocked", L[11]) - 0.1, -18)
        put(s, door(R), wt("unlocked", L[11]) + 0.1, -16, -0.3); put(s, door(R), wt("swung", L[11]), -16, 0.3)
        put(s, door(R), wt("back", L[12]), -18, 0.1)
        put(s, S.whoosh(0.7, R, peak=0.5, f_lo=200, f_hi=900, air=0.1), wt("candle", L[12]) - 0.2, -22)
        put(s, S.whoosh(0.6, R, peak=0.4, f_lo=400, f_hi=2500, air=0.5), wt("lifted", L[13]), -18)
        for T in [L[14] - 0.6]: put(s, door(R, 0.5), T, -20, -0.3); put(s, door(R, 0.5), T + 0.15, -20, 0.3)
        winding(s, wt("key", L[14]), 8, -17)
        put(s, S.creak(0.6, R, scale=1.3), wt("life", L[14]), -19)
        put(s, knock(R), wt("false", L[15]) + 0.2, -15); put(s, S.creak(0.5, R, scale=1.3), wt("shook", L[15]), -19); put(s, knock(R), wt("back", L[15]) + 0.3, -15)
        put(s, knock(R, 480), wt("won", L[16]) + 0.25, -14)
        # on tour: the crate lid, hammering, travel
        put(s, thud(R, 0.6), wt("apart", L[18]) + 0.7, -14)
        for k in range(4): put(s, S.hammer_hit(R, 0.6), wt("apart", L[18]) + 1.1 + k * 0.32, -20)
        put(s, murmur(L[22] - L[20], 8), L[20], -25)
        for k in range(3): put(s, knock(R, 480), L[21] + 1.0 + k * 1.4, -17)
        # showman: applause; Napoleon
        put(s, S.applause(2.5, R), wt("sell", L[22]) - 0.2, -24)
        put(s, S.breeze(L[24] - L[23] - 1.0, R, level=0.4), L[23], -26)
        for k, T in enumerate([wt("broke", L[24]), wt("broke", L[24]) + 1.0, wt("three", L[24])]): put(s, knock(R), T + 0.3, -15)
        put(s, S.whoosh(0.6, R, peak=0.4, f_lo=200, f_hi=1600, air=0.2), wt("swipe", L[24]) - 0.2, -12)
        scatter(s, wt("swipe", L[24]) + 0.1, 26, -13)
        put(s, S.whoa(R), wt("cleared", L[24]) + 0.3, -20, -0.4)
        # America: the ship; Poe's quill
        put(s, S.creak(L[26] - L[25], R, rate0=40, rate1=60, scale=0.6), L[25], -24)
        put(s, S.breeze(L[26] - L[25], R, level=0.6), L[25], -24)
        for i in range(40): put(s, quill(R), L[26] + 1.6 + i * 0.09, -21)
        put(s, thud(R, 0.5), L[27], -14)
        # the secret: the seat rolling on its rail, doors, the dropping disc, the lever
        tE = wt("each", L[30])
        for T, p in [(tE, -0.3), (tE + 2.8, 0.3)]: put(s, door(R), T, -17, p)
        for T in [tE + 0.3, tE + 3.1]: put(s, S.creak(0.8, R, rate0=60, rate1=90, scale=0.7), T, -20)
        put(s, knock(R, 420), wt("lifted", L[32]) + 0.1, -17)
        put(s, S.clink(R, f0=1100, dur=0.3, bright=0.8), wt("dropped", L[32]) + 0.05, -14)
        for k in range(6): put(s, S.clink(R, f0=2200, dur=0.05, bright=0.6), wt("levers", L[33]) + 0.2 + k * 0.25, -23)
        # inside the box: the crowd, muffled, a few inches away
        dur = L[39] - L[34]; put(s, lp(murmur(dur, 10), 900), L[34], -20)
        put(s, crackle(L[39] - L[36], R) * 0.4, L[36], -30)
        put(s, knock(R), L[38] + 1.4, -18)
        # the end: a ship at night, fire, pages
        put(s, S.creak(L[42] - L[41], R, rate0=40, rate1=60, scale=0.6), L[41], -24)
        tF = wt("fire", L[42]); put(s, crackle(L[44] - tF + 0.5, R), tF - 0.3, -16)
        put(s, S.breeze(L[44] - tF, R, level=0.8), tF, -22)
        for k in range(10): put(s, S.clink(R, f0=R.uniform(1800, 2600), dur=0.06, bright=0.5), L[45] + 1.0 + k * 0.18 + R.uniform(0, 0.05), -28, R.uniform(-0.5, 0.5))
        put(s, S.whoosh(0.5, R, peak=0.5, f_lo=150, f_hi=600, air=0.3), L[46] + 1.7, -20)
    # labels: arrow tick and quill as letters are written
    for l in json.load(open(os.path.join(ROOT, "video", "src", "labels_short.json" if SHORT else "labels.json"))):
        step = 0.045 if l["kind"] == "title" else 0.03
        tt = l["t0"] + (0.22 if l.get("to") else 0.05)
        if l.get("to"):
            put(s, S.whoosh(0.35, R, peak=0.5, f_lo=900, f_hi=4000, width=0.5, tail=0.1, air=0.6), l["t0"], -30)
            put(s, S.clink(R, f0=R.uniform(1800, 2400), dur=0.08, bright=0.6), l["t0"] + 0.32, -30)
        for i in range(0, len(l["text"]), 2):
            put(s, quill(R), tt + i * step, -27, R.uniform(-0.2, 0.2))
    return s

def load_voice():
    tmp = os.path.join(HERE, "_voice48.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(ROOT, "voice", KIND, "vo.mp3"), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", tmp], check=True)
    x, _ = read_wav(tmp); os.remove(tmp)
    v = np.zeros(N); a = ns(OFF); L = min(N - a, x.shape[1]); v[a: a + L] = x[0, :L]
    return st(v)

def speech_env():
    e = np.zeros(N)
    for w in words: e[ns(c(w["s"]) - 0.08): ns(c(w["e"]) + 0.12)] = 1
    e = ndimage.maximum_filter1d(e, ns(0.3))
    return ndimage.uniform_filter1d(e, ns(0.15))

def env_rms(x, win):
    e = np.sqrt(ndimage.uniform_filter1d((x ** 2).mean(0), ns(win)) + 1e-12)
    return e
def voice_priority(v, x, sp, margin_db=10.0):
    """While the voice is speaking, hold x at least margin_db under the voice's level (smoothed so it doesn't pump)."""
    ev = ndimage.maximum_filter1d(env_rms(v, 0.05), ns(0.35))
    ex = env_rms(x, 0.03)
    need = np.minimum(1.0, ev * dbg(-margin_db) / ex)
    g = np.where(sp > 0.05, need ** np.clip(sp, 0, 1), 1.0)
    g = ndimage.minimum_filter1d(g, ns(0.06))            # fast attack
    g = ndimage.uniform_filter1d(g, ns(0.18))            # gentle release
    return x * np.minimum(g, 1.0)[None, :]

def limiter(x, ceil_db=-1.2, look=0.003):
    cc = dbg(ceil_db); n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, cc / np.maximum(pk, 1e-12))
    La = max(1, ns(look))
    g = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    g = ndimage.minimum_filter1d(g, ns(0.05), mode="nearest")
    g = np.minimum(ndimage.uniform_filter1d(g, 2 * La + 1, mode="nearest"), 1.0)
    return x * g[None, :], g

def main():
    v = load_voice(); m = build_music(); s = build_sfx()
    room = make_ir(1.2, 3, hf=0.7)
    m = 0.8 * m + 0.3 * convolve_st(m, room)[:, :N]
    s = 0.85 * s + 0.2 * convolve_st(s, make_ir(1.1, 5, hf=0.7))[:, :N]
    sp = speech_env()
    m = m * dbg(-7.0 * sp)[None, :]; s = s * dbg(-4.5 * sp)[None, :]
    Lv = integrated(v)
    m *= dbg((Lv - 13.0) - integrated(m))
    s *= dbg((Lv - 14.0) - integrated(s))
    s = voice_priority(v, s, sp, margin_db=14.0)
    m = voice_priority(v, m, sp, margin_db=14.0)
    mix = v + m + s
    g = dbg(-14.0 - integrated(mix)); mix, v, m, s = mix * g, v * g, m * g, s * g
    mix, gr = limiter(mix)
    fade = np.ones(N); fade[-ns(1.0):] = np.linspace(1, 0, ns(1.0)) ** 2; mix *= fade[None, :]
    out = os.path.join(HERE, "out"); os.makedirs(out, exist_ok=True)
    write_wav(os.path.join(out, f"mix_{KIND}.wav"), mix)
    for k, x in [("voice", v), ("music", m), ("sfx", s)]: write_wav(os.path.join(out, f"stem_{KIND}_{k}.wav"), x)
    rep = f"mix {integrated(mix):.1f} LUFS, true peak {true_peak(mix):.1f} dBTP, limiter max GR {-20 * np.log10(gr.min()):.1f} dB; voice {integrated(v):.1f}, music {integrated(m):.1f}, sfx {integrated(s):.1f}; {mix.shape[1] / SR:.3f} s"
    print(rep); open(os.path.join(out, f"report_{KIND}.txt"), "w").write(rep + "\n")

if __name__ == "__main__":
    main()
