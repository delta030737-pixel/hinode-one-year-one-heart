from PIL import Image; import numpy as np, json
ids=[2,3,4,5,6,7,8,9,10,11,13,14,15,16,17,19,20,21,22,23]
REF=14; CW,CH=640,640
def load(k):
    a=np.array(Image.open(f'up/{k}.png').convert('RGBA')).astype(np.float32)
    ys,xs=np.where(a[...,3]>128); return a,xs.min(),ys.min()
ref,rx,ry=load(REF)
def place(a,ox,oy):
    c=np.zeros((CH,CW,4),np.float32); h,w=a.shape[:2]
    x0,y0=max(ox,0),max(oy,0); x1,y1=min(ox+w,CW),min(oy+h,CH)
    c[y0:y1,x0:x1]=a[y0-oy:y1-oy,x0-ox:x1-ox]; return c
R=place(ref,40-rx,40-ry)
mask=np.zeros((CH,CW),bool); mask[40:260,:]=True   # hair band on top of the head
shifts={}
for k in ids:
    a,x0,y0=load(k); best=None
    for dy in range(-16,17):
        for dx in range(-16,17):
            C=place(a,40-x0+dx,40-y0+dy); m=mask&(C[...,3]>128)&(R[...,3]>128)
            e=np.abs(C[...,:3]-R[...,:3])[m].mean() if m.sum()>1000 else 1e9
            if best is None or e<best[0]: best=(e,dx,dy)
    shifts[k]=(int(40-x0+best[1]),int(40-y0+best[2])); print(k,best)
    Image.fromarray(place(a,*shifts[k]).astype(np.uint8)).save(f'al_{k}.png')
json.dump(shifts,open('shifts.json','w'))
