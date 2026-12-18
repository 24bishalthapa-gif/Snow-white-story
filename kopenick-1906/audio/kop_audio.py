# Soundtrack for "The Fake Captain" (Köpenick 1906): the owner's voice (gain only, never time-stretched) + an original synthesized
# score (hurdy-gurdy-style drone, frame drum, a modal plucked line) + synthesized SFX on the picture's events.
# Uses dsp / sfx_gen / instruments (numpy + scipy). Music is ducked under the voice. Output: out/mix.wav (48 kHz).
import json, os, subprocess, math
import numpy as np
from scipy import ndimage, signal
from dsp import SR, ns, dbg, rng, st, place, pan, write_wav, read_wav, integrated, true_peak, lp, hp, bp, fades, make_ir, convolve_st, colored, smooth_noise
import sfx_gen as S
import instruments as I

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SHORT = os.environ.get("SHORT") == "1"          # vertical Short: no lead-in, ends after "...and vanishes."
OFF = 0.0 if SHORT else 1.0
TIM = json.load(open(os.path.join(ROOT, "voice", "timing.json")))
words = TIM["words"]
LS = [0.0] + [l["s"] for l in TIM["lines"]]     # LS[n]: voice time line n starts
_W = [("".join(ch for ch in w["w"].lower() if ch.isalnum()), w["s"], w["e"]) for w in words]
def wt(w, after=0.0): return next(s for q, s, e in _W if q == w and s >= after - 0.01)
def we(w, after=0.0): return next(e for q, s, e in _W if q == w and s >= after - 0.01)
_van = we("vanishes", 170)
VCUT = _van + 0.45 if SHORT else None
END_T = _van + 1.0 if SHORT else words[-1]["e"] + 3.2
DUR = math.ceil((END_T + OFF) * 30) / 30
N = ns(DUR)
R = rng(1906)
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

# ---------------------------------------------------------------- a small Prussian band of our own
MAJ = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76]
MIN = [57, 59, 60, 62, 64, 65, 67, 69, 71, 72]
TUNE = [[4, 4, 5, 7, 7, 5, 4, 2], [0, 0, 2, 4, 4, None, 2, None], [4, 4, 5, 7, 8, 7, 5, 4], [2, 4, 2, 1, 0, None, None, None]]
def march(buf, T0, T1, bpm=112, db=-14, fife_on=True, key=0, scale=MAJ):
    beat = 60.0 / bpm; t = T0; k = 0
    while t < T1 - beat:
        root = [48, 43][(k // 4) % 2] + key
        put(buf, I.brass(m2f(root), beat * 0.5, vel=0.6, r=R, kind="tuba"), t, db - 1, -0.2) if k % 2 == 0 else \
            put(buf, I.brass(m2f(root + 12 + 4), beat * 0.35, vel=0.45, r=R, kind="horn"), t, db - 6, 0.25)
        put(buf, I.snare(0.5 if k % 2 else 0.35, R, tune=1.0), t + (beat / 2 if k % 2 else 0), db - 6, 0.1)
        if k % 4 == 3: put(buf, I.snare(0.3, R), t + beat * 0.75, db - 9, 0.1)
        if fife_on:
            ph = TUNE[(k // 8) % len(TUNE)]; m = ph[k % 8]
            if m is not None: put(buf, I.fife(m2f(scale[m] + 12 + key), beat * 0.85, vel=0.5, r=R), t, db - 4, 0.15)
        t += beat; k += 1

def plucks(buf, T0, T1, step=0.62, db=-15, scale=MIN, transpose=0, k0=0):
    pat = [[0, 2, 4, 2, 5, 4, 2, None], [4, 3, 2, 0, None, 2, 1, None], [0, 4, 7, 4, 5, 4, 2, None]]
    tm, k = T0, k0
    while tm < T1 - 1:
        for m in pat[k % len(pat)]:
            if tm >= T1 - 0.5: break
            if m is not None: put(buf, I.pluck(m2f(scale[m] + transpose), vel=0.55, r=R, dur=1.2, bright=0.35), tm, db, 0.15)
            tm += step
        k += 1

def padch(buf, T0, T1, notes, db=-16):
    put(buf, I.pad([m2f(n) for n in notes], T1 - T0, vel=0.5, r=R, att=1.0, rel=1.2), T0, db)

def build_music():
    m = np.zeros((2, N))
    L = LS
    # hook: snare roll and brass stabs, timpani on the title
    for t_, v_ in I.snare_roll(-0.8, 1.8, 0.2, 0.8, R): put(m, I.snare(v_, R, buzz=True), t_, -18 + 8 * v_)
    march(m, 2.0, L[3], bpm=118, db=-16, fife_on=False)
    for j, n in enumerate([48, 55, 60, 64]): put(m, I.brass(m2f(n), 1.4, vel=0.8, r=R, kind="stab"), L[3] + j * 0.01, -12, -0.3 + 0.2 * j)
    put(m, I.timpani(m2f(36), 1.0, R), L[3], -10)
    # a man with nothing: minor pad and a slow pluck line
    padch(m, L[4] - 0.3, L[9], [45, 52, 57, 60], -17)
    plucks(m, L[4] + 0.5, L[8] - 0.5, step=0.7, db=-17)
    put(m, I.glock(m2f(84), 0.5, R), L[8] + 0.6, -16)
    # the uniform: the band strikes up
    march(m, L[9] - 0.2, L[13] - 0.4, bpm=110, db=-16)
    # the woods: night pad
    padch(m, L[13] - 0.5, L[15], [41, 48, 53, 56], -18)
    # raising an army: the march again, quicker
    march(m, L[15] - 0.2, L[20] - 0.3, bpm=120, db=-16, key=2)
    # the takeover: tense snare and low pad
    padch(m, L[20] - 0.2, L[25], [38, 45, 50, 53], -17)
    tb = L[20]
    while tb < L[22] - 0.4:
        put(m, I.snare(0.45, R), tb, -18); put(m, I.snare(0.25, R), tb + 0.25, -22); tb += 0.5
    put(m, I.timpani(m2f(38), 1.0, R), wt("arrest", L[22]), -10)
    for j, n in enumerate([50, 53, 57]): put(m, I.brass(m2f(n), 1.0, vel=0.7, r=R, kind="stab"), wt("arrest", L[22]) + j * 0.01, -14)
    # the money: playful plucks in major
    plucks(m, L[25], L[29] - 0.2, step=0.42, db=-17, scale=MAJ, k0=1)
    put(m, I.glock(m2f(88), 0.5, R), L[26] + 0.2, -16)
    # gone: soft pad, then the world laughs to the march
    padch(m, L[29], L[31], [43, 50, 55, 59], -18)
    march(m, L[31] - 0.2, L[35] - 0.3, bpm=114, db=-17, key=-2)
    put(m, I.timpani(m2f(36), 1.0, R), wt("four", L[32]), -12)
    # today: warm pad and a last chord
    padch(m, L[35] - 0.3, words[-1]["e"] + 3.0, [48, 55, 60, 64], -17)
    for j, n in enumerate([48, 55, 60, 64, 67]): put(m, I.pluck(m2f(n), vel=0.55, r=R, dur=3.0, bright=0.3), words[-1]["e"] + 0.4 + j * 0.06, -13, -0.3 + 0.15 * j)
    return m

def steps(buf, T0, T1, rate=0.5, db=-24, p=0.0, hard=0.6):
    t = T0
    while t < T1: put(buf, S.boot(R, hard), t + R.uniform(0, 0.02), db, p + R.uniform(-0.1, 0.1)); t += rate

def build_sfx():
    s = np.zeros((2, N)); L = LS
    for T in [L[6], L[9], L[11], L[18], L[19], L[25], L[29], L[32], L[34]]: put(s, page(R), T - 0.35, -18)
    for T in [L[4], L[13], L[20], L[31], L[35]]: put(s, S.whoosh(0.9, R, peak=0.5, f_lo=120, f_hi=700, width=0.6, tail=0.3, air=0.05), T - 0.5, -16)
    # hook: boots on cobbles, a door, the walk away
    steps(s, -0.8, 2.0, 0.45, -22, -0.3, 0.8)
    put(s, thud(R, 0.6), 1.5, -16)
    steps(s, 6.2, 10.4, 0.55, -24, 0.3)
    # prison: cell door, tally scratches, hammer on the last
    put(s, S.rattle(0.5, R, heavy=True), L[4] + 0.1, -22)
    t25 = wt("twenty", L[4])
    for i in range(25): put(s, quill(R), t25 - 0.4 + i * (2.2 / 25), -20, R.uniform(-0.3, 0.3))
    put(s, S.rattle(0.9, R, heavy=True), L[5] + 0.2, -16, 0.3); put(s, S.clink(R), L[5] + 1.1, -18)
    for k in range(8): put(s, S.hammer_hit(R, 0.5), L[5] + 3.2 + k / 3, -22, 0.2)
    # expelled: the stamp, the lock
    tst = wt("out", L[6]); put(s, thud(R, 0.8), tst, -10); put(s, S.hammer_hit(R, 1.0), tst, -14)
    tg = wt("good", L[7]); put(s, S.clink(R, f0=900, dur=0.3), tg, -12); put(s, thud(R, 0.5), tg, -16)
    put(s, I.glock(m2f(91), 0.4, R), L[8] + 0.6, -20)
    # the officer passes: boots, a salute stamp
    steps(s, L[9] + 1.0, L[10] - 0.4, 0.5, -24, 0.0, 0.8)
    for k in range(2): put(s, S.boot(R, 1.0), L[9] + 6.0 + k * 0.6, -16)
    # shop: pieces slide; street salute
    for k in range(4): put(s, S.whoosh(0.4, R, peak=0.4, f_lo=300, f_hi=1500), L[11] + 1.6 + k * 1.3, -20)
    tsal = wt("saluted", L[12]); put(s, S.boot(R, 1.0), tsal, -14); put(s, S.boot(R, 1.0), tsal + 0.05, -15)
    # woods: crickets, rustle, the change
    put(s, S.crickets(L[15] - L[13] + 0.5, R), L[13] - 0.4, -26)
    put(s, S.whoosh(1.0, R, peak=0.5, f_lo=400, f_hi=2500, air=0.6), L[14] - 1.3, -16)
    # road: marching column, halt, the six
    steps(s, L[15] - 0.5, wt("command", L[15]), 0.5, -20, -0.2, 0.9)
    put(s, S.boot(R, 1.2), L[16], -12); put(s, S.boot(R, 1.2), L[16] + 0.04, -13)
    steps(s, wt("six", L[17]) - 0.2, wt("six", L[17]) + 3.2, 0.5, -22, 0.5, 0.9)
    # train
    tr0, tr1 = L[18] + 1.2, L[19] - 0.4
    t = tr0
    while t < tr1:
        put(s, bp(colored(ns(0.18), R), 300, 2500) * np.hanning(ns(0.18)), t, -22, 0.2); t += 0.28
    # beer: clinks and murmurs
    tc = wt("captain", L[19])
    for k in range(6): put(s, S.clink(R, f0=R.uniform(900, 1400), dur=0.2), tc - 0.2 + k * 0.05, -18, R.uniform(-0.6, 0.6))
    # town hall: bayonets, boots, wires
    steps(s, L[20] - 0.4, L[21], 0.48, -20, 0.0, 1.0)
    put(s, S.rattle(0.6, R), L[20] + 0.3, -20)
    tcut = wt("cut", L[21]); put(s, S.chain_whip(R), tcut, -14, 0.5); put(s, S.clink(R, f0=2400, dur=0.15), tcut + 0.05, -16, 0.5)
    # office: door bursts, the arrest
    put(s, thud(R, 0.9), L[22] + 0.25, -9, -0.5); put(s, S.wood_crack(R), L[22] + 0.25, -18, -0.5)
    steps(s, L[22] + 0.4, L[22] + 2.2, 0.4, -20, -0.3, 1.0)
    # crowd outside
    dur = L[25] - L[24] + 0.5
    crowd = np.zeros(ns(dur))
    for p in range(10):
        b = S.babble(dur, R, R.uniform(95, 150), R.uniform(0.95, 1.08), rate=R.uniform(3.8, 4.6), active=0.7)
        crowd[: len(b)] += norm(b) * R.uniform(0.5, 1.0)
    tt_ = np.arange(len(crowd)) / SR
    put(s, lp(crowd, 2600) * np.clip(tt_ / 2.0, 0, 1) * np.clip((dur - tt_) / 0.4, 0, 1), L[24], -18)
    # the money
    for k in range(30): put(s, S.clink(R, f0=R.uniform(2200, 3400), dur=0.1), L[25] + 0.3 + k * 0.24, -26, R.uniform(-0.4, 0.4))
    put(s, S.rattle(0.8, R), L[27] + 0.6, -16)
    for i in range(40): put(s, quill(R), L[27] + 2.6 + i * 0.04, -22)
    for i in range(30): put(s, quill(R), L[28] + 0.2 + i * 0.06, -18)
    # escape: hooves, steps, the puff
    t = L[29] + 0.6
    while t < L[30] + 0.5: put(s, S.boot(R, 1.3), t, -22, -0.4); put(s, S.boot(R, 1.3), t + 0.12, -24, -0.4); t += 0.5
    steps(s, L[30] - 0.3, wt("changes", L[30]) - 0.2, 0.6, -24, 0.3, 0.5)
    put(s, S.whoosh(0.8, R, peak=0.5, f_lo=400, f_hi=2500, air=0.6), wt("changes", L[30]) - 0.5, -16)
    # newspapers fly in
    for k in range(4): put(s, S.whoosh(0.5, R, peak=0.5, f_lo=700, f_hi=3500, air=0.5), L[31] + k * 0.6, -18, (-1) ** k * 0.4)
    # court: gavel; the public cheers
    t4 = wt("four", L[32]); put(s, S.hammer_hit(R, 1.0), t4 - 0.1, -10); put(s, thud(R, 0.6), t4 - 0.1, -14)
    for k in range(10): put(s, S.hurrah(R, R.uniform(100, 180), R.uniform(0.9, 1.1)), L[33] + 0.3 + R.uniform(0, 2.5), -24, R.uniform(-0.6, 0.6))
    put(s, S.applause(3.5, R), L[33] + 0.2, -26)
    tp = wt("pardoned", L[33]); put(s, thud(R, 0.5), tp, -14); put(s, I.glock(m2f(88), 0.5, R), tp, -18)
    # fame: little pops as each thing appears
    for w in ["wax", "tours", "memoir", "passport"]: put(s, I.glock(m2f(84 + 3 * ["wax", "tours", "memoir", "passport"].index(w)), 0.4, R), wt(w, L[34]), -22)
    # today: a breeze; the bronze turns to flesh
    put(s, S.breeze(words[-1]["e"] - L[35] + 3, R, level=0.4), L[35], -26)
    put(s, I.glock(m2f(79), 0.5, R), wt("man", L[37]), -18)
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
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(ROOT, "voice", "vo.mp3"), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", tmp], check=True)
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
    m = m * dbg(-7.0 * sp)[None, :]; s = s * dbg(-2.5 * sp)[None, :]
    Lv = integrated(v)
    m *= dbg((Lv - 13.0) - integrated(m))
    s *= dbg((Lv - 10.0) - integrated(s))
    s = voice_priority(v, s, sp, margin_db=10.0)
    m = voice_priority(v, m, sp, margin_db=14.0)
    if SHORT:
        k = ns(VCUT); v[:, k:] *= np.clip(1 - np.arange(N - k) / ns(0.15), 0, 1)[None, :]
    mix = v + m + s
    g = dbg(-14.0 - integrated(mix)); mix, v, m, s = mix * g, v * g, m * g, s * g
    mix, gr = limiter(mix)
    fade = np.ones(N); fade[-ns(1.0):] = np.linspace(1, 0, ns(1.0)) ** 2; mix *= fade[None, :]
    out = os.path.join(HERE, "out"); os.makedirs(out, exist_ok=True)
    write_wav(os.path.join(out, "short_mix.wav" if SHORT else "mix.wav"), mix)
    for k, x in ([] if SHORT else [("voice", v), ("music", m), ("sfx", s)]): write_wav(os.path.join(out, f"stem_{k}.wav"), x)
    rep = f"mix {integrated(mix):.1f} LUFS, true peak {true_peak(mix):.1f} dBTP, limiter max GR {-20 * np.log10(gr.min()):.1f} dB; voice {integrated(v):.1f}, music {integrated(m):.1f}, sfx {integrated(s):.1f}; {mix.shape[1] / SR:.3f} s"
    print(rep); open(os.path.join(out, "short_report.txt" if SHORT else "report.txt"), "w").write(rep + "\n")

if __name__ == "__main__":
    main()
