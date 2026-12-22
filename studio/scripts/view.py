"""Small review sheet. usage: python scripts/view.py <out.jpg> <cols> <cell width> <img...>"""
import sys
from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);f=sys.argv[4:]
a=Image.open(f[0]);h=round(w*a.height/a.width);r=-(-len(f)//c);S=Image.new("RGB",(c*w+(c-1)*6,r*h+(r-1)*6),(90,90,90))
for i,p in enumerate(f): S.paste(Image.open(p).convert("RGB").resize((w,h),Image.LANCZOS),((i%c)*(w+6),(i//c)*(h+6)))
S.save(o,quality=90)
