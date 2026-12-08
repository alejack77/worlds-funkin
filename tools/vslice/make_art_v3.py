#!/usr/bin/env python3
"""V-Slice art for Glubbb Week mod v3 (Glubbb sheet v11: baked moves + even cel shade), made by code from the website art only (no AI, no redraw):
- images/characters/glubbb.png/.xml : the v11 Glubbb sheet (his own pose drawings, code cel shade, baked moves), scaled 0.82
- images/characters/leafy.png/.xml  : Leafy (his drawing, art/leafy_colored_v3.png) with transform poses
- images/icons/icon-glubbb.png, icon-leafy.png : his v8 Glubbb icons / Leafy v2 icons, [normal | losing] 300x150
- images/freeplay/icons/glubbbpixel.png, leafypixel.png
- images/storymenu/titles/glubbb-week.png : his Week logo drawing (v9 colored)
- images/storymenu/props/glubbb.png/.xml  : v10b idle + HEY
Prints the character offsets used by make_data.py."""
from pathlib import Path
import math, re
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ART, MOD = ROOT / 'art', ROOT / 'vslice-mod/glubbb-week'
IMG = MOD / 'images'
for d in ('characters', 'icons', 'freeplay/icons', 'storymenu/titles', 'storymenu/props'):
    (IMG / d).mkdir(parents=True, exist_ok=True)
def save_png(im, p): im.quantize(colors=256, method=Image.Quantize.FASTOCTREE).save(p, optimize=True)

# ---------- Glubbb v10b (idle drawing is 525 px tall, same as v6, so the same 0.82 scale keeps him next to BF)
GS = 0.82
src = Image.open(ART / 'glubbb_sheet_v11.png').convert('RGBA'); xml = (ART / 'glubbb_sheet_v11.xml').read_text()
FW, FH, AX, AY = 900, 760, 450, 720
nfw, nfh = round(FW * GS), round(FH * GS)
subs = re.findall(r'<SubTexture name="([^"]+)" x="(\d+)" y="(\d+)"', xml)
cols = 6; rows = math.ceil(len(subs) / cols)
sheet = Image.new('RGBA', (nfw * cols, nfh * rows), (0, 0, 0, 0))
out = ['<?xml version="1.0" encoding="utf-8"?>', '<TextureAtlas imagePath="glubbb.png">',
       "  <!-- Glubbb: Alejandro's own pose drawings (WORLDS FUNKIN' v11 sheet), code colour + cel shade, FNF-style moves baked in, no AI. Untrimmed frames, feet at the same spot. -->"]
frames = {}
for i, (name, x, y) in enumerate(subs):
    fr = src.crop((int(x), int(y), int(x) + FW, int(y) + FH)).resize((nfw, nfh), Image.Resampling.LANCZOS); frames[name] = fr
    X, Y = (i % cols) * nfw, (i // cols) * nfh
    sheet.alpha_composite(fr, (X, Y)); out.append(f'  <SubTexture name="{name}" x="{X}" y="{Y}" width="{nfw}" height="{nfh}"/>')
out.append('</TextureAtlas>')
save_png(sheet, IMG / 'characters/glubbb.png'); (IMG / 'characters/glubbb.xml').write_text('\n'.join(out) + '\n')
print('glubbb', sheet.size, 'offsets', [round(nfw / 2 - AX * GS), round(nfh - AY * GS)])

# story menu prop (idle + HEY as confirm), 0.6 of the in-game size
PS = 0.6 / GS
pw, ph = round(nfw * PS), round(nfh * PS)
pick = [n for n, *_ in subs if n.startswith('Glubbb idle')] + [n for n, *_ in subs if n.startswith('Glubbb HEY')]
prop = Image.new('RGBA', (pw * len(pick), ph), (0, 0, 0, 0))
pout = ['<?xml version="1.0" encoding="utf-8"?>', '<TextureAtlas imagePath="glubbb.png">']
for i, name in enumerate(pick):
    prop.alpha_composite(frames[name].resize((pw, ph), Image.Resampling.LANCZOS), (i * pw, 0))
    pout.append(f'  <SubTexture name="{("idle" if "idle" in name else "confirm") + name[-4:]}" x="{i * pw}" y="0" width="{pw}" height="{ph}"/>')
pout.append('</TextureAtlas>')
save_png(prop, IMG / 'storymenu/props/glubbb.png'); (IMG / 'storymenu/props/glubbb.xml').write_text('\n'.join(pout) + '\n')

# ---------- Leafy: his drawing, transform poses (website: Leafy h 330 vs Glubbb 318)
lf = Image.open(ART / 'leafy_colored_v3.png').convert('RGBA'); lf = lf.crop(lf.getbbox())
LH = round(525 * GS * 330 / 318); k = LH / lf.height
lf = lf.resize((round(lf.width * k), LH), Image.Resampling.LANCZOS)
ax, ay = lf.width / 2, lf.height
LFW, LFH = lf.width + 140, LH + 90; LAX, LAY = LFW / 2, LFH - 30
POSE = {
    'idle0': dict(sx=1.03, sy=0.97), 'idle1': dict(sx=1.01, sy=0.99), 'idle2': dict(sx=0.99, sy=1.02), 'idle3': dict(),
    'left0': dict(rot=-9, skew=-0.12, dx=-14), 'left1': dict(rot=-6, skew=-0.08, dx=-9),
    'right0': dict(rot=9, skew=0.12, dx=14), 'right1': dict(rot=6, skew=0.08, dx=9),
    'up0': dict(sx=0.92, sy=1.12), 'up1': dict(sx=0.95, sy=1.07),
    'down0': dict(sx=1.12, sy=0.88), 'down1': dict(sx=1.07, sy=0.93),
}
ANIMS = [('Leafy idle', ['idle0', 'idle1', 'idle2', 'idle3']), ('Leafy LEFT', ['left0', 'left1']), ('Leafy DOWN', ['down0', 'down1']),
         ('Leafy UP', ['up0', 'up1']), ('Leafy RIGHT', ['right0', 'right1'])]
def M(p):
    sx, sy, rot, skew, dx, dy = p.get('sx', 1), p.get('sy', 1), math.radians(p.get('rot', 0)), p.get('skew', 0), p.get('dx', 0), p.get('dy', 0)
    T = lambda tx, ty: np.array([[1, 0, tx], [0, 1, ty], [0, 0, 1.]])
    R = np.array([[math.cos(rot), -math.sin(rot), 0], [math.sin(rot), math.cos(rot), 0], [0, 0, 1]])
    K = np.array([[1, skew, 0], [0, 1, 0], [0, 0, 1.]]); S = np.diag([sx, sy, 1.])
    return T(LAX + dx, LAY + dy) @ R @ K @ S @ T(-ax, -ay)
fl = [(pre + str(i).zfill(4), pose) for pre, poses in ANIMS for i, pose in enumerate(poses)]
cols = 6; rows = math.ceil(len(fl) / cols)
ls = Image.new('RGBA', (LFW * cols, LFH * rows), (0, 0, 0, 0))
lout = ['<?xml version="1.0" encoding="utf-8"?>', '<TextureAtlas imagePath="leafy.png">', "  <!-- Leafy: Alejandro's drawing coloured by code (leafy_colored_v3), transforms only, no AI. -->"]
for i, (name, pose) in enumerate(fl):
    inv = np.linalg.inv(M(POSE[pose]))
    fr = lf.transform((LFW, LFH), Image.Transform.AFFINE, tuple(inv[:2].reshape(-1)), resample=Image.Resampling.BICUBIC)
    X, Y = (i % cols) * LFW, (i // cols) * LFH
    ls.alpha_composite(fr, (X, Y)); lout.append(f'  <SubTexture name="{name}" x="{X}" y="{Y}" width="{LFW}" height="{LFH}"/>')
lout.append('</TextureAtlas>')
save_png(ls, IMG / 'characters/leafy.png'); (IMG / 'characters/leafy.xml').write_text('\n'.join(lout) + '\n')
print('leafy', ls.size, 'offsets', [0, round(LFH - LAY)])

# ---------- icons
def pair(a, b):
    c = Image.new('RGBA', (300, 150), (0, 0, 0, 0)); c.alpha_composite(a, (0, 0)); c.alpha_composite(b, (150, 0)); return c
def pixel_icon(im, h=40):
    im = im.crop(im.getbbox()); s = h / im.height; return im.resize((max(1, round(im.width * s)), h), Image.Resampling.LANCZOS)
for cid, n, l in [('glubbb', 'icon_glubbb_v8', 'icon_glubbb_lose_v8'), ('leafy', 'icon_leafy_v2', 'icon_leafy_lose_v2')]:
    a, b = Image.open(ART / f'{n}.png').convert('RGBA'), Image.open(ART / f'{l}.png').convert('RGBA')
    pair(a, b).save(IMG / f'icons/icon-{cid}.png', optimize=True)
    pixel_icon(a).save(IMG / f'freeplay/icons/{cid}pixel.png')

# ---------- week title: his Week logo drawing (base-game titles are ~100 px tall)
logo = Image.open(ART / 'glubbb_pose_logo_colored_v9.png').convert('RGBA'); logo = logo.crop(logo.getbbox())
TH = 130; logo = logo.resize((round(logo.width * TH / logo.height), TH), Image.Resampling.LANCZOS)
logo.save(IMG / 'storymenu/titles/glubbb-week.png', optimize=True)
print('title', logo.size)
