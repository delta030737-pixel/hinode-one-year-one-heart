import json, sys
sys.path.insert(0,'/home/claude/esr')
from esr import up
from PIL import Image
im=Image.open('sheet.png').convert('RGBA'); b=json.load(open('boxes.json'))
import numpy as np, os
for k,(y0,x0,y1,x1) in enumerate(b):
    if k==1 or os.path.exists(f'up/{k}.png'): continue
    c=im.crop((max(0,x0-4),max(0,y0-4),min(1024,x1+4),min(1536,y1+4)))
    a=np.array(c); a[...,3]=np.where(a[...,3]<40,0,a[...,3]); c=Image.fromarray(a)
    c.save(f'crop/{k}.png'); up(c).save(f'up/{k}.png'); print(k, end=' ', flush=True)
