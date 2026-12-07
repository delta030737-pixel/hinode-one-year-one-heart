import sys, json, numpy as np
sys.path.insert(0,'.')
from patch import L, paste
from PIL import Image
EYE=(140,320,232,403); MOUTH=(226,420,286,464)
FACES={ # key: (src, closed, half, talk)
 'neutral':(14,22,None,7),'smile':(8,9,None,7),'happy':(7,4,None,14),'laugh':(4,None,None,9),'wink':(10,None,None,7),
 'open':(5,22,None,14),'curious':(2,22,None,7),'sad':(6,23,None,5),'angry':(11,22,None,5),'shy':(21,22,None,7),
 'blush':(20,22,None,7),'love':(22,None,None,7),'sleepy':(23,None,None,5),'gloom':(19,22,None,5),'giggle':(9,None,None,7),'tease':(13,15,None,7)}
REF=L(14)
def locate(T,box,search=14):
    # where is the reference feature in this face? match the ring around the box
    x0,y0,x1,y1=box; best=None
    for dy in range(-search,search+1):
        for dx in range(-search,search+1):
            r=REF[y0-10:y1+10,x0-10:x1+10]; t=T[y0-10+dy:y1+10+dy,x0-10+dx:x1+10+dx]
            m=(r[...,3]>200)&(t[...,3]>200); e=np.abs(r[...,:3]-t[...,:3])[m].mean()
            if best is None or e<best[0]: best=(e,dx,dy)
    return (x0+best[1],y0+best[2],x1+best[1],y1+best[2])
out={}
cache={}
def get(k):
    if k not in cache: cache[k]=L(k)
    return cache[k]
for key,(src,cl,hf,tk) in FACES.items():
    T=get(src); eb=locate(T,EYE); mb=locate(T,MOUTH)
    fr={'base':T}
    if cl: fr['b2']=paste(T,get(cl),eb)[0]
    if hf: fr['b1']=paste(T,get(hf),eb)[0]
    if tk: fr['t']=paste(T,get(tk),mb,ring=14,feather=6)[0]
    out[key]=fr; print(key,eb,mb)
np.save('frames.npy',{k:{f:v.astype(np.uint8) for f,v in fr.items()} for k,fr in out.items()},allow_pickle=True)
# review sheet
rows=[]
for key,fr in out.items():
    row=Image.new('RGBA',(4*200,200),(255,255,255,255))
    for i,f in enumerate(['base','b1','b2','t']):
        if f in fr: row.alpha_composite(Image.fromarray(fr[f].astype(np.uint8)).crop((100,270,340,510)).resize((200,200)),(i*200,0))
    rows.append(row)
sheet=Image.new('RGBA',(800*2,200*8),(255,255,255,255))
for i,r in enumerate(rows): sheet.paste(r,((i%2)*800,(i//2)*200))
sheet.save('review.png')
