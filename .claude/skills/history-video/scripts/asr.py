# Word timings from a voiceover with sherpa-onnx + NeMo Parakeet (model from GitHub releases; Hugging Face is blocked in cloud sessions).
# usage: python3 asr.py <model_dir> <voice.mp3> <words_raw.json>
import sys, json, subprocess, numpy as np, sherpa_onnx
mdir, audio, out = sys.argv[1:4]
pcm = subprocess.run(["ffmpeg","-v","error","-i",audio,"-ac","1","-ar","16000","-f","s16le","-"],capture_output=True).stdout
x = np.frombuffer(pcm, np.int16).astype(np.float32)/32768
rec = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f"{mdir}/encoder.int8.onnx", decoder=f"{mdir}/decoder.int8.onnx",
    joiner=f"{mdir}/joiner.int8.onnx", tokens=f"{mdir}/tokens.txt", model_type="nemo_transducer", num_threads=4)
# chunk at 30s windows with offset
words=[]; sr=16000; step=25*sr
# split on silences to keep chunks clean
import math
env = np.sqrt(np.convolve(x**2, np.ones(1600)/1600, 'same'))
quiet = env < 0.01
cuts=[0]; pos=0
while pos+step < len(x):
    cand = np.where(quiet[pos+15*sr:pos+step])[0]
    c = pos+15*sr+(cand[len(cand)//2] if len(cand) else step-15*sr)
    cuts.append(c); pos=c
cuts.append(len(x))
for a,b in zip(cuts[:-1],cuts[1:]):
    s=rec.create_stream(); s.accept_waveform(sr, x[a:b]); rec.decode_stream(s)
    r=s.result; toks=r.tokens; ts=r.timestamps
    cur=None
    for t,tm in zip(toks,ts):
        tm=tm+a/sr
        if t.startswith(" ") or cur is None:
            if cur: words.append(cur)
            cur={"w":t.strip(),"s":round(tm,3)}
        else: cur["w"]+=t
    if cur: words.append(cur)
for i,w in enumerate(words):
    w["e"]=round(words[i+1]["s"] if i+1<len(words) else len(x)/sr,3)
json.dump(words,open(out,"w"),indent=0)
print(" ".join(w["w"] for w in words))
