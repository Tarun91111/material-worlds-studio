"""Measures audio/mix/*.wav and draws out/review/11_broll.png and 11_film.png.  python audio/check_mix.py   (about 20 s)"""
import json, os, subprocess, re, sys
import numpy as np
from scipy import signal
from PIL import Image, ImageDraw
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(H); SR = 48000; N = 3665 * 1600
rd = lambda f: np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"{H}/mix/{f}.wav", "-f", "f64le", "-"], capture_output=True, check=True).stdout, float).reshape(-1, 2)
db = lambda x: 20 * np.log10(np.maximum(x, 1e-9)); rms = lambda x: np.sqrt((x ** 2).mean())
M, S, V = rd("mix"), rd("sfx_only"), rd("voice_only")
def ebu(f, a=None, b=None):
    cut = ["-ss", str(a), "-t", str(b - a)] if a is not None else []
    e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", *cut, "-i", f"{H}/mix/{f}.wav", "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr
    return re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1], re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", e)[-1]
print("samples", len(M), "of", N, "| mix = voice + sfx, worst difference", np.abs(M - V - S).max())
for f, a, b in [("mix", None, None), ("sfx_only", None, None), ("voice_only", None, None), ("mix", 8.59, 21.1)]: print(f, (a, b) if a else "all", "LUFS %s, true peak %s" % ebu(f, a, b))
raw = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"{H}/vo_timeline.wav", "-f", "f64le", "-"], capture_output=True).stdout, float); g = V[:len(raw), 0] @ raw / (raw @ raw); print("voice: gain %.2f dB, anything else changed: %.1f dB" % (db(g), db(np.abs(V[:len(raw), 0] - g * raw).max())))
sil = db(np.array([rms(M[int(t * SR):int(t * SR) + 480]) for t in np.arange(20.9, 23.3, .01)])); q = sil < -55; a = 20.9 + .01 * np.argmax(q); b = 20.9 + .01 * (len(q) - np.argmax(q[::-1])); print(f"silence below -55 dB from {a:.2f} to {b:.2f} s ({b - a:.2f} s), loudest in it {sil[(np.arange(len(sil)) * .01 + 20.9 > a + .02) & (np.arange(len(sil)) * .01 + 20.9 < b - .03)].max():.0f} dB")
A = signal.butter(2, 90, "high", fs=SR, output="sos"); k = lambda x: signal.sosfilt(A, x, axis=0); Vk, Sk = k(V), k(S); worst = []
for l in json.load(open(f"{H}/lines.json", encoding="utf8"))["lines"]:
    i, j = int(l["start"] * SR), int(l["end"] * SR); worst.append((db(rms(Vk[i:j])) - db(rms(Sk[i:j])), l["text"][:50]))
print("voice over effects, dB per phrase:", " ".join(f"{w[0]:.0f}" for w in worst), "| lowest", min(worst))
ww = sorted((db(rms(Vk[int(w["start"] * SR):int(w["end"] * SR)])) - db(rms(Sk[int(w["start"] * SR):int(w["end"] * SR)])), w["word"], w["start"]) for w in json.load(open(f"{H}/words.json", encoding="utf8"))); print("tightest words:", [(round(float(a), 1), b, c) for a, b, c in ww[:12]])
# onsets: rise of energy in many bands, 2 ms steps
mono = S.mean(1); h = 96; f, t, Z = signal.stft(mono, SR, nperseg=384, noverlap=384 - h, boundary="zeros"); E = np.log10(np.abs(Z) ** 2 + 1e-9); E = E[1:120]
flux = np.maximum(0, E[:, 2:] - E[:, :-2]).sum(0); ft = t[1:-1]
P = {}; soft = "end"
for p in (1, 2, 3, 5, 6, 7, 8, 9, 10):
    for x in json.load(open(f"{R}/out/review/{p}_hits.json", encoding="utf8"))["hits"]:
        if "end" not in x and not any(s in x["kind"] for s in ("orb-hop", "pass", "all-", "skylight", "still", "blink", "wave")): P[x["t"]] = max(P.get(x["t"], (0, ""))[0], x["strength"]), x["kind"]
top = []
for t0, (s, kd) in sorted(P.items(), key=lambda z: -z[1][0]):
    if all(abs(t0 - u) > .06 for u, *_ in top): top.append((t0, s, kd))
    if len(top) == 30: break
off = []
for t0, s, kd in sorted(top): m = (ft > t0 - .06) & (ft < t0 + .06); off.append((1000 * (ft[m][np.argmax(flux[m])] - t0), kd, t0))
print("30 strongest hits, onset error in ms:", " ".join(f"{kd}@{t0:.2f}:{o:+.0f}" for o, kd, t0 in off)); print("worst %.0f ms (a frame is 33)" % max(abs(o[0]) for o in off))
hook = [(t0, *P[t0]) for t0 in sorted(P) if t0 < 4.8 and P[t0][0] >= .5]; ho = []
for t0, s, kd in hook: m = (ft > t0 - .035) & (ft < t0 + .035); ho.append((1000 * (ft[m][np.argmax(flux[m])] - t0), kd, t0))
print("every accent of the hook, onset error in ms:", " ".join(f"{kd}@{t0:.3f}:{o:+.0f}" for o, kd, t0 in ho), "| rise in dB at each:", " ".join(f"{db(rms(S[int(t0*SR):int((t0+.02)*SR)])) - db(rms(S[int((t0-.02)*SR):int(t0*SR)])):.0f}" for t0, *_ in hook))
print("dead stop, effects in dB: " + " ".join(f"{a:.2f}s {db(rms(S[int(a*SR):int((a+.05)*SR)])):.0f}" for a in np.arange(4.65, 5.65, .1)))
# clicks: a jump between two samples far above what surrounds it, where no sound begins
hf = signal.sosfilt(signal.butter(4, 16000, "high", fs=SR, output="sos"), S.sum(1)); e = np.abs(hf); loc = signal.fftconvolve(e, np.ones(4800) / 4800, "same"); ev = np.array(sorted(x["t"] for x in json.load(open(f"{H}/mix/events.json")))); c = np.where((e > 25 * loc) & (e > .003))[0] / SR
groups = [];
for x in c:
    if not groups or x - groups[-1] > .02: groups.append(float(x))
EV = json.load(open(f"{H}/mix/events.json")); far = [(round(x, 3), max((v for v in EV if v["t"] < x + .003), key=lambda v: v["t"])["name"]) for x in groups if np.abs(ev - x).min() > .02 and not 8.6 < x < 21.12]
print("sharp ticks that are not the start of a sound, with the sound playing then:", len(far), far)
# pictures
def draw(a, b, path, W=1900, lab=False):
    Hs, Hl = 520, 260; im = Image.new("RGB", (W, Hs + Hl + 60), (18, 18, 20)); d = ImageDraw.Draw(im); x = M[int(a * SR):int(b * SR)].mean(1); n = 2048; F = np.geomspace(40, 18000, Hs + 1); q = np.fft.rfftfreq(n, 1 / SR); pad = np.pad(x, n); G = np.zeros((Hs, W))
    for i in range(W): c = int(i / W * len(x)) + n; G[::-1, i] = np.interp(np.sqrt(F[1:] * F[:-1]), q, np.abs(np.fft.rfft(pad[c - n // 2:c + n // 2] * np.hanning(n))) / 512)
    v = np.clip((db(G) + 95) / 85, 0, 1); im.paste(Image.fromarray((np.stack([v ** .8, v ** 1.6, v ** 3 * .8 + .12 * v], 2) * 255).astype(np.uint8)), (0, 0)); X = lambda t: (t - a) / (b - a) * W; Y = lambda z: Hs + Hl * (1 - (np.clip(z, -80, 0) + 80) / 80)
    for y in (-20, -40, -60): d.line([(0, Y(y)), (W, Y(y))], fill=(60, 60, 64)); d.text((4, Y(y) - 11), f"{y} dB", fill=(130, 130, 130))
    st = (b - a) / W; w = max(480, int(st * SR))
    for sig, col in ((V, (90, 170, 255)), (S, (255, 170, 60))): d.line([(i, Y(db(rms(sig[int((a + i * st) * SR):int((a + i * st) * SR) + w])))) for i in range(W)], fill=col)
    for t0, (s, kd) in P.items():
        if a < t0 < b and (s > .5 or lab): d.line([(X(t0), Hs + Hl), (X(t0), Hs + Hl + 8 + 26 * s)], fill=(255, 80, 70)); d.line([(X(t0), 0), (X(t0), 10)], fill=(255, 80, 70))
    for z in range(int(a) + 1, int(b) + 1, 1 if b - a < 30 else 5): d.text((X(z), Hs + Hl + 44), str(z), fill=(200, 200, 200))
    d.text((W - 420, Hs + 6), "blue: voice   orange: effects   red: hits seen in the picture", fill=(210, 210, 210)); im.save(path)
draw(8.4, 24.4, f"{R}/out/review/11_broll.png", lab=True); draw(0, 8.6, f"{R}/out/review/11_hook.png", lab=True); draw(0, 122.16, f"{R}/out/review/11_film.png")
