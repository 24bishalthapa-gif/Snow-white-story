# Paper foley for the Case Files: the channel's signature sounds, made in code (numpy + scipy, no samples).
#   python3 paper_sfx.py [out_dir]      -> one WAV per sound plus reel.wav (all of them in a row, to listen)
# Use them from a project's mixer like the other effects: place(buf, sound, t, gain), kept well under the voice.
import os
import sys
import numpy as np
from dsp import SR, ns, tt, rng, lp, hp, bp, reson, colored, smooth_noise, ramp, fades, modal, curve, st, write_wav


def norm(x, peak=0.9):
    return x / (np.max(np.abs(x)) + 1e-9) * peak


def card_slide(r, dur=0.45):
    """a card pushed across the desk: dry paper friction, brighter in the middle of the move"""
    n = ns(dur)
    env = curve(n, [(0, 0), (0.06, 0.8), (dur * 0.55, 1.0), (dur, 0)])
    grit = smooth_noise(n, r, 60) * 0.5 + 0.75
    x = bp(colored(n, r, slope=-0.5), 1800, 7500) * env * grit
    return fades(norm(x, 0.7))


def card_drop(r):
    """a card landing flat: soft air puff and a papery tap"""
    puff = lp(colored(ns(0.09), r), 900) * np.exp(-tt(0.09) / 0.025)
    tap = bp(colored(ns(0.05), r), 1500, 6000) * np.exp(-tt(0.05) / 0.008)
    x = np.zeros(ns(0.12)); x[:len(puff)] += puff * 0.8; x[ns(0.004):ns(0.004) + len(tap)] += tap
    return fades(norm(x, 0.8))


def stamp(r):
    """a rubber stamp hitting a card on a wooden desk: wood thud, rubber smack, a tiny ink peel as it lifts"""
    thud = modal(0.35, [(95, 1.0, 0.07), (180, 0.6, 0.05), (410, 0.25, 0.03), (760, 0.1, 0.02)], r)
    smack = bp(colored(ns(0.06), r), 400, 3500) * np.exp(-tt(0.06) / 0.012)
    peel = bp(colored(ns(0.12), r), 2500, 9000) * curve(ns(0.12), [(0, 0), (0.03, 1), (0.12, 0)]) * 0.25
    x = np.zeros(ns(0.6))
    x[:len(thud)] += thud; x[:len(smack)] += smack * 0.9; x[ns(0.32):ns(0.32) + len(peel)] += peel
    return fades(norm(x, 0.95))


def page_flip(r, dur=0.55):
    """a page of the file turned: a swish that rises and falls, with a crisp flick at the end"""
    n = ns(dur)
    env = curve(n, [(0, 0), (dur * 0.6, 1.0), (dur * 0.85, 0.35), (dur, 0)])
    swish = bp(colored(n, r, slope=-0.3), 600, 6000) * env
    flick = bp(colored(ns(0.03), r), 2000, 8000) * np.exp(-tt(0.03) / 0.006)
    x = swish * 0.8; i = ns(dur * 0.6); x[i:i + len(flick)] += flick * 0.9
    return fades(norm(x, 0.75))


def pin_push(r):
    """a brass pin pushed into card and cork: a small click and a short creak"""
    click = modal(0.08, [(3200, 1.0, 0.01), (5100, 0.5, 0.006)], r)
    press = bp(colored(ns(0.1), r), 700, 2500) * curve(ns(0.1), [(0, 0), (0.02, 1), (0.1, 0)]) * 0.5
    x = np.zeros(ns(0.16)); x[:len(click)] += click * 0.6; x[ns(0.01):ns(0.01) + len(press)] += press
    return fades(norm(x, 0.6))


def lamp_hum(dur, r):
    """the desk lamp: a low mains hum with a faint filament buzz (loop under quiet scenes, very low)"""
    t = tt(dur)
    hum = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(50, 1.0), (100, 0.5), (150, 0.2), (200, 0.08)])
    buzz = bp(colored(len(t), r), 2000, 5000) * 0.05 * (0.7 + 0.3 * np.sin(2 * np.pi * 100 * t))
    return fades(norm(hum * 0.4 + buzz, 0.12), 0.2, 0.2)


def gold_glint(r):
    """the gold object catching the light: a small bright bell, a little shimmer (use once per story)"""
    bell = modal(1.6, [(2093, 1.0, 0.6), (2637, 0.5, 0.4), (3136, 0.35, 0.3), (4186, 0.25, 0.2), (5274, 0.12, 0.15)], r)
    shimmer = hp(colored(ns(1.0), r), 6000) * np.exp(-tt(1.0) / 0.25) * 0.05
    x = bell.copy(); x[:len(shimmer)] += shimmer
    return fades(norm(x, 0.5), 0.002, 0.3)


def file_close(r):
    """the folder shut and put away: a soft clap of card, then a slide"""
    clap = lp(colored(ns(0.12), r), 2500) * np.exp(-tt(0.12) / 0.02)
    body = modal(0.2, [(140, 0.6, 0.04), (320, 0.3, 0.03)], r)
    x = np.zeros(ns(0.8)); x[:len(clap)] += clap; x[:len(body)] += body * 0.7
    sl = card_slide(r, 0.4) * 0.5; x[ns(0.3):ns(0.3) + len(sl)] += sl
    return fades(norm(x, 0.85))


SOUNDS = {
    'card_slide': card_slide, 'card_drop': card_drop, 'stamp': stamp, 'page_flip': page_flip,
    'pin_push': pin_push, 'gold_glint': gold_glint, 'file_close': file_close,
    'lamp_hum': lambda r: lamp_hum(4.0, r),
}

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'out/sfx'
    os.makedirs(out, exist_ok=True)
    reel = []
    for i, (name, fn) in enumerate(SOUNDS.items()):
        x = fn(rng(100 + i))
        write_wav(os.path.join(out, name + '.wav'), x)
        reel += [st(x), np.zeros((2, ns(0.5)))]
        print(name, f'{len(x) / SR:.2f}s')
    write_wav(os.path.join(out, 'reel.wav'), np.concatenate(reel, axis=1))
    print('reel ->', os.path.join(out, 'reel.wav'))
