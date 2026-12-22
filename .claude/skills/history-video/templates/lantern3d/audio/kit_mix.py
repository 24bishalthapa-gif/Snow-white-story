# Sound for the KitDemo composition: paper foley on the same frames as src/KitDemo.tsx (KIT), over a low lamp hum.
#   python3 kit_mix.py [out.wav]
# A real episode's mixer adds the voice and music and keeps these effects well under the voice (SKILL.md step 6).
import sys
import numpy as np
from dsp import SR, ns, rng, st, pan, write_wav
import paper_sfx as P

FPS = 30
KIT = dict(slideA=8, slideB=16, dropA=30, dropB=38, push=72, stamp=132, tagPin=186)  # keep in step with KitDemo.tsx
DUR = 210 / FPS


def place(buf, x, frame, gain=1.0, p=0.0):
    x = pan(x, p) if x.ndim == 1 else st(x)
    i = ns(frame / FPS)
    n = min(buf.shape[1] - i, x.shape[1])
    buf[:, i:i + n] += x[:, :n] * gain


buf = np.zeros((2, ns(DUR)))
r = rng(5)
place(buf, P.lamp_hum(DUR, r), 0, 0.5)
place(buf, P.card_slide(r, 0.7), KIT['slideA'], 0.5, -0.3)
place(buf, P.card_slide(r, 0.7), KIT['slideB'], 0.5, 0.3)
place(buf, P.card_drop(r), KIT['dropA'], 0.6, -0.3)
place(buf, P.card_drop(r), KIT['dropB'], 0.6, 0.3)
place(buf, P.card_slide(r, 0.6), KIT['push'], 0.55, 0.2)
place(buf, P.stamp(r), KIT['stamp'], 0.9)
place(buf, P.page_flip(r), 176, 0.35)
place(buf, P.pin_push(r), KIT['tagPin'], 0.6, -0.1)
buf *= 0.5 / (np.max(np.abs(buf)) + 1e-9)
out = sys.argv[1] if len(sys.argv) > 1 else '../out/kit_sfx.wav'
write_wav(out, buf)
print('saved', out)
