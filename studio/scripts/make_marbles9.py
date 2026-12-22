"""Ball textures for part 9 from the capture's own icons (letter_gathered.png), same azimuthal map as make_marble_tex.py. usage: python scripts/make_marbles9.py"""
import numpy as np
from PIL import Image, ImageFilter
S=1024; CAP=.74
y,x=np.mgrid[0:S,0:S]; u=(x+.5)/S*2-1; v=(y+.5)/S*2-1; r=np.hypot(u,v); a=np.arctan2(v,u)
im=Image.open("../captures/letter_gathered.png").convert("RGB")
# name: centre in the capture, radius of the icon inside its ring
for n,(cx,cy,R) in {"calendar":(500.5,815,60),"camera":(705.5,815,58),"clock":(398,1246,62),"contacts":(603,1246,60)}.items():
    c=im.crop((int(cx-80),int(cy-80),int(cx+80),int(cy+80))).resize((1280,1280),Image.LANCZOS).filter(ImageFilter.UnsharpMask(8,90,2)); A=np.asarray(c).astype(float)
    ox,oy=(cx-int(cx-80))*8,(cy-int(cy-80))*8; rr=np.minimum(r/CAP,.97)*R*8
    px=np.clip(ox+np.cos(a)*rr,0,1278); py=np.clip(oy+np.sin(a)*rr,0,1278); x0,y0=px.astype(int),py.astype(int); fx,fy=(px-x0)[...,None],(py-y0)[...,None]
    o=(A[y0,x0]*(1-fx)+A[y0,x0+1]*fx)*(1-fy)+(A[y0+1,x0]*(1-fx)+A[y0+1,x0+1]*fx)*fy
    ring=(r>CAP*.95)&(r<CAP*.97); mean=np.median(o[ring],0); k=np.clip((r-CAP*.9)/(.93-CAP*.9),0,1)[...,None]; k=k*k*(3-2*k); o=o*(1-k)+mean*k
    if n in ("camera","clock"): # the ring's painted glint reaches into the icon: take it out
        q=np.hypot(x-(238 if n=="camera" else 268),y-(180 if n=="camera" else 190)); g=(o[...,0]>(95 if n=="camera" else 214))|(o[...,2]<200) if n=="camera" else (o[...,0]>214); base=o[60,512] if n=="clock" else o[150,140]
        w=np.clip((110-q)/20,0,1)*(np.hypot(x-512,y-512)>338 if n=="clock" else 1); o=o*(1-w[...,None])+base*w[...,None]
    Image.fromarray(np.clip(o,0,255).astype("uint8")).save(f"public/marbles9/{n}.png")
o=Image.new("RGB",(1200,300))
for i,n in enumerate(["calendar","camera","clock","contacts"]): o.paste(Image.open(f"public/marbles9/{n}.png").resize((300,300)),(i*300,0))
o.save("out/tmp/m9.png")
