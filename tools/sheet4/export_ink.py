import numpy as np, sys, json, cv2
sys.path.insert(0,'.')
from ink import ink
from PIL import Image, ImageFilter
from scipy import ndimage as nd
D='/home/claude/hinode/assets/characters/hinode/h4/'
def sharpen(im): return im.filter(ImageFilter.UnsharpMask(1.2,60,2))
fr=np.load('frames.npy',allow_pickle=True).item()
for k,v in fr.items():
    for f,a in v.items():
        o=ink(a)
        # drop slivers of neighbouring sprites at the frame edges
        m=o[...,3]>20; lab,n=nd.label(m)
        for i,sl in enumerate(nd.find_objects(lab)):
            if (sl[0].start<=1 or sl[0].stop>=o.shape[0]-1) and (sl[0].stop-sl[0].start)<40: o[...,3][lab==i+1]=0
        im=sharpen(Image.fromarray(o).crop((33,2,583,593)).resize((448,482),Image.LANCZOS))
        im.save(D+f'f_{k}'+('' if f=='base' else '_'+f)+'.webp',quality=92,method=6)
    print(k,end=' ',flush=True)
CH={'stand':24,'stand_happy':25,'stand2':26,'stand_smile':27,'pose':28,'wave':29,'walk1':31,'walk2':32,'walk3':33,'walk4':34,'walk5':35,'walk6':36,
    'turn':39,'step':42,'lie':44,'sit':45,'sit_plush':46,'sit_hug':47,'sit_drink':48,'sit_pout':49,'puzzled':51,'cheer':52,'doze':53,'shy':54,
    'hoodie':63,'yukata':64,'casual':69,'bag':70,'plush':71,'love':72}
def keep_main(a):
    m=a[...,3]>60; lab,n=nd.label(nd.binary_dilation(m,iterations=6)); sizes=nd.sum(m,lab,range(1,n+1))
    keep=np.isin(lab,[i+1 for i,s in enumerate(sizes) if s>sizes.max()*0.02]); a[...,3]=np.where(keep,a[...,3],0); return a
for name,k in list(CH.items())+[('HEAD_laugh',12),('HEAD_soft',0),('HEAD_wink',18)]:
    a=np.array(Image.open(f'up/{k}.png').convert('RGBA')); a=np.pad(a,((12,12),(12,12),(0,0))); a=keep_main(a)
    o=ink(a, outline=5)
    m=o[...,3]>20; lab,n=nd.label(m)
    for i,sl in enumerate(nd.find_objects(lab)):
        if (sl[0].start<=14 or sl[0].stop>=o.shape[0]-14) and (sl[0].stop-sl[0].start)<40: o[...,3][lab==i+1]=0
    ys,xs=np.where(o[...,3]>20); im=Image.fromarray(o).crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1))
    if name.startswith('HEAD'): im=im.resize((im.width*5//8,im.height*5//8),Image.LANCZOS); fn='head_'+name[5:]
    else: im=im.resize((im.width//2,im.height//2),Image.LANCZOS); fn='c_'+name
    sharpen(im).save(D+fn+'.webp',quality=92,method=6); print(fn,end=' ',flush=True)
