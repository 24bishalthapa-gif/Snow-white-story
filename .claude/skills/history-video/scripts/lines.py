# Split ASR word timings into script lines.
# usage: python3 lines.py <words_raw.json> <script_lines.txt> <timing.json>
#   script_lines.txt: one voiceover line per row, exactly as in the script (the first 3 words are used as anchors;
#   set ANCHOR_WORDS=4 when two lines start alike, e.g. "in eighteen oh four" / "in eighteen oh nine").
import json, os, re, sys
src, lines_txt, dst = sys.argv[1:4]
W = json.load(open(src))
n = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())          # strips apostrophes too ("they've" -> "theyve")
ws = [n(w["w"]) for w in W]
anchors = [[n(t) for t in l.split()[:int(os.environ.get("ANCHOR_WORDS", 3))]] for l in open(lines_txt) if l.strip()]
out = []; i = 0
for t in anchors:
    j = i
    while ws[j:j + len(t)] != t:                            # bounded search: never loops forever
        j += 1
        if j > len(ws): raise SystemExit("no match for line starting " + " ".join(t) + " after: " + " ".join(ws[i:i + 8]) + "  (ASR may have spelled it differently: edit that row's first words)")
    out.append(j); i = j + 1
lines = []
for k, s in enumerate(out):
    e = out[k + 1] if k + 1 < len(out) else len(W)
    lines.append({"n": k + 1, "s": W[s]["s"], "end": W[e - 1]["e"], "text": " ".join(w["w"] for w in W[s:e])})
json.dump({"lines": lines, "words": W}, open(dst, "w"), indent=1)
for l in lines: print(l["n"], l["s"], l["text"][:60])
