# Cut the UI sprite sheet into assets/ui/. Usage: python3 -I tools/extract_ui.py SHEET OUTDIR CONTACT
import sys, os, json
from PIL import Image, ImageDraw
import numpy as np
src, out, contact = sys.argv[1:4]
S = Image.open(src).convert('RGBA'); A = np.array(S)
manifest = {}
def save(img, name):
    p = os.path.join(out, name + '.png'); os.makedirs(os.path.dirname(p), exist_ok=True); img.save(p); manifest[name] = [img.width, img.height]
def crop(b): return Image.fromarray(A[b[1]:b[3], b[0]:b[2]].copy())
def erase(img, rect, sample):
    """Fill rect (relative coords) with the median colour of the sample rect — removes baked text."""
    a = np.array(img); sx0, sy0, sx1, sy1 = sample
    col = np.median(a[sy0:sy1, sx0:sx1].reshape(-1, 4), axis=0).astype(np.uint8)
    x0, y0, x1, y1 = rect; a[y0:y1, x0:x1] = col; return Image.fromarray(a)
def rebuild_lr(box, left_src=None, mid=None, right_w=64):
    """Compose a stretchable box: left edge (own or mirrored right edge) + middle + right edge."""
    x0, y0, x1, y1 = box; R = crop((x1 - right_w, y0, x1, y1))
    L = crop(left_src) if left_src else R.transpose(Image.FLIP_LEFT_RIGHT)
    M = crop((mid[0], y0, mid[1], y1))
    out_img = Image.new('RGBA', (L.width + M.width + R.width, y1 - y0)); out_img.paste(L, (0, 0)); out_img.paste(M, (L.width, 0)); out_img.paste(R, (L.width + M.width, 0))
    return out_img

# ---------- dialogue boxes
normal = rebuild_lr((22, 888, 608, 1002), left_src=(22, 888, 90, 1002), mid=(240, 540), right_w=68)
normal = erase(normal, (normal.width - 50, normal.height - 40, normal.width - 18, normal.height - 16), (normal.width - 120, 40, normal.width - 90, 70))  # baked ▼
save(normal, 'dialogue/dialogue_normal')
rom = rebuild_lr((1045, 278, 1521, 444), mid=(1060, 1460), right_w=62)
rom = erase(rom, (rom.width - 54, rom.height - 46, rom.width - 16, rom.height - 18), (rom.width - 140, rom.height - 70, rom.width - 110, rom.height - 50))
rom = erase(rom, (16, rom.height - 46, 54, rom.height - 18), (110, rom.height - 70, 140, rom.height - 50))
save(rom, 'dialogue/dialogue_romantic')
night = rebuild_lr((370, 268, 771, 431), mid=(380, 712), right_w=60)
night = erase(night, (night.width - 52, night.height - 44, night.width - 16, night.height - 16), (night.width - 120, night.height - 40, night.width - 90, night.height - 22))
night = erase(night, (16, night.height - 44, 52, night.height - 16), (90, night.height - 40, 120, night.height - 22))
save(night, 'dialogue/dialogue_night')
# speaker tags: Hinode (baked), blank nameplate (from "You" tag with its text erased)
save(crop((793, 17, 958, 78)), 'dialogue/nameplate_hinode')
you = crop((964, 17, 1104, 78)); you = erase(you, (52, 14, 128, 46), (120, 20, 128, 40)); save(you, 'dialogue/nameplate')
for (x0, x1), n in zip([(1111, 1284), (1291, 1452)], ['narrator', 'system']): save(crop((x0, 17, x1, 78)), 'dialogue/nameplate_' + n)
# small coloured panels (generic frames)
for (x0, x1), n in zip([(797, 969), (977, 1151), (1155, 1333), (1335, 1515)], ['pink', 'blue', 'peach', 'night']): save(crop((x0, 97, x1, 218)), 'panels/panel_' + n)

# ---------- choices
sel = crop((455, 547, 731, 598)); sel = erase(sel, (8, 6, sel.width - 10, sel.height - 9), (sel.width - 30, 12, sel.width - 14, 30)); save(sel, 'choices/choice_selected')
nor = crop((455, 611, 731, 661)); nor = erase(nor, (8, 6, nor.width - 10, nor.height - 10), (nor.width - 40, 12, nor.width - 16, 30)); save(nor, 'choices/choice_normal')
save(crop((440, 478, 746, 536)), 'choices/choice_header')

# ---------- menus
sm = crop((799, 466, 1042, 752)); sm = erase(sm, (12, 62, sm.width - 12, sm.height - 14), (14, sm.height - 40, 26, sm.height - 20)); save(sm, 'menus/system_menu')
btn = crop((827, 534, 1012, 580)); btn = erase(btn, (6, 5, btn.width - 8, btn.height - 8), (btn.width - 60, 8, btn.width - 40, 16)); save(btn, 'menus/menu_button')
for y0, n in zip([538, 590, 642, 694], ['save', 'load', 'settings', 'quit']): save(crop((834, y0, 874, y0 + 40)), 'icons/menu_' + n)
nt = crop((1064, 465, 1394, 584)); nt = erase(nt, (8, 56, nt.width - 10, nt.height - 10), (14, 62, 30, 72)); save(nt, 'menus/notification')

# ---------- HUD
rel = crop((1065, 610, 1284, 768)); rel = erase(rel, (8, 54, rel.width - 9, rel.height - 10), (12, 58, 22, 66)); save(rel, 'hud/relationship')
st = crop((1307, 604, 1520, 852)); st = erase(st, (8, 54, st.width - 9, st.height - 10), (12, 58, 22, 66)); save(st, 'hud/stats_panel')
for y0, n in zip([664, 698, 734, 770, 806], ['int', 'cha', 'fit', 'cre', 'con']): save(crop((1325, y0, 1363, y0 + 30)), 'icons/stat_' + n)
dt = crop((1321, 916, 1521, 1004)); dt = erase(dt, (10, 8, dt.width - 10, dt.height - 10), (14, 12, 22, 20)); save(dt, 'hud/date_panel')
save(crop((1452, 934, 1512, 990)), 'icons/weather_sun')

# ---------- buttons & icons
for (x0, x1), n in zip([(648, 792), (795, 938), (941, 1084), (1086, 1230)], ['auto', 'skip', 'log', 'menu']): save(crop((x0, 941, x1, 998)), 'buttons/btn_' + n)
blank = crop((795, 941, 938, 998)); blank = erase(blank, (38, 10, blank.width - 10, blank.height - 12), (blank.width - 16, 14, blank.width - 8, 30)); save(blank, 'buttons/btn_blank_arrow')
icons = [(650, 711, 'flower'), (720, 777, 'heart'), (785, 839, 'note'), (850, 911, 'star'), (922, 984, 'letter'), (997, 1054, 'gift'), (1063, 1117, 'book'), (1122, 1180, 'house'), (1187, 1240, 'calendar'), (1247, 1304, 'flower2')]
for x0, x1, n in icons: save(crop((x0, 863, x1, 920)), 'icons/' + n)
save(crop((1245, 938, 1303, 998)), 'icons/flower_big')
json.dump(manifest, open(os.path.join(out, 'manifest.json'), 'w'), indent=1)
# contact
names = list(manifest); W = 1400; x = y = 0; rowh = 0; pos = []
for n in names:
    w, h = manifest[n]
    if x + w > W: x = 0; y += rowh + 8; rowh = 0
    pos.append((n, x, y)); x += w + 8; rowh = max(rowh, h)
sh = Image.new('RGBA', (W, y + rowh + 8), (40, 140, 90, 255))
for n, x, y in pos: sh.alpha_composite(Image.open(os.path.join(out, n + '.png')), (x, y))
sh.save(contact); print(len(names), 'ui assets')

# ---------- clean generic panel built from the System Menu body (no header, no flowers)
smf = Image.open(os.path.join(out, 'menus/system_menu.png')); W2, H2 = smf.size
bottom = smf.crop((0, H2 - 60, W2, H2)); top = bottom.transpose(Image.FLIP_TOP_BOTTOM); mid = smf.crop((0, H2 - 100, W2, H2 - 60))
panel = Image.new('RGBA', (W2, 160)); panel.paste(top, (0, 0)); panel.paste(mid, (0, 60)); panel.paste(bottom, (0, 100))
panel.save(os.path.join(out, 'panels/panel_plain.png')); print('panel_plain', panel.size)
