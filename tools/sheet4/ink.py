import cv2, numpy as np
def ss(e0,e1,x): t=np.clip((x-e0)/(e1-e0),0,1); return t*t*(3-2*t)
def ink(rgba, outline=4, line_lo=14, line_hi=40):
    a=rgba[...,3].astype(np.float32)/255; bgr=cv2.cvtColor(rgba[...,:3],cv2.COLOR_RGB2BGR)
    # 1) flatten colour areas (cel look) while keeping edges
    # warm specks on the black hair (artefacts of the sheet) -> hair colour
    med=cv2.medianBlur(bgr,9).astype(np.float32); bf=bgr.astype(np.float32)
    mv=med.max(2)/255; msat=(med.max(2)-med.min(2))/(med.max(2)+1)
    speck=(mv<0.36)&(msat<0.3)&(bf[...,2]-bf[...,0]>12)&(bf[...,2]>bf[...,1])&(bf.max(2)<205)
    speck=cv2.dilate(speck.astype(np.uint8),np.ones((3,3),np.uint8))>0; speck&=(mv<0.36)
    bgr=bgr.copy(); bgr[speck]=med[speck].astype(np.uint8)
    flat=cv2.pyrMeanShiftFiltering(bgr,6,18)
    # the hair gets flattened harder: two clean tones instead of smudges
    hair=(cv2.cvtColor(flat,cv2.COLOR_BGR2GRAY)<95)
    strong=cv2.bilateralFilter(cv2.pyrMeanShiftFiltering(bgr,10,30),9,40,7)
    flat[hair]=strong[hair]
    flat=cv2.bilateralFilter(flat,7,30,5)
    # 2) ink lines: thin dark strokes = black-hat of luminance
    g=cv2.cvtColor(bgr,cv2.COLOR_BGR2GRAY).astype(np.float32)
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(11,11))
    bh=cv2.morphologyEx(g,cv2.MORPH_BLACKHAT,k)
    m=np.where(hair, ss(8,26,bh), ss(line_lo,line_hi,bh))   # hair strands are subtler: lower threshold there
    m=cv2.GaussianBlur(m,(0,0),1.1); m=ss(0.32,0.62,m)            # crisp, anti-aliased stroke edges
    n,lab,st,_=cv2.connectedComponentsWithStats((m>0.5).astype(np.uint8),8)
    small=np.isin(lab,[i for i in range(1,n) if st[i,4]<40]); m[small]=0
    inkc=(flat.astype(np.float32)*0.28+np.array([30,22,36],np.float32)*0.72)   # darkened local colour, leaning plum-black
    out=flat.astype(np.float32)*(1-m[...,None])+inkc*m[...,None]
    # 3) clean silhouette and an even outer outline, like a brush contour
    ab=cv2.GaussianBlur(a,(0,0),1.4); a_in=ss(0.42,0.58,ab)
    if outline:
        ke=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*outline+1,2*outline+1))
        a_out=ss(0.42,0.58,cv2.GaussianBlur(cv2.dilate(a_in,ke),(0,0),1.0))
        ring=np.clip(a_out-a_in,0,1)
        out=out*(1-ring[...,None])+np.array([34,26,40],np.float32)*ring[...,None]
        a_f=np.maximum(a_in,a_out)
    else: a_f=a_in
    o=cv2.cvtColor(np.clip(out,0,255).astype(np.uint8),cv2.COLOR_BGR2RGB)
    return np.dstack([o,(a_f*255).astype(np.uint8)])
if __name__=='__main__':
    import sys
    from PIL import Image
    r=np.array(Image.open(sys.argv[1]).convert('RGBA')); o=ink(r); Image.fromarray(o).save(sys.argv[2])
