"""Sound effects and mix for the whole film. Run again at any time:  python audio/build_mix.py   (about a minute, no downloads)
Reads  out/review/*_hits.json (what is seen, and when), audio/vo_timeline.wav (the voice, only its level is set), audio/words.json.
Writes audio/mix/mix.wav = voice_only.wav + sfx_only.wav, 48 kHz stereo 24-bit, 3665 frames of film; audio/sfx/*.wav, one example of every sound; audio/mix/events.json for check_mix.py."""
import json, os, subprocess, sys, zlib
import numpy as np
from scipy import signal, ndimage
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from sounds import *
ROOT = os.path.dirname(HERE); N = 3665 * 1600
# ── what you may want to turn ──
VOICE_DB = -1.0            # the voice as recorded is -18 LUFS in one channel, -15 in two; this makes it -16
WHOOSH, OTHER = 0.75, 0.9  # his taste, under the voice
DUCK_DB = -6.0
SFX_DB = 1.5               # all effects together
BROLL = (8.59, 23.59); BROLL_DB = -1.5   # the B-roll on top of that
CEILING = 10 ** (-1.7 / 20)

db = lambda x: 20 * np.log10(np.maximum(np.asarray(x, float), 1e-9)); lin = lambda d: 10 ** (d / 20)
K = np.vstack([signal.butter(2, 60, "high", fs=SR, output="sos"), signal.butter(1, 60, "high", fs=SR, output="sos")])
def loud(x):
    """how loud a sound is, dB: strongest 50 ms after an ear-like filter (weak lows, a little more highs); very short clicks count by their peak"""
    y = signal.sosfilt(K, x); y = y + 0.4 * hp(y, 1700, 1); w = int(.05 * SR); e = np.convolve(np.pad(y, (0, w)) ** 2, np.ones(w) / w); return max(10 * np.log10(e.max() + 1e-18), db(np.abs(x).max()) - 15)
BUS = {k: np.zeros((N, 2)) for k in ("hit", "whoosh", "bed")}; SEND = {k: np.zeros((N, 2)) for k in ("studio", "wood", "hall")}
EVENTS, SAVED = [], set()
def rng(*key): return np.random.default_rng(zlib.crc32(repr(key).encode()))
def put(name, t, x, level, pan=0.0, bus="hit", room=None, wet=0.12):
    """level = loudness in dB; pan -1..1, one number or [(t, pan)...]"""
    x = np.asarray(x, float) * lin(level - loud(x)); i = int(round(t * SR)); n = min(len(x), N - i); x = x[:n]
    p = np.clip(curve(pan, n) if isinstance(pan, list) else np.full(n, pan), -1, 1) * 0.7; a = (p + 1) * np.pi / 4; s = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 2 ** .5 * lin(-3) ** 0
    BUS[bus][i:i + n] += s
    if room: SEND[room][i:i + n] += s * wet
    EVENTS.append(dict(t=round(t, 4), name=name, level=round(level, 1), bus=bus))
    if name not in SAVED and bus != "bed": SAVED.add(name); write(f"{HERE}/sfx/{name}.wav", (s / max(1e-9, np.abs(s).max()) * .5))
def write(path, x): subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f64le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_s24le", path], input=np.asarray(x, "<f8").tobytes(), check=True)
def whoosh(r, d, lo, hi, peak=.55, bw=.9): return air(r, d, [(0, lo), (d * peak, hi), (d, lo * 1.15)], bw, [(0, 0), (d * peak * .5, .25), (d * peak, 1), (d * (peak + 1) / 2, .3), (d, 0)])
hits = lambda p: json.load(open(f"{ROOT}/out/review/{p}_hits.json", encoding="utf8"))["hits"]
def near(*pts):
    """x on screen by time"""
    return lambda t: float(np.interp(t, *np.array(pts, float).T))
for f in os.listdir(f"{HERE}/sfx"):
    if f.endswith(".wav"): os.remove(f"{HERE}/sfx/{f}")

# ═══ 0. The hook, 0 to 5 s: a fall, a squash, a beat of stamps, two presses, five phones, full stop ═══
def squash(q):
    """the Orb goes flat: a slap on thick paper, a low push, a rubbery 'blat' that slides down, and the paper crumples after it"""
    n = int(.17 * SR); f = curve([(0, 620), (.05, 330), (.17, 150)], n); ph = 2 * np.pi * np.cumsum(f) / SR
    blat = (np.sin(ph) + .5 * np.sin(2 * ph) + .3 * np.sin(3 * ph)) * (1 + .5 * np.sin(2 * np.pi * 47 * T(.17)[:n])) * curve([(0, 0), (.006, 1), (.07, .6), (.17, 0)], n)
    crumple = grains(q, .2, [(0, 260), (.08, 150), (.2, 25)], lambda t: q.uniform(.1, 1) * tap(q, 1300, 8000, q.uniform(.003, .012)))
    return add((tap(q, 450, 8000, .045), 1.5, 0), (modes(q, [98, 185, 390, 720], [.16, .1, .06, .04], [1.2, .9, .7, .5], atk=.0008), 1, 0), (blat, .75, .012), (unit(crumple), .5, .02))
def stamp(q, v, beat):
    """a rubber stamp on thick paper: a dull knock, then the rubber lets go"""
    f = (205 if beat else 262) * q.uniform(.94, 1.07); return add((modes(q, [f, f * 2.05, f * 3.4, f * 5.2], [.075, .05, .035, .02], [1, .85, .6, .35], bright=.4 + .6 * v, atk=.0006), .8, 0), (modes(q, [1150, 1840], [.022, .015], [.7, .5]), .8, 0), (tap(q, 700, 6500, .015), 1.3, 0), (tap(q, 1500, 5500, .006), .16, q.uniform(.036, .05)))
def press(q, rows):
    """a heavy block of wood pushes a whole row into the paper"""
    return add((modes(q, [74, 128, 215], [.13, .1, .08], [.8, 1, .9], atk=.001), .95, 0), (wood(q, 1, 150), .8, 0), (tap(q, 350, 4500, .03), 1, .001), *([(wood(q, .9, 128), .6, .009), (tap(q, 500, 5000, .025), .6, .009)] if rows > 1 else []), (unit(grains(q, .1, [(0, 200), (.1, 40)], lambda t: q.uniform(.2, 1) * tap(q, 1200, 7000, .005))), .3, .012))
def land(q, note):
    """each phone in the plastic, metal or glass of its age"""
    body = lambda f, g: (modes(q, [f, f * 1.8], [.08, .05], [1, .6], atk=.001), g, 0)
    if "thick" in note: return "phone_brick", add(body(112, 1.2), (modes(q, [310, 640, 1080, 1760], [.06, .045, .03, .02], [1, .9, .7, .4]), 1.1, 0), (tap(q, 700, 6000, .012), .9, 0), (modes(q, [450, 910], [.03, .02], 1), .4, .028)), -15.5   # chunky clack, the keys rattle
    if "folding" in note: return "phone_folding", add(body(150, .8), (modes(q, [720, 1390, 2350], [.035, .025, .018], [1, .8, .5]), .8, 0), (tap(q, 900, 7000, .008), .6, 0), (modes(q, [1850, 3300, 5200], [.02, .015, .01], [1, .8, .6]), .9, .05), (tap(q, 1800, 11000, .005), .8, .05)), -17   # and the hinge snaps
    if "first big" in note: return "phone_first_glass", add(body(140, .9), (modes(q, [2250, 3620, 5400], [.09, .06, .04], [1, .7, .4], pair=.003), .7, 0), (tap(q, 1200, 9000, .006), .7, 0)), -17
    if "slim" in note: return "phone_slim", add(body(185, .7), (modes(q, [1250, 2980, 4700], [.05, .045, .03], [.6, 1, .6], pair=.002), .7, 0), (tap(q, 1800, 11000, .004), .7, 0)), -17.5
    return "phone_today_stop", add((modes(q, [92, 168, 330], [.08, .07, .05], [1, 1, .9], atk=.0008), 1, 0), (tap(q, 450, 7000, .02), 1.1, 0), (modes(q, [2050, 3300], [.035, .025], [.5, .3]), .8, 0)), -13
for h in hits(1):
    k, v, t = h["kind"], h["strength"], h["t"]
    if t > 5: break
    q = rng("hook", t, k, h.get("x")); x = h.get("x", 0) * 1.3
    if k == "orb-fall":
        d = h["end"]; n = int(d * SR); e = [(0, .55), (.02, .7), (d * .75, 1), (d - .012, .8), (d, 0)]
        put("orb_falls", 0, fade(add((unit(air(q, d, [(0, 2700), (d, 780)], .07, e, 2048)), 1, 0), (unit(air(q, d, [(0, 1900), (d, 700)], .7, e)), .55, 0)), .004, .006), -13.5, 0)
    if k == "stamp-orb": put("orb_squashed", t, squash(q), -8, 0, room="studio", wet=.15)
    if k == "stamp": b = round((t - .62) / .15, 2); put("stamp", t, stamp(q, v, b % 2 == 0), -20 + 5 * (v - .55) + (1.8 if b % 4 == 0 else 0) + q.uniform(-.5, .5), x, room="studio")
    if k == "marble-in-cell": put("marble_in_cell", t, add((paper(q, .3, 210), 1, 0), (glass_ball(q, .3, 1.3), .35, 0)), -33, x)
    if k == "block-in": put("block_sweeps", t, whoosh(q, h["end"] - t, 260, 760, .75), -29, [(0, .7), (.3, 0)], "whoosh")
    if k == "block-out": put("block_away", t, whoosh(q, h["end"] - t, 380, 900, .25), -33, [(0, .1), (.27, .8)], "whoosh")
    if k == "press-row": put("wooden_press", t, press(q, 2 if "two" in h["note"] else 1), -14 if "two" in h["note"] else -15, 0, room="studio")
    if k == "tiles-straight": put("tiles_click_straight", t, add(*[(tap(q, 1500, 11000, .004), q.uniform(.4, 1), i * .0006) for i in range(12)], (modes(q, [880, 1720, 2900], [.03, .02, .015], [1, .8, .6]), 1.4, 0)), -17.5, 0, room="studio")
    if k == "phone-turn": put("card_flick", t, add((tap(q, 900, 7000, .006), .5, 0), (air(q, h["end"] - t, [(0, 1500), (.12, 3400), (h["end"] - t, 2200)], .6, [(0, 0), (.015, .9), (.06, .5), (h["end"] - t - .03, .7), (h["end"] - t, 0)]) * (1 + .6 * np.sin(2 * np.pi * 34 * T(h["end"] - t))), 4, 0)), -27, 0)
    if k == "phone-land": name, y, g = land(q, h["note"]); put(name, t, y, g, 0, room=None if "today" in name else "studio")   # the last one stops dead, without a room
    if k == "grid-slap": put("grid_slap", t, add(*[(card(q, .5), q.uniform(.3, .8), i * .0011) for i in range(8)], (paper(q, .7, 190), .8, 0)), -23, 0, room=None if t > 4.4 else "studio")
    if k == "tile-twitch": put("tile_twitch", t, card(q, .3), -37, .02)

# ═══ 1. The opening, 5 to 8.59 ═══
r = rng("open")
put("tile_tremble", 5.55, grains(r, 1.2, [(0, 6), (.7, 16), (1.0, 18), (1.2, 4)], lambda t: r.uniform(.4, 1) * card(r, .3)) * curve([(0, .2), (.75, 1), (1.05, 1), (1.23, 0)], int(1.6 * SR)), -30, .02, room="studio")
put("dive", 5.1, whoosh(r, .95, 180, 700, .7), -32, 0, "whoosh")
put("tile_swell", 6.22, creak(r, .5, [260, 610, 1150], [(0, 25), (.5, 75)], [(0, .2), (.4, 1), (.5, 0)]), -31, 0, room="studio")
put("tile_round_pop", 6.72, add((bubble(r, 330, .09, .9), 1, 0), (tap(r, 700, 5000, .01), .3, 0)), -24, 0, room="studio")
for t, v in [(7.44, .3), (7.57, .5), (7.72, .2)]: put("orb_on_paper", t, paper(rng(t), v), -27 + 6 * v, .02, room="studio")
put("orb_climb", 7.09, roll(r, .48, 480, [(0, 3), (.48, 6)], [(0, 0), (.1, .8), (.4, 1), (.48, 0)]), -34, 0)
put("orb_drop", 8.13, whoosh(r, .5, 260, 900, .8), -25, 0, "whoosh")

# ═══ 2. The Run: here the sound is the star ═══
R2, R3 = hits(2), hits(3)
r = rng("trap")
put("paper_flap", 8.7, add((air(r, .26, [(0, 500), (.26, 1500)], 1.1, [(0, 0), (.02, 1), (.09, .3), (.13, .7), (.26, 0)]), 1, 0), (0.05 * paper(r, .9, 120), 1, 0)), -17, 0, room="studio")
put("tile_pour_rec", 8.98, take("balls_cardboard.mp3", 1.0, 1.75, .92) * curve([(0, .1), (.35, 1), (.42, .1), (.55, .1), (.62, .7), (.82, .1)], len(take("balls_cardboard.mp3", 1.0, 1.75, .92))), -20, [(0, -.3), (.8, .3)], room="studio")
put("tile_patter", 8.95, grains(r, .95, [(0, 12), (.5, 75), (.8, 60), (.95, 15)], lambda t: (.06 if .42 < t < .6 else 1) * r.uniform(.25, 1) * card(r, .5)), -19, [(0, .3), (.9, -.3)], room="studio")
for h in R2:
    t, k, v, q = h["t"], h["kind"], h["strength"], rng("run", h["t"], h["kind"]); x = q.uniform(-.35, .35)
    if k == "paper-pop" and t < 9.45: put("tile_pop", t, card(q, .8), (-18 if t < 9.4 else -24) + q.uniform(-2, 2), q.uniform(-.8, .8), room="studio")
    if k == "door-slam": put("paper_door", t, add((paper(q, 1, 88), 1, 0), (tap(q, 250, 4500, .05), .8, 0), (paper(q, .8, 130), .45, .045)), -10.5, 0, room="studio", wet=.3)
    if k == "skylight": put("through_the_cell", t - .2, whoosh(q, .5, 250, 1500, .5), -17, 0, "whoosh")
    if k == "wood": put("wood_table", t, wood(q, .3 + .7 * v, 190 if v == .8 else 260), -25 + 11 * v, 0 if v in (.8, .25) else q.uniform(-.7, .7), room="wood", wet=.2)
    if k == "bumper":
        put("bumper_coil", t, add((modes(q, [72, 128], [.12, .07], [1, .5], atk=.001), 1.2, 0), (tap(q, 400, 6000, .016), .9, 0), (wood(q, .8, 330), .4, .006)), -14, [-.45, .45, -.2][int((t - 10.4) / .3)], room="wood")
        put("bumper_bell", t, bell(q, v, [1240, 1010, 1430][int((t - 10.4) / .3)], .55, .062), -13.5 + [0, .7, 1.5][int((t - 10.4) / .3)], [-.45, .45, -.2][int((t - 10.4) / .3)], room="wood", wet=.2)
    if k == "rubber": put("rubber", t, add((modes(q, [140, 310], [.07, .04], [1, .4], atk=.001), 1, 0), (tap(q, 300, 1500, .02), .5, 0)), -21, .1)
    if k == "flipper": put("flipper", t, add((modes(q, [66, 118, 205], [.13, .08, .05], [1, .8, .5], atk=.0006), 1.6, 0), (tap(q, 500, 9000, .02), 1.1, 0), (wood(q, 1, 270), .7, .004), (tap(q, 900, 7000, .012), .5, .055)), -10.5, .1, room="wood", wet=.2); put("launch", t + .02, whoosh(q, .42, 300, 2600, .9), -17, 0, "whoosh")
    if k == "lens": put("lens_bump", t, add((modes(q, [95, 170], [.12, .08], [1, .5], atk=.001), 1.3, 0), (modes(q, [2350, 3900, 6100], [.1, .07, .04], [.5, .3, .2], pair=.003), .5, 0), (tap(q, 300, 3500, .02), .6, 0)), -13, 0, room="hall", wet=.25)
    if k == "tooth": put("brass_tooth" if v > .5 else "brass_mesh", t, brass(q, v, {12.42: 88, 12.797: 118, 13.25: 98, 13.75: 134}.get(t, 210), .9 if v > .5 else .35), -22 + 10.5 * v, x * (1 if v > .5 else 2), room="hall", wet=.22)
    if k == "fling": put("shot_from_port", t, add((brass(q, .9, 240, .3), .5, 0), (bubble(q, 210, .1, 1.2), .8, 0), (whoosh(q, .5, 1800, 500, .15), 4, 0)), -14, 0, room="hall")
    if k == "cloth" : put("baize", t, cloth_hit(q, v), -31 + 18 * v + (3 if v > .4 else 0), 0 if v > .4 else x * 2)
    if k == "cushion": put("table_cushion", t, add((modes(q, [118, 240], [.08, .05], [1, .4], atk=.002), 1, 0), (tap(q, 250, 1800, .02), .35, 0)), -29 + 22 * v, x * 2.4, room="wood")
    if k == "ball-ball" and t > 15: put("pool_click", t, pool_ball(q, .7), -16, .4, room="wood", wet=.25)
    if k == "pocket": put("pocket_lip", t, add((wood(q, .8, 150), 1, 0), (tap(q, 300, 2500, .04), .5, .01)), -17, 0, room="wood"); put("pocket_thud", t + .14, add((modes(q, [54, 97, 160], [.32, .16, .09], [1, .6, .3], atk=.002), 1, 0), (tap(q, 150, 900, .09), .5, 0), (modes(q, [70, 140], [.2, .1], [.5, .2], atk=.002), 1, .13)), -12, 0, room="hall", wet=.3)
# the clockwork behind the teeth: a slow heavy run of ticks
r = rng("clock"); put("clockwork_run", 12.2, add((grains(r, 1.55, [(0, 15), (1.5, 24)], lambda t: r.uniform(.3, .9) * small_brass(r, .5, r.uniform(700, 1500))), .5, 0), (air(r, 1.55, [(0, 140), (1.55, 210)], .7, [(0, 0), (.2, 1), (1.4, 1), (1.55, 0)]), 5, 0)), -23, 0, room="hall")
# the break, with its slow motion: the crack is made at full speed, then played slower and slower
r = rng("break"); parts = [(add((tap(r, 900, 14000, .012), 1.6, 0), (modes(r, [92, 151], [.2, .1], [1, .6], atk=.0008), 1.7, 0), (wood(r, .8, 170), .5, .003)), 1, 0)]
for h in R2:
    if h["kind"] == "ball-ball" and h["t"] < 15: parts.append((pool_ball(r, h["strength"]), .45 + .75 * h["strength"], h["t"] - 14.607))
parts += [(pool_ball(r, .6), g, d) for d, g in [(.021, .4), (.034, .5), (.052, .32), (.071, .35), (.096, .22), (.125, .25), (.16, .13), (.2, .16), (.24, .08)]]  # the balls behind, one after another
chalk = air(r, .9, [(0, 5200), (.9, 3400)], .75, [(0, 0), (.012, 1), (.12, .55), (.4, .2), (.9, 0)]) * (1 + .8 * np.abs(lp(r.normal(size=int(.9 * SR)), 90) * 12)); parts += [(chalk, 1.3, .004), (roll(r, .9, 210, [(0, 9), (.9, 6)], [(0, 0), (.1, 1), (.6, .6), (.9, 0)]), 3.5, .02)]
b = add(*parts); ir = r.normal(size=int(.8 * SR)) * np.exp(-T(.8) * 7.5); b = np.pad(b, (0, SR // 3)) / np.abs(b).max(); w = lp(signal.fftconvolve(b, ir)[:len(b)], 5500); b = b + .22 * w / np.abs(w).max()
b = warp(b, [(0, 1), (.1, 1), (.18, .36), (.5, .3), (.6, 1), (2, 1)]); b = b[:int(.95 * SR)] * curve([(0, 1), (.12, 1), (.2, .8), (.5, .8), (.62, .5), (.95, 0)], int(.95 * SR))
put("the_break", 14.607, b, -8.5, 0)
put("slow_motion_low", 14.66, fade(np.sin(2 * np.pi * np.cumsum(curve([(0, 74), (.4, 41), (.7, 38)], int(.65 * SR))) / SR), .04, .3), -23, 0)
put("run_at_rack", 14.36, roll(r, .2, 260, [(0, 9), (.3, 14)], [(0, .7), (.06, .5), (.12, .1), (.2, 0)]), -26, 0)   # then a held breath: nothing before the crack
put("balls_run_off", 15.15, roll(r, .75, 230, [(0, 11), (.7, 6)], [(0, 0), (.1, 1), (.45, .7), (.75, 0)], 1), -23, [(0, .3), (.75, -.4)], room="wood")
put("fall_in_dark", 15.98, air(r, .62, [(0, 170), (.62, 750)], .8, [(0, 0), (.3, .7), (.6, 1), (.62, 0)]), -23, 0, "whoosh")
# ice, wax, candy
r = rng("ice"); put("ice_slide", 16.14, roll(r, .5, [(0, 1900), (.46, 3300)], [(0, 12), (.5, 20)], [(0, 0), (.1, .5), (.44, 1), (.5, 0)], .8, .35), -19, 0, room="hall")
for h in R3:
    if h["kind"] == "ice-touch": q = rng(h["t"]); put("ice_pew" if h["strength"] > .5 else "ice_pew_small", h["t"], ice_chirp(q, h["strength"]), -13.5 if h["strength"] > .5 else -21, 0 if h["strength"] > .5 else q.uniform(.3, .8), room="hall", wet=.35)
carve = air(r, .98, [(0, 3600), (.34, 6200), (.95, 4800)], .75, [(0, 0), (.1, .35), (.34, 1), (.5, .75), (.68, .25), (.98, 0)]); edge = air(r, .8, [(0, 900), (.34, 1700), (.7, 1100)], .28, [(0, 0), (.08, .6), (.34, 1), (.55, .35), (.8, 0)]) * (1 + .6 * np.sin(2 * np.pi * np.cumsum(curve([(0, 38), (.34, 70), (.8, 45)], int(.8 * SR))) / SR))
chips = grains(r, .95, [(0, 20), (.3, 190), (.6, 90), (.95, 10)], lambda t: r.uniform(.1, 1) ** 2 * modes(r, [r.uniform(5200, 9500), r.uniform(9500, 14000)], [.03, .02], [1, .6]))
put("ice_carve", 16.68, add((unit(carve), 1, 0), (unit(edge), .8, 0), (unit(chips), .55, .03)), -11.5, [(0, .15), (.34, -.45), (.9, .35)], room="hall")
put("ice_softens", 17.08, lp(grains(r, .55, [(0, 14), (.5, 40)], lambda t: bubble(r, r.uniform(500, 1500), .05, .4)), 2600), -25, .2)
r = rng("wax"); put("wax_plunge", 17.44, add((modes(r, [62, 104, 190], [.35, .2, .1], [1, .7, .4], atk=.003), 1.2, 0), (fade(lp(r.normal(size=int(.3 * SR)), 650) * np.exp(-T(.3) * 14), .003), 4, 0), (tap(r, 400, 5000, .05, .001), .5, 0), (glug(r, 135, 5, .1), 1.5, .07), (lp(glug(r, 95, 3, .16), 500), 1.4, .5)), -11.5, 0)
put("wax_warm", 17.6, lp(air(r, 2.05, [(0, 110), (1, 85), (2.05, 130)], .7, [(0, 0), (.3, 1), (1.7, .9), (2.05, 0)]), 400), -24, 0)
put("wax_stretch", 17.8, lp(creak(r, .92, [170, 330, 560], [(0, 34), (.5, 19), (.88, 62)], [(0, 0), (.15, .7), (.6, .8), (.88, 1), (.92, 0)]), 800), -18, [(0, -.1), (.9, .15)])
put("wax_snap", 18.72, add((bubble(r, 175, .2, 1.3), 1, 0), (bubble(r, 120, .24, -.25), .7, .12), (bubble(r, 105, .22, .2), .4, .3), (tap(r, 200, 1300, .025, .001), .5, 0)), -14.5, 0, room="hall")
for t, f in [(18.2, 150), (18.98, 128), (19.2, 175), (19.34, 210)]: put("wax_bubble", t, lp(bubble(rng(t), f, .19, .6), 700), -21, rng(t).uniform(-.6, .6))
put("wax_rise", 19.42, add((glug(r, 150, 3, .05), 1, 0), (air(r, .18, [(0, 160), (.18, 900)], .8, [(0, 0), (.17, 1), (.18, 0)]), 6, 0)), -17, 0)
r = rng("candy"); put("wax_burst", 19.6, add((bubble(r, 260, .12, 1.5), 1.5, 0), (tap(r, 300, 9000, .035), 1.5, 0), (modes(r, [82], .2, 1, atk=.001), 1.2, 0)), -11, 0, room="studio")
for i, p in enumerate([-.75, 0, .75]):   # three crowds of sweets, left, near and right
    s = grains(r, 1.4, [(0, 95), (.25, 105), (.7, 60), (1.25, 16), (1.4, 3)], lambda t: candy(r, r.choice([.18, .3, .5, 1], p=[.4, .3, .2, .1]))); put(f"candy_storm_{i + 1}", 19.6, s, -14.5 if i == 1 else -15.5, p, room="studio", wet=.2)
u = [(0, 5), (1.2, 17)]; put("chute_roll", 19.8, add((roll(r, 1.22, [(0, 420), (1.1, 760), (1.22, 900)], u, [(0, 0), (.02, .5), (1.1, 1), (1.22, .9)], .55), 1, 0), (roll(r, 1.22, [(0, 1700), (1.22, 2600)], u, [(0, 0), (.02, .3), (1.22, 1)], .4), .5, 0)), -15.5, [(0, .3), (.35, -.4), (.7, .4), (1.05, 0)], room="studio")
for h in R3:
    q = rng("chute", h["t"])
    if h["kind"] == "chute-land": put("chute_land", h["t"], add((modes(q, [310, 520, 905, 1420], [.09, .06, .04, .03], [1, .8, .5, .3]), 1, 0), (tap(q, 700, 7000, .01), .5, 0)), -14, .3, room="studio")
    if h["kind"] == "chute-click": v = h["strength"]; put("chute_joint", h["t"], add((modes(q, np.array([560, 980, 1730]) * (.8 + .5 * v), [.05, .035, .02], [1, .7, .5]), 1, 0), (tap(q, 1200, 9000, .006), .7, 0)), -19 + 6 * v, q.uniform(-.4, .4), room="studio")
    if h["kind"] == "pipe-in":
        p = roll(q, .16, [(0, 380), (.13, 520)], [(0, 18), (.16, 22)], [(0, .5), (.12, 1), (.16, .8)], 1); o = p.copy()
        for d in (.0021, .0043, .0064, .0085): m = int(d * SR); o[m:] += .75 * p[:-m]
        put("inside_pipe", h["t"], o, -13, 0)
    if h["kind"] == "pipe-out": put("out_of_pipe", h["t"], add((bubble(q, 340, .055, 1.4), 1, 0), (tap(q, 500, 8000, .012), .5, 0)), -12, 0)
# 21.12 to 23.2 nothing at all. Then one clean glass clink
put("the_clink", 23.2, jar_clink(rng("clink", 4), .95, 1.15), -12.5, 0, room="studio", wet=.1); put("small_clink", 23.667, jar_clink(rng("c2"), .35, .6), -23, 0, room="studio"); put("small_clink", 23.789, jar_clink(rng("c3"), .2, .4), -29, 0, room="studio")

# ═══ 3. Under the voice: sparse and soft ═══
r = rng("jar"); put("phone_glide", 24.25, whoosh(r, 1.1, 220, 620, .45), -31, [(0, .9), (1, .45)], "whoosh"); put("phone_set", 25.3, add((modes(r, [105, 190], [.09, .05], [1, .4], atk=.002), 1, 0), (tap(r, 300, 1500, .012), .3, 0)), -27, .4, room="studio")
put("tiles_fall", 26.45, grains(r, 1.25, [(0, 9), (1, 14), (1.25, 5)], lambda t: r.uniform(.5, 1) * card(r, .3)), -31, .05, room="studio")
last = -1
for h in hits(1):
    k, v, t = h["kind"], h["strength"], h["t"]
    if not k.startswith("marble-on") or t < 26 or v < .16 or t - last < .017: continue
    last = t; q = rng("jar", t, h["x"]); g = -31 + 13 * v ** .7 - (2.5 if 29.5 < t < 30.4 else 0)
    put("jar_knock" if k.endswith("glass") else "marble_click", t, jar_knock(q, v) if k.endswith("glass") else glass_ball(q, v), g + q.uniform(-1.5, 1.5), h["x"] * 1.3, room="studio", wet=.15)
for t, d, a, b in [(28.42, .55, 0, -.4), (29.14, .4, -.4, .1), (30.4, .5, .1, .4)]: put("tilt_air", t, whoosh(rng(t), d, 200, 520, .5), -32, [(0, a), (d, b)], "whoosh")
r = rng(33); put("push_in", 33.3, add((whoosh(r, 1.36, 180, 760, .96), 1, 0)), -25, 0, "whoosh"); put("glass_clears", 33.45, modes(r, [2150, 3380, 4710, 6220], [.9, .8, .6, .5], [1, .6, .5, .3], pair=.003, atk=.25), -34, 0)

SKIP = {}
def beat(p, table, pan=lambda h, q: q.uniform(-.2, .2)):
    """table: kind -> function(hit, random) giving (name, sound, level[, room[, bus]]); None = left out on purpose"""
    for h in hits(p):
        f = table.get(h["kind"], 0)
        if f == 0 or f is None: SKIP.setdefault(h["kind"], 0); SKIP[h["kind"]] += 1; continue
        q = rng(p, h["t"], h["kind"], h["note"] if "note" in h else ""); o = f(h, q)
        if o is None: continue
        for name, x, level, *rest in (o if isinstance(o, list) else [o]): put(name, h["t"], x, level, pan(h, q), rest[1] if len(rest) > 1 else "hit", rest[0] if rest else None)
dur = lambda h: h["end"] - h["t"]
def orb(room="studio"): return lambda h, q: ("orb_on_paper", paper(q, h["strength"]), -32 + 11 * h["strength"], room)
def orbroll(level=-37): return lambda h, q: ("orb_roll", roll(q, dur(h), 420, [(0, 4), (dur(h), 2.5)], [(0, 0), (dur(h) * .3, 1), (dur(h), 0)]), level)
def soft(name, lo, hi, level, peak=.5): return lambda h, q: (name, whoosh(q, dur(h), lo, hi, peak), level, None, "whoosh")
# teddies, aquarium, solar system
sway = near((33, 0), (35.5, 0), (36.6, -.1), (38, 0), (39, .1), (40, -.3), (41, .1), (41.7, -.5), (42.4, -.4), (43.3, .5), (43.7, .3), (43.9, -.2), (44.4, .3), (45, -.2), (45.6, .1), (46, 0), (60, 0)); follow = lambda h, q: sway(h["t"])
beat(5, {
 "cushion": lambda h, q: ("cushion", add((plush(q, 1), 1, 0), (plush(q, 1), .5, .03), (fade(air(q, .3, [(0, 700), (.3, 300)], 1, [(0, 0), (.02, 1), (.3, 0)]), .002), 5, 0)), -20.5, "wood"),
 "cushion-spring": lambda h, q: ("cushion_spring", creak(q, .16, [150, 290], [(0, 40), (.16, 90)], [(0, 1), (.16, 0)]), -31),
 "plush": lambda h, q: ("plush", plush(q, .7), -22 if h["strength"] > .5 else -29, "wood"),
 "water-plop": lambda h, q: ("water_plop", add((water_plop(q, .8, 360), 1, 0), (take("water_drop.mp3", .06, .5, .8), .4, .03)), -20.5, "hall"),
 "bubbles": lambda h, q: ("bubbles", lp(grains(q, .95, [(0, 26), (.5, 20), (.95, 4)], lambda t: q.uniform(.3, 1) * bubble(q, q.uniform(260, 1100), q.uniform(.04, .1), .5)), 2500), -26, "hall"),
 "bubble-catch": lambda h, q: ("bubble_catch", add((bubble(q, 190, .16, 1.1), 1, 0), (creak(q, .12, [420, 800], [(0, 60), (.12, 110)], [(0, .3), (.12, 0)]), .3, 0)), -23, "hall"),
 "bubble-swell": lambda h, q: ("bubble_swell", air(q, .46, [(0, 190), (.46, 480)], .7, [(0, 0), (.4, 1), (.46, 0)]), -28, None, "whoosh"),
 "ring-land": lambda h, q: ("stone_tick", add((modes(q, [820, 1490, 2600], [.05, .03, .02], [1, .6, .3]), 1, 0), (tap(q, 900, 6000, .008), .4, 0)), -25 if h["strength"] > .5 else -33, "hall"),
 "pass-near": lambda h, q: None}, follow)
r = rng("sun"); n = int(2.75 * SR); hum = sum(a * np.sin(2 * np.pi * f * T(2.75) + p) for f, a, p in [(61, 1, 0), (61.7, .7, 1), (92.6, .5, 2), (123.5, .25, 3)]); put("sun_hum", 39.45, hum[:n] * curve([(0, 0), (.6, .8), (2, 1), (2.75, 0)], n), -30, 0)
put("ring_gravel", 40.02, roll(r, 2.2, 620, [(0, 1), (.4, 2), (2.2, 3)], [(0, 0), (.4, 1), (1.7, 1), (2.2, 0)], .8), -34, [(0, -.4), (.5, .4), (1.03, .3), (1.7, -.6), (2.2, -.4)])
# record, cradle, balloons, wheel
beat(6, {
 "groove-run": lambda h, q: ("groove_run", air(q, dur(h), [(0, 1200), (.56, 4200)], .5, [(0, 0), (.45, 1), (.56, 0)]) * (1 + .7 * np.sin(2 * np.pi * 27 * T(dur(h)))), -34),
 "needle": lambda h, q: ("needle", add((modes(q, [78, 150], [.1, .05], [1, .4], atk=.002), 1, 0), (tap(q, 1500, 7000, .006), .35, .004)), -23, "wood"),
 "record-noise": lambda h, q: ("record_crackle", add((grains(q, 1.33, [(0, 38), (1.33, 30)], lambda t: q.uniform(.05, 1) ** 3 * tap(q, 1200, 9000, .003)), 1, 0), (air(q, 1.36, [(0, 4200)], .9, [(0, 0), (.05, 1), (1.3, 1), (1.36, 0)]), .25, 0)), -29),
 "flung": lambda h, q: ("flung", whoosh(q, .4, 420, 1500, .6), -26, None, "whoosh"), "sleeve-in": lambda h, q: ("card_puff", paper(q, .5, 240), -29),
 "cradle-click": lambda h, q: ("cradle_click", steel(q, h["strength"]), -18.5 - 5 * (1 - h["strength"]) * 2, "studio"),
 "string-catch": lambda h, q: ("string_tick", pluck(q, 900, .06), -33),
 "string-snap": lambda h, q: ("string_snap", add((pluck(q, 610, .3), 1, 0), (pluck(q, 455, .25), .6, .018), (tap(q, 1500, 9000, .005), .4, 0)), -22, "studio"),
 "balloon-fill": lambda h, q: ("balloon_stretch", take("balloon_rub.mp3", 1.55, 1.9, 1.05), -28),
 "rise": soft("rise", 240, 900, -30, .6), "balloon-pass": soft("balloon_pass", 130, 330, -28, .5),
 "balloon-touch": lambda h, q: ("balloon_touch", take("balloon_rub.mp3", 3.7, 3.85, .9), -35),
 "cabin-land": lambda h, q: [("cabin_tub", add((plush(q, .6), 1, 0), (wood(q, .3, 210), .3, 0)), -23, "wood"), ("cabin_bell", bell(q, .3, 2650, .5), -33, "wood")]}, follow)
r = rng("fair"); put("crickets", 47.7, take("crickets.mp3", 1, 4.0) * curve([(0, 0), (.6, 1), (1.7, 1), (2.6, 0)], len(take("crickets.mp3", 1, 4.0))), -38, .3, "bed")
put("wheel_creak", 48.1, add(*[(wood(r, .15, r.uniform(260, 420)), .5, .23 * i + r.uniform(0, .05)) for i in range(8)], (creak(r, 1.7, [340, 770, 1300], [(0, 22), (.8, 31), (1.7, 19)], [(0, 0), (.4, 1), (.7, .2), (1.1, .9), (1.7, 0)]), .25, 0)), -32, 0, room="wood")
# globes and function marbles
fx = near((49.3, 0), (51, .1), (53, .05), (54.2, .1), (55.5, 0), (56.3, .15), (57, .15), (57.7, .15), (58.4, .1), (60, .0), (61, .1), (62, 0))
def character(h, q):
    k = h["kind"]
    if k == "bell-ring": return ("small_bell", add(*[(bell(q, .35, 1890, .55), g, d) for g, d in [(1, 0), (.6, .3), (.35, .6)]]), -24.5, "studio")
    if k == "wifi-arcs": return ("wifi_ticks", add(*[(modes(q, [1150 * 1.17 ** i, 2700 * 1.17 ** i], [.05, .03], [1, .3]), .6 + .13 * i, .14 * i) for i in range(4)]), -26, "studio")
    if k == "bluetooth-pair": return ("pair_blips", add((modes(q, [640, 1290], [.12, .05], [1, .2], atk=.004), .8, 0), (modes(q, [905, 1820], [.16, .06], [1, .2], atk=.004), 1, .13)), -26, "studio")
    if k == "note-write": return ("pencil", add(*[(air(q, .12, [(0, 3000), (.12, 4100)], .6, [(0, 0), (.015, 1), (.08, .7), (.12, 0)]) * (1 + .6 * np.sin(2 * np.pi * q.uniform(55, 80) * T(.12))), q.uniform(.7, 1), .155 * i) for i in range(4)]), -27)
    if k == "cloud-drift": return ("cloud_breath", whoosh(q, .8, 420, 900, .4), -31)
    if k == "photo-open": return ("shutter", add((tap(q, 1500, 9000, .008), 1, 0), (tap(q, 900, 5000, .012), .7, .018), (air(q, .06, [(0, 3500)], .5, [(0, 0), (.03, 1), (.06, 0)]), 2, .02), (tap(q, 1100, 7000, .01), .9, .085)), -25, "studio")
    if k == "cursor-blink": return ("key_taps", add(*[(add((tap(q, 1100, 7000, .007), 1, 0), (modes(q, [260], .03, 1), .5, .002)), g, d) for d, g in [(0, .8), (.09, .5), (.21, .7), (.53, .8), (.63, .5), (1.05, .8)]]), -28)
    if k == "voice-bars": return ("bars_flutter", add(*[(modes(q, [q.uniform(480, 980)], .05, 1, atk=.008), q.uniform(.4, 1), .075 * i + q.uniform(0, .02)) for i in range(11)]), -32)
ch = {k: character for k in ("bell-ring", "wifi-arcs", "bluetooth-pair", "note-write", "cloud-drift", "photo-open", "cursor-blink", "voice-bars")}
beat(7, {**ch,
 "glass-close": lambda h, q: ("glass_ring", modes(q, [1310, 2070, 3040], [1, .8, .5], [1, .5, .25], pair=.002, atk=.12, dur=1.0), -30, "hall"),
 "pull-back": lambda h, q: [("pull_back", whoosh(q, 1.1, 240, 950, .6), -29, None, "whoosh"), ("globe_tinkles", grains(q, 1, [(0, 8), (.7, 26), (1, 12)], lambda t: q.uniform(.2, 1) * modes(q, [q.uniform(3200, 6800)], .12, 1)), -36, "hall")],
 "orb-pop": lambda h, q: ("small_pop", bubble(q, 420, .06, 1.1), -26), "all-32": lambda h, q: ("shelf_note", add((wood(q, .4, 165), 1, 0), (modes(q, [1490, 2380, 3510], [.6, .5, .3], [.3, .2, .1], pair=.003), 1, 0)), -28, "wood"),
 "orb-on-wood": lambda h, q: ("wood_tock", wood(q, h["strength"], 300), -30 + 14 * h["strength"], "wood"), "orb-on-paper": orb(), "orb-roll": orbroll(),
 "marble-land": lambda h, q: ("function_marble" if h["strength"] > .5 else "function_marble_bounce", add((paper(q, .6, 140), 1, 0), (glass_ball(q, .5, 1.5), .5, 0), (modes(q, [1650, 2700], [.06, .04], [.3, .2]), 1, 0)), -20 if h["strength"] > .5 else -29, "studio"),
 "marble-click": lambda h, q: ("marble_click", glass_ball(q, .6, 1.3), -25, "studio"), "marble-roll": orbroll(-34), "marble-stop": lambda h, q: ("marble_stop", add((glass_ball(q, .3, 1.5), .5, 0), (paper(q, .3, 150), 1, 0)), -26, "studio"),
 "marbles-rush": lambda h, q: ("marbles_rush", add(*[(roll(q, 2.0, q.uniform(330, 700), [(0, q.uniform(5, 8)), (2, 1.5)], [(0, 0), (.9, 1), (1.4, .6), (2, 0)], .8), 1, 0) for _ in range(5)]), -28.5),
 "marble-settle": lambda h, q: ("settle_tick", glass_ball(q, .3, q.uniform(.9, 1.5)), -31 + q.uniform(-2, 2), "studio"), "all-42": lambda h, q: ("all_there", add((paper(q, .5, 120), 1, 0), (glass_ball(q, .3, 1.6), .3, 0)), -26, "studio")},
 lambda h, q: q.uniform(-.8, .8) if h["kind"] == "marble-settle" else fx(h["t"]))
# version beat and drawers
side = lambda h, q: -.95 if "left" in h["note"] and h["kind"] == "car-pass" else .95 if h["kind"] == "car-pass" else .3 if h["kind"].startswith("orb") else q.uniform(-.75, .75) if h["kind"] == "teddy-land" else float(np.interp(h["t"], [82.6, 83.1], [-.6, .75])) if h["kind"] == "phone-slide" and h["t"] < 84 else -.25 if h["t"] > 81 and h["t"] < 82.5 else 0
def car(h, q):
    x = air(q, .42, [(0, 950), (.17, 1100), (.25, 640), (.42, 520)], .8, [(0, 0), (.1, .25), (.19, 1), (.28, .3), (.42, 0)]); return x
beat(8, {
 "marbles-roll": lambda h, q: ("marbles_part", add(*[(roll(q, .95, q.uniform(330, 650), [(0, 6), (.9, 2)], [(0, 0), (.3, 1), (.95, 0)], .8), 1, 0) for _ in range(4)], (grains(q, .8, [(0, 25), (.8, 4)], lambda t: .16 * q.uniform(.2, 1) * glass_ball(q, .3)), 1, 0)), -29),
 "phone-rise": lambda h, q: ("phone_rise", add((air(q, .72, [(0, 120), (.6, 330)], .8, [(0, 0), (.45, 1), (.72, 0)]), 1, 0), (air(q, .72, [(0, 900), (.6, 2100)], .5, [(0, 0), (.5, 1), (.72, 0)]), .5, 0)), -25, None, "whoosh"),
 "phone-set": lambda h, q: ("phone_set", add((modes(q, [82, 150], [.14, .07], [1, .5], atk=.002), 1, 0), (tap(q, 300, 1800, .012), .3, 0)), -21.5, "studio"),
 "orb-on-paper": orb(), "orb-roll": orbroll(), "orb-on-wood": lambda h, q: ("wood_tock", wood(q, h["strength"], 300), -27, "wood"), "orb-on-road": lambda h, q: ("orb_on_road", add((paper(q, .7, 120), 1, 0), (tap(q, 500, 2500, .02), .5, .05)), -24), "orb-on-baize": lambda h, q: ("baize", cloth_hit(q, .5), -30 + 12 * h["strength"]),
 "tap": lambda h, q: ("tap_on_glass", add((modes(q, [180, 390], [.06, .03], [1, .4], atk=.001), 1, 0), (tap(q, 1800, 9000, .006), .55, 0), (modes(q, [2300, 3650], [.03, .02], [.25, .15]), 1, 0)), -18.5, "studio"),
 "drawer-open": lambda h, q: ("drawer_open", whoosh(q, .46, 500, 1700, .6), -26, None, "whoosh"),
 "phone-turn": lambda h, q: ("phone_turn", whoosh(q, dur(h), 260, 1050, .5), -28.5, None, "whoosh"),
 "world-tank": lambda h, q: ("water_bloom", add((lp(air(q, .9, [(0, 160), (.5, 420), (.9, 200)], .8, [(0, 0), (.3, 1), (.9, 0)]), 900), 6, 0), (glug(q, 230, 5, .1), .7, .08)), -25, "hall"),
 "world-road": lambda h, q: ("road_wind", whoosh(q, .6, 300, 1100, .6), -28, None, "whoosh"),
 "world-space": lambda h, q: ("space_bloom", fade(np.sin(2 * np.pi * np.cumsum(curve([(0, 48), (.5, 70), (1.2, 66)], int(1.2 * SR))) / SR) + .4 * np.sin(2 * np.pi * 97 * T(1.2)), .3, .7), -28),
 "teddy-land": lambda h, q: ("teddy_thump", add((plush(q, .5), 1, 0), (wood(q, .2, 200), .12, .002)), (-27 if "12 of 12" in h["note"] else -31.5 + q.uniform(-1.2, 1.2)), "wood") if h["strength"] > .3 else None,
 "planets-turn": lambda h, q: ("planets_air", air(q, 1.75, [(0, 340), (.9, 620), (1.75, 380)], .45, [(0, 0), (.5, 1), (1.2, .8), (1.75, 0)]), -33),
 "road-engine": lambda h, q: ("tyres_on_tarmac", add((air(q, 3.0, [(0, 330), (2.1, 620), (3, 500)], .8, [(0, 0), (.3, .7), (2.1, 1), (2.8, .7), (3, 0)]), 1, 0), (air(q, 3.0, [(0, 95), (2.1, 150), (3, 130)], .4, [(0, 0), (.3, 1), (2.8, .8), (3, 0)]), .5, 0)), -31),
 "rack-hit": lambda h, q: ("rack_hit", add(*[(pool_ball(q, .9 - .06 * i), 1 - .08 * i, d) for i, d in enumerate([0, .002, .006, .013, .024, .04, .065, .1])], (modes(q, [110], .09, 1), .6, 0)), -17.5, "wood"),
 "balls-roll": lambda h, q: ("balls_roll", roll(q, .6, 260, [(0, 10), (.6, 5)], [(0, 0), (.1, 1), (.6, 0)]), -31), "rack-slide": lambda h, q: ("rack_slide", air(q, .56, [(0, 700), (.56, 1000)], .8, [(0, 0), (.3, 1), (.56, 0)]), -31),
 "rack-set": lambda h, q: ("rack_set", add(*[(pool_ball(q, .5), 1 - .13 * i, d) for i, d in enumerate([0, .012, .02, .033, .05])], (wood(q, .4, 240), .6, 0)), -22, "wood"),
 "triangle-lift": lambda h, q: ("triangle_lift", wood(q, .3, 420), -31, "wood"),
 "phone-slide": lambda h, q: ("phone_card", add((air(q, .07, [(0, 1700), (.07, 2700)], .7, [(0, 0), (.012, 1), (.07, 0)]), 3, 0), (tap(q, 600, 3000, .012), .4, .03)), -28 + q.uniform(-1, 1)),
 "phones-set": lambda h, q: ("phones_set", add((modes(q, [92, 165], [.12, .06], [1, .5], atk=.002), 1, 0), (tap(q, 400, 2600, .014), .4, 0)), -22, "studio"),
 "push-in": soft("push_soft", 200, 520, -32, .6), "car-pass": lambda h, q: None}, side)
for h in hits(8):
    if h["kind"] == "car-pass": q = rng("car", h["t"]); s = -1 if "left" in h["note"] else 1; put("car_pass", h["t"] - .19, car(h, q), -26, [(0, .15 * s), (.19, .8 * s), (.42, s)], "whoosh")
# a letter, three jars, small settings
jars = near((85, 0), (89, .1), (91.9, -.35), (93.4, -.2), (93.9, .3), (94.5, -.3), (97.3, -.25), (97.4, .55), (98, .4), (100.6, .35), (101, .1), (102.5, .1), (104.5, -.1), (104.7, -.6), (105.4, -.35), (106.4, -.35), (107.5, 0), (110, .2))
def pour(h, q): x = take("water_pouring.mp3", .3, 1.35); x = x * curve([(0, 0), (.08, 1), (.85, 1), (1.05, 0)], len(x)); g = air(q, 1.05, [(0, 480), (1.05, 1500)], .22, [(0, 0), (.1, 1), (.85, 1), (1.05, 0)]); return ("water_fills_jar", add((unit(x), 1, 0), (unit(g), .5, 0)), -23.5)
beat(9, {
 "phone-slide": soft("phones_part", 300, 800, -30, .4), "marbles-roll": lambda h, q: ("marbles_come", add(*[(roll(q, dur(h), q.uniform(330, 700), [(0, 7), (dur(h), 2)], [(0, 0), (.25, 1), (dur(h), 0)], .8), 1, 0) for _ in range(4)]), -30),
 "ball-click": lambda h, q: ("marble_click", glass_ball(q, h["strength"], 1.1), -32 + 9 * h["strength"], "studio"), "tap": lambda h, q: ("tap_on_glass", add((modes(q, [195, 400], [.06, .03], [1, .4], atk=.001), 1, 0), (tap(q, 1800, 9000, .006), .55, 0), (modes(q, [2450, 3800], [.03, .02], [.25, .15]), 1, 0)), -18.5, "studio"),
 "orb-on-paper": orb(), "orb-roll": orbroll(), "screen-gather": soft("gather", 600, 1900, -30, .7), "ball-in-line": lambda h, q: ("ball_in_line", glass_ball(q, .45, 1.55 - 1.1 * (h["strength"] - .3) * 3), -27 + 18 * (h["strength"] - .3), "studio"),
 "stage-pan": soft("stage_pan", 200, 640, -28.5, .45), "phone-turn": soft("phone_turn", 260, 1000, -30.5, .5), "water-pour": pour,
 "splash": lambda h, q: ("marble_plop", water_plop(q, .7, q.uniform(380, 640)), -25 + q.uniform(-1, 1), "studio"),
 "underwater": lambda h, q: ("tank_bubbles", take("water_bubbles.mp3", 0, 3.6) * curve([(0, 0), (.4, 1), (1.6, .5), (3.6, 0)], len(take("water_bubbles.mp3", 0, 3.6))), -37),
 "gear-drop": lambda h, q: ("gear_drop", small_brass(q, .9, q.uniform(330, 560)), -23.5 + (1.5 if h["strength"] > .5 else 0), "studio"), "ball-on-brass": lambda h, q: ("ball_on_brass", add((small_brass(q, .5, 900), 1, 0), (glass_ball(q, .4), .5, 0)), -28.5, "studio"),
 "sand-pour": lambda h, q: ("sand_pour", add((air(q, .85, [(0, 4600), (.85, 6200)], .7, [(0, 0), (.08, 1), (.6, .9), (.85, 0)]), 1, 0), (grains(q, .75, [(0, 160), (.75, 120)], lambda t: q.uniform(.1, .5) * tap(q, 3000, 12000, .002)), .2, 0)), -27),
 "stone-on-sand": lambda h, q: ("stone_on_sand", add((modes(q, [120, 260], [.07, .04], [1, .4], atk=.002), 1, 0), (tap(q, 1800, 7000, .03, .002), .35, 0)), -31 + 10 * h["strength"], "studio"),
 "sand-rake": lambda h, q: ("sand_rake", air(q, .65, [(0, 3300), (.65, 4300)], .6, [(0, 0), (.1, 1), (.5, .7), (.65, 0)]) * (1 + .4 * np.sin(2 * np.pi * 31 * T(.65))), -36), "ball-on-sand": lambda h, q: ("ball_on_sand", tap(q, 300, 3000, .03, .002), -33),
 "sand-line": lambda h, q: ("sand_line", air(q, 1.57, [(0, 3900), (1.57, 2800)], .45, [(0, 0), (.15, 1), (.8, .5), (1.57, 0)]), -36),
 "orb-on-phone": lambda h, q: ("orb_on_phone", add((modes(q, [240, 520, 1150], [.06, .04, .03], [1, .5, .3]), 1, 0), (tap(q, 1200, 7000, .006), .4, 0)), -24, "studio"),
 "status-hide": lambda h, q: ("status_swish", air(q, .32, [(0, 2300), (.3, 5200)], .5, [(0, 0), (.12, 1), (.32, 0)]), -25), "record-roll": lambda h, q: ("record_rolls_in", roll(q, .7, 330, [(0, 3), (.7, 1.5)], [(0, 0), (.15, 1), (.7, 0)], .7), -29),
 "glass-fade": lambda h, q: ("turns_to_glass", add((modes(q, [2480, 3730, 5290, 7050], [1.2, 1, .8, .6], [1, .7, .5, .3], pair=.004, atk=.45, dur=1.15), 1, 0), (air(q, .95, [(0, 3500), (.95, 8000)], .6, [(0, 0), (.6, 1), (.95, 0)]), .8, 0)), -29, "hall"),
 "coin-flip": lambda h, q: ("coin_flip", add((modes(q, [3150, 5020, 7400], [.5, .4, .3], [1, .7, .4], pair=.004, dur=.525), 1, 0), (tap(q, 2000, 10000, .005), .4, 0)) * (.55 + .45 * np.cos(2 * np.pi * np.cumsum(curve([(0, 9), (.5, 15)], int(.525 * SR))) / SR)), -26, "studio"),
 "coin-set": lambda h, q: ("coin_set", add((glass_ball(q, .5, 1.4), 1, 0), (modes(q, [210], .05, 1), .7, 0)), -23, "studio"), "pull-back": soft("pull_soft", 200, 560, -31, .5), "sheet-open": lambda h, q: ("sheet_open", whoosh(q, .42, 480, 1500, .65), -27, None, "whoosh")},
 lambda h, q: q.uniform(-.7, .7) if h["kind"] == "ball-click" else float(np.interp(h["strength"], [.3, .48], [-.45, .35])) if h["kind"] == "ball-in-line" else jars(h["t"]))
r = rng("run"); t = 94.5; i = 0   # the Work jar's clockwork: quick tick-tock that winds down
while t < 99.7: put("clock_tick", t, small_brass(r, .3, (1350 if i % 2 else 1120) * r.uniform(.97, 1.03)), -30.5 - (0 if t < 97 else (t - 97) * 4.5), float(jars(min(t, 97.3))), room="studio"); t += .118 * r.uniform(.96, 1.04) * (1 if t < 97 else 1 + (t - 97) * .75); i += 1
# the ending
ends = near((110.6, .1), (111.9, .3), (113.1, -.5), (114.1, .4), (114.54, .4), (115.4, -.3), (115.86, -.2), (117.04, 0), (117.5, -.1), (118.5, .15), (119, .1), (120, .15))
beat(10, {
 "wall-sink": lambda h, q: ("wall_sinks", air(q, .6, [(0, 900), (.6, 300)], .9, [(0, 0), (.15, 1), (.6, 0)]), -28, None, "whoosh"), "pull-back": soft("great_pull_back", 170, 620, -26, .4), "phone-slide": None, "orb-on-paper": lambda h, q: ("orb_on_paper", paper(q, .5), -28, "studio") if h["strength"] < .9 else ("orb_lands", add((paper(q, 1, 105), 1, 0), (modes(q, [61], .2, 1, atk=.002), .9, 0), (glass_ball(q, .6, 1.6), .35, 0)), -16.5, "wood"),
 "orb-roll": orbroll(-33), "orb-roll-wood": lambda h, q: ("roll_on_wood", roll(q, dur(h), 330, [(0, 5), (dur(h), 4)], [(0, 0), (.1, 1), (dur(h), 0)], .6), -32), "orb-on-wood": lambda h, q: ("wood_knock", wood(q, h["strength"], 215 + 45 * (h["strength"] - .7) * 5), (-23 + 1.0 * (h["t"] < 115) if h["strength"] > .5 else -32), "wood"),
 "wave": lambda h, q: ("light_wave", add((air(q, .95, [(0, 230 + 90 * h["strength"]), (.5, 520 + 300 * h["strength"]), (.95, 380)], .7, [(0, 0), (.35, 1), (.95, 0)]), 6, 0), (fade(np.sin(2 * np.pi * (64 + 16 * h["strength"]) * T(.95)), .2, .5), 1, 0)), -31 + 5 * h["strength"], "hall"),
 "globe-on": lambda h, q: ("globe_chime", modes(q, np.array([1, 2.32, 4.1]) * q.uniform(.86, 1.16) * (1500 if h["t"] < 114 else 1950 if h["t"] < 115.5 else 2500), [.75, .4, .22], [1, .4, .15], pair=.002, atk=.003, bright=.5), -37 + 11 * h["strength"], "hall"),
 "orb-leap": lambda h, q: ("the_leap", whoosh(q, .74, 220, 1300, .82), -21.5, None, "whoosh"), "tile-rise": lambda h, q: ("tile_rises", add((air(q, .36, [(0, 220), (.34, 800)], .8, [(0, 0), (.3, 1), (.36, 0)]), 4, 0), (add((bubble(q, 150, .14, .9), 1, 0), (modes(q, [72], .14, 1, atk=.002), .7, 0)), 1.4, .33)), -20, "studio"),
 "orbit-draw": lambda h, q: ("orbit_ribbon", air(q, 1.12, [(0, 520), (1.1, 2300)], .3, [(0, 0), (.2, .6), (.95, 1), (1.12, 0)]), -28.5), "letter-rise": lambda h, q: ("letter_rises", add((air(q, .36, [(0, 300), (.36, 700)], .7, [(0, 0), (.33, 1), (.36, 0)]), 2.5, 0), (add((wood(q, .7, 310), 1, 0), (tap(q, 900, 7000, .008), .5, 0)), 1.1, .355)), -22, "studio"),
 "name-rise": lambda h, q: ("name_ticks", add(*[(tap(q, 1800, 7000, .006), q.uniform(.6, 1), .058 * i) for i in range(12)]), -33, "studio"), "ball-in-place": lambda h, q: ("ball_in_place", add((glass_ball(q, .8, 1.2), 1, 0), (modes(q, [1900, 3010], [.18, .1], [.3, .2], pair=.003), 1, 0)), -22, "studio"),
 "arrow-down": lambda h, q: ("arrow_lands", add((modes(q, [88, 165], [.13, .07], [1, .5], atk=.002), 1, 0), (tap(q, 500, 4000, .015), .5, 0)), -19, "studio"), "orb-to-icon": lambda h, q: ("last_bell", bell(q, .4, 1320, 1.3), -24, "hall")}, lambda h, q: q.uniform(-.75, .75) if h["kind"] == "globe-on" else ends(h["t"]))

# ═══ 4. The air of each place: barely there, no gaps, no edges ═══
AIRS = [(0, 5.9, 420, 1.5, -57), (5.9, 8.6, 420, 1.5, -55), (8.6, 10.0, 600, 1.4, -48), (10.0, 12.05, 300, 1.2, -46), (12.05, 13.9, 170, 1.0, -44), (13.9, 16.1, 260, 1.2, -48), (16.1, 17.6, 900, 1.3, -44), (17.6, 19.6, 130, .8, -42), (19.6, 21.0, 700, 1.4, -47),
 (23.75, 34.6, 420, 1.5, -57), (34.6, 37.9, 280, 1.2, -54), (37.9, 39.8, 190, .9, -46), (39.8, 42.2, 95, .8, -48), (42.2, 43.8, 240, 1.2, -53), (43.8, 46.2, 480, 1.5, -57), (46.2, 47.9, 560, 1.0, -47), (47.9, 49.8, 380, 1.2, -50), (49.8, 70.6, 420, 1.5, -57), (70.6, 71.7, 190, .9, -48), (71.7, 73.9, 280, 1.2, -54),
 (73.9, 76.2, 95, .8, -49), (76.2, 79.4, 420, 1.2, -50), (79.4, 82.4, 260, 1.2, -53), (82.4, 111.2, 420, 1.5, -57), (111.2, 117.0, 260, 1.3, -54), (117.0, 121.9, 420, 1.5, -57)]
for i, (a, b, f, bw, g) in enumerate(AIRS):
    d = b - a + .4; q = rng("air", i)
    for side_ in (-.8, .8):
        m = min(d, 8); x = air(q, m, [(0, f)], bw, [(0, 1)], 2048); c = int(.5 * SR)   # an 8 s loop with a soft join
        if d > 8:
            w = np.sin(np.linspace(0, np.pi / 2, c)) ** 2; L = x[:-c].copy(); L[:c] = L[:c] * w ** .5 + x[-c:] * (1 - w) ** .5; x = np.tile(L, int(d * SR / len(L)) + 1)[:int(d * SR)]
        x = x * np.sqrt(np.clip(curve([(0, 0), (.4, 1), (max(.41, d - .4), 1), (d, 0)], len(x)), 0, 1)); s = np.sqrt((x ** 2).mean()); j = max(0, int((a - .2) * SR)); x = x / s * lin(g - 3); n = min(len(x), N - j)
        p = (side_ * .7 + 1) * np.pi / 4; BUS["bed"][j:j + n] += np.stack([x[:n] * np.cos(p), x[:n] * np.sin(p)], 1)

# ═══ 5. Rooms ═══
wetsum = np.zeros((N, 2))
for name, d, dec, top in [("studio", .35, 17, 7500), ("wood", .5, 13, 4200), ("hall", 1.3, 5.2, 5200)]:
    for c in (0, 1): q = rng("room", name, c); ir = lp(q.normal(size=int(d * SR)), top) * np.exp(-T(d) * dec); ir[:int(.006 * SR)] = 0; ir = fade(ir, 0, .05) / np.sqrt((ir ** 2).sum()); wetsum[:, c] += signal.fftconvolve(SEND[name][:, c], ir)[:N] * 1.6
BUS["hit"] += wetsum

# ═══ 6. The mix ═══
t = np.arange(N) / SR; words = json.load(open(f"{HERE}/words.json", encoding="utf8")); spans = []
for w in words:
    if spans and w["start"] - spans[-1][1] < .55: spans[-1][1] = w["end"]
    else: spans.append([w["start"], w["end"]])
speech = np.zeros(N)
for a, b in spans: speech = np.maximum(speech, np.interp(t, [a - .22, a - .02, b + .08, b + .5], [0, 1, 1, 0]))
speech = speech * speech * (3 - 2 * speech); duck = lin(DUCK_DB * speech)
run = np.interp(t, [BROLL[0] - .1, BROLL[0] + .1, BROLL[1] - .3, BROLL[1] + .1], [0, 1, 1, 0])   # 1 in the B-roll
gate = np.interp(t, [14.44, 14.55, 14.604, 14.6069], [1, .02, .02, 1])                              # the held breath
gate *= np.interp(t, [21.05, 21.115, 23.195, 23.1999], [1, 0, 0, 1])                                # real silence
gate *= np.interp(t, [121.55, 122.1], [1, 0])
sfx = sum(BUS[k] * (g + (1 - g) * run)[:, None] for k, g in (("hit", OTHER), ("whoosh", WHOOSH), ("bed", 1.0))) * (duck * gate * lin(SFX_DB + BROLL_DB * run))[:, None]
sfx = signal.sosfiltfilt(signal.butter(1, 28, "high", fs=SR, output="sos"), sfx, axis=0) * (gate > 0)[:, None]
raw = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"{HERE}/vo_timeline.wav", "-f", "f64le", "-"], capture_output=True, check=True).stdout, float)
voice = np.zeros((N, 2)); voice[:len(raw)] = raw[:, None] * lin(VOICE_DB)
# peaks: only the effects give way, the voice is never touched. Measured between the samples too (4x)
low, held = 1.0, 0
for _ in range(3):
    need = np.ones(N)
    for c in (0, 1):
        s4, v4 = (np.abs(signal.resample_poly(x[:, c], 4, 1)) for x in (sfx, voice)); m4 = np.abs(signal.resample_poly(sfx[:, c] + voice[:, c], 4, 1)); g = np.where(m4 > CEILING, np.clip((CEILING - v4) / (s4 + 1e-9), 0, 1), 1); need = np.minimum(need, g.reshape(-1, 4).min(1))
    if need.min() > .999: break
    k = int(.0015 * SR); g = ndimage.minimum_filter1d(need, 2 * k + 1); h = np.hanning(2 * k + 1); g = np.convolve(g, h / h.sum(), "same"); sfx *= g[:, None]; low = min(low, g.min()); held = max(held, (g < .89).sum())
print(f"{len(EVENTS)} sounds, {len(SAVED)} kinds; strongest peak hold {db(low):.1f} dB, {held / SR * 1000:.0f} ms of the film held by more than 1 dB; left out:", SKIP)
write(f"{HERE}/mix/voice_only.wav", voice); write(f"{HERE}/mix/sfx_only.wav", sfx); write(f"{HERE}/mix/mix.wav", voice + sfx)
json.dump(EVENTS, open(f"{HERE}/mix/events.json", "w"))
