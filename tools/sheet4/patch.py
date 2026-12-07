from PIL import Image, ImageDraw; import numpy as np
def L(k): return np.array(Image.open(f'al_{k}.png').convert('RGBA')).astype(np.float32)
def paste(T, D, box, ring=18, feather=8, search=12):
    x0,y0,x1,y1=box; H,W=T.shape[:2]
    X0,Y0,X1,Y1=x0-ring,y0-ring,x1+ring,y1+ring
    ringm=np.ones((Y1-Y0,X1-X0),bool); ringm[ring:-ring,ring:-ring]=False
    best=None
    for dy in range(-search,search+1):
        for dx in range(-search,search+1):
            t=T[Y0:Y1,X0:X1]; d=D[Y0-dy:Y1-dy,X0-dx:X1-dx]
            m=ringm&(t[...,3]>200)&(d[...,3]>200)
            if m.sum()<50: continue
            e=np.abs(t[...,:3]-d[...,:3])[m].mean()
            if best is None or e<best[0]: best=(e,dx,dy)
    e,dx,dy=best
    Ds=np.roll(np.roll(D,dy,0),dx,1)
    # colour match on skin in the ring
    t=T[Y0:Y1,X0:X1]; d=Ds[Y0:Y1,X0:X1]
    skin=lambda a:(a[...,0]>200)&(a[...,1]>150)&(a[...,0]-a[...,2]>15)&(a[...,3]>200)
    m=ringm&skin(t)&skin(d); delta=(t[...,:3][m].mean(0)-d[...,:3][m].mean(0)) if m.sum()>30 else np.zeros(3)
    yy,xx=np.mgrid[0:H,0:W]
    dist=np.maximum.reduce([x0-xx,xx-x1,y0-yy,yy-y1]).astype(np.float32)
    w=np.clip(1-dist/feather,0,1)[...,None]
    P=Ds.copy(); P[...,:3]=np.clip(P[...,:3]+delta,0,255)
    out=T*(1-w)+P*w
    return out, (e,dx,dy)
def save(a,fn): Image.fromarray(a.clip(0,255).astype(np.uint8)).save(fn)
