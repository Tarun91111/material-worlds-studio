"""Contact sheet of pages, N columns, on Studio Paper, no text.

usage: python scripts/contact.py <out.jpg> <cols> <cell_width> <img...>
"""
import sys
from PIL import Image

PAPER = (239, 235, 227)
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
files = sys.argv[4:]
ims = [Image.open(f).convert("RGB") for f in files]
W, H = ims[0].size
cell_h = round(H * w / W)
GAP = 14
rows = (len(ims) + cols - 1) // cols
sheet = Image.new("RGB", (cols * w + (cols + 1) * GAP, rows * cell_h + (rows + 1) * GAP), PAPER)
for i, im in enumerate(ims):
    x = GAP + (i % cols) * (w + GAP)
    y = GAP + (i // cols) * (cell_h + GAP)
    sheet.paste(im.resize((w, cell_h), Image.LANCZOS), (x, y))
sheet.save(out, quality=92)
print(out, sheet.size)
