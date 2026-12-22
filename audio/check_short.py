"""Measures audio/mix_short/*.wav (about 15 s). python audio/check_short.py      With `hear`: Whisper compares the mix with the lines (large-v3, CPU, a few minutes)."""
import json, os, re, subprocess, sys, glob, difflib
import numpy as np
from scipy import signal
H = os.path.dirname(os.path.abspath(__file__)); D = f"{H}/mix_short"; SR = 48000; CUT = json.load(open(f"{H}/../studio/src/short/cut.json", encoding="utf8")); N = CUT["frames"] * 1600
if "hear" in sys.argv:
    from faster_whisper import WhisperModel
    m = WhisperModel("large-v3", device="cpu", compute_type="int8", cpu_threads=6)
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"{D}/mix.wav", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout, np.float32); txt = " ".join(s.text.strip() for s in m.transcribe(x, language="en", beam_size=5, condition_on_previous_text=False)[0]); print(txt)
    f = lambda s: re.sub(r"[^a-z0-9 ]", "", s.lower().replace("zero point two", "02").replace("0.2", "02").replace("thirty-two", "32").replace("rolling verse", "rollingverse").replace("-", " ")).split(); a, b = f(" ".join(v["text"] for v in CUT["voice"])), f(txt)
    print("words wanted", len(a), "heard", len(b), "| differences:", [(a[i:j], b[k:l]) for o, i, j, k, l in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes() if o != "equal"]); sys.exit()
rd = lambda f: np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"{D}/{f}.wav", "-f", "f64le", "-"], capture_output=True, check=True).stdout, float).reshape(-1, 2)
db = lambda x: float(20 * np.log10(max(x, 1e-9))); rms = lambda x: np.sqrt((x ** 2).mean()); M, S, V = rd("mix"), rd("sfx_only"), rd("voice_only"); K = json.load(open(f"{D}/marks.json"))
print("samples", len(M), "wanted", N, "| mix - voice - sfx:", np.abs(M - V - S).max())
for f in ("mix", "sfx_only", "voice_only"): e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", f"{D}/{f}.wav", "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr; print(f, "LUFS", re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1], "true peak", re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", e)[-1])
i, j = int(K["hush"] * SR), int(K["clink"] * SR); print(f"silence {K['hush']:.3f}-{K['clink']:.3f}: loudest sample {np.abs(M[i + 5:j - 5]).max():.6f}; 20 ms after the clink {db(rms(M[j:j + 960])):.0f} dB; held breath {db(rms(M[int((K['hit'] - .05) * SR):int((K['hit'] - .005) * SR)])):.0f} dB, break {db(rms(M[int(K['hit'] * SR):int((K['hit'] + .05) * SR)])):.0f} dB")
raw = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"{H}/vo_timeline.wav", "-f", "f64le", "-"], capture_output=True).stdout, float)
bad = [];
for v in CUT["voice"]:
    a, b = int(round((v["film"][0] - .02) * SR)), int(round((v["film"][1] + .02) * SR)); k = v["off"] * 1600; r = raw[a:b]; y = V[a - k:b - k, 0]; g = (y @ r) / (r @ r); bad.append((round(db(g), 2), round(db(np.abs(y - g * r).max()))))
print("each line against the recording (gain, largest difference dB):", bad)
print("level at the voice's cuts, dB:", [(round(t, 2), round(db(rms(V[max(0, int((t - .01) * SR)):int((t + .01) * SR), 0])))) for t, _ in K["joins"]])
A = signal.butter(2, 90, "high", fs=SR, output="sos"); Vk, Sk = signal.sosfilt(A, V, axis=0), signal.sosfilt(A, S, axis=0); print("voice over effects per line, dB:", [round(db(rms(Vk[int(v['at'][0] * SR):int(v['at'][1] * SR)])) - db(rms(Sk[int(v['at'][0] * SR):int(v['at'][1] * SR)]))) for v in CUT["voice"]])
hf = signal.sosfilt(signal.butter(4, 16000, "high", fs=SR, output="sos"), M.sum(1)); e = np.abs(hf); loc = signal.fftconvolve(e, np.ones(4800) / 4800, "same"); EV = json.load(open(f"{D}/events.json")); ev = np.array(sorted(x["t"] for x in EV)); c = np.where((e > 25 * loc) & (e > .003))[0] / SR; far = []
for x in c:
    if np.abs(ev - x).min() > .02 and (not far or x - far[-1][0] > .02): far.append((round(float(x), 3), max((v for v in EV if v["t"] < x + .003), key=lambda v: v["t"])["name"]))
print("sharp ticks that are not the start of a sound:", far); print("at scene cuts, biggest step between two samples / nearby:", [(round(t, 2), round(float(np.abs(np.diff(M[int(t * SR) - 200:int(t * SR) + 200, 0])).max() / (np.abs(np.diff(M[int(t * SR) - 4000:int(t * SR) + 4000, 0])).max() + 1e-9)), 2)) for t in K["scenes"][1:]])
print("loop: last 30 ms", round(db(rms(M[-1440:]))), "dB, first 30 ms", round(db(rms(M[:1440]))), "dB")
