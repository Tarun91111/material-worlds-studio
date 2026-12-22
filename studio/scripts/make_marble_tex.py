"""Turn square app icons into ball textures.

Azimuthal map: image centre = front of the ball, radius 1 = the ball's equator.
The round-cropped icon fills the middle CAP of the radius; its rim colour runs on to the equator,
where it fades to one mean colour so the front and back halves meet without a seam.
usage: python scripts/make_marble_tex.py
"""
import glob, os
import numpy as np
from PIL import Image
S = 1024
CAP = 0.74
# art scale: icons with a lot of empty white around the mark are enlarged a little
ZOOM = {"com.android.chrome": .80, "com.brave.browser": .90, "org.mozilla.firefox": .80, "com.google.android.gm": .90,
        "com.google.android.apps.photos": .92, "com.google.android.youtube": .95, "com.android.vending": .90}
y, x = np.mgrid[0:S, 0:S]
u = (x + .5) / S * 2 - 1; v = (y + .5) / S * 2 - 1
r = np.hypot(u, v); a = np.arctan2(v, u)
for f in sorted(glob.glob("public/icons/*.png")):
    n = os.path.basename(f)[:-4]
    im = Image.open(f).convert("RGBA")
    bg = Image.new("RGBA", im.size, (255, 255, 255, 255)); bg.alpha_composite(im)
    A = np.asarray(bg.convert("RGB").resize((1024, 1024), Image.LANCZOS)).astype(float)
    z = ZOOM.get(n, 1.0)
    rr = np.minimum(r / CAP, .985) * z
    px = np.clip((np.cos(a) * rr + 1) / 2 * 1024 - .5, 0, 1022.99); py = np.clip((np.sin(a) * rr + 1) / 2 * 1024 - .5, 0, 1022.99)
    x0, y0 = px.astype(int), py.astype(int); fx, fy = (px - x0)[..., None], (py - y0)[..., None]
    out = (A[y0, x0] * (1 - fx) + A[y0, x0 + 1] * fx) * (1 - fy) + (A[y0 + 1, x0] * (1 - fx) + A[y0 + 1, x0 + 1] * fx) * fy
    ring = (r > CAP * .97) & (r < CAP)
    mean = out[ring].mean(0)
    k = np.clip((r - CAP) / (.97 - CAP), 0, 1)[..., None]; k = k * k * (3 - 2 * k)
    out = out * (1 - k) + mean * k
    Image.fromarray(np.clip(out, 0, 255).astype("uint8")).save(f"public/marbles/{n}.png")
print("ok")
