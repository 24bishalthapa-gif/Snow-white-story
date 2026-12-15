# Soundtrack for the London Beer Flood short: the user's own voice (gain only) + an original synthesized score
# (a D-major jig that turns minor at the burst, a curious tune for the explanation, a sombre bed for the wake and
# inquest, the jig again for the callback) + synthesized SFX on the picture's event frames. Uses the toolkit's
# dsp / sfx_gen / instruments modules (numpy + scipy only). Music is ducked under the voice (key = words.json).
# Output: mix.wav (48 kHz stereo 24-bit, exactly the film length), stems, cues.md.
import json, os, subprocess, sys
import numpy as np
from scipy import ndimage, signal
from dsp import SR, ns, dbg, rng, st, place, pan, write_wav, read_wav, integrated, true_peak, lp, hp, bp, fades, make_ir, convolve_st
import sfx_gen as S
import instruments as I

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DUR = 2870 / 30
N = ns(DUR)
F = lambda f: f / 30.0
R = rng(1814)

# ---------------------------------------------------------------- voice
def load_voice():
    tmp = os.path.join(HERE, "_voice48.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(ROOT, "voice", "voice_original.mp3"), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", tmp], check=True)
    x, _ = read_wav(tmp)
    v = np.zeros(N); v[: min(N, x.shape[1])] = x[0, :N]
    return st(v)

words = json.load(open(os.path.join(ROOT, "voice", "words.json")))

# ---------------------------------------------------------------- helpers
def norm(x):
    x = np.asarray(x, float); m = np.max(np.abs(x)) or 1.0
    return x / m

def put(buf, x, t, db=0.0, p=0.0):
    x = norm(x) * dbg(db)
    place(buf, pan(x, p) if np.ndim(x) == 1 else x, t)

def m2f(m): return 440.0 * 2 ** ((m - 69) / 12)

# ---------------------------------------------------------------- music
E8 = 0.2           # jig eighth note (dotted quarter = 100 bpm), bar = 1.2 s
JIG = [[74, 78, 81, 81, 78, 74], [76, 79, 83, 81, 78, 74], [74, 78, 81, 86, 85, 83], [81, None, None, 79, 78, 76],
       [78, 81, 86, 86, 81, 78], [79, 83, 86, 88, 86, 83], [81, 78, 74, 76, 73, 69], [74, None, None, 74, None, None]]
CHORDS = {"D": [50, 54, 57], "G": [43, 47, 50], "A": [45, 49, 52], "Em": [40, 43, 47], "Dm": [50, 53, 57], "Bb": [46, 50, 53], "Gm": [43, 46, 50], "Am": [45, 48, 52], "C": [48, 52, 55]}
JIG_CH = ["D", "G", "D", "A", "D", "G", "A", "D"]

def jig(buf, t0, bars, transpose=0, melody=True, lead="fife", vel=0.7, minor=False):
    for k in range(bars):
        b = k % 8
        tb = t0 + k * 6 * E8
        ch = JIG_CH[b]
        if minor: ch = {"D": "Dm", "G": "Gm", "A": "A"}[ch]
        root = CHORDS[ch][0] + transpose - 12
        put(buf, I.brass(m2f(root), 0.34, vel=0.6, r=R, kind="tuba"), tb, -6)
        put(buf, I.brass(m2f(root + 7), 0.34, vel=0.5, r=R, kind="tuba"), tb + 3 * E8, -8)
        for e in (1, 2, 4, 5):
            for j, m in enumerate(CHORDS[ch]):
                put(buf, I.pluck(m2f(m + transpose + 12), vel=0.45, r=R, dur=0.35), tb + e * E8 + 0.004 * j, -17, -0.3 + 0.3 * j)
        if melody:
            notes = JIG[b]
            for e, m in enumerate(notes):
                if m is None: continue
                ln = 1
                while e + ln < 6 and notes[e + ln] is None: ln += 1
                mm = m + transpose - (1 if minor and (m % 12) in (6, 11) else 0)
                x = I.fife(m2f(mm), ln * E8 * 0.92, vel=vel, r=R) if lead == "fife" else I.glock(m2f(mm), vel=vel, r=R, dur=0.9)
                put(buf, x, tb + e * E8, -9 if lead == "fife" else -11, 0.15)

def pad(buf, t0, dur, ch, db=-12, transpose=0, warm=900.0):
    put(buf, I.pad([m2f(m + transpose) for m in CHORDS[ch]], dur, vel=0.5, r=R, att=0.5, rel=0.9, warm=warm), t0, db)

def build_music():
    m = np.zeros((2, N))
    # hook: low tension pulse into the flash (frame 130)
    for k in range(8): put(m, I.timpani(m2f(38), vel=0.35 + 0.06 * k, r=R), 0.2 + k * 0.5, -14)
    pad(m, 0.0, 4.4, "Dm", -15, -12)
    put(m, I.cymbal(vel=0.6, r=R), F(130) - 0.05, -16)
    # the jig: 1814, the brewery, the vat, Crick, the hoop, "no harm" (4.33 .. 31.8)
    jig(m, F(130), 23)
    # an hour later: tension bed + creeping heartbeat until the burst
    pad(m, F(953), F(1033) - F(953) + 0.4, "Dm", -14, -12, warm=600)
    for k in range(7): put(m, I.timpani(m2f(38), vel=0.4 + 0.08 * k, r=R), F(953) + 0.3 + k * 0.36, -12)
    # chaos: minor jig fragments + brass stabs + timpani (burst .. "St Giles")
    for k, ch in enumerate(["Dm", "Bb", "Gm", "A", "Dm", "Bb", "Gm", "A"]):
        tb = F(1040) + k * 1.2
        for j, mm in enumerate(CHORDS[ch]): put(m, I.brass(m2f(mm + 12), 0.5, vel=0.7, r=R, kind="horn" if j else "tuba"), tb, -10, -0.3 + 0.3 * j)
        put(m, I.timpani(m2f(38 if ch != "A" else 33), vel=0.7, r=R), tb, -9)
        put(m, I.snare(vel=0.4, r=R), tb + 0.6, -18)
    # "Wait." -> curious explanation tune (glock + plucks, G major), "You see," at 51.1
    put(m, I.glock(m2f(83), vel=0.6, r=R), F(1389), -12); put(m, I.glock(m2f(78), vel=0.5, r=R), F(1395), -13)
    CUR = [67, 71, 74, 71, 72, 76, 74, None, 67, 71, 74, 79, 78, 74, 76, None]
    for rep_ in range(4):
        t0 = F(1533) + rep_ * 3.2
        for k, n in enumerate(CUR):
            if n is not None: put(m, I.glock(m2f(n + 12), vel=0.45, r=R, dur=0.8), t0 + k * 0.2, -15, 0.2)
        for k, ch in enumerate(["G", "C", "G", "D"]):
            for j, mm in enumerate(CHORDS[ch]): put(m, I.pluck(m2f(mm + 12), vel=0.4, r=R, dur=0.6), t0 + k * 0.8 + 0.01 * j, -16, -0.2)
            put(m, I.brass(m2f(CHORDS[ch][0]), 0.3, vel=0.45, r=R, kind="tuba"), t0 + k * 0.8, -12)
    # "Luckily" sting up, "Unluckily" falls into the sombre bed (wake, inquest, families)
    for k, n in enumerate([74, 78, 81, 86]): put(m, I.glock(m2f(n + 12), vel=0.55, r=R), F(1946) + 0.08 * k, -12)
    pad(m, F(2020), F(2452) - F(2020), "Dm", -15, -12, warm=700)
    pad(m, F(2123), F(2258) - F(2123), "Bb", -19, -12, warm=700)
    pad(m, F(2258), F(2452) - F(2258), "Gm", -18, -12, warm=800)
    put(m, I.triangle(vel=0.5, r=R), F(2301), -16)
    for k, n in enumerate([62, 65, 69, 74, 72, 69]): put(m, I.musicbox(m2f(n + 12), vel=0.4, r=R), F(2125) + k * 1.4, -18)
    # the brewery's refund: cheeky tuba "oom-pah" + coin glocks
    for k, n in enumerate([50, 57, 50, 57, 50, 54, 57]): put(m, I.brass(m2f(n - 12), 0.18, vel=0.6, r=R, kind="tuba"), F(2485) + k * 0.24, -9)
    # concrete: gentle resolution (D major pad + slow fife phrase)
    pad(m, F(2553), F(2706) - F(2553) + 0.5, "D", -15, -12, warm=1100)
    for k, n in enumerate([74, 76, 78, 81, 78, 74]): put(m, I.fife(m2f(n), 0.75, vel=0.5, r=R), F(2560) + k * 0.8, -13)
    # callback: the jig returns, then the final chord + timpani on "disaster"
    jig(m, F(2706), 2, vel=0.55)
    for j, mm in enumerate(CHORDS["Dm"]): put(m, I.brass(m2f(mm + 12), 1.6, vel=0.8, r=R, kind="horn"), F(2841), -9, -0.3 + 0.3 * j)
    put(m, I.timpani(m2f(38), vel=1.0, r=R), F(2841), -6); put(m, I.cymbal(vel=0.8, r=R), F(2841), -12)
    return m

# ---------------------------------------------------------------- sfx
def build_sfx():
    s = np.zeros((2, N))
    def roar(t0, dur, db, close=1.0):
        x = S.water_bed(dur, R, close=close)
        x = np.stack([lp(x[0], 1800), lp(x[1], 1800)])  # porter is thicker than water
        e = np.ones(x.shape[1]); a = ns(0.25); e[:a] = np.linspace(0, 1, a); e[-ns(0.6):] *= np.linspace(1, 0, ns(0.6))
        place(s, norm(x) * e * dbg(db), t0)
    # hook
    put(s, S.creak(1.2, R, rate0=60, rate1=120), 0.0, -14)
    put(s, S.whoosh(0.35, R, f_lo=900, f_hi=3500), F(37) - 0.1, -16)
    put(s, S.clink(R, f0=420, dur=0.5), F(37) + 0.28, -10); put(s, S.clink(R, f0=300, dur=0.6), F(37) + 0.34, -12)
    roar(F(56), 4.4, -9)
    put(s, S.whoa(R), F(60), -14, -0.4); put(s, S.whoa(R), F(75), -16, 0.4)
    put(s, S.whoosh(0.6, R), F(128), -12)
    # town + yard ambience
    place(s, norm(S.breeze(F(510) - F(130), R, level=0.6)) * dbg(-30), F(130))
    put(s, S.bird_chirps(6.0, R, density=0.4), F(140), -26, 0.3)
    put(s, S.babble(5.0, R, 190, 1.0), F(150), -32, -0.3)
    put(s, S.bubbles(4.0, R, 18), F(392), -20)          # fermenting porter
    # the clock: half past four (one low bell)
    put(s, I.glock(m2f(55), vel=0.8, r=R, dur=2.5), F(515), -13)
    put(s, I.triangle(vel=0.3, r=R, f=880), F(515), -24)
    # the hoop slips (670) and lands (681)
    put(s, S.creak(0.7, R, rate0=90, rate1=160), F(650), -14)
    put(s, S.whoosh(0.3, R, f_lo=1200, f_hi=4000), F(668), -15)
    put(s, S.clink(R, f0=380, dur=0.7), F(681), -8); put(s, S.wood_crack(R), F(681), -20)
    # Crick strains at 700 lb, then walks
    put(s, S.creak(2.2, R, rate0=40, rate1=70), F(712), -18)
    put(s, S.oof(R, kind="oof"), F(745), -20)
    for k in range(5): put(s, S.stroll_step(R), F(796) + k * 0.28, -22)
    # an hour later: the vat strains
    place(s, norm(S.breeze(F(1033) - F(953), R, level=0.5)) * dbg(-30), F(953))
    for k in range(6): put(s, S.creak(0.6 + 0.1 * k, R, rate0=70 + 20 * k, rate1=140 + 30 * k), F(980) + k * 0.4, -18 + 1.5 * k)
    # BURST (1033)
    put(s, S.wood_crack(R), F(1033), -3); put(s, S.timber_tear(R), F(1033) + 0.03, -6)
    put(s, S.bolt_snap(R), F(1033) + 0.02, -9); put(s, S.splash_big(R), F(1035), -4)
    put(s, I.timpani(m2f(31), vel=1.0, r=R), F(1033), -4)
    roar(F(1036), 11.0, -8)
    # the vat next door (1074)
    put(s, S.wood_crack(R), F(1074), -6, 0.4); put(s, S.splash_big(R), F(1076), -8, 0.4)
    # the wall strains (1135..1176) and gives way
    for k in range(3): put(s, S.creak(0.5, R, rate0=50, rate1=90), F(1140) + k * 0.45, -15)
    put(s, S.timber_tear(R), F(1176), -5); put(s, S.wood_crack(R), F(1178), -6)
    for k in range(7): put(s, S.hammer_hit(R, big=1.0), F(1180) + k * 0.09 + 0.05 * R.random(), -12, R.uniform(-0.6, 0.6))
    put(s, S.splash_big(R), F(1180), -6)
    # the wave in the street: screams, roar, the crash into the houses (1311)
    put(s, S.whoa(R), F(1205), -12, -0.3); put(s, S.whoa(R), F(1230), -13, 0.3); put(s, S.oof(R, kind="oof"), F(1290), -15)
    put(s, S.babble(3.0, R, 230, 1.2), F(1220), -20)
    put(s, S.splash_big(R), F(1311), -5); put(s, S.wood_crack(R), F(1313), -9)
    roar(F(1311), 2.6, -10)
    # "Wait." -> silence; the missing ring creaks
    put(s, S.creak(1.0, R, rate0=80, rate1=110), F(1440), -18)
    # planks spread (1560..1590) and the hoops squeeze them (1659..1723)
    for k in range(6): put(s, S.hammer_hit(R, big=0.4), F(1560) + k * 0.12, -20, R.uniform(-0.5, 0.5))
    put(s, S.whoosh(1.2, R, f_lo=300, f_hi=1500), F(1659), -16)
    for k in range(7): put(s, S.clink(R, f0=500 + 40 * k, dur=0.4), F(1700) + k * 0.05, -15)
    put(s, S.creak(0.5, R, rate0=120, rate1=200), F(1723), -16)
    # the belt: pop (1819), belly out (1850..)
    put(s, S.clink(R, f0=900, dur=0.25), F(1819), -10); put(s, S.whoosh(0.25, R, f_lo=1500, f_hi=4500), F(1819), -14)
    put(s, I.brass(m2f(45), 0.7, vel=0.8, r=R, kind="tuba", scoop=-40, fall=-12), F(1852), -10)
    # replay burst (1900)
    put(s, S.wood_crack(R), F(1900), -6); put(s, S.splash_big(R), F(1902), -7)
    roar(F(1902), 1.8, -12)
    # aftermath: drips + slosh
    place(s, norm(S.water_bed(F(2123) - F(1946), R, close=0.4)) * dbg(-26), F(1946))
    put(s, S.bubbles(3.0, R, 6), F(1950), -24)
    # cellar: candles, then the pour (2190)
    put(s, S.bubbles(2.0, R, 3), F(2130), -30)
    roar(F(2190), F(2258) - F(2190) + 0.3, -16, close=1.2)
    # inquest: room tone, the gavel-like knock on "nobody was blamed"
    put(s, S.hammer_hit(R, big=0.5), F(2346), -16)
    # families: a moth flutter from the empty purse
    put(s, S.flag_flutter(0.8, R), F(2418), -24)
    # the refund: three bags thud (2499..) + coins
    for k in range(3): put(s, S.push_thump(R), F(2499 + k * 7) + 0.32, -10)
    for k in range(9): put(s, S.clink(R, f0=1800 + 200 * R.random(), dur=0.15), F(2508) + k * 0.06, -16, R.uniform(-0.5, 0.5))
    # later: workshop day ambience, the swap to concrete
    put(s, S.bird_chirps(4.0, R, density=0.4), F(2560), -28)
    put(s, S.whoosh(0.8, R), F(2640), -18)
    # callback
    put(s, S.clink(R, f0=420, dur=0.6), F(2718), -12)
    put(s, S.wood_crack(R), F(2841), -10); roar(F(2841), DUR - F(2841), -14)
    return s

# ---------------------------------------------------------------- mix
def speech_env():
    e = np.zeros(N)
    for w in words: e[ns(w["s"] - 0.08): ns(w["e"] + 0.12)] = 1
    e = ndimage.maximum_filter1d(e, ns(0.3))
    return ndimage.uniform_filter1d(e, ns(0.15))

def limiter(x, ceil_db=-1.2, look=0.003):
    c = dbg(ceil_db); n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    La = max(1, ns(look))
    g = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    g = ndimage.minimum_filter1d(g, ns(0.05), mode="nearest")
    g = np.minimum(ndimage.uniform_filter1d(g, 2 * La + 1, mode="nearest"), 1.0)
    return x * g[None, :], g

def main():
    v = load_voice()
    m = build_music(); s = build_sfx()
    room = make_ir(0.9, 3, hf=0.7)
    m = 0.85 * m + 0.25 * convolve_st(m, room)[:, :N]
    sp = speech_env()
    duck = dbg(-7.0 * sp)             # music sits under the voice, blooms in the gaps
    m = m * duck[None, :]
    sduck = dbg(-3.0 * sp); s = s * sduck[None, :]
    Lv = integrated(v)
    m *= dbg((Lv - 11.0) - integrated(m))     # bed ~11 LU under the voice
    s *= dbg((Lv - 12.0) - integrated(s))
    mix = v + m + s
    g = dbg(-14.5 - integrated(mix))
    mix, v, m, s = mix * g, v * g, m * g, s * g
    mix, gr = limiter(mix)
    fade = np.ones(N); fade[-ns(0.08):] = np.linspace(1, 0, ns(0.08))
    mix *= fade[None, :]
    out = os.path.join(HERE, "out"); os.makedirs(out, exist_ok=True)
    write_wav(os.path.join(out, "mix.wav"), mix); write_wav(os.path.join(out, "stem_voice.wav"), v); write_wav(os.path.join(out, "stem_music.wav"), m); write_wav(os.path.join(out, "stem_sfx.wav"), s)
    rep = f"mix {integrated(mix):.1f} LUFS, true peak {true_peak(mix):.1f} dBTP, limiter max GR {-20 * np.log10(gr.min()):.1f} dB; voice {integrated(v):.1f}, music {integrated(m):.1f}, sfx {integrated(s):.1f} LUFS; samples {mix.shape[1]} ({mix.shape[1] / SR:.3f} s)"
    print(rep)
    open(os.path.join(out, "report.txt"), "w").write(rep + "\n")

if __name__ == "__main__":
    main()
