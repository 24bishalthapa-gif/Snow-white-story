# Line timings from the pauses in a voiceover. A fallback for when no speech model is available: needs only ffmpeg.
# usage: python3 pauses.py <vo.mp3> <lines.txt> <timing.json>     lines.txt: one spoken sentence per row, numbers spelled out as they are said
# Writes the same shape as lines.py. Line starts are real; word times are spread by length inside each line ("approx": true),
# so use asr.py when a picture must land on an exact word.
import json, math, re, subprocess, sys
vo, txt, dst = sys.argv[1:4]
rows = [l.strip() for l in open(txt, encoding="utf8") if l.strip()]
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", vo], capture_output=True, text=True).stdout)
log = subprocess.run(["ffmpeg", "-hide_banner", "-i", vo, "-af", "silencedetect=n=-38dB:d=0.12", "-f", "null", "-"], capture_output=True, text=True, encoding="utf8", errors="replace").stderr
st = [max(0.0, float(x)) for x in re.findall(r"silence_start: (-?[\d.]+)", log)]; en = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
gaps = [(s, en[i] if i < len(en) else dur) for i, s in enumerate(st)]
first = gaps[0][1] if gaps and gaps[0][0] < 0.05 else 0.0
end = gaps[-1][0] if gaps and gaps[-1][1] > dur - 0.15 else dur
S = [g for g in gaps if g[0] > first and g[1] < dur - 0.15]
N, M = len(rows), len(S)
if M < N - 1: raise SystemExit(f"only {M} pauses for {N} lines: merge some rows, or use asr.py")
w = [len(r) + 3 for r in rows]; rate = (end - first - 0.6 * sum(b - a for a, b in S)) / sum(w)
cost = lambda i, d: 1e9 if d <= 0.2 else 14 * math.log(d / (w[i] * rate)) ** 2
D = [[1e9] * M for _ in range(N)]; B = [[-1] * M for _ in range(N)]
for i in range(N - 1):                                       # boundary after row i sits on pause j: likely lengths, long pauses preferred
    for j in range(M):
        bonus = -4 * min(1, S[j][1] - S[j][0])
        if i == 0: D[0][j] = cost(0, S[j][0] - first) + bonus
        else:
            for k in range(j):
                v = D[i - 1][k] + cost(i, S[j][0] - S[k][1]) + bonus
                if v < D[i][j]: D[i][j], B[i][j] = v, k
cut = []
if N > 1:
    j = min(range(M), key=lambda q: D[N - 2][q] + cost(N - 1, end - S[q][1]))
    for i in range(N - 2, -1, -1): cut.insert(0, S[j]); j = B[i][j]
lines, words = [], []
for i, r in enumerate(rows):
    s = first if i == 0 else cut[i - 1][1]; e = cut[i][0] if i < N - 1 else end
    lines.append({"n": i + 1, "s": round(s, 3), "end": round(e, 3), "text": r})
    ws = r.split(); tot = sum(len(x) + 1 for x in ws); a = 0
    for x in ws: words.append({"w": x, "s": round(s + (e - s) * a / tot, 3), "e": round(s + (e - s) * (a + len(x) + 1) / tot, 3)}); a += len(x) + 1
json.dump({"approx": True, "lines": lines, "words": words}, open(dst, "w", encoding="utf8"), indent=1, ensure_ascii=False)
mid = sorted(len(l["text"]) / (l["end"] - l["s"]) for l in lines)[N // 2]
for l in lines:
    c = len(l["text"]) / (l["end"] - l["s"]); print(l["n"], l["s"], l["text"][:56], "   <-- CHECK: odd pace" if not 0.7 < c / mid < 1.4 else "")
