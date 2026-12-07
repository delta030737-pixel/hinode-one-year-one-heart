import torch, torch.nn as nn, torch.nn.functional as F, numpy as np, sys
from PIL import Image
class RDB(nn.Module):
    def __init__(s, nf=64, gc=32):
        super().__init__()
        s.conv1=nn.Conv2d(nf,gc,3,1,1); s.conv2=nn.Conv2d(nf+gc,gc,3,1,1); s.conv3=nn.Conv2d(nf+2*gc,gc,3,1,1)
        s.conv4=nn.Conv2d(nf+3*gc,gc,3,1,1); s.conv5=nn.Conv2d(nf+4*gc,nf,3,1,1); s.l=nn.LeakyReLU(0.2,True)
    def forward(s,x):
        x1=s.l(s.conv1(x)); x2=s.l(s.conv2(torch.cat((x,x1),1))); x3=s.l(s.conv3(torch.cat((x,x1,x2),1)))
        x4=s.l(s.conv4(torch.cat((x,x1,x2,x3),1))); x5=s.conv5(torch.cat((x,x1,x2,x3,x4),1)); return x5*0.2+x
class RRDB(nn.Module):
    def __init__(s,nf=64,gc=32):
        super().__init__(); s.rdb1=RDB(nf,gc); s.rdb2=RDB(nf,gc); s.rdb3=RDB(nf,gc)
    def forward(s,x): return s.rdb3(s.rdb2(s.rdb1(x)))*0.2+x
class Net(nn.Module):
    def __init__(s,nb=6,nf=64):
        super().__init__()
        s.conv_first=nn.Conv2d(3,nf,3,1,1); s.body=nn.Sequential(*[RRDB(nf) for _ in range(nb)]); s.conv_body=nn.Conv2d(nf,nf,3,1,1)
        s.conv_up1=nn.Conv2d(nf,nf,3,1,1); s.conv_up2=nn.Conv2d(nf,nf,3,1,1); s.conv_hr=nn.Conv2d(nf,nf,3,1,1); s.conv_last=nn.Conv2d(nf,3,3,1,1); s.l=nn.LeakyReLU(0.2,True)
    def forward(s,x):
        f=s.conv_first(x); f=f+s.conv_body(s.body(f))
        f=s.l(s.conv_up1(F.interpolate(f,scale_factor=2,mode='nearest'))); f=s.l(s.conv_up2(F.interpolate(f,scale_factor=2,mode='nearest')))
        return s.conv_last(s.l(s.conv_hr(f)))
net=Net(); sd=torch.load('/home/claude/esr/anime6B.pth',map_location='cpu'); sd=sd.get('params_ema',sd.get('params',sd)); net.load_state_dict(sd,strict=True); net.eval()
torch.set_num_threads(2)
def up(img):  # RGBA PIL -> RGBA x4
    a=np.array(img.convert('RGBA')).astype(np.float32)/255
    rgb=a[...,:3]; al=a[...,3:]
    # premultiply onto mid-grey to avoid halos, then upscale alpha separately
    bg=np.ones_like(rgb)*0.5; comp=rgb*al+bg*(1-al)
    with torch.no_grad():
        t=torch.from_numpy(comp.transpose(2,0,1))[None]
        o=net(F.pad(t,(8,8,8,8),mode='replicate'))[0].clamp(0,1).numpy().transpose(1,2,0)[32:-32,32:-32]
    A=Image.fromarray((al[...,0]*255).astype(np.uint8)).resize((o.shape[1],o.shape[0]),Image.LANCZOS)
    Aa=np.array(A).astype(np.float32)/255
    # un-mix the grey background at soft edges
    Aa2=np.clip(Aa,1e-3,1)[...,None]; rgbo=np.clip((o-0.5*(1-Aa2))/Aa2,0,1)
    out=np.concatenate([rgbo,Aa[...,None]],2); out[...,3]=np.where(Aa<0.08,0,Aa)
    return Image.fromarray((out*255).astype(np.uint8),'RGBA')
if __name__=='__main__':
    import time; t=time.time(); im=Image.open(sys.argv[1]); o=up(im); o.save(sys.argv[2]); print(im.size,'->',o.size, round(time.time()-t,1),'s')
