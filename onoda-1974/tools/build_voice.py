# Builds the voice track: the owner's narration, split at three pauses, with the three character lines
# (Kokoro, made natural: trimmed, pitch and timbre per character, EQ, a short room) inserted. Writes
# voice/voice_track.wav (48 kHz mono) and voice/timeline.json (all caption words with times, and where each
# character line sits; a function maps an original narration time to the new timeline).
#   python3 tools/build_voice.py <dir with suzuki.wav onoda.wav taniguchi.wav>
import json, os, subprocess, sys
import numpy as np
from scipy.io import wavfile

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
V = os.path.join(ROOT, 'voice'); src = sys.argv[1]
SR = 48000
def sh(*a): subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
def load(p):
    sr, x = wavfile.read(p); x = x.astype(np.float64)
    if x.ndim > 1: x = x.mean(axis=1)
    return x / 32768.0 if np.max(np.abs(x)) > 2 else x

# character processing: (pitch factor, extra filters)
CH = {
    'suzuki': ('rubberband=pitch=1.02:tempo=1.0', 'highpass=f=110,equalizer=f=3000:t=q:w=1:g=2,lowpass=f=9500'),
    'onoda': ('rubberband=pitch=0.93:tempo=0.97', 'highpass=f=80,equalizer=f=220:t=q:w=1:g=2,equalizer=f=2500:t=q:w=1:g=-2,lowpass=f=7500'),
    'taniguchi': ('rubberband=pitch=0.91:tempo=0.96', 'highpass=f=90,equalizer=f=1500:t=q:w=1.2:g=2,lowpass=f=7000,vibrato=f=5.5:d=0.03'),
}
lines = {}
for n, (pitch, eq) in CH.items():
    out = os.path.join(V, f'char_{n}.wav')
    # trim, pitch/tempo, EQ, a short warm room (early reflections), gentle compression, level near the narration
    sh('-i', os.path.join(src, n + '.wav'), '-af',
       'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,'
       f'aresample=48000,{pitch},{eq},aecho=0.85:0.5:23|41:0.18|0.10,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,'
       'loudnorm=I=-18:TP=-2:LRA=7', '-ar', str(SR), '-ac', '1', out)
    lines[n] = load(out)

sh('-i', os.path.join(V, 'narration.mp3'), '-ar', str(SR), '-ac', '1', os.path.join(V, 'narration48.wav'))
nar = load(os.path.join(V, 'narration48.wav'))
# split points (s, in the narration) and which line goes there, with breathing room around it
INS = [(103.08, 'suzuki', 'Onoda-san, the Emperor and the people of Japan are worried about you.'),
       (107.25, 'onoda', 'I am a soldier. I remain true to my duties.'),
       (124.03, 'taniguchi', 'The Fourteenth Area Army has ceased all combat activity.')]
PRE, POST = 0.30, 0.45
parts, shifts, chars = [], [], []
prev, shift = 0.0, 0.0
for at, n, text in INS:
    parts.append(nar[int(prev * SR):int(at * SR)])
    start = at + shift + PRE
    d = len(lines[n]) / SR
    parts += [np.zeros(int(PRE * SR)), lines[n], np.zeros(int(POST * SR))]
    chars.append({'who': n, 'text': text, 's': round(start, 3), 'e': round(start + d, 3)})
    shift += PRE + d + POST
    shifts.append((at, round(shift, 3)))
    prev = at
parts.append(nar[int(prev * SR):])
track = np.concatenate(parts)
wavfile.write(os.path.join(V, 'voice_track.wav'), SR, (np.clip(track, -1, 1) * 32767).astype(np.int16))

def mapt(t):
    s = 0.0
    for at, sh_ in shifts:
        if t >= at: s = sh_
    return round(t + s, 3)
def onset(t0, t1):  # first moment after t0 where the narration gets loud (a word that Vosk started inside a pause)
    hop = int(0.01 * SR)
    for i in range(int(t0 * SR), int(t1 * SR), hop):
        if np.sqrt(np.mean(nar[i:i + hop] ** 2)) > 0.02: return i / SR
    return t0
raw = json.load(open(os.path.join(V, 'words.json')))
for w in raw:
    for at, _, _ in INS:
        if w['s'] < at < w['e']: w['s'] = round(onset(at, w['e']), 3)
words = [{'w': w['w'], 's': mapt(w['s']), 'e': mapt(w['e'])} for w in raw]
for c in chars:  # caption words of character lines, spread by length
    ws = c['text'].split(); wt = [len(x) + 2 for x in ws]; acc = 0
    for x, k in zip(ws, wt):
        s = c['s'] + (c['e'] - c['s']) * acc / sum(wt); acc += k
        words.append({'w': x, 's': round(s, 3), 'e': round(c['s'] + (c['e'] - c['s']) * acc / sum(wt), 3), 'who': c['who']})
words.sort(key=lambda w: w['s'])
json.dump({'words': words, 'chars': chars, 'shifts': shifts, 'duration': round(len(track) / SR, 3)}, open(os.path.join(V, 'timeline.json'), 'w'), indent=0)
print('duration', round(len(track) / SR, 2), 'chars', chars, 'shifts', shifts)
