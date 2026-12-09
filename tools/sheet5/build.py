import json, numpy as np, os
from PIL import Image
import sys; S=sys.argv[1].rstrip('/')+'/'; OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/characters/hinode/h5/')
man=json.load(open(S+'manifest.json'))
EXPR=man['expression_ids']
EYE=(0,31,96,81); MOUTH=(76,101,146,145)          # relative to the face-overlay rectangle
BLINK_DONOR='happy'
TALK={'neutral':'surprised','soft-smile':'surprised','teasing':'neutral','happy':'soft-smile','worried':'surprised','sad':'surprised','annoyed':'surprised','surprised':'neutral'}
def L(o,e): return np.array(Image.open(f'{S}sprites/{o}/{e}.png').convert('RGBA'))
def face_origin(o):
    a=L(o,'neutral').astype(int); ys=[];xs=[]
    for e in EXPR:
        if e=='neutral': continue
        d=np.abs(a-L(o,e).astype(int)).sum(2)>30; y,x=np.where(d); ys.append(y.min()); xs.append(x.min())
    return min(xs),min(ys)
def paste(t,d,ox,oy,box):
    x0,y0,x1,y1=box; t=t.copy(); t[oy+y0:oy+y1,ox+x0:ox+x1]=d[oy+y0:oy+y1,ox+x0:ox+x1]; return t
info={}
for o in [x['id'] for x in man['outfits']]:
    ox,oy=face_origin(o); os.makedirs(OUT+o,exist_ok=True)
    full=[L(o,e) for e in EXPR]; al=np.zeros(full[0].shape[:2],bool)
    for f in full: al|=f[...,3]>0
    ys,xs=np.where(al); fb=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
    cx=ox+88
    bust=(cx-300,max(0,oy-150),cx+300,max(0,oy-150)+800)
    face=(cx-120,oy-55,cx+120,oy-55+258)
    info[o]={'face_origin':[int(ox),int(oy)],'full_bbox':[int(v) for v in fb]}
    for e in EXPR:
        base=L(o,e); frames={'':base}
        if e!=BLINK_DONOR: frames['b2']=paste(base,L(o,BLINK_DONOR),ox,oy,EYE)
        frames['t']=paste(base,L(o,TALK[e]),ox,oy,MOUTH)
        if os.environ.get('ONLY_B2'): frames={k:v for k,v in frames.items() if k=='b2'}
        for fr,a in frames.items():
            im=Image.fromarray(a); suf=('_'+fr) if fr else ''
            b=Image.new('RGBA',(bust[2]-bust[0],bust[3]-bust[1])); b.alpha_composite(im,(-bust[0],-bust[1]))
            b.resize((420,560),Image.LANCZOS).save(f'{OUT}{o}/{e}{suf}_bust.webp',quality=92,method=4)
            im.crop(face).save(f'{OUT}{o}/{e}{suf}_face.webp',quality=92,method=4)
        if os.environ.get('ONLY_B2'): continue
        f=Image.fromarray(base).crop(fb); f=f.resize((f.width//2,f.height//2),Image.LANCZOS); f.save(f'{OUT}{o}/{e}_full.webp',quality=92,method=4)
    print(o,info[o])
json.dump(info,open(OUT+'layout.json','w'))
