# Generates the vellum paper textures used as the page and as a grain overlay.
import numpy as np
from PIL import Image
from scipy import ndimage
import sys
W,H=(1080,1920) if len(sys.argv)>1 and sys.argv[1]=='v' else (1920,1080)
SUF='_v' if W<H else ''
r=np.random.default_rng(7)
def blob(scale,amp):
    n=r.standard_normal((H//scale+2,W//scale+2))
    n=ndimage.zoom(n,scale,order=3)[:H,:W]
    return n/np.abs(n).max()*amp
base=np.zeros((H,W))
base+=blob(240,0.06)+blob(80,0.035)+blob(20,0.02)+blob(4,0.012)
# fibres: short random strokes
fib=np.zeros((H,W))
for _ in range(2600):
    x,y=r.integers(0,W),r.integers(0,H); L=r.integers(8,40); a=r.uniform(0,np.pi)
    for t in range(L):
        xi,yi=int(x+np.cos(a)*t),int(y+np.sin(a)*t)
        if 0<=xi<W and 0<=yi<H: fib[yi,xi]+=1
fib=ndimage.gaussian_filter(fib,0.6)
base-=fib*0.032
# speckle
sp=(r.random((H,W))<0.0009).astype(float); base-=ndimage.gaussian_filter(sp,0.8)*0.6
# foxing spots
for _ in range(14):
    cx,cy,rad=r.integers(0,W),r.integers(0,H),r.uniform(8,40)
    yy,xx=np.ogrid[:H,:W]; d=np.hypot(xx-cx,yy-cy)
    base-=np.exp(-(d/rad)**2)*r.uniform(0.02,0.06)
# vignette
yy,xx=np.mgrid[:H,:W]; v=np.hypot((xx-W/2)/(W/2),(yy-H/2)/(H/2)); base-=np.clip(v-0.55,0,None)**2*0.35
vel=np.array([237,224,196])/255
img=np.clip(vel[None,None,:]*(1+base[...,None])*np.array([1,0.995,0.98]),0,1)
Image.fromarray((img*255).astype(np.uint8)).save(f"public/vellum{SUF}.jpg",quality=92)
# multiply grain overlay (white = no change)
g=np.clip(1+base*0.55,0,1)
Image.fromarray((np.stack([g,g*0.995,g*0.98],-1)*255).astype(np.uint8)).save(f"public/grain{SUF}.jpg",quality=92)
print("ok")
