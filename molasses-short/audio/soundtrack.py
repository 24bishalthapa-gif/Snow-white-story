# Soundtrack of "The Sticky Flood": the voice (gain only) + an original synthesized score that follows the story beats
# + synthesized SFX, music ducked under the speech (key = words.json). Master to -15 LUFS, peaks <= -1.2 dBTP.
# Writes mix.wav (48 kHz stereo, exactly DUR) and stems. Uses the bridge short's own DSP / instrument kit.
import json
import os
import subprocess
import sys
import numpy as np
from dsp import SR, ns, tt, dbg, rng, lp, hp, bp, colored, smooth_noise, fades, modal, pan, st, place, widen, make_ir, convolve_st, \
    integrated, true_peak, read_wav, write_wav, shape
from instruments import m2f, brass, glock, vibes, musicbox, pluck, pad, timpani, cymbal, snare, snare_roll, triangle
from sfx_gen import creak, clink, rattle, whoosh, wood_crack, bubbles, whoa, SMALLMETAL, TIMBER

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DUR = 1215 / 30.0
N = ns(DUR)
WORDS = json.load(open(os.path.join(ROOT, "voice", "words.json")))

# ---------------------------------------------------------------- voice
def voice():
    src = os.path.join(ROOT, "voice", "voice.mp3")
    wav = os.path.join(HERE, "_voice48.wav")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-ar", str(SR), "-ac", "1", wav], check=True)
    x, _ = read_wav(wav)
    v = np.zeros(N)
    v[: min(N, x.shape[1])] = x[0, :N]
    return st(v)


# ---------------------------------------------------------------- music
BPM = 104.0
BEAT = 60.0 / BPM
r = rng(19)

def chord(root, kind="m"):
    iv = {"m": [0, 3, 7], "M": [0, 4, 7], "dim": [0, 3, 6], "7": [0, 4, 7, 10], "sus": [0, 5, 7]}[kind]
    return [root + i for i in iv]

def music():
    m = np.zeros((2, N))
    def put(x, t, g=1.0, p=0.0):
        x = np.asarray(x)
        place(m, pan(x, p) if x.ndim == 1 else x, t, g)

    # D minor progression per bar (4 beats): Dm Bb Gm A
    prog = [(50, "m"), (46, "M"), (43, "m"), (45, "M")]
    def bar_chord(t):
        return prog[int(t / (4 * BEAT)) % 4]

    # --- hook 0-4.0: timpani roll + pizzicato ostinato + brass hit on "wave" (2.84) ---
    tt0 = 0.0
    while tt0 < 3.9:
        put(timpani(m2f(38), 0.25 + 0.25 * tt0 / 4, r, 0.5), tt0, 0.5)
        tt0 += 0.11
    k = 0
    while k * BEAT / 2 < 4.0:
        t = k * BEAT / 2
        root, _ = bar_chord(t)
        n = [62, 65, 69, 65][k % 4]
        put(pluck(m2f(n), 0.55, r, 0.4, 0.55), t, 0.7, -0.3)
        k += 1
    for nn in [38, 50, 57, 62]:
        put(brass(m2f(nn), 0.9, 0.9, r, "stab"), 2.80, 0.55, 0.0)
    put(cymbal(0.7, r, 2.0), 2.80, 0.35)
    put(timpani(m2f(38), 1.0, r, 2.0), 2.80, 0.9)

    # --- 4.0-12.5: the tank: walking tuba + pizz 8ths + glock motif, growing pad ---
    t = 4.0
    beat = 0
    while t < 12.4:
        root, kind = bar_chord(t - 4.0)
        bass = root - 12 + (7 if beat % 2 else 0)
        put(brass(m2f(bass), BEAT * 0.55, 0.55 + 0.25 * (t - 4) / 8.4, r, "tuba"), t, 0.55)
        for h in (0, 0.5):
            notes = chord(root + 12, kind)
            put(pluck(m2f(notes[(beat * 2 + int(h * 2)) % 3]), 0.5, r, 0.35, 0.5), t + h * BEAT, 0.45, 0.35)
        if beat % 4 == 0:
            put(pad([m2f(x) for x in chord(root + 12, kind)], 4 * BEAT + 0.2, 0.25 + 0.3 * (t - 4) / 8.4, r, 0.4, 0.5, 900), t, 0.6)
        beat += 1
        t += BEAT
    # glockenspiel motif (a little sinister march figure) on "massive steel tank" / "five stories tall"
    for i, (tm, nn) in enumerate([(6.62, 74), (6.95, 77), (7.25, 81), (7.66, 80), (8.10, 74), (8.48, 77), (8.98, 86)]):
        put(glock(m2f(nn), 0.6, r, 1.2), tm, 0.35, 0.2)
    # tension riser into "suddenly" (strings-like pad swell + snare roll), then a hard stop at 12.55
    put(pad([m2f(x) for x in [50, 57, 62, 63]], 3.0, 0.7, r, 2.6, 0.05, 1600, 12.0), 9.6, 0.7)
    for (ts, v) in snare_roll(10.2, 12.5, 0.15, 0.7, r, 26):
        put(snare(v, r, 0.15, 1.1, 1.0, True), ts, 0.28)

    # --- 13.2: the burst (score hit) and the chaos 13.2-20.6 ---
    for nn in [26, 38, 45, 50, 53]:
        put(brass(m2f(nn + 12), 1.4, 1.0, r, "stab", fall=-5), 13.2, 0.55)
    put(timpani(m2f(38), 1.0, r, 2.5), 13.2, 1.0)
    put(cymbal(1.0, r, 3.0), 13.2, 0.5)
    t, k = 13.85, 0
    while t < 20.55:
        root, kind = [(50, "m"), (51, "M"), (50, "m"), (49, "dim")][int((t - 13.85) / (2 * BEAT)) % 4]
        put(pluck(m2f(root + [0, 12, 7, 12][k % 4]), 0.7, r, 0.25, 0.7), t, 0.55, -0.25)
        if k % 2 == 0:
            put(brass(m2f(root - 12), BEAT * 0.45, 0.85, r, "tuba"), t, 0.6)
        if k % 4 == 2:
            put(snare(0.6, r, 0.25), t, 0.3)
        if k % 8 == 0:
            put(brass(m2f(root + 12), BEAT * 1.6, 0.8, r, "horn"), t, 0.35, 0.2)
            put(brass(m2f(root + 15 if kind != "M" else root + 16), BEAT * 1.6, 0.8, r, "horn"), t, 0.3, -0.2)
        k += 1
        t += BEAT / 2
    for ts in (17.95, 20.12):
        put(timpani(m2f(33), 1.0, r, 1.8), ts, 0.9)
        put(cymbal(0.8, r, 2.0, 0.8), ts, 0.3)

    # --- 20.6-22.85: "drowning twenty one people": hush, low pad only ---
    put(pad([m2f(x) for x in [38, 50, 53, 57]], 2.6, 0.55, r, 0.4, 1.2, 700), 20.55, 0.8)

    # --- 22.85-28.1: survivors / the smell: slow music-box waltz, slightly sour ---
    wal = [(62, 1), (65, 1), (69, 1), (68, 2), (65, 1), (64, 1), (62, 2), (61, 1), (62, 3)]
    t = 23.0
    for nn, d in wal:
        put(musicbox(m2f(nn + 12), 0.55, r, 1.4), t, 0.45, 0.15)
        t += d * 0.42
    t = 23.0
    while t < 28.0:
        root = 50 if int((t - 23) / 1.26) % 2 == 0 else 45
        put(pluck(m2f(root - 12), 0.5, r, 0.6, 0.3), t, 0.45)
        for h in (0.42, 0.84):
            put(pluck(m2f(root + 3 if root == 50 else root + 4), 0.3, r, 0.3, 0.4), t + h, 0.25, 0.3)
            put(pluck(m2f(root + 7), 0.3, r, 0.3, 0.4), t + h, 0.25, -0.3)
        t += 1.26
    put(pad([m2f(x) for x in [50, 53, 57]], 5.0, 0.3, r, 1.0, 1.0, 800), 23.0, 0.5)

    # --- 28.1-31.05: the company blames anarchists: sneaky tiptoe pizzicato + tuba ---
    t, k = 28.1, 0
    sneak = [50, 53, 50, 49, 50, 56, 55, 53]
    while t < 31.0:
        put(pluck(m2f(sneak[k % 8]), 0.6, r, 0.22, 0.6), t, 0.55, 0.3)
        if k % 2 == 0:
            put(brass(m2f(sneak[k % 8] - 24), BEAT * 0.3, 0.6, r, "tuba"), t, 0.45)
        k += 1
        t += BEAT / 2
    put(brass(m2f(62), 0.35, 0.7, r, "stab"), 29.30, 0.3, 0.3)  # "anarchists" sting
    put(brass(m2f(63), 0.35, 0.7, r, "stab"), 29.30, 0.25, -0.3)
    # 31.1 "the truth was simpler": stop, a single low note
    put(brass(m2f(38), 1.0, 0.6, r, "soft"), 31.12, 0.5)

    # --- 32.7-36.5: never built for it: ticking clock pizz + rising pad + creak hits ---
    t = 32.72
    while t < 36.45:
        put(pluck(m2f(81), 0.35, r, 0.12, 0.8), t, 0.35, 0.4)
        put(pluck(m2f(38), 0.5, r, 0.4, 0.3), t, 0.4)
        t += BEAT
    put(pad([m2f(x) for x in [50, 56, 62, 63]], 3.9, 0.55, r, 2.5, 0.4, 1200, 10.0), 32.7, 0.6)
    put(timpani(m2f(38), 0.9, r, 1.5), 34.88, 0.8)
    # --- 36.5-40.5: outro: resolve, light and wry ---
    for nn in [50, 57, 62, 65, 69]:
        put(brass(m2f(nn), 2.8, 0.6, r, "soft"), 36.52, 0.25)
    for i, nn in enumerate([74, 77, 81, 86, 81, 77, 74]):
        put(glock(m2f(nn), 0.55, r, 1.4), 36.55 + i * BEAT / 2, 0.35, 0.2 * (-1) ** i)
    put(pad([m2f(x) for x in [38, 50, 57, 62, 65]], 3.6, 0.45, r, 0.3, 2.0, 900), 36.52, 0.7)
    put(triangle(0.4, r, 2.0), 38.72, 0.25)
    put(timpani(m2f(38), 0.6, r, 2.0), 39.28, 0.5)
    return m


# ---------------------------------------------------------------- sfx
def rumble(dur, r, lo=40, hi=220, rate=2.0):
    n = ns(dur)
    x = lp(colored(n, r, 1.6), hi, 2)
    x = hp(x, lo, 2) * (0.7 + 0.3 * smooth_noise(n, r, rate))
    return x / (np.abs(x).max() + 1e-9)

def roar(dur, r):
    """the wave: low rumble + thick slosh + gloopy bubbles, swelling in"""
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.clip(t / 0.4, 0, 1) * np.clip((dur - t) / 0.6, 0, 1)
    y = rumble(dur, r) * 1.0
    y += bp(colored(n, r, 0.7), 150, 1400, 1) * (0.5 + 0.5 * smooth_noise(n, r, 3.0)) * 0.9
    y += bubbles(dur, r, 60, 120, 700, (0.02, 0.07)) * 0.8
    return y * env

def metal_creak(dur, r, a=1.0):
    return creak(dur, r, 30, 55, [(f * 0.55, q, g) for f, q, g in SMALLMETAL] + [(140, 20, 1.0), (260, 25, 0.8)], rough=0.2, noise=0.04) * a

def boom(r):
    d = 3.0
    t = tt(d)
    y = np.exp(-t / 0.45) * np.sin(2 * np.pi * np.cumsum(38 * (1 + 0.8 * np.exp(-t / 0.05))) / SR) * 2.5
    y += lp(r.standard_normal(len(t)), 900) * np.exp(-t / 0.15) * 1.6
    y += hp(r.standard_normal(len(t)), 2000) * np.exp(-t / 0.04) * 0.8
    ra = rattle(1.2, r, 120, np.exp(-np.linspace(0, 1, ns(1.2)) * 2.5), heavy=True)
    y[ns(0.05): ns(0.05) + len(ra)] += ra[: len(y) - ns(0.05)] * 0.7
    return fades(y, 0.0, 0.3)

def clank(r, f=300, d=0.7):
    y = modal(d, [(f, 0.8, 0.12), (f * 2.3, 0.6, 0.08), (f * 3.7, 0.4, 0.05), (f * 6.1, 0.25, 0.03)], r)
    y += lp(r.standard_normal(ns(d)), 600) * np.exp(-tt(d) / 0.03) * 0.8
    return y

def splat(r, big=1.0):
    d = 0.8
    t = tt(d)
    y = lp(r.standard_normal(len(t)), 700) * np.exp(-t / 0.06) * 1.2 * big
    y += np.exp(-t / 0.12) * np.sin(2 * np.pi * np.cumsum(70 * (1 + 0.6 * np.exp(-t / 0.02))) / SR) * 1.2 * big
    y += bubbles(d, r, 150, 150, 900, (0.015, 0.05), np.exp(-t / 0.25)) * 0.7
    return y

def pop(r):
    d = 0.18
    t = tt(d)
    return np.sin(2 * np.pi * np.cumsum(500 + 900 * np.exp(-t / 0.02)) / SR) * np.exp(-t / 0.03) * 0.8

def fuse(dur, r):
    n = ns(dur)
    x = bp(r.standard_normal(n), 2500, 9000, 2) * (0.6 + 0.4 * smooth_noise(n, r, 18))
    return x * np.clip(np.arange(n) / ns(0.05), 0, 1) * 0.25

def sfx():
    s = np.zeros((2, N))
    R = rng(5)
    def put(x, t, g=1.0, p=0.0):
        x = np.asarray(x)
        place(s, pan(x, p) if x.ndim == 1 else x, t, g)
    # hook: the wave roaring down the street + panicked shouts
    put(widen(roar(4.2, R), R, 13, 0.8), 0.0, 0.55)
    for tm, p in [(0.35, -0.4), (1.1, 0.5), (2.0, -0.2)]:
        put(whoa(R), tm, 0.35, p)
    put(whoosh(0.9, R, 0.55, 300, 2400, 0.9, 0.25, 0.2), 3.55, 0.45)   # into the flash at 4.0
    # side track at "35 miles per hour": roar passing + whooshes
    put(widen(roar(2.4, R), R, 13, 0.8), 4.0, 0.5)
    for tm in (4.35, 5.2, 5.95):
        put(whoosh(0.6, R, 0.25, 400, 2600, 0.8, 0.2, 0.3), tm, 0.35, -0.6)
    # the tank: low hum of the harbour, metal creaks, a ping
    put(widen(rumble(6.2, R, 30, 120, 0.4), R, 15, 0.6), 6.3, 0.12)
    put(metal_creak(1.4, R), 8.2, 0.5, -0.2)
    put(metal_creak(1.6, R), 9.6, 0.55, 0.2)
    put(metal_creak(1.2, R, 1.2), 11.0, 0.6, -0.1)
    for tm in (10.4, 11.3, 11.9, 12.3):
        put(clink(R, 2400, 0.15), tm, 0.25, 0.3)
    # burst
    put(widen(boom(R), R, 11, 0.7), 13.18, 0.95)
    put(rattle(2.0, R, 60, np.exp(-np.linspace(0, 1, ns(2.0)) * 2.0), heavy=True), 13.35, 0.4, 0.3)
    for tm in (13.6, 13.9, 14.25, 14.7):
        put(clank(R, R.uniform(220, 420), 0.6), tm, 0.3, R.uniform(-0.7, 0.7))
    # the wave sweeping the streets
    put(widen(roar(7.4, R), R, 13, 0.8), 13.4, 0.6)
    put(whoosh(1.2, R, 0.6, 250, 1800, 1.0, 0.4, 0.15), 15.9, 0.4)
    # crushing buildings
    put(wood_crack(R), 17.92, 0.55, -0.3)
    put(rattle(1.2, R, 80, np.exp(-np.linspace(0, 1, ns(1.2)) * 2.5), heavy=True), 18.0, 0.35, -0.2)
    # train: groan of the el, tip, crash + splat
    put(metal_creak(1.0, R, 1.3), 19.15, 0.55, -0.2)
    put(clank(R, 180, 1.0), 20.10, 0.7, 0.0)
    put(rattle(1.4, R, 90, np.exp(-np.linspace(0, 1, ns(1.4)) * 2.5), heavy=True), 20.12, 0.45)
    put(splat(R, 1.2), 20.14, 0.5)
    # drowning: slow gloop, quiet
    put(bubbles(2.2, R, 6, 120, 500, (0.03, 0.08)), 20.7, 0.5)
    # survivors: slow sticky gloops, a little wind
    put(bubbles(5.0, R, 4, 120, 450, (0.03, 0.08)), 23.0, 0.45)
    put(widen(bp(colored(ns(5.2), R, 0.5), 300, 2500, 1) * 0.15, R, 12, 0.7), 22.9, 0.5)
    # anarchist bomb thought: pop in, fuse hiss, puff out
    put(pop(R), 29.25, 0.45, 0.3)
    put(fuse(1.75, R), 29.3, 0.6, 0.3)
    put(pop(R), 31.0, 0.35, 0.3)
    put(whoosh(0.4, R, 0.08, 600, 3000, 0.7, 0.12, 0.3), 31.0, 0.2, 0.3)
    # flashback: creaks and popping rivets
    put(metal_creak(1.5, R, 1.1), 32.9, 0.5, -0.2)
    put(metal_creak(1.3, R, 1.2), 33.9, 0.5, 0.2)
    for tm in (34.85, 35.05, 35.25):
        put(clink(R, 3100, 0.2), tm, 0.5, R.uniform(-0.5, 0.5))
        put(clank(R, 520, 0.3), tm, 0.25)
    # outro: harbour air
    put(widen(bp(colored(ns(4.2), R, 0.5), 250, 2200, 1) * 0.15, R, 12, 0.7), 36.3, 0.6)
    # transition whooshes on the big cuts
    for tm in (12.95, 14.2, 22.75, 32.55):
        put(whoosh(0.5, R, 0.35, 400, 2400, 0.8, 0.12, 0.2), tm, 0.18)
    return s


# ---------------------------------------------------------------- mix
def speech_env():
    e = np.zeros(N)
    for w in WORDS:
        a, b = ns(max(0, w["s"] - 0.08)), ns(min(DUR, w["e"] + 0.18))
        e[a:b] = 1
    k = ns(0.12)
    win = np.hanning(2 * k + 1)
    e = np.convolve(e, win / win.sum(), "same")
    return np.clip(e, 0, 1)

def main():
    v = voice()
    mu = music()
    fx = sfx()
    # light hall on the music and a touch on the fx
    ir = make_ir(1.4, 3)
    mu = 0.82 * mu + 0.18 * convolve_st(mu, ir)[:, :N]
    fx = 0.9 * fx + 0.1 * convolve_st(fx, ir)[:, :N]
    # levels relative to the voice: music bed ~ -11 LU, ducked 5 dB under speech; fx ~ -6 dB
    Lv = integrated(v)
    mu *= dbg(Lv - 11.0 - integrated(mu))
    fx *= dbg(Lv - 7.0 - integrated(fx))
    duck = dbg(-5.0 * speech_env())
    mu *= duck[None, :]
    fx *= dbg(-2.0 * speech_env())[None, :]
    mix = v + mu + fx
    mix *= dbg(-15.0 - integrated(mix))
    # soft limiter for <= -1.2 dBTP
    ceil = dbg(-1.5)
    mix = np.where(np.abs(mix) > ceil * 0.8, np.sign(mix) * (ceil * 0.8 + (ceil * 0.2) * np.tanh((np.abs(mix) - ceil * 0.8) / (ceil * 0.2))), mix)
    mix = fades(mix, 0.002, 0.4)
    print("LUFS", round(integrated(mix), 2), "TP", round(true_peak(mix), 2), "voice", round(integrated(v), 1))
    write_wav(os.path.join(HERE, "mix.wav"), mix)
    write_wav(os.path.join(HERE, "stem_music.wav"), mu)
    write_wav(os.path.join(HERE, "stem_sfx.wav"), fx)

if __name__ == "__main__":
    main()
