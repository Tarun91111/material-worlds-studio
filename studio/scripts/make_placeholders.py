"""Draws stand-in pictures, so the project runs without anyone's logos or screenshots.
Run from studio/:  python scripts/make_placeholders.py      (needs numpy and pillow; about a minute)
Existing pictures are kept. Put your own files in the same places to replace them:
  public/icons/<package>.png     square app icons, then run  python scripts/make_marble_tex.py
  public/screens/<name>.png      phone screens, 1080 x 2400
  public/clips/<name>/0000.jpg…  phone clips, 1080 x 2400, 30 fps (scripts/clip.mjs cuts them from ../captures/<name>.mp4)
"""
import json, math, os, re, subprocess, sys
from PIL import Image, ImageDraw
CANDY = ["#D0342C", "#2F6FB5", "#2E8B57", "#E3A72F", "#7A4B2A", "#2B8C8C", "#C9653B", "#44546A"]
def fresh(p): os.makedirs(os.path.dirname(p), exist_ok=True); return not os.path.exists(p)
def shape(d, k, x, y, r, col):
    n = [0, 3, 4, 5, 6][k % 5]
    if n == 0: d.ellipse([x - r, y - r, x + r, y + r], fill=col)
    else: d.polygon([(x + r * math.sin(2 * math.pi * i / n + (math.pi / 4 if n == 4 else 0)), y - r * math.cos(2 * math.pi * i / n + (math.pi / 4 if n == 4 else 0))) for i in range(n)], fill=col)
def icon(k, s=512):
    im = Image.new("RGB", (s * 2, s * 2), CANDY[k % 8]); shape(ImageDraw.Draw(im), k // 2, s, s, int(s * .5), "#F4EFE6"); return im.resize((s, s), Image.LANCZOS)
src = open("src/kit/assets.ts", encoding="utf-8").read()
packs = re.findall(r'\w+: "((?:com|org)\.[\w.]+)"', src)
for k, p in enumerate(packs):
    f = f"public/icons/{p}.png"
    if fresh(f): icon(k).save(f)
def screen(seed, shift=0.0):
    dark = seed % 3 == 1; im = Image.new("RGB", (540, 1200), "#23262B" if dark else "#EFE6D8"); d = ImageDraw.Draw(im)
    for i in range(28):
        c, r = i % 4, i // 4; x = 90 + c * 120 + (30 if r % 2 else 0); y = 170 + r * 130 + shift * 26 * math.sin(i * 1.7 + seed)
        d.ellipse([x - 46, y - 46, x + 46, y + 46], fill=CANDY[(i + seed) % 8]); shape(d, i + seed, x, y, 20, "#F4EFE6")
    d.ellipse([230, 1095, 310, 1175], fill="#D0342C"); return im.resize((1080, 2400), Image.LANCZOS)
SCREENS = "home home_closed drawer_dial drawer_shelf drawer_drift drawer_cloud drawer_crate drawer_orbit drawer_road drawer_rack drawer_strings drawer_magnet jar_home jar_work jar_focus status_on status_off weather_c weather_f settings".split()
for k, n in enumerate(SCREENS):
    f = f"public/screens/{n}.png"
    if fresh(f): screen(k).save(f)
for k, (n, c) in enumerate(json.load(open("src/film/clips.json")).items()):
    for i in range(c["count"]):
        f = f"public/clips/{n}/{i:04d}.jpg"
        if fresh(f): screen(k + 3, math.sin(2 * math.pi * i / c["count"])).save(f, quality=85)
os.makedirs("public/marbles", exist_ok=True); subprocess.run([sys.executable, "scripts/make_marble_tex.py"], check=True)
for k, (n, p) in enumerate({"calendar": "calendar", "camera": "camera", "clock": "clockpackage", "contacts": "dialer"}.items()):
    f = f"public/marbles9/{n}.png"
    if fresh(f): Image.open(next(f"public/marbles/{q}.png" for q in packs if q.endswith(p))).save(f)
print(len(packs), "icons,", len(SCREENS), "screens and the clips are ready")
