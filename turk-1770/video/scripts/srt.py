# Builds subtitles (closed captions to upload to YouTube, not burned in) from the word timings.
import json, sys
T = json.load(open(sys.argv[1])); OFF = 1.0
fix = {"Kempelin": "Kempelen", "Malzl": "Mälzel", "Mausell": "Mälzel", "Mautzel": "Mälzel", "Schoenbrunn": "Schönbrunn", "conjurer": "conjuror", "Habsburg Court": "Habsburg court",
       "seventeen seventy": "1770", "seventeen sixty nine": "1769", "seventeen eighty three": "1783", "eighteen oh four": "1804", "eighteen oh nine": "1809", "eighteen twenty six": "1826",
       "eighteen fifty four": "1854", "eighty four": "eighty-four", "every one who": "everyone who", "fifth of july": "5th of July", "The Emperor broke": "The emperor broke", "a dare, Wolfgang": "a dare. Wolfgang",
       "doors that's": "doors. That's", "a name Mechanical": "a name. Mechanical", "won again and again": "won. Again and again"}
def ts(t):
    t = max(0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}".replace(",1000", ",999")
cues = []
for ln in T["lines"]:
    ws = [w for w in T["words"] if ln["s"] - 0.01 <= w["s"] < ln["end"] - 0.01]
    chunk = []
    for i, w in enumerate(ws):
        chunk.append(w)
        text = " ".join(x["w"] for x in chunk)
        end_sent = w["w"][-1] in ".?!,"
        if len(text) > 70 or (end_sent and len(text) > 34) or i == len(ws) - 1:
            cues.append([chunk[0]["s"], chunk[-1]["e"], text]); chunk = []
out = []
for k, (a, b, text) in enumerate(cues):
    for x, y in fix.items(): text = text.replace(x, y)
    if len(text) > 42:
        mid = len(text) // 2; sp = text.rfind(" ", 0, mid + 8); text = text[:sp] + "\n" + text[sp + 1:]
    nb = cues[k + 1][0] if k + 1 < len(cues) else b + 1
    out.append(f"{k + 1}\n{ts(a + OFF)} --> {ts(min(b + 0.3, nb - 0.02) + OFF)}\n{text}\n")
open(sys.argv[2], "w").write("\n".join(out))
print(len(out), "cues")
