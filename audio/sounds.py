"""Instruments for build_mix.py. Every sound is made from the physics of its material: a set of resonant modes (glass, brass, wood ...),
shaped noise (air, paper, ice, sand) or bubbles, always with small natural variation. Nothing here is tuned to a key."""
import subprocess, os, functools
import numpy as np
from scipy import signal
SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
def T(d): return np.arange(int(d * SR)) / SR
def curve(pts, n):
    p = np.array(pts, float); return np.interp(np.arange(n) / SR, p[:, 0], p[:, 1])
def fade(x, a=0.0, b=0.012):
    x = x.copy(); na, nb = int(a * SR), min(int(b * SR), len(x))
    if na: x[:na] *= np.sin(np.linspace(0, np.pi / 2, na)) ** 2
    if nb: x[-nb:] *= np.cos(np.linspace(0, np.pi / 2, nb)) ** 2
    return x
def add(*parts):
    """parts = (sound, gain, delay in s)"""
    n = max(int(d * SR) + len(s) for s, g, d in parts); o = np.zeros(n)
    for s, g, d in parts: i = int(d * SR); o[i:i + len(s)] += g * s
    return o
def unit(x): return x / (np.abs(x).max() + 1e-12)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, fs=SR, output="sos"), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, "high", fs=SR, output="sos"), x)
def bp(x, a, b, o=2): return signal.sosfilt(signal.butter(o, [a, b], "band", fs=SR, output="sos"), x)
@functools.lru_cache(None)
def rec(name):
    if not os.path.exists(f"{HERE}/sfx/src/{name}"): return np.zeros(SR * 8)          # the six recordings are not in the repo: silence instead
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{HERE}/sfx/src/{name}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).astype(float)
def take(name, a=0.0, b=None, speed=1.0):
    """a piece of a recording, played at another speed"""
    x = rec(name); x = x[int(a * SR):int(b * SR) if b else None]
    if speed != 1: x = np.interp(np.arange(0, len(x) - 1, speed), np.arange(len(x)), lp(x, min(20000, 20000 / speed)) if speed > 1 else x)
    return fade(x, 0.0005)
# ── building blocks ──
def modes(r, f, t60, amp, dur=None, bright=1.0, pair=0.0, jit=0.012, atk=0.0003):
    """struck body: modes f (Hz) that ring t60 s; bright < 1 = softer hit, high modes disappear; pair = each mode is two, slightly apart (round glass)"""
    f = np.array(f, float) * (1 + r.normal(0, jit, len(f))); t60 = np.broadcast_to(t60, f.shape) * r.uniform(0.85, 1.15, len(f)); a = np.broadcast_to(amp, f.shape) * r.uniform(0.7, 1.3, len(f))
    a = a * np.exp(-(f / f.min() - 1) * 0.35 * (1 / bright - 1)); dur = dur or min(2.5, float(t60.max()) * 1.05); t = T(dur); o = np.zeros(len(t))
    for q, d, g in zip(f, t60, a):
        if q > 20000: continue
        e = g * np.exp(-6.9 * t / d); o += e * np.sin(2 * np.pi * q * t)
        if pair: o += 0.6 * e * np.sin(2 * np.pi * q * (1 + pair * r.uniform(0.6, 1.4)) * t + r.uniform(0, 6))
    return fade(o, atk, min(0.02, dur * 0.3))
def tap(r, lo, hi, d, atk=0.0002):
    """short knock of noise between lo and hi Hz, gone in d s"""
    t = T(d * 1.2 + 0.004); return unit(fade(bp(r.normal(size=len(t)), lo, min(hi, 22000)) * np.exp(-6.9 * t / d), atk, 0.003))
def air(r, d, f, bw, env, n=1024):
    """moving air: noise in a band whose middle glides. f, env = [(t, value)...]; bw in octaves"""
    L = int(d * SR); h = n // 4; K = L // h + 6; w = np.hanning(n + 1)[:n]; q = np.fft.rfftfreq(n, 1 / SR); q[0] = 1
    tt = np.maximum(0, (np.arange(K) * h - n / 2) / SR); fc = np.interp(tt, *np.array(f, float).T); b = np.interp(tt, *np.array(bw, float).T) if isinstance(bw, list) else np.full(K, bw)
    x = r.normal(size=K * h + n); F = np.stack([x[k * h:k * h + n] for k in range(K)]) * w
    F = np.fft.irfft(np.fft.rfft(F) * np.exp(-0.5 * (np.log2(q[None] / fc[:, None]) / b[:, None]) ** 2) / np.sqrt(fc / 1000)[:, None], n) * w
    o = np.zeros(K * h + n)
    for k in range(K): o[k * h:k * h + n] += F[k]
    return o[n // 2:n // 2 + L] * curve(env, L)
def grains(r, d, rate, make):
    """many small sounds; rate = [(t, per second)...]"""
    o = np.zeros(int((d + 0.4) * SR)); R = np.array(rate, float); top = R[:, 1].max(); t = 0
    while True:
        t += r.exponential(1 / top)
        if t >= d: break
        if r.random() * top < np.interp(t, R[:, 0], R[:, 1]): s = make(t); i = int(t * SR); e = min(len(o), i + len(s)); o[i:e] += s[:e - i]
    return fade(o, 0, 0.05)
def bubble(r, f, d=0.09, rise=0.35):
    """one air bubble in water: a sine that climbs as it dies"""
    t = T(d); return fade(np.sin(2 * np.pi * np.cumsum(f * (1 + rise * t / d)) / SR) * np.exp(-5 * t / d), 0.003, 0.01)
def warp(x, speed):
    """play x at a changing speed: speed = [(output time, speed)...]"""
    n = int(len(x) * 3); s = curve(speed, n); p = np.cumsum(s); p = p[p < len(x) - 1]; return fade(np.interp(p, np.arange(len(x)), x), 0, 0.03)
def roll(r, d, f, turns, env, bw=1.0, lump=0.5):
    """a ball rolling: noise from the ground, stronger once per turn. turns = [(t, turns per second)...]"""
    x = air(r, d, f if isinstance(f, list) else [(0, f)], bw, env); ph = np.cumsum(curve(turns, len(x))) / SR * 2 * np.pi
    j = np.interp(np.arange(len(x)), np.arange(0, len(x) + 960, 960), r.uniform(0.6, 1.4, len(range(0, len(x) + 960, 960)))); return x * (1 - lump / 2 + lump / 2 * np.sin(ph + r.uniform(0, 6))) * j
# ── materials ── v = strength 0..1
JAR = np.array([1, 1.58, 2.31, 2.83, 3.72, 4.6, 5.44, 6.9])
def jar_clink(r, v, ring=0.9, f0=1720):
    """a glass marble meets the thick bottom of an empty jar: clear, clean, rings on"""
    b = 0.35 + 0.65 * v
    return add((modes(r, f0 * JAR, ring * np.array([1, .85, .8, .6, .5, .38, .3, .2]), [1, .55, .75, .3, .4, .22, .2, .12], bright=b, pair=0.0025, jit=0.006), 1, 0), (modes(r, [5900, 9100], [.02, .012], [.8, .5]), 0.8 * b, 0), (tap(r, 3000, 16000, 0.004), 0.35 * b, 0), (modes(r, [310, 520], [.06, .04], [1, .5]), 0.25, 0))
def jar_knock(r, v):
    """marble against the side of a full jar: the other marbles damp it"""
    f = r.uniform(1450, 2350); return add((modes(r, f * JAR[:6], r.uniform(.09, .2) * np.array([1, .8, .7, .5, .4, .3]), [1, .6, .6, .3, .3, .15], bright=0.3 + 0.6 * v, pair=0.003), 1, 0), (tap(r, 2500, 12000, 0.004), 0.5, 0))
def glass_ball(r, v, size=1.0):
    """marble on marble: one short dry click"""
    f = r.uniform(3700, 5200) / size; return add((modes(r, [f, f * 1.51, f * 2.12, f * 2.9], [.022, .016, .012, .008], [1, .7, .5, .25], bright=0.35 + 0.65 * v), 1, 0), (tap(r, 2500, 14000, 0.003), 0.5 * v, 0), (modes(r, [r.uniform(900, 1300)], .014, 1), 0.35, 0))
def pool_ball(r, v):
    """hard resin balls: lower and rounder than glass"""
    f = r.uniform(2150, 2750); return add((modes(r, [f, f * 1.62, f * 2.35], [.03, .018, .011], [1, .65 * v + .1, .4 * v]), 1, 0), (tap(r, 1200, 9000, 0.004), 0.55 * v + 0.1, 0), (modes(r, [r.uniform(620, 820)], .025, 1), 0.45, 0))
def wood(r, v, f0=230):
    f0 *= r.uniform(0.93, 1.08); return add((modes(r, f0 * np.array([1, 1.72, 2.65, 3.9, 5.3, 7.6]), [.13, .09, .07, .05, .035, .025], [1, .8, .7, .45, .35, .2], bright=0.3 + 0.7 * v), 1, 0), (tap(r, 500, 5000 + 6000 * v, 0.008), 0.7 * v, 0))
def paper(r, v, f0=170):
    """ball on thick paper: dull, soft, a little rustle"""
    f0 *= r.uniform(0.9, 1.12); return add((modes(r, [f0, f0 * 1.9, f0 * 3.1], [.09, .05, .03], [1, .5, .25], atk=0.0015), 1, 0), (tap(r, 700, 2500 + 4500 * v, 0.022, 0.0008), 0.35 + 0.3 * v, 0))
def card(r, v):
    """a stiff paper tile pops out of its cell"""
    f = r.uniform(420, 900); return add((modes(r, [f, f * 1.7, f * 2.9], [.035, .025, .015], [1, .7, .5]), 0.8, 0), (tap(r, 900, 9000, r.uniform(.012, .03)), 0.8, 0), (tap(r, 1500, 7000, 0.02), 0.35, r.uniform(.012, .03)))
def cloth_hit(r, v): return add((modes(r, [r.uniform(75, 105), 190], [.12, .06], [1, .4], atk=0.003), 1, 0), (tap(r, 200, 1600, 0.04, 0.003), 0.5, 0))
def plush(r, v):
    """soft toy: no edge at all, only a warm push"""
    f = r.uniform(85, 135); return add((modes(r, [f, f * 1.6, f * 2.6], [.13, .09, .05], [1, .45, .2], atk=0.006), 1, 0), (fade(lp(r.normal(size=int(.11 * SR)), 900) * np.exp(-T(.11) * 45), 0.006), 2.2, 0))
def steel(r, v):
    """cradle ball on ball: hard, tiny, silvery"""
    return add((modes(r, [2950, 5150, 7480, 10300, 13100], [.07, .11, .09, .06, .04], [.6, 1, .8, .5, .25], pair=0.002, jit=0.004, bright=0.4 + 0.6 * v), 1, 0), (tap(r, 2500, 15000, 0.003), 0.6, 0), (modes(r, [880], .02, 1), 0.3, 0))
def brass(r, v, f0=105, ring=1.0):
    """a heavy brass tooth: deep body, slow metal hum, short clank on top"""
    f0 *= r.uniform(0.94, 1.07); return add((modes(r, f0 * np.array([1, 1.83, 2.76, 4.07, 5.43, 7.1, 9.2, 12.4, 16.1]), ring * np.array([.55, .6, .5, .45, .35, .28, .2, .13, .08]), [1, .8, .9, .7, .6, .5, .4, .3, .2], bright=0.35 + 0.65 * v, pair=0.004), 1, 0), (tap(r, 900, 7000, 0.012), 1.3 * v, 0), (modes(r, [58], .16, 1, atk=0.002), 1.0 * v, 0))
def small_brass(r, v, f0=620): return brass(r, v * 0.6, f0, 0.28)
def bell(r, v, f0=1180, ring=0.8, double=0.0):
    """round pinball or hand bell: a struck cup, not a tuned note"""
    one = lambda g: g * modes(r, f0 * np.array([1, 2.41, 3.94, 5.7, 7.9]), ring * np.array([1, .7, .45, .3, .18]), [1, .8, .55, .35, .2], bright=0.5 + 0.5 * v, pair=0.0035, jit=0.004)
    return add((one(1), 1, 0), (tap(r, 3000, 12000, .003), .4, 0), *([(one(0.75), 1, double)] if double else []))
def candy(r, near): f = r.uniform(1500, 3600); return near * modes(r, [f, f * 1.64, f * 2.4], [.018, .012, .008], [1, .7, .45], atk=0.0002)
def ice_chirp(r, v):
    """frozen lakes answer a knock with a falling 'pew': high tones travel faster in ice"""
    t = T(.2); f = 420 + 5200 * np.exp(-t / .016); c = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 26); return add((fade(c, .001), 1, 0), (tap(r, 1800, 13000, .012), .9 * v, 0), (modes(r, [r.uniform(130, 170)], .08, 1), .7 * v, 0))
def water_plop(r, v, f=420): return add((bubble(r, f, .11, .9), 1, .012), (bubble(r, f * 1.9, .05, .8), .4, .045), (tap(r, 500, 7000, .035, .002), .45 * v, 0))
def glug(r, f=120, n=3, gap=.11):
    p, t = [], 0
    for i in range(n): p.append((bubble(r, f * r.uniform(.85, 1.25) * (1 + .12 * i), r.uniform(.12, .2), .8), 1 - .15 * i, t)); t += gap * r.uniform(.7, 1.3)
    return add(*p)
def pluck(r, f=520, d=.35):
    n = int(SR / f); b = lp(r.normal(size=n), 6000); o = np.zeros(int(d * SR)); o[:n] = b
    for i in range(n, len(o)): o[i] = 0.4985 * .985 * (o[i - n] + o[i - n - 1 if i > n else 0])
    return fade(o, .0005, .05)
def creak(r, d, f, rate, env):
    """stick and slip: rubber or wood that gives in tiny jerks"""
    o = np.zeros(int(d * SR)); t = 0; R = np.array(rate, float)
    while t < d: i = int(t * SR); o[i] = r.uniform(.5, 1); t += r.uniform(.8, 1.25) / np.interp(t, R[:, 0], R[:, 1])
    k = modes(r, f, .03, [1 / (i + 1) for i in range(len(f))], jit=0); return fade(signal.fftconvolve(o, k)[:len(o)] * curve(env, len(o)), .005, .02)
