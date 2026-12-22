"""Sound of the vertical short. python audio/build_short.py   (about 30 s, no downloads)
The instruments, levels and every film sound come from build_mix.py itself: its sections 0 to 3 are run as they are, but each sound is put on the short's clock
(studio/src/short/cut.json) and what lies outside the cut is left out. Scenes with a new layout have their own sounds here. Writes audio/mix_short/."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = f"{HERE}/mix_short"; os.makedirs(OUT, exist_ok=True)
src = open(f"{HERE}/build_mix.py", encoding="utf8").read(); CUT = json.load(open(f"{HERE}/../studio/src/short/cut.json", encoding="utf8"))
def swap(a, b):
    global src; assert src.count(a) == 1, a; src = src.replace(a, b)
swap("N = 3665 * 1600", f"N = {CUT['frames']} * 1600")
swap('for f in os.listdir(f"{HERE}/sfx"):\n    if f.endswith(".wav"): os.remove(f"{HERE}/sfx/{f}")\n', "")          # the film's examples stay
swap('    if name not in SAVED and bus != "bed": SAVED.add(name); write(f"{HERE}/sfx/{name}.wav", (s / max(1e-9, np.abs(s).max()) * .5))', "")
head, body = src.split("# ═══ 0.", 1); body, tail = ("# ═══ 0." + body).split("# ═══ 4.", 1); airs, tail = tail.split("# ═══ 5.", 1); rooms, _ = tail.split("# ═══ 6.", 1)
G = {"__file__": f"{HERE}/build_mix.py", "__name__": "short"}; exec(compile(head, "build_mix head", "exec"), G)
np, signal, ndimage, SR, N, put0, curve, fade, lin, db = (G[k] for k in ("np", "signal", "ndimage", "SR", "N", "put", "curve", "fade", "lin", "db"))
F = 1 / 30
def windows():
    for s in CUT["scenes"]:
        for i, k in enumerate(s["parts"]):
            if s["id"][:8] in ("short_01", "short_02", "short_03", "short_04", "short_05", "short_07", "short_09", "short_12"): yield dict(id=s["id"], a=(k[0][1] - .5) * F, b=(k[-1][1] - .5) * F, end=(k[-1][0] - .5) * F, k=np.array(k, float) * F, hard=k[-1][0] in (354, 1318, 1382))
W = list(windows()); W[-1]["b"] = 119.72   # the icon: what follows is the short's own ending
OWN = [False]; EDGE = []
SKIP_AT = {"the_break": 0, "balls_run_off": 0}
def put(name, t, x, level, pan=0.0, bus="hit", room=None, wet=.12):
    x = np.asarray(x, float)
    if OWN[0]: return put0(name, t, x, level, pan, bus, room, wet)
    for w in W:
        if w["a"] <= t < w["b"]:
            s = float(np.interp(t, w["k"][:, 1], w["k"][:, 0])); room_left = w["end"] - s; tail_ = .012 if w["hard"] else (.35 if len(x) / SR < .7 else .16)
            n = int((room_left + tail_) * SR)
            if len(x) > n: lv = G["loud"](x); x = fade(x[:n].copy(), 0, min(n / SR * .5, .14 if not w["hard"] else .03)); level = level + min(0, G["loud"](x) - lv); EDGE.append(name)
            return put0(name, s, x, level, pan, bus, room, wet)
G["put"] = put
# the letter: the upright crowd's own knocks instead of the film's
hits0 = G["hits"]; LISTS = {}
def hits(p):
    if p in LISTS: return LISTS[p]
    h = hits0(p)
    if p == 9: h = [x for x in h if x["kind"] != "ball-click"] + [dict(t=t, kind="ball-click", strength=min(.6, v / 9), note="") for t, i, j, v in json.load(open(f"{HERE}/../studio/src/short/crowd_hits.json")) if v > 1.2]; h.sort(key=lambda x: x["t"])
    if p == 7: h = []           # the shelf is the short's own
    if p == 8: h = [x for x in h if x["t"] < 79.2 and x["kind"] != "phone-slide" or x["kind"] == "x"]
    return h
G["hits"] = hits; exec(compile(body, "build_mix sounds", "exec"), G)
rng, whoosh, air, add, modes, tap, bubble, wood, paper, glass_ball, plush, roll, small_brass, grains, unit, take, bell, lp, beat = (G[k] for k in "rng whoosh air add modes tap bubble wood paper glass_ball plush roll small_brass grains unit take bell lp beat".split()); T = G["T"]
OWN[0] = True
def H(t, kind, strength=.5, end=None, note=""): d = dict(t=t, kind=kind, strength=strength, note=note); d.update({"end": end} if end else {}); return d
def tables():
    """the film's own tables of sounds, one per part, read from build_mix.py"""
    out = {}
    for m in re.finditer(r"^beat\((\d+), ", body, re.M): out[int(m[1])] = m.start()
    return out
def play(part, events):
    """these events with the sounds the film has for this part"""
    i = tables()[part]; j = body.find("\nr = rng", i); k = body.find("\n# ", i); e = min(x for x in (j, k, len(body)) if x > 0); code = body[i:e]
    if part == 8: code = code[:code.index("\nfor h in hits(8)")]
    LISTS[part] = events; exec(compile(code, f"beat {part}", "exec"), G); del LISTS[part]
CUES = []
def cue(t, what): CUES.append((t, what))
# ── the shelf: out of the solar system, 32 globes, the Orb flies at the lens ──
play(7, [H(25.2, "glass-close", .55, 25.55), H(25.25, "pull-back", .35, 26.3), H(26.12, "orb-pop", .4)])
q = rng("s6"); put("orb_at_lens", 26.14, whoosh(q, .66, 260, 1900, .9), -20.5, 0, "whoosh"); put("orb_red", 26.74, add((modes(q, [88, 160], [.12, .07], [1, .5], atk=.002), 1, 0), (tap(q, 250, 2200, .02), .4, 0)), -21, 0)
# ── ten phones ──
play(8, [H(39.13 + .035 * i, "phone-slide", .3) for i in range(9)] + [H(39.42, "orb-on-paper", .4), H(39.47, "phones-set", .5), H(39.62, "orb-roll", .25, 40.4), H(40.3, "push-in", .3, 40.95)])
# ── the whip to the jars, three jars on a stair ──
q = rng("s10"); put("paper_whip", 43.71, whoosh(q, .48, 320, 1900, .5), -23, [(0, .1), (.2, .8), (.24, -.8), (.46, 0)], "whoosh")
put("tank_bubbles", 43.95, take("water_bubbles.mp3", 0, 1.5) * curve([(0, 0), (.2, 1), (.9, .6), (1.5, 0)], len(take("water_bubbles.mp3", 0, 1.5))), -31, -.3)
t = 44.75; i = 0
while t < 45.95: put("clock_tick", t, small_brass(rng("tick", i), .3, (1350 if i % 2 else 1120)), -29 - 5 * max(0, t - 45.3), .3, room="studio"); t += .118; i += 1
play(9, [H(45.3, "sand-line", .3, 45.95)]); play(8, [H(44.84, "orb-on-paper", .55), H(45.01, "orb-on-paper", .2), H(45.4, "orb-on-paper", .55), H(45.57, "orb-on-paper", .2)])
for a in (44.56, 45.12): put("orb_hop_air", a, whoosh(rng(a), .3, 300, 900, .5), -31, 0, "whoosh")
# ── the lights: read the picture's own times ──
V = {v["line"]: v for v in CUT["voice"]}; o = V[24]["off"] / 30; wd, ap, ru = 113.13 - o - .03, 114.57 - o - .03, 115.91 - o - .03
steps = [wd + (ap - wd) * i / 4 for i in range(5)] + [ap + (ru - ap) * i / 3 for i in (1, 2, 3)]; sx = [-5.1, -1.75, 1.75, 5.1, 1.75, -1.75, -5.1, 0]
put("lamp_off", 46.09, add((tap(rng("lamp"), 700, 6000, .008), 1, 0), (modes(rng("lamp"), [96, 180, 420], [.12, .07, .03], [1, .6, .4], atk=.001), 1.1, 0)), -17.5, 0, room="hall"); cue(46.09, "the lights go down (hard cut)")
ev = [H(46.3, "orb-roll", .45, steps[0] - .4)]
for r, s in enumerate(steps):
    big = r in (0, 4, 7); ev += [H(s, "orb-on-wood", (.9 if r == 7 else .8) if big else .55)] + ([H(s, "wave", .45 + .2 * (r > 0) + .2 * (r == 7), s + .55)] if big else [])
    ev += [H(s + max(0, abs(x - sx[r]) - 1.2) / 60, "globe-on", .3 + .03 * r) for x in (-5.25, -1.75, 1.75, 5.25)]; cue(s, f"the Orb lands on board {r + 1} of 8, a row of globes lights up" + (" (strong)" if big else ""))
OWN_T = 114.0
# the film picks chime pitch by film time: give every row the pitch of its height
gl = [e for e in ev if e["kind"] == "globe-on"]; ev = [e for e in ev if e["kind"] != "globe-on"]
play(10, sorted(ev + [H(50.68, "orb-leap", .5, 51.0)], key=lambda e: e["t"]))
for n, e in enumerate(gl): q = rng("globe", n); r = n // 4; put("globe_chime", e["t"], modes(q, np.array([1, 2.32, 4.1]) * q.uniform(.95, 1.05) * 1300 * 2 ** (r * 1.75 / 12), [.75, .4, .22], [1, .4, .15], pair=.002, atk=.003, bright=.5), -37 + 11 * e["strength"], (n % 4 - 1.5) * .45, room="hall")
# ── the loop: the ball wakes, crouches and jumps at the lens; the short's first sound is its fall ──
q = rng("loop"); put("ball_wakes", 54.43, add((bubble(q, 380, .07, .9), 1, 0), (tap(q, 700, 5000, .008), .3, 0)), -25, 0, room="studio"); put("orb_jump", 54.5, add((bubble(q, 190, .1, 1.3), 1, 0), (tap(q, 300, 2500, .012), .4, 0)), -21, 0); put("jump_air", 54.5, whoosh(q, .4, 420, 2300, .8), -20, 0, "whoosh")
play(10, [H(53.86, "orb-to-icon", .3, 54.1)])
# ── the air of each place (values of the film) ──
P = (420, 1.5, -57); AIRS = [(0, 5.2, *P), (5.2, 7.9, 420, 1.5, -55), (7.9, 8.73, 600, 1.4, -48), (8.73, 9.67, 300, 1.2, -46), (9.67, 10.96, 260, 1.2, -48), (10.96, 11.7, 900, 1.3, -44), (13.45, 19.35, *P), (19.35, 22.3, 280, 1.2, -54), (22.3, 24.2, 190, .9, -46), (24.2, 25.4, 95, .8, -48), (25.4, 31.9, *P), (31.9, 32.6, 190, .9, -48), (32.6, 34.7, 280, 1.2, -54), (34.7, 36.3, 95, .8, -49), (36.3, 39.1, 420, 1.2, -50), (39.1, 46.1, *P), (46.1, 51.1, 260, 1.3, -54), (51.1, 54.75, *P)]
code = "# " + airs; i, j = code.index("AIRS = ["), code.index("for i, (a, b, f, bw, g)"); G["AIRS"] = AIRS; exec(compile(code[:i] + code[j:], "airs", "exec"), G); exec(compile("# " + rooms, "rooms", "exec"), G); BUS = G["BUS"]

# ── the voice: the recording as it is, cut only in the silence between lines ──
raw = np.frombuffer(G["subprocess"].run(["ffmpeg", "-v", "error", "-i", f"{HERE}/vo_timeline.wav", "-f", "f64le", "-"], capture_output=True, check=True).stdout, float); allw = json.load(open(f"{HERE}/words.json", encoding="utf8"))
VO = np.zeros(N); L = CUT["voice"]; joins = []
def quiet(a, b):
    """the quietest 12 ms between a and b"""
    if b - a < .02: return (a + b) / 2
    c = np.arange(a, b, .002); return float(c[np.argmin([np.sqrt((raw[int((x - .006) * SR):int((x + .006) * SR)] ** 2).mean()) for x in c])])
for n, v in enumerate(L):
    a, b = v["film"]; before = max([w["end"] for w in allw if w["end"] <= a + 1e-6] or [0]); after = min([w["start"] for w in allw if w["start"] >= b - 1e-6] or [len(raw) / SR]); gap0 = v["at"][0] - (L[n - 1]["at"][1] if n else 0); gap1 = (L[n + 1]["at"][0] if n + 1 < len(L) else CUT["frames"] / 30) - v["at"][1]
    a = quiet(max(before + (a - before) * .45, a - min(.35, gap0 * .62), 0), a - min(.03, gap0 * .2)) if n else 0; b = quiet(b + min(.08, gap1 * .3), min(after - (after - b) * .3, b + min(.45, gap1 * .8)))
    i, j = int(round(a * SR)), int(round(b * SR)); x = raw[i:j].copy(); m = int(.008 * SR); r = np.sin(np.linspace(0, np.pi / 2, m)) ** 2; x[:m] *= r; x[-m:] *= r[::-1]; k = i - int(round(v["off"] * 1600)); VO[k:k + len(x)] += x; joins += [(k / SR, "in"), ((k + len(x)) / SR, "out")]
words = [dict(w, start=w["start"] - v["off"] / 30, end=w["end"] - v["off"] / 30) for v in L for w in allw if v["film"][0] - 1e-6 <= w["start"] < v["film"][1]]
# ── the mix: same numbers as the film ──
t = np.arange(N) / SR; spans = []
for w in words:
    if spans and w["start"] - spans[-1][1] < .55: spans[-1][1] = w["end"]
    else: spans.append([w["start"], w["end"]])
speech = np.zeros(N)
for a, b in spans: speech = np.maximum(speech, np.interp(t, [a - .22, a - .02, b + .08, b + .5], [0, 1, 1, 0]))
speech = speech * speech * (3 - 2 * speech); duck = lin(G["DUCK_DB"] * speech); HUSH = 353.5 / 30; HIT = 14.607 - (14.2 - 290 / 30); CLINK = 23.2 - 10.3
run = np.interp(t, [7.8, 8.0, CLINK + .09, CLINK + .49], [0, 1, 1, 0]); gate = np.interp(t, [HIT - .167, HIT - .057, HIT - .003, HIT - .0001], [1, .02, .02, 1]) * np.interp(t, [HUSH - .012, HUSH, CLINK - .005, CLINK - .0001], [1, 0, 0, 1])
sfx = sum(BUS[k] * (g + (1 - g) * run)[:, None] for k, g in (("hit", G["OTHER"]), ("whoosh", G["WHOOSH"]), ("bed", 1.0))) * (duck * gate * lin(G["SFX_DB"] + G["BROLL_DB"] * run))[:, None]
sfx = signal.sosfiltfilt(signal.butter(1, 28, "high", fs=SR, output="sos"), sfx, axis=0) * (gate > 0)[:, None]; e = np.interp(t, [0, .003, N / SR - .02, N / SR], [0, 1, 1, 0]); sfx *= e[:, None]
voice = (VO * lin(G["VOICE_DB"]))[:, None] * np.ones((1, 2)); C = G["CEILING"]
for _ in range(3):
    need = np.ones(N)
    for c in (0, 1): s4, v4 = (np.abs(signal.resample_poly(x[:, c], 4, 1)) for x in (sfx, voice)); m4 = np.abs(signal.resample_poly(sfx[:, c] + voice[:, c], 4, 1)); g = np.where(m4 > C, np.clip((C - v4) / (s4 + 1e-9), 0, 1), 1); need = np.minimum(need, g.reshape(-1, 4).min(1))
    if need.min() > .999: break
    k = int(.0015 * SR); g = ndimage.minimum_filter1d(need, 2 * k + 1); h = np.hanning(2 * k + 1); sfx *= np.convolve(g, h / h.sum(), "same")[:, None]
for n, x in (("voice_only", voice), ("sfx_only", sfx), ("mix", voice + sfx)): G["write"](f"{OUT}/{n}.wav", x)
json.dump(G["EVENTS"], open(f"{OUT}/events.json", "w")); json.dump(words, open(f"{OUT}/words.json", "w"), indent=0); json.dump(dict(joins=joins, hush=HUSH, hit=HIT, clink=CLINK, scenes=[s["first"] / 30 for s in CUT["scenes"]]), open(f"{OUT}/marks.json", "w"))
print(len(G["EVENTS"]), "sounds; shortened at a cut:", sorted(set(EDGE)))
# ── cue sheet for music ──
E = {}
for x in G["EVENTS"]:
    if x["level"] > -21.5 and x["bus"] != "bed": E.setdefault(round(x["t"], 2), []).append((x["level"], x["name"]))
rows = [f"| {t:6.2f} | {max(l)[1].replace('_', ' ')} |" for t, l in sorted(E.items())]
open(f"{OUT}/cue-sheet.md", "w", encoding="utf8").write(f"# Vertical short: cue sheet for music\n\nLength {CUT['frames'] / 30:.2f} s, {CUT['frames']} frames at 30 fps. Times in seconds.\n\n- **Voice:** " + ", ".join(f"{v['at'][0]:.2f}-{v['at'][1]:.2f}" for v in L) + f"\n- **Hook, 0 to 4.7:** 100 BPM, beats on 0.02 + n x 0.6. Dead stop at 4.67.\n- **No voice:** 7.74 to 13.29. This is the place for the music.\n- **Held breath** before the break: {HIT - .057:.2f} to {HIT:.2f}. **The break: {HIT:.3f}.**\n- **Total silence: {HUSH:.2f} to {CLINK:.2f}.** Music must stop too. **The clink: {CLINK:.2f}.**\n- **The climb:** the Orb lands on " + ", ".join(f"{s:.2f}" for s in steps) + "; strong on the first, fifth and last.\n- **Loop:** the last sound rises into the first. Let music do the same: no ending chord after 53.4.\n\n| Time | Strong accent |\n|---|---|\n" + "\n".join(rows) + "\n")
