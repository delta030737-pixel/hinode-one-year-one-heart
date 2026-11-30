# Extract the expanded character sheet (sheet 2). Usage: python3 -I tools/extract2.py SHEET OUTDIR CONTACT
import sys, os, json
from PIL import Image, ImageDraw
import numpy as np
from collections import deque
src, out, contact = sys.argv[1:4]
im = Image.open(src).convert('RGBA')
FW, FH = 187, 201  # standard framed face size (matches sheet 1)

def frame_face(box, name, inset=7):
    x0, y0, x1, y1 = box
    art = im.crop((x0+inset, y0+inset, x1-inset, y1-inset)).convert('RGBA')
    art = art.resize((FW-10, FH-10), Image.NEAREST)
    bg = Image.new('RGBA', (FW, FH)); d = ImageDraw.Draw(bg)
    d.rectangle([0, 0, FW-1, FH-1], fill=(238, 183, 209, 255)); d.rectangle([3, 3, FW-4, FH-4], fill=(68, 56, 69, 255))
    bg.alpha_composite(art, (5, 5)); save(bg, 'faces/' + name)

def is_bg(p):
    r, g, b = int(p[0]), int(p[1]), int(p[2])
    bright = (r + g + b) / 3
    return bright > 196 and r >= g - 4 and (r - min(g, b)) < 60

def key(box, name, pad=2):
    c = np.array(im.crop(box).convert('RGBA'))
    h, w = c.shape[:2]; seen = np.zeros((h, w), bool); q = deque()
    for x in range(w):
        for y in (0, h-1): q.append((y, x))
    for y in range(h):
        for x in (0, w-1): q.append((y, x))
    while q:
        y, x = q.popleft()
        if y < 0 or x < 0 or y >= h or x >= w or seen[y, x]: continue
        if not is_bg(c[y, x]): continue
        seen[y, x] = True
        q.extend(((y+1, x), (y-1, x), (y, x+1), (y, x-1)))
    c[seen, 3] = 0
    # soften: remove isolated light fringe pixels touching transparency
    a = c[:, :, 3]
    for _ in range(1):
        edge = np.zeros_like(seen)
        edge[1:-1, 1:-1] = (a[1:-1, 1:-1] > 0) & ((a[:-2, 1:-1] == 0) | (a[2:, 1:-1] == 0) | (a[1:-1, :-2] == 0) | (a[1:-1, 2:] == 0))
        light = c[:, :, :3].mean(axis=2) > 205
        a[edge & light] = 0
    c[:, :, 3] = a
    img = Image.fromarray(c)
    bb = img.getbbox()
    if bb: img = img.crop((max(0, bb[0]-pad), max(0, bb[1]-pad), min(w, bb[2]+pad), min(h, bb[3]+pad)))
    save(img, name)

def rect(box, name): save(im.crop(box).convert('RGB'), name)

manifest = {}
def save(img, name):
    p = os.path.join(out, name + '.png'); os.makedirs(os.path.dirname(p), exist_ok=True); img.save(p)
    manifest[name] = {'w': img.width, 'h': img.height}

# ---- 15 framed expressions
row1 = [330, 483, 630, 778, 925, 1072, 1218, 1365]
n1 = ['x_smile', 'x_wink', 'x_open', 'x_flustered', 'x_angry', 'x_teary', 'x_sleepy', 'x_love']
for x, n in zip(row1, n1): frame_face((x, 8, x + 142, 152), n)
row2 = [(365, 513), (520, 665), (675, 820), (830, 975), (985, 1128), (1140, 1285), (1328, 1474)]
n2 = ['x_tease', 'x_gloom', 'x_shy', 'x_sulk', 'x_cry', 'x_doze', 'x_heart']
for (a, b), n in zip(row2, n2): frame_face((a, 162, b, 312), n)

# ---- outfit sprites
S = {
 'outfits/uniform_front': (318, 355, 412, 574), 'outfits/uniform_side': (412, 355, 503, 574), 'outfits/uniform_back': (503, 355, 598, 574),
 'outfits/yukata_front': (625, 355, 706, 574), 'outfits/yukata_side': (706, 355, 776, 574), 'outfits/yukata_back': (776, 355, 831, 574),
 'outfits/winter_front': (849, 355, 941, 574), 'outfits/winter_back': (941, 355, 1016, 574),
 'outfits/coat_front': (1031, 355, 1116, 574), 'outfits/coat_side': (1116, 355, 1190, 574), 'outfits/coat_back': (1196, 355, 1245, 574),
 'chibi/c_stand': (1262, 358, 1340, 472), 'chibi/c_happy': (1340, 358, 1420, 472), 'chibi/c_walk': (1420, 358, 1510, 472),
 'chibi/c_sit_happy': (1262, 485, 1365, 582), 'chibi/c_sleep': (1400, 500, 1520, 582),

}
for n, b in S.items(): key(b, n)
# ---- emotes (2 rows x 6) and UI icons (7)
ex = [(1128, 1172), (1190, 1236), (1258, 1302), (1320, 1364), (1380, 1420), (1440, 1490)]
for (a, b), n in zip(ex, ['heart', 'heart_broken', 'heart_soft', 'question', 'exclaim', 'notes']): key((a, 626, b, 672), 'icons2/' + n)
for (a, b), n in zip(ex, ['drops', 'drop', 'sparkle', 'drops_blue', 'anger', 'cloud']): key((a, 672, b, 722), 'icons2/' + n)
ui = [(1124, 1170), (1176, 1222), (1226, 1274), (1278, 1328), (1334, 1382), (1388, 1444), (1452, 1506)]
for (a, b), n in zip(ui, ['heart', 'gift', 'letter', 'book', 'calendar', 'house', 'speech']): key((a, 760, b, 812), 'ui2/' + n)
# ---- event illustrations (CG)
rect((16, 578, 378, 998), 'cg/classroom_smile'); rect((392, 588, 653, 998), 'cg/hands_clasped'); rect((667, 588, 1098, 998), 'cg/desk_nap')
rect((1120, 866, 1248, 1000), 'cg/festival_night'); rect((1260, 866, 1368, 1000), 'cg/kimono'); rect((1380, 866, 1518, 1000), 'cg/kiss')
json.dump(manifest, open(os.path.join(out, 'manifest_v2.json'), 'w'), indent=1)

# ---- contact sheet on a checkered contrast background
names = list(manifest); W = 1500; x = y = 0; rowh = 0; pos = []
for n in names:
    w, h = manifest[n]['w'], manifest[n]['h']
    if x + w > W: x = 0; y += rowh + 6; rowh = 0
    pos.append((n, x, y)); x += w + 6; rowh = max(rowh, h)
sheet = Image.new('RGBA', (W, y + rowh + 6), (40, 140, 90, 255))
for n, x, y in pos: sheet.alpha_composite(Image.open(os.path.join(out, n + '.png')).convert('RGBA'), (x, y))
sheet.save(contact); print(len(names), 'assets')
