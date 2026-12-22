"""out/review/13_short.jpg (24 moments in order) and 13_short_safe.jpg (the same with the zones that app buttons and titles cover). usage (from studio/): python scripts/short_review.py [film]"""
import subprocess, sys, io
from PIL import Image, ImageDraw
F = sys.argv[1] if len(sys.argv) > 1 else "../out/short/RollingVerse-0.2.0-short-1080x1920.mp4"; O = "../out/review/13_short"
T = [0, 36, 55, 92, 147, 225, 258, 276, 307, 344, 364, 400, 500, 545, 640, 690, 735, 789, 870, 930, 1000, 1055, 1140, 1200, 1300, 1330, 1378, 1450, 1510, 1575, 1615, 1646]
def grab(f): return Image.open(io.BytesIO(subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{max(0, (f - .4) / 30):.4f}", "-i", F, "-frames:v", "1", "-f", "image2pipe", "-c:v", "png", "-"], capture_output=True, check=True).stdout)).convert("RGB").resize((324, 576), Image.LANCZOS)
im = [grab(f) for f in T]; C = 8; R = -(-len(T) // C); W, H = 324, 576
for safe in (0, 1):
    S = Image.new("RGB", (C * (W + 6) - 6, R * (H + 6) - 6), (90, 90, 90))
    for i, p in enumerate(im):
        p = p.copy()
        if safe: o = Image.new("RGBA", p.size); d = ImageDraw.Draw(o); r = (255, 0, 80, 85); d.rectangle([0, 0, W, H * .12], fill=r); d.rectangle([0, H * .78, W, H], fill=r); d.rectangle([W * .88, H * .12, W, H * .78], fill=r); p.paste(Image.alpha_composite(p.convert("RGBA"), o).convert("RGB")); ImageDraw.Draw(p).text((4, 4), f"{T[i] / 30:.2f} s", fill=(255, 255, 255))
        S.paste(p, (i % C * (W + 6), i // C * (H + 6)))
    S.save(O + ("_safe" if safe else "") + ".jpg", quality=90)
print(O, len(T))
