# Word timings for captions: Vosk recognises the voiceover with word times, then the script's own words are matched
# to them (difflib), and any unmatched word gets a time spread between its matched neighbours.
#   python3 tools/align.py <audio> <script.md> <vosk-model-dir> <out.json>
import json, re, subprocess, sys, difflib, wave
from vosk import Model, KaldiRecognizer
audio, script, model_dir, out = sys.argv[1:5]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', audio, '-ar', '16000', '-ac', '1', '/tmp/claude-0/s/862055950271/scratchpad/vo16.wav'], check=True)
wf = wave.open('/tmp/claude-0/s/862055950271/scratchpad/vo16.wav', 'rb')
rec = KaldiRecognizer(Model(model_dir), 16000); rec.SetWords(True)
hyp = []
while True:
    d = wf.readframes(4000)
    if not d: break
    if rec.AcceptWaveform(d): hyp += json.loads(rec.Result()).get('result', [])
hyp += json.loads(rec.FinalResult()).get('result', [])
# script words (narrator lines only)
text = ' '.join(l.split(':', 1)[1] for l in open(script).read().split('## Fact notes')[0].splitlines() if l.startswith('NARRATOR:'))
words = text.split()
NUM = {'1974': 'nineteen seventy four', '1944': 'nineteen forty four', '1945': 'nineteen forty five', '1952': 'nineteen fifty two', '1954': 'nineteen fifty four', '1972': 'nineteen seventy two', '9th': 'ninth'}
toks, owner = [], []
for i, w in enumerate(words):
    n = re.sub(r"[^a-z0-9']", '', w.lower())
    for t in NUM.get(n, n).split():
        toks.append(t); owner.append(i)
H = [h['word'] for h in hyp]
sm = difflib.SequenceMatcher(None, toks, H, autojunk=False)
ts = [None] * len(toks)
for a, b, n in sm.get_matching_blocks():
    for k in range(n): ts[a + k] = (hyp[b + k]['start'], hyp[b + k]['end'])
matched = sum(1 for t in ts if t)
# fill gaps
for i in range(len(ts)):
    if ts[i] is None:
        j = i
        while j < len(ts) and ts[j] is None: j += 1
        s0 = ts[i - 1][1] if i > 0 else 0.0
        s1 = ts[j][0] if j < len(ts) else s0 + 0.4 * (j - i)
        for k in range(i, j): step = (s1 - s0) / (j - i); ts[k] = (s0 + step * (k - i), s0 + step * (k - i + 1))
res = []
for i, w in enumerate(words):
    ks = [k for k, o in enumerate(owner) if o == i]
    res.append({'w': w, 's': round(ts[ks[0]][0], 3), 'e': round(ts[ks[-1]][1], 3)})
json.dump(res, open(out, 'w'))
print('script tokens', len(toks), 'recognised', len(H), 'matched', matched)
