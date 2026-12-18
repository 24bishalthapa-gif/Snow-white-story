# Soundtrack for "The Floor at Erfurt": the owner's voice (gain only, never time-stretched) + an original synthesized
# score (hurdy-gurdy-style drone, frame drum, a modal plucked line) + synthesized SFX on the picture's events.
# Uses dsp / sfx_gen / instruments (numpy + scipy). Music is ducked under the voice. Output: out/mix.wav (48 kHz).
import json, os, subprocess, math
import numpy as np
from scipy import ndimage, signal
from dsp import SR, ns, dbg, rng, st, place, pan, write_wav, read_wav, integrated, true_peak, lp, hp, bp, fades, make_ir, convolve_st, colored, smooth_noise
import sfx_gen as S
import instruments as I

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SHORT = os.environ.get("SHORT") == "1"          # vertical Short: no lead-in, ends after "for them."
OFF = 0.0 if SHORT else 1.0
TIM = json.load(open(os.path.join(ROOT, "voice", "timing.json")))
words = TIM["words"]
_them = next(w for w in words if w["s"] > 172 and w["w"].lower().strip(".,") == "them")
VCUT = _them["e"] + 0.45 if SHORT else None      # the voice is cut before the last line
END_T = _them["e"] + 1.4 if SHORT else words[-1]["e"] + 3.2
DUR = math.ceil((END_T + OFF) * 30) / 30
N = ns(DUR)
R = rng(1184)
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

DORIAN = [62, 64, 65, 67, 69, 71, 72, 74]
PHRASES = [[0, 2, 3, 4, None, 3, 2, 1, 0, None], [4, 5, 4, 3, 2, None, 3, 1, 0, None], [0, 1, 2, 4, 3, 2, 1, 0, None, None]]

def line(buf, T0, T1, step=0.62, db=-12, transpose=0, k0=0):
    tm, k = T0, k0
    while tm < T1 - 1:
        for m in PHRASES[k % len(PHRASES)]:
            if tm >= T1 - 0.5: break
            if m is not None:
                put(buf, I.pluck(m2f(DORIAN[m] + transpose), vel=0.6, r=R, dur=1.4, bright=0.35), tm, db, 0.15)
                put(buf, I.pluck(m2f(DORIAN[m] + transpose - 12), vel=0.4, r=R, dur=1.2, bright=0.25), tm + 0.012, db - 7, -0.2)
            tm += step
        k += 1

def drone(buf, T0, T1, root=50, db=-10, buzz=0.0, fifth=True):
    d = T1 - T0
    put(buf, gurdy(m2f(root), d, R, buzz), T0, db, -0.2)
    if fifth: put(buf, gurdy(m2f(root + 7), d, R, 0, 1800), T0, db - 4, 0.2)

def build_music():
    m = np.zeros((2, N))
    drone(m, -1.0, 44.4, 50, -10)
    line(m, 0.4, 22.0, step=0.66, db=-13)
    for k in range(int((44 - 13) / 1.32)):
        tb = 13.04 + k * 1.32
        put(m, drum(R, 0.8), tb, -12); put(m, drum(R, 0.45), tb + 0.66, -16)
    line(m, 33.0, 44.0, step=0.5, db=-14, k0=1)  # quicker, for the war and the summons
    # the hall: warm drone, line, then thinning on the way down
    drone(m, 44.0, 69.0, 50, -12, buzz=0.4)
    line(m, 48.0, 67.0, step=0.7, db=-15, k0=2)
    drone(m, 68.5, 89.7, 45, -12, fifth=False)            # low A under the descent
    put(m, gurdy(m2f(46), 14, R, 0, 900), 75.0, -16, 0)   # B-flat rub: something is wrong down there
    drone(m, 85.3, 96.25, 50, -13, buzz=0.6)
    put(m, gurdy(m2f(51), 6.6, R, 0.2, 1600), 89.6, -15, 0.3)  # semitone above: tension in the beam
    # silence at 96.2, then the aftermath music from the question
    drone(m, 110.8, 130.9, 50, -14, fifth=False)
    put(m, gurdy(m2f(53), 20, R, 0, 1200), 110.8, -18, 0.25)     # minor third
    put(m, lp(gurdy(m2f(38), 6.2, R, 0, 600), 500), 130.8, -11)  # under the surface
    drone(m, 136.6, 162.7, 50, -15, fifth=True)
    line(m, 148.4, 161.5, step=0.82, db=-17, transpose=-12, k0=0)
    drone(m, 162.5, 183.5, 50, -13, buzz=0.2)
    line(m, 165.0, 179.0, step=0.7, db=-15, k0=1)
    for k in range(8):
        put(m, drum(R, 0.6), 165.0 + k * 1.4, -16)
    # final resolution chord
    for j, mm in enumerate([50, 57, 62, 65, 69]):
        put(m, I.pluck(m2f(mm), vel=0.55, r=R, dur=3.0, bright=0.3), 179.9 + j * 0.06, -12, -0.3 + 0.15 * j)
    put(m, drum(R, 1.0), 179.9, -10)
    return m

def build_sfx():
    s = np.zeros((2, N))
    # opening: swords strike the page
    for k in range(8):
        t = 10.4 + k * 0.22 + 0.42
        put(s, S.hammer_hit(R, 0.6), t, -14, -0.5 + k * 0.14); put(s, S.clink(R), t + 0.01, -20, -0.5 + k * 0.14)
    # transitions
    for T in [22.53, 33.01, 44.10, 113.08, 162.59, 164.99]: put(s, page(R), T - 0.35, -18)
    for T in [13.04, 37.81, 136.59, 148.30, 171.4]: put(s, S.whoosh(0.9, R, peak=0.5, f_lo=120, f_hi=700, width=0.6, tail=0.3, air=0.05), T - 0.5, -16)
    put(s, S.whoosh(0.5, R, peak=0.4, f_lo=300, f_hi=1500), 89.25, -20)
    # Barbarossa roundel, soldiers, map fires
    put(s, I.glock(m2f(86), vel=0.4, r=R), 18.0, -22)
    put(s, S.rattle(0.6, R), 27.0, -18, -0.4); put(s, S.rattle(0.6, R), 31.5, -18, 0.4)
    for k in range(6): put(s, S.rattle(0.5, R, density=60), 35.2 + k * 0.4, -26, (-1) ** k * 0.4)
    # the seal
    put(s, S.whoosh(0.5, R, peak=0.8, f_lo=200, f_hi=900), 40.35, -18); put(s, thud(R, 1.0), 40.85, -9); put(s, S.hammer_hit(R, 1.0), 40.85, -13)
    for sd in (-1, 1): put(s, S.whoosh(1.2, R, peak=0.4, f_lo=500, f_hi=2500), 42.2, -19, sd * 0.7)
    # crowd: steps and talk
    for k in range(60):
        put(s, S.stroll_step(R, 0.5), 48.0 + k * 0.17 + R.uniform(0, 0.05), -24, R.uniform(-0.6, 0.2))
    crowd = np.zeros(ns(52.0))
    for p in range(14):
        b = S.babble(52.0, R, R.uniform(95, 140), R.uniform(0.95, 1.08), rate=R.uniform(3.8, 4.6), active=0.7)
        crowd[: len(b)] += norm(b) * R.uniform(0.5, 1.0)
    env = np.zeros(ns(52.0)); tt = np.arange(len(env)) / SR + 48.0
    lvl = np.interp(tt, [48, 52, 57, 63, 67, 68.4, 69.5, 85.3, 86.5, 89.4, 96.15, 96.2, 100], [0, 0.4, 0.55, 0.6, 1.0, 1.0, 0.0, 0.0, 0.8, 0.55, 0.45, 0, 0])
    put(s, lp(crowd, 2600) * lvl, 48.0, -15)
    # the pit
    put(s, S.bubbles(8.0, R, 3.0, f_lo=150, f_hi=700), 79.0, -20)
    put(s, S.bubbles(20.0, R, 1.5, f_lo=150, f_hi=700), 111.0, -24)
    put(s, lp(colored(ns(6.0), R), 250) * np.hanning(ns(6.0)), 79.0, -24)
    # the beam
    for k, (t, a) in enumerate([(90.2, 0.5), (91.1, 0.7), (92.1, 0.8), (93.2, 0.6), (94.1, 0.9), (95.3, 1.0)]):
        put(s, S.creak(0.7 + 0.4 * a, R, 70, 140 + 80 * a, scale=0.8), t, -14 + 6 * a, (-1) ** k * 0.3)
    for t in [91.1, 92.1, 94.1, 95.3]: put(s, S.wood_crack(R), t, -18)
    # the floor goes
    put(s, S.creak(1.2, R, 60, 300, scale=0.7), 95.9, -8)
    put(s, S.wood_crack(R), 96.6, -10); put(s, S.wood_crack(R), 97.3, -4); put(s, S.timber_tear(R, 1.0), 97.35, -6)
    put(s, S.creak(1.6, R, 50, 220, scale=0.6), 98.0, -10)
    put(s, S.timber_tear(R, 1.2), 99.5, -5); put(s, S.whoosh(1.4, R, peak=0.8, f_lo=120, f_hi=900), 99.6, -10)
    put(s, thud(R, 1.0), 100.95, 0); put(s, S.wood_crack(R), 100.95, -3); put(s, rumble(3.0, R), 100.95, -6)
    for k in range(8): put(s, S.hammer_hit(R, R.uniform(0.3, 0.8)), 101.0 + k * 0.11 + R.uniform(0, 0.05), -16, R.uniform(-0.7, 0.7))
    put(s, S.creak(1.6, R, 40, 120, scale=0.55), 102.6, -9)
    put(s, S.wood_crack(R), 104.1, -2); put(s, S.timber_tear(R, 1.0), 104.15, -5); put(s, S.whoosh(1.2, R, peak=0.8, f_lo=120, f_hi=900), 104.2, -11)
    for k in range(5): put(s, S.splash_big(R), 105.15 + k * 0.05, -6 - k, -0.6 + 0.3 * k)
    put(s, rumble(2.5, R), 105.1, -10)
    for k in range(6): put(s, S.clink(R), 106.8 + k * 0.25, -22, -0.5 + k * 0.2)
    for k in range(5): put(s, S.whoosh(0.6, R, peak=0.7, f_lo=200, f_hi=1200), 108.3 + k * 0.32 + 0.3, -20); put(s, S.splash_big(R), 108.3 + k * 0.32 + 0.95, -13, -0.6 + 0.3 * k)
    put(s, S.bubbles(4.0, R, 6.0, f_lo=200, f_hi=900), 105.4, -16)
    # diagram: men landing, timber falling
    for k, t in enumerate([120.6, 120.8, 121.0, 121.3, 121.5, 121.8, 122.0, 122.2]): put(s, thud(R, 0.5), t + 0.4, -20, (-1) ** k * 0.3)
    for k in range(4): put(s, thud(R, 0.9), 128.3 + k * 0.35 + 0.5, -12, -0.4 + 0.25 * k); put(s, S.wood_crack(R), 128.3 + k * 0.35 + 0.5, -20)
    put(s, S.bubbles(5.5, R, 1.2, f_lo=120, f_hi=500), 131.0, -16)
    # the tally and the arms
    for i in range(60): put(s, quill(R), 136.8 + i * (1.7 / 60), -18, R.uniform(-0.3, 0.3))
    for t in [140.1, 141.7, 143.6]:
        put(s, I.brush(0.6, R, 0.5, swish=True), t, -18)
        put(s, quill(R), t + 1.0, -12); put(s, quill(R), t + 1.2, -12)
    # aftermath: drips, air
    put(s, S.breeze(14.0, R, level=0.5), 148.3, -24)
    for k in range(10): put(s, S.bubbles(0.3, R, 4.0, f_lo=600, f_hi=1500), 149.0 + k * 1.3 + R.uniform(0, 0.4), -26)
    # dawn road
    put(s, S.bird_chirps(3.0, R, density=0.6), 162.5, -22, 0.4)
    for k in range(12): put(s, S.boot(R, 0.4), 162.7 + k * 0.2, -24, -0.2 + k * 0.03)
    # end
    put(s, S.breeze(12.0, R, level=0.4), 171.4, -26)
    # labels: a soft tick as each arrow head lands, quill scratches as the letters are written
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
    room = make_ir(1.6, 3, hf=0.6)                     # a stone hall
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
