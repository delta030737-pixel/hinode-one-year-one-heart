# Extract Zo's sprites from his sheet (1536x1024, black background).
# Usage: python3 -I tools/extract_zo.py [tools/source/zo_sheet.png]
# The black background is removed by flood-filling from the edges (hair is dark navy, so only
# near-pure black connected to the border becomes transparent). Sprites keep their pixels 1:1.
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, 'tools', 'source', 'zo_sheet.png')
OUT = os.path.join(root, 'assets', 'characters', 'zo')
im = Image.open(src).convert('RGB'); a = np.array(im).astype(int); s = a.sum(2)
bg = s <= 27
lab, n = ndimage.label(bg)
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
sizes = ndimage.sum(np.ones_like(s), lab, range(n + 1))
bgmask = np.isin(lab, [l for l in range(1, n + 1) if l in border or sizes[l] > 3000])
rgba = np.dstack([a, np.where(bgmask, 0, 255)]).astype('uint8')

def clean(arr):
    al = arr[..., 3] > 0; l2, m = ndimage.label(al)
    if m:
        sz = ndimage.sum(al, l2, range(1, m + 1))
        for i, z in enumerate(sz):
            if z < 30: arr[l2 == i + 1, 3] = 0
    return arr

def cut(box, size=None, align='bottom'):
    x0, y0, x1, y1 = box; c = clean(rgba[y0:y1, x0:x1].copy())
    img = Image.fromarray(c, 'RGBA')
    if size:
        canvas = Image.new('RGBA', size, (0, 0, 0, 0)); canvas.paste(img, ((size[0] - img.width) // 2, size[1] - img.height if align == 'bottom' else 0)); img = canvas
    return img

def save(img, sub, name):
    d = os.path.join(OUT, sub); os.makedirs(d, exist_ok=True); img.save(os.path.join(d, name + '.png'), optimize=True)

BUST = (216, 228)
rows = [
  (6, 234, [(10, 208), (222, 420), (435, 635), (649, 848), (876, 1075), (1101, 1299), (1327, 1524)], ['neutral', 'serious', 'surprised', 'worried', 'shocked', 'smile', 'irritated']),
  (234, 460, [(9, 205), (229, 423), (447, 643), (665, 859), (892, 1085), (1119, 1313), (1340, 1532)], ['calm', 'flustered', 'annoyed', 'stern', 'nervous', 'gentle', 'awkward']),
  (456, 640, [(14, 195), (238, 416), (454, 635), (696, 868), (913, 1088), (1135, 1301), (1349, 1527)], ['glance', 'sulk', 'lookaway', 'turn', 'thinking', 'hurt', 'content']),
]
for y0, y1, xs, names in rows:
    for (a0, a1), nm in zip(xs, names):
        cx = (a0 + a1) // 2
        b = cut((cx - 108, y0, cx + 108, y1), BUST)
        save(b, 'busts', nm)
        save(b.crop((18, 0, 198, 194)), 'faces', nm)          # dialogue portrait (same aspect as Hinode's)
chib = [(20, 118), (143, 239), (266, 361), (387, 484), (509, 605), (634, 730), (752, 850), (868, 964), (982, 1077), (1094, 1188), (1207, 1301), (1325, 1418), (1430, 1521)]
cn = ['idle', 'idle2', 'pocket', 'cross', 'cross2', 'think', 'shy', 'ponder', 'glance', 'step', 'sulk', 'hum', 'dizzy']
for (a0, a1), nm in zip(chib, cn):
    cx = (a0 + a1) // 2; save(cut((cx - 60, 644, cx + 60, 804)), 'chibi', nm)
full = [(22, 103), (132, 213), (233, 314), (345, 424), (454, 534), (570, 662), (680, 761), (773, 872), (901, 994), (1005, 1101), (1127, 1225)]
fn = ['front', 'front2', 'side', 'back', 'gloom', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6']
for (a0, a1), nm in zip(full, fn):
    cx = (a0 + a1) // 2; save(cut((cx - 56, 810, cx + 56, 1012)), 'body', nm)
icons = [(1273, 818, 1352, 900), (1358, 818, 1437, 900), (1442, 818, 1522, 900), (1273, 912, 1352, 995), (1358, 912, 1437, 996), (1442, 912, 1522, 995)]
for b, nm in zip(icons, ['neutral', 'angry', 'flustered', 'exclaim', 'question', 'love']):
    x0, y0, x1, y1 = b; save(Image.fromarray(rgba[y0:y1, x0:x1].copy(), 'RGBA'), 'icons', nm)
print('Zo sprites written to', OUT)
