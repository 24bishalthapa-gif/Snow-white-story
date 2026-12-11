# Soundtrack of "The Girl Who Broke the Mirror": an original synthesized score (music box, glockenspiel, pizzicato
# strings, pads, low brass, timpani) in sections that follow the shots, procedural SFX on every story beat, and the
# final mix: voice (gain only) + music ducked under the voice + SFX, mastered to -14 LUFS / <= -1 dBTP, 48 kHz stereo,
# exactly the video length. Uses the bridge short's own DSP kit (dsp.py, instruments.py, sfx_gen.py).
# Usage: python soundtrack.py   (reads ../voice/voice.wav + lines.json, writes ../public/mix.wav + stems)
import os, json
import numpy as np
from scipy import signal
from dsp import SR, TAU, ns, tt, rng, dbg, lp, hp, bp, peq, colored, fades, place, pan, st, widen, make_ir, convolve_st, integrated, true_peak, read_wav, write_wav, modal, phase
import instruments as I
import sfx_gen as G

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DUR = 1971 / 30
N = ns(DUR)
R = rng(11)
F = lambda fr: fr / 30.0  # frame -> seconds

# story beats (seconds), mirrored from src/story.ts K
K = dict(withRock=F(76), flash=F(104), fairest=F(186), answer=F(232), zip=F(303), guards=F(455), lookAway=F(561), dive=F(618),
         nose=F(694), chairs=F(795), beds=F(832), dwarfs=F(868), knocks=[F(913), F(924), F(935)], glowed=F(1028), black=F(1062),
         fruit=F(1110), slap=F(1200), melt=F(1245), queen=F(1282), obviously=F(1312), hissed=F(1431), fairest2=F(1479), pick=F(1530),
         swing=F(1582), smash=F(1611), rip=F(1693), noCurse=F(1788), noCrown=F(1812), quiet=F(1837), girl=F(1878))
CUTS = [F(x) for x in (108, 280, 368, 455, 503, 594, 648, 735, 795, 908, 958, 1168, 1240, 1342, 1526, 1580, 1784)]

m2f = I.m2f
def note_buf(fn, *a, **k):
    return fn(*a, **k)


# ================================================================ music
def music():
    out = np.zeros((2, N))
    def put(x, t, g=1.0, p=0.0):
        x = np.asarray(x)
        place(out, pan(x, p) if x.ndim == 1 else x, t, g)

    # A. hook (0 - 3.6): low drone + music-box glints
    put(I.pad([m2f(38), m2f(45), m2f(50)], 3.4, 0.6, R, att=0.4, rel=0.4, warm=500), 0.0, 0.9)
    for i, (m, t) in enumerate([(74, 0.3), (77, 0.9), (81, 1.5), (80, 2.1)]):
        put(I.musicbox(m2f(m), 0.55, R, 1.4), t, 0.8, -0.3 + 0.2 * i)
    # glock run into the flash
    for i in range(8):
        put(I.glock(m2f(74 + [0, 2, 5, 7, 9, 12, 14, 17][i]), 0.5, R, 0.9), K["withRock"] + 0.05 + i * 0.06, 0.5, 0.4 - 0.1 * i)

    # B. castle waltz (3.6 - 9.3), D minor, 3/4 at 0.42 s / beat
    b = 0.42
    t0 = 3.6
    chords = [[38, 50, 53, 57], [38, 50, 53, 57], [34, 50, 53, 58], [33, 49, 52, 57]]
    mel = [69, 70, 69, 65, 62, 65, 67, 65, 64, 61, 64, 69]
    for bar in range(4):
        tb = t0 + bar * 3 * b
        ch = chords[bar % 4]
        put(I.pluck(m2f(ch[0]), 0.9, R, 1.0, bright=0.3), tb, 0.9, -0.1)
        for k in (1, 2):
            for m in ch[1:]:
                put(I.pluck(m2f(m), 0.5, R, 0.5, bright=0.35), tb + k * b, 0.45, 0.2)
        for k in range(3):
            put(I.glock(m2f(mel[(bar * 3 + k) % len(mel)] + 12), 0.45, R, 1.0), tb + k * b, 0.35, 0.3)
    put(I.pad([m2f(50), m2f(53), m2f(57)], 3.9, 0.35, R, att=0.8, rel=0.6, warm=700), t0, 0.6)
    # stinger on "did not like the answer"
    for m in (38, 44, 50):
        put(I.brass(m2f(m), 0.9, 0.9, R, kind="stab"), K["answer"], 0.7, 0.0)
    put(I.timpani(m2f(38), 0.9, R, 2.0), K["answer"], 0.9)
    put(I.cymbal(0.35, R, 1.6), K["answer"], 0.35)

    # C. chase (10.1 - 16.8): pizzicato running 8ths at 0.2 s in D minor + light snare
    t0, e = K["zip"] + 0.1, 0.2
    run_notes = [62, 65, 69, 65, 62, 65, 69, 72, 70, 67, 64, 67, 70, 67, 64, 61]
    n8 = int((16.8 - t0) / e)
    for i in range(n8):
        tm = t0 + i * e
        put(I.pluck(m2f(run_notes[i % 16]), 0.6, R, 0.4, bright=0.55), tm, 0.55, 0.25)
        if i % 4 == 0:
            put(I.pluck(m2f([38, 38, 34, 33][(i // 16) % 4]), 0.9, R, 0.8, bright=0.25), tm, 0.8, -0.2)
        if i % 2 == 1:
            put(I.snare(0.25, R, 0.2), tm, 0.25, 0.1)
    # D. flowers (16.8 - 19.8): shimmering vibes chord, darkens when they turn black
    for i, m in enumerate([74, 78, 81, 85, 86, 85, 81, 78]):
        put(I.vibes(m2f(m), 0.45, R, 1.6), 16.8 + i * 0.22, 0.45, -0.4 + 0.1 * i)
    for i, m in enumerate([73, 70, 66, 61]):
        put(I.pluck(m2f(m - 12), 0.7, R, 0.7, bright=0.3), K["lookAway"] + i * 0.13, 0.7, 0.0)
    put(I.pad([m2f(37), m2f(44)], 1.6, 0.5, R, att=0.1, rel=0.5, warm=400), K["lookAway"], 0.7)
    # E. log + boots (19.8 - 24.5): sneaky staccato low pizz in the gaps, held breath on "nose"
    for i in range(14):
        tm = 20.9 + i * 0.3
        if tm > K["nose"] - 0.1:
            break
        put(I.pluck(m2f([38, 45, 41, 45][i % 4]), 0.6, R, 0.35, bright=0.2), tm, 0.55, -0.1)
    put(I.pad([m2f(62), m2f(63)], 1.6, 0.25, R, att=0.4, rel=0.4, warm=1500), K["nose"], 0.35)

    # F. cottage (24.5 - 30.3): light F major music-box waltz
    t0, b = 24.4, 0.36
    melF = [72, 77, 81, 79, 77, 76, 77, 72, 74, 76, 77, 79, 81, 84, 81, 77]
    bassF = [41, 41, 46, 48]
    for i in range(16):
        tm = t0 + i * b
        put(I.musicbox(m2f(melF[i]), 0.55, R, 1.2), tm, 0.55, 0.3)
        if i % 3 == 0:
            put(I.pluck(m2f(bassF[(i // 3) % 4]), 0.7, R, 0.7, bright=0.3), tm, 0.65, -0.2)
    for tm, m in ((K["chairs"] + 0.15, 84), (K["beds"] + 0.1, 86)):
        put(I.glock(m2f(m), 0.55, R, 1.2), tm, 0.45, 0.3)
    # "zero dwarfs": a deflated two-note muted brass
    put(I.brass(m2f(55), 0.3, 0.5, R, kind="soft"), K["dwarfs"] + 0.55, 0.45)
    put(I.brass(m2f(52), 0.6, 0.5, R, kind="soft", fall=-60), K["dwarfs"] + 0.9, 0.45)

    # G. apple (31.9 - 39): suspense tremolo pad, shimmer on "glowed", dark boom on "pitch black"
    trem = lambda t: 0.75 + 0.25 * np.sin(TAU * 7 * t)
    put(I.pad([m2f(50), m2f(53), m2f(56)], 5.0, 0.5, R, att=0.8, rel=0.8, warm=800, trem=trem), 32.0, 0.6)
    for i in range(10):
        put(I.glock(m2f([86, 89, 93, 98][i % 4]), 0.4, R, 0.9), K["glowed"] + 0.05 + i * 0.07, 0.4, -0.3 + 0.07 * i)
    put(I.timpani(m2f(33), 0.9, R, 2.2), K["black"] + 0.05, 0.8)
    put(I.pad([m2f(33), m2f(39)], 1.4, 0.6, R, att=0.05, rel=0.5, warm=300), K["black"] + 0.05, 0.6)
    put(I.pluck(m2f(57), 0.6, R, 0.8, bright=0.2), K["fruit"] + 1.5, 0.6)  # deadpan
    # H. reveal (41.5 - 44.7): magic descent, brass chord on the Queen, deadpan pluck on "obviously"
    for i in range(10):
        put(I.vibes(m2f(86 - i * 2), 0.4, R, 1.0), K["melt"] + i * 0.06, 0.4, 0.4 - 0.08 * i)
    for m in (38, 45, 50, 53, 56):
        put(I.brass(m2f(m), 1.1, 0.85, R, kind="horn"), K["queen"], 0.55)
    put(I.cymbal(0.5, R, 2.0), K["queen"], 0.4)
    put(I.timpani(m2f(38), 0.9, R, 2.0), K["queen"], 0.8)
    put(I.pluck(m2f(62), 0.6, R, 0.6, bright=0.2), K["obviously"] + 0.75, 0.55)

    # I. chamber (44.7 - 52.7): dark drone + heartbeat timpani, rising
    put(I.pad([m2f(26), m2f(33), m2f(38)], 7.8, 0.65, R, att=1.5, rel=0.8, warm=350), 44.8, 0.85)
    for i in range(12):
        tm = 45.0 + i * 0.66
        if tm > 52.5:
            break
        put(I.timpani(m2f(38), 0.45 + 0.04 * i, R, 1.2), tm, 0.5)
    put(I.pad([m2f(62), m2f(63), m2f(66)], 3.0, 0.3, R, att=0.6, rel=0.4, warm=2000), K["hissed"], 0.3)
    put(I.glock(m2f(81), 0.6, R, 1.2), K["pick"] + 0.45, 0.5)
    # J. smash: huge chord, then the magic rips out (rising glock swirl)
    for m in (38, 50, 57, 62, 66, 69):
        put(I.brass(m2f(m), 1.6, 0.95, R, kind="horn"), K["smash"], 0.55)
    put(I.timpani(m2f(38), 1.0, R, 2.5), K["smash"], 1.0)
    put(I.pad([m2f(50), m2f(54), m2f(57), m2f(62)], 2.5, 0.5, R, att=0.05, rel=1.2, warm=1200), K["smash"] + 0.05, 0.6)
    for i in range(24):
        put(I.glock(m2f(62 + (i * 5) % 26), 0.35, R, 0.8), K["rip"] + i * 0.1, 0.3, np.sin(i))
    # K. golden ending (59.4 - 65.7): warm D major, harp-like plucks, music box theme
    t0, b = 59.5, 0.42
    prog = [[50, 54, 57, 62], [55, 59, 62, 67], [47, 54, 59, 62], [57, 61, 64, 69], [50, 54, 57, 62]]
    for k, ch in enumerate(prog):
        tb = t0 + k * 3 * b * (1.0 if k < 4 else 1.0)
        put(I.pad([m2f(m) for m in ch], 3 * b + 0.2, 0.4, R, att=0.4, rel=0.9 if k < 4 else 2.0, warm=900), tb, 0.55)
        for i, m in enumerate(ch + [ch[1] + 12, ch[2] + 12]):
            put(I.pluck(m2f(m), 0.5, R, 1.2, bright=0.45), tb + i * 0.07, 0.4, -0.5 + 0.18 * i)
    melD = [74, 76, 78, 81, 78, 76, 74, 81, 83, 81, 78, 74, 76, 74]
    for i, m in enumerate(melD):
        put(I.musicbox(m2f(m), 0.5, R, 1.4), t0 + 0.84 + i * b, 0.5, 0.25)
    put(I.glock(m2f(86), 0.6, R, 2.0), DUR - 1.2, 0.5)
    # gentle hall
    ir = make_ir(1.6, 5, hf=1.4)
    wet = convolve_st(out, ir)
    return out + 0.22 * wet


# ================================================================ SFX
def sfx():
    out = np.zeros((2, N))
    def put(x, t, g=1.0, p=0.0):
        x = np.asarray(x)
        place(out, pan(x, p) if x.ndim == 1 else x, t, g)
    def sparkle(t, n=8, g=0.35, lo=2200, hi=6000):
        for i in range(n):
            f = np.exp(R.uniform(np.log(lo), np.log(hi)))
            put(modal(0.5, [(f, 1.0, 0.18), (f * 2.76, 0.3, 0.06)], R), t + i * R.uniform(0.02, 0.06), g * R.uniform(0.5, 1.0), R.uniform(-0.6, 0.6))
    def thump(f0=90, dur=0.4, tau=0.06):
        t = tt(dur)
        return np.exp(-t / tau) * np.sin(phase(f0 * (1 + 0.6 * np.exp(-t / 0.01)))) + lp(R.standard_normal(len(t)), 900) * np.exp(-t / 0.012) * 0.6
    def knock():
        t = tt(0.25)
        return modal(0.25, [(R.uniform(160, 200), 1.0, 0.05), (R.uniform(420, 520), 0.6, 0.025), (R.uniform(900, 1100), 0.3, 0.01)], R) + hp(R.standard_normal(len(t)), 2000) * np.exp(-t / 0.002) * 0.4
    def poof(dur=0.7):
        t = tt(dur)
        return bp(R.standard_normal(len(t)), 300, 2500, 1) * np.exp(-t / 0.18) * (1 - np.exp(-t / 0.01))
    def slap():
        t = tt(0.3)
        return bp(R.standard_normal(len(t)), 800, 7000, 2) * np.exp(-t / 0.018) * 1.4 + np.exp(-t / 0.03) * np.sin(TAU * 180 * t) * 0.6
    def shatter():
        n = ns(3.0); y = np.zeros(n); t = np.arange(n) / SR
        y += bp(R.standard_normal(n), 1500, 12000, 2) * np.exp(-t / 0.25) * 0.8
        for i in range(160):
            tm = abs(R.normal(0, 0.35)) + (0.0 if i < 20 else R.uniform(0, 1.6))
            f = np.exp(R.uniform(np.log(1800), np.log(9000)))
            G._place_mono(y, modal(0.4, [(f, 1.0, 0.06), (f * 2.4, 0.4, 0.02)], R) * R.uniform(0.15, 0.6) * np.exp(-tm / 0.9), tm)
        y += np.exp(-t / 0.25) * np.sin(phase(55 * (1 + 0.5 * np.exp(-t / 0.02)))) * 1.2
        return y
    def hiss(dur):
        t = tt(dur)
        e = np.minimum(1, t / 0.2) * np.minimum(1, (dur - t) / 0.3)
        return bp(R.standard_normal(len(t)), 3000, 9000, 2) * e * (0.6 + 0.4 * np.sin(TAU * 3.2 * t))
    def zipper():
        t = tt(0.45)
        f = 600 * 2 ** (4 * t / 0.45)
        return np.sin(phase(f)) * np.exp(-t / 0.2) * 0.4 + G.whoosh(0.45, R, peak=0.12, f_lo=800, f_hi=5000, tail=0.15)
    def step(hard=0.6):
        t = tt(0.12)
        return (lp(R.standard_normal(len(t)), 1800) * np.exp(-t / 0.02) + np.exp(-t / 0.03) * np.sin(TAU * R.uniform(90, 130) * t)) * hard

    # whooshes on the big cuts
    for c in CUTS:
        put(G.whoosh(0.6, R, peak=0.3, f_lo=300, f_hi=1800, tail=0.2), c - 0.3, 0.25, R.uniform(-0.4, 0.4))
    # hook: rock sparkle, flash shing
    sparkle(K["withRock"], 6, 0.3)
    put(G.whoosh(0.8, R, peak=0.6, f_lo=1200, f_hi=7000, tail=0.15), K["flash"] - 0.6, 0.4)
    # castle: mirror chime on "fairest", angry stomp on "answer"
    sparkle(K["fairest"] - 0.1, 10, 0.3)
    put(thump(70, 0.5, 0.08), K["answer"], 0.8)
    # zip out of the window + poof
    put(zipper(), K["zip"] - 0.05, 0.7, 0.4)
    put(poof(), K["zip"], 0.35)
    # running footsteps (12.3 - 15.1), 3.3 steps/s
    tm = 12.3
    while tm < 15.1:
        put(step(0.35), tm, 0.5, 0.0); tm += 0.3
    # guards hopping: boot thumps + armour clinks
    for i in range(14):
        tm = 15.2 + i * 0.11 + R.uniform(0, 0.04)
        put(G.boot(R, 0.6) * 0.5, tm, 0.5, R.uniform(-0.5, 0.5))
        put(G.clink(R), tm + 0.02, 0.25, R.uniform(-0.6, 0.6))
    # flowers: soft glow hum, then poofs as they turn black
    t = tt(1.9); put(np.sin(TAU * 880 * t) * 0.05 * np.minimum(1, t / 0.4) * np.minimum(1, (1.9 - t) / 0.3), 16.8, 0.5)
    for i in range(5):
        put(poof(0.4), K["lookAway"] + 0.08 + i * 0.07, 0.25, -0.6 + 0.3 * i)
    # run + dive into the log: whoosh, hollow wooden bonk
    tm = 19.85
    while tm < K["dive"]:
        put(step(0.35), tm, 0.5); tm += 0.28
    put(G.whoosh(0.5, R, peak=0.25, f_lo=500, f_hi=2500), K["dive"] - 0.1, 0.5, 0.3)
    put(modal(0.6, [(140, 1.0, 0.12), (310, 0.5, 0.08), (620, 0.25, 0.04)], R), K["dive"] + 0.38, 0.9)
    # guard boots marching past the log (2 steps/s, closest at "nose")
    for i in range(10):
        tm = 21.65 + i * 0.5
        d = abs(tm - K["nose"])
        g = 0.9 * np.exp(-d / 1.2) + 0.15
        put(G.boot(R, 1.0), tm, g, np.clip((tm - K["nose"]) * 0.4, -0.8, 0.8))
        put(G.rattle(0.15, R, 40) * 0.3, tm, g * 0.5, 0.0)
    # cottage: walking steps on dirt, a tiny squeak on "chairs", a creak on "beds"
    for i in range(6):
        put(step(0.25), 24.6 + i * 0.32, 0.4)
    put(G.creak(0.5, R, 160, 240), K["beds"] + 0.2, 0.2) if hasattr(G, "creak") else None
    # knocks
    for k in K["knocks"]:
        put(knock(), k, 1.1, -0.3)
        put(thump(85, 0.3, 0.04), k, 0.4, -0.3)
    # door creak open into the apple scene
    put(G.creak(0.8, R, 90, 160), F(958) - 0.2, 0.25, -0.2)
    # glowing apple hum + sparkles; pitch black: low swell
    t = tt(4.0); put((np.sin(TAU * 1320 * t) + 0.5 * np.sin(TAU * 1980 * t)) * 0.04 * np.minimum(1, t / 0.2) * np.minimum(1, (4.0 - t) / 0.5), K["glowed"], 0.6, 0.2)
    sparkle(K["glowed"], 12, 0.3, 3000, 8000)
    # slap
    put(G.whoosh(0.3, R, peak=0.22, f_lo=900, f_hi=4000, tail=0.06), K["slap"] - 0.24, 0.5)
    put(slap(), K["slap"], 1.0, 0.1)
    put(G.whoosh(0.7, R, peak=0.15, f_lo=600, f_hi=3000, tail=0.3), K["slap"] + 0.03, 0.4, -0.5)
    put(modal(0.3, [(420, 1.0, 0.04), (900, 0.5, 0.02)], R), K["slap"] + 0.75, 0.25, -0.8)  # distant bonk
    # cloak melts: smoke hiss + magic
    put(hiss(1.4) * 0.6 + 0, K["melt"], 0.45)
    put(poof(1.2), K["melt"] + 0.2, 0.5)
    sparkle(K["queen"], 10, 0.35)
    # chamber: echoing footsteps on stone, mirror hiss
    for i in range(int((K["hissed"] - 44.9) / 0.42)):
        put(step(0.5) * 0.8, 44.9 + i * 0.42, 0.6, 0.15 * np.sin(i))
    put(hiss(2.9), K["hissed"] - 0.05, 0.55)
    put(lp(hiss(2.9), 1500), K["hissed"] - 0.05, 0.8)
    # pick up the rock: gravel scrape + a small ding
    t = tt(0.5); put(bp(R.standard_normal(len(t)), 800, 5000, 1) * np.exp(-t / 0.15) * (0.5 + 0.5 * np.sign(np.sin(TAU * 18 * t))), K["pick"], 0.4)
    put(modal(0.4, [(4200, 1.0, 0.12)], R), K["pick"] + 0.45, 0.25, 0.3)
    # the swing, the smash
    put(G.whoosh(0.7, R, peak=0.3, f_lo=300, f_hi=2600, tail=0.15), K["swing"] - 0.05, 0.8, 0.2)
    put(shatter(), K["smash"], 1.0)
    put(I.cymbal(0.8, R, 2.6), K["smash"], 0.5)
    # magic ripping out: rising sweep + crackle; crown pop + clatter
    t = tt(2.6); f = 200 * 2 ** (3.0 * t / 2.6)
    put(np.sin(phase(f)) * 0.25 * np.minimum(1, t / 0.2) * np.minimum(1, (2.6 - t) / 0.5) + hiss(2.6) * 0.4, K["rip"], 0.6)
    for i in range(30):
        put(G.clink(R, R.uniform(2500, 7000)) * 0.4, K["rip"] + R.uniform(0, 2.4), 0.3, R.uniform(-0.7, 0.7))
    put(modal(0.6, [(1800, 1.0, 0.2), (4300, 0.5, 0.08)], R), K["rip"] + 0.73, 0.4)  # crown pop
    for k, tm in enumerate((K["rip"] + 1.5, K["rip"] + 1.75, K["rip"] + 1.9)):
        put(G.clink(R, 2200 - 300 * k, 0.2), tm, 0.5 - 0.12 * k, -0.4)
    # golden forest: birds
    for i in range(9):
        tm = 59.6 + i * 0.65 + R.uniform(0, 0.3)
        t = tt(0.18); fq = R.uniform(2800, 4200)
        put(np.sin(phase(fq * (1 + 0.25 * np.sin(TAU * 18 * t)))) * np.sin(np.pi * t / 0.18) * 0.12, tm, 0.5, R.uniform(-0.8, 0.8))
    # rock toss: soft catches every 34 f from "girl"
    tm = K["girl"] - 0.2 + 34 / 30
    while tm < DUR - 0.2:
        put(modal(0.15, [(900, 1.0, 0.03), (1900, 0.4, 0.01)], R) + lp(R.standard_normal(ns(0.15)), 1200) * np.exp(-tt(0.15) / 0.01) * 0.4, tm, 0.25)
        tm += 34 / 30
    return out


def mix():
    v, sr = read_wav(os.path.join(ROOT, "voice", "voice.wav"))
    v = signal.resample_poly(v[0], 2, 1)
    voice = np.zeros(N); voice[:min(N, len(v))] = v[:N]
    mus, fx = music(), sfx()
    # level: voice to -16 LUFS integrated, music bed -10 LU under it before ducking (+3 dB standard), SFX at -6 dB
    voice *= dbg(-16 - integrated(voice))
    # per-section music rides (dB) so the quieter cues sit at the same level under the voice
    pts = [(0, 0), (9.3, 0), (10.0, 5), (16.6, 5), (17.0, 3), (19.7, 3), (20.2, 8), (24.3, 8), (24.6, 3), (31.8, 3), (32.2, 5), (38.9, 5),
           (39.2, 0), (44.6, 0), (44.9, 2), (52.6, 2), (52.8, -2), (59.3, -2), (59.5, 6), (DUR, 6)]
    ride = dbg(np.interp(np.arange(N) / SR, [p[0] for p in pts], [p[1] for p in pts]))
    mus *= ride[None, :]
    mus *= dbg(-26 + 3 - integrated(mus))
    fx *= dbg(-6) * dbg(-16 - 3 - integrated(fx))
    # duck the music under the voice (-5 dB), envelope from the voice itself
    env = np.abs(voice)
    env = signal.filtfilt(*signal.butter(1, 4 / (SR / 2)), env)
    on = np.clip(env / (np.percentile(env[env > 1e-4], 50) + 1e-9), 0, 1)
    duck = dbg(-5 * on)
    mus *= duck[None, :]
    out = st(voice) + mus + fx
    out *= dbg(-14 - integrated(out))
    # soft limiter: peak <= -1.2 dBTP
    ceil = dbg(-1.4)
    pk = np.max(np.abs(out), axis=0)
    g = np.minimum(1, ceil / np.maximum(pk, 1e-9))
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    g = uniform_filter1d(minimum_filter1d(g, 480), 480)
    out *= g[None, :]
    out = fades(out, 0.01, 0.6)
    os.makedirs(os.path.join(ROOT, "public"), exist_ok=True)
    write_wav(os.path.join(ROOT, "public", "mix.wav"), out)
    write_wav(os.path.join(HERE, "stem_music.wav"), mus, 16)
    write_wav(os.path.join(HERE, "stem_sfx.wav"), fx, 16)
    print("integrated", round(integrated(out), 2), "LUFS, true peak", round(true_peak(out), 2), "dBTP, dur", out.shape[1] / SR)


if __name__ == "__main__":
    mix()
