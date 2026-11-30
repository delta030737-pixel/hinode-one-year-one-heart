# Extract the definitive sprite sheet (sheet 3, real transparency). Usage: python3 -I tools/extract3.py SHEET OUTDIR CONTACT
import sys, os, json
from PIL import Image, ImageDraw
import numpy as np
from scipy import ndimage
src, out, contact = sys.argv[1:4]
im = Image.open(src).convert('RGBA'); A = np.array(im); alpha = A[:, :, 3] > 24
manifest = {}

def cut_points(y0, y1, x0, x1, guesses, win=28):
    col = alpha[y0:y1].sum(axis=0)
    return [min(range(g - win, g + win), key=lambda x: (col[x], abs(x - g))) for g in guesses]

def isolate(box, keep_edges=False):
    x0, y0, x1, y1 = box
    c = A[y0:y1, x0:x1].copy(); m = c[:, :, 3] > 24
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=1))
    if n > 1 and not keep_edges:
        sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
        main = 1 + int(np.argmax(sizes)); keep = np.zeros(n + 1, bool); keep[main] = True
        w = x1 - x0
        for i in range(1, n + 1):
            ys, xs = np.where(lab == i)
            if i == main: continue
            touches = xs.min() <= 1 or xs.max() >= w - 2
            if not touches and sizes[i - 1] > 90: keep[i] = True   # emotes/details inside the cell
        c[~keep[lab]] = 0
    img = Image.fromarray(c); bb = img.getbbox()
    return img.crop((max(0, bb[0] - 1), max(0, bb[1] - 1), min(img.width, bb[2] + 1), min(img.height, bb[3] + 1)))

def save(img, name):
    p = os.path.join(out, name + '.png'); os.makedirs(os.path.dirname(p), exist_ok=True); img.save(p)
    manifest[name] = {'w': img.width, 'h': img.height}

# --- big bust
save(isolate((5, 5, 284, 455)), 'v3/bust_main')
# --- full-body row
body = [(287, 431, 'u_front'), (436, 581, 'u_walk'), (583, 735, 'u_side'), (747, 905, 'u_step'), (920, 1076, 'u_wave'),
        (1082, 1238, 'yukata'), (1240, 1389, 'winter'), (1390, 1530, 'kimono')]
for a, b, n in body: save(isolate((a, 8, b, 280)), 'v3/body_' + n)
# --- 9 head expressions
hn = ['neutral', 'wink', 'smile', 'open', 'angry', 'calm', 'sleepy', 'gloom', 'heart']
g = [285 + int(k * 138.4) for k in range(1, 9)]
cuts = [283] + cut_points(282, 452, 0, 1536, g) + [1532]
for i, n in enumerate(hn): save(isolate((cuts[i], 282, cuts[i + 1], 452)), 'v3/head_' + n)
# --- chibi row (11)
ch = [(4, 132, 'stand'), (132, 259, 'idle'), (259, 392, 'run'), (395, 528, 'jump'), (527, 690, 'love'), (690, 826, 'cheer'),
      (828, 952, 'giggle'), (950, 1096, 'twirl'), (1098, 1230, 'hold'), (1229, 1385, 'sit'), (1385, 1530, 'doze')]
for a, b, n in ch: save(isolate((a, 450, b, 652), keep_edges=False), 'v3/chibi_' + n)
# --- bottom busts (5)
bc = [7] + cut_points(652, 1020, 0, 1536, [305, 518, 722, 928]) + [1203]
bn = ['cheek', 'cover', 'yukata', 'winter', 'kimono']
for i, n in enumerate(bn): save(isolate((bc[i], 652, bc[i + 1], 1020)), 'v3/bust_' + n)
# --- mini heads (8)
mh = [(1208, 1289), (1289, 1369), (1369, 1449), (1449, 1530)]
for i, (a, b) in enumerate(mh): save(isolate((a, 758, b, 850)), f'v3/mini_{i + 1}')
for i, (a, b) in enumerate([(1206, 1290), (1290, 1373), (1373, 1456), (1456, 1530)]): save(isolate((a, 850, b, 950)), f'v3/mini_{i + 5}')
# --- emotes
e1 = [(1183, 1236, 'speech_heart'), (1240, 1280, 'heart'), (1286, 1327, 'heart_pink'), (1334, 1373, 'heart_outline'), (1396, 1429, 'exclaim'), (1446, 1480, 'question'), (1497, 1529, 'note')]
for a, b, n in e1: save(isolate((a, 660, b, 714), keep_edges=True), 'v3/emote_' + n)
e2 = [(1190, 1221, 'drop'), (1239, 1271, 'drop2'), (1292, 1327, 'gem'), (1346, 1386, 'anger'), (1405, 1441, 'sparkle'), (1458, 1484, 'sparkle_small'), (1498, 1527, 'drop_brown')]
for a, b, n in e2: save(isolate((a, 714, b, 758), keep_edges=True), 'v3/emote_' + n)
# --- UI icons
for (a, b), n in zip([(1210, 1264), (1270, 1322), (1329, 1388), (1395, 1444), (1449, 1519)], ['gift', 'letter', 'book', 'calendar', 'house']):
    save(isolate((a, 948, b, 1016), keep_edges=True), 'v3/ui_' + n)
json.dump({'cuts_heads': cuts, 'cuts_busts': bc, 'assets': manifest}, open(os.path.join(out, 'manifest_v3.json'), 'w'), indent=1)
# contact
names = list(manifest); W = 1500; x = y = 0; rowh = 0; pos = []
for n in names:
    w, h = manifest[n]['w'], manifest[n]['h']
    if x + w > W: x = 0; y += rowh + 6; rowh = 0
    pos.append((n, x, y)); x += w + 6; rowh = max(rowh, h)
sh = Image.new('RGBA', (W, y + rowh + 6), (40, 140, 90, 255))
for n, x, y in pos: sh.alpha_composite(Image.open(os.path.join(out, n + '.png')), (x, y))
sh.save(contact); print(len(names), 'assets; head cuts', cuts, 'bust cuts', bc)

# --- framed dialogue portraits from the 9 heads (same 187x201 frame as before)
FW, FH = 187, 201
for n in hn:
    head = Image.open(os.path.join(out, 'v3/head_' + n + '.png'))
    s = min((FW - 14) / head.width, (FH - 10) / head.height)
    h2 = head.resize((max(1, round(head.width * s)), max(1, round(head.height * s))), Image.NEAREST)
    bg = Image.new('RGBA', (FW, FH)); d = ImageDraw.Draw(bg)
    d.rectangle([0, 0, FW - 1, FH - 1], fill=(238, 183, 209, 255)); d.rectangle([3, 3, FW - 4, FH - 4], fill=(255, 236, 244, 255))
    for yy in range(4, FH - 4, 2):  # soft pink dither backdrop
        for xx in range(4 + (yy // 2) % 2, FW - 4, 4): bg.putpixel((xx, yy), (248, 214, 230, 255))
    bg.alpha_composite(h2, ((FW - h2.width) // 2, FH - 4 - h2.height))
    bg.save(os.path.join(out, 'faces/v3_' + n + '.png'))
print('framed faces done')
