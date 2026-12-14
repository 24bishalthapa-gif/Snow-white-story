# python3 scripts/splice.py <in.mp4> <fixdir> <audio.wav> <out.mp4>
# Replaces frames N with <fixdir>/fNNNN.png (re-rendered stills) and re-encodes with audio.
import subprocess, sys, glob, os, re
import numpy as np
from PIL import Image

src, fixdir, audio, out = sys.argv[1:5]
W, H = 1080, 1920
fixes = {int(re.search(r"f(\d+)\.png$", p).group(1)): p for p in glob.glob(os.path.join(fixdir, "f*.png"))}
dec = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", src, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
enc = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "30",
                        "-i", "-", "-i", audio, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "16", "-preset", "medium",
                        "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-c:a", "aac", "-b:a", "192k", "-shortest", out], stdin=subprocess.PIPE)
n = used = 0
while True:
    buf = dec.stdout.read(W * H * 3)
    if len(buf) < W * H * 3:
        break
    if n in fixes:
        buf = np.asarray(Image.open(fixes[n]).convert("RGB").resize((W, H))).tobytes()
        used += 1
    enc.stdin.write(buf)
    n += 1
enc.stdin.close(); enc.wait(); dec.wait()
print("frames", n, "replaced", used, "of", len(fixes))
