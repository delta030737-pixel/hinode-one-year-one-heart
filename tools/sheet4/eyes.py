from PIL import Image, ImageDraw; import numpy as np
from scipy import ndimage as nd
def hsv(a):
    r,g,b=[a[...,i].astype(float)/255 for i in range(3)]; mx=np.maximum(np.maximum(r,g),b); mn=np.minimum(np.minimum(r,g),b); d=mx-mn+1e-6
    h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))*60; s=d/(mx+1e-6); return h,s,mx
def find_eye(img):
    a=np.array(img); h,s,v=hsv(a); al=a[...,3]>200
    iris=al&(h>38)&(h<95)&(s>0.28)&(v>0.22)&(v<0.9)
    H,W=iris.shape; iris[:int(H*0.2)]=0; iris[int(H*0.75):]=0
    lab,n=nd.label(nd.binary_closing(iris,iterations=2))
    if not n: return None
    sizes=nd.sum(iris,lab,range(1,n+1)); k=int(np.argmax(sizes))+1
    ys,xs=np.where(lab==k); return (xs.min(),ys.min(),xs.max(),ys.max(), int(sizes[k-1]))
if __name__=='__main__':
    import sys
    tiles=[]
    for k in sys.argv[1:]:
        im=Image.open(f'up/{k}.png').convert('RGBA'); e=find_eye(im); d=ImageDraw.Draw(im)
        if e: d.rectangle(e[:4],outline=(255,0,0,255),width=3)
        im.thumbnail((300,300)); tiles.append(im); print(k,e)
    W=sum(t.width for t in tiles); c=Image.new('RGBA',(W,300),(240,240,240,255)); x=0
    for t in tiles: c.alpha_composite(t,(x,0)); x+=t.width
    c.save('eyes.png')
