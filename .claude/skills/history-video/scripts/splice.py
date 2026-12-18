# Fix one stretch of a finished picture without re-rendering all of it, and without re-encoding the rest.
# 1) python3 splice.py plan <picture.mp4> <from_s> <to_s>            prints the frame range to re-render (it starts and ends on keyframes)
# 2) node scripts/render.mjs <Comp> out/patch.mp4 <A-B> 4            same code settings as the first render
# 3) python3 splice.py join <picture.mp4> <patch.mp4> <A-B> <out.mp4>
# The join checks itself: same frame count, even timestamps, and no change outside the patch. Then mux the audio again.
import os, re, subprocess, sys, tempfile
run = lambda *a: subprocess.run(a, capture_output=True, text=True, encoding="utf8", errors="replace")
def probe(f, *a): return [float(x.strip(", ")) for x in run("ffprobe", "-v", "error", "-select_streams", "v", *a, "-show_entries", "frame=pts_time", "-of", "csv=p=0", f).stdout.split() if x.strip(", ") not in ("", "N/A")]
n, d = run("ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", sys.argv[2]).stdout.strip(" ,\n").split("/"); fps = float(n) / float(d)
fr = lambda t: int(round(t * fps))
keys = [fr(t) for t in probe(sys.argv[2], "-skip_frame", "nokey")]
if sys.argv[1] == "plan":
    a, b = fr(float(sys.argv[3])), fr(float(sys.argv[4])); total = len(probe(sys.argv[2]))
    A = max(k for k in keys if k <= a); B = min([k for k in keys if k > b] + [total]); print(f"{A}-{B - 1}"); raise SystemExit
pic, patch, rng, out = sys.argv[2:6]; A, B = map(int, rng.split("-")); B += 1
old = probe(pic); total = len(old)
if len(probe(patch)) != B - A: raise SystemExit("the patch has the wrong number of frames")
with tempfile.TemporaryDirectory() as t:
    ab = lambda p: os.path.abspath(p).replace("\\", "/"); parts = []
    if A: run("ffmpeg", "-y", "-i", pic, "-an", "-c", "copy", "-frames:v", str(A), f"{t}/a.mp4"); parts.append((f"{t}/a.mp4", A))
    parts.append((patch, B - A))
    if B < total: run("ffmpeg", "-y", "-ss", f"{B / fps + 0.005:.4f}", "-i", pic, "-an", "-c", "copy", f"{t}/c.mp4"); parts.append((f"{t}/c.mp4", total - B))
    ok = False
    for extra in (1, 0, 2):                                   # the tail can land a frame early after a stream copy: try the offsets, keep the one that checks out
        with open(f"{t}/l.txt", "w", encoding="utf8") as f:
            for i, (p, c) in enumerate(parts): f.write(f"file '{ab(p)}'\nduration {(c + (extra if i == len(parts) - 2 and B < total else 0)) / fps:.6f}\n")
        run("ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", f"{t}/l.txt", "-c", "copy", "-movflags", "+faststart", out)
        p = probe(out); ok = len(p) == total and all(abs(y - x - 1 / fps) < 0.002 for x, y in zip(p, p[1:]))
        if ok: break
    if not ok: raise SystemExit("join failed its timestamp check: re-render the whole picture instead")
    r = run("ffmpeg", "-hide_banner", "-i", out, "-i", pic, "-lavfi", "[0:v][1:v]ssim=f=-", "-an", "-f", "null", "-"); s = [float(x) for x in re.findall(r"All:([\d.]+)", r.stdout)][:total]
    bad = [i for i, v in enumerate(s) if v < 0.999 and not A <= i < B]
    if len(s) < total or bad: raise SystemExit(f"frames changed outside the patch: {bad[:5]}")
print(f"ok: {total} frames, replaced {A}-{B - 1}, nothing else changed")
