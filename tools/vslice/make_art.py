#!/usr/bin/env python3
"""V-Slice art for Glubbb Week, made by code from the existing art only (no AI, no redraw):
- images/characters/glubbb.png/.xml   : the v6 Glubbb sheet (his colored sketch, transforms only), scaled to sit next to BF
- images/characters/nightmare.png/.xml: NIGHTMARE (code-drawn on the website), same transform poses + a float bob
- images/icons/icon-glubbb.png        : v7 mini full-body icons, normal | losing (300x150, the V-Slice two-frame layout)
- images/icons/icon-nightmare.png     : same idea for NIGHTMARE
- images/freeplay/icons/<id>pixel.png : tiny Freeplay capsule icons
- images/storymenu/titles/glubbb-week.png, images/storymenu/props/glubbb.png/.xml
"""
from pathlib import Path
import math, re
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
ART, MOD = ROOT / 'art', ROOT / 'vslice-mod/glubbb-week'
IMG = MOD / 'images'
PURPLE = np.array([128, 40, 210], np.float32)
for d in ('characters', 'icons', 'freeplay/icons', 'storymenu/titles', 'storymenu/props'):
    (IMG / d).mkdir(parents=True, exist_ok=True)

def save_png(im, p, quant=True):
    (im.quantize(colors=256, method=Image.FASTOCTREE) if quant else im).save(p, optimize=True)

# ---------- Glubbb: v6 sheet, scaled 0.82 (560 px tall -> ~460 px, BF is ~390 px; same ratio as the website)
GS = 0.82
src = Image.open(ART / 'glubbb_sheet_v6.png').convert('RGBA')
xml = (ART / 'glubbb_sheet_v6.xml').read_text()
FW, FH = 620, 720
nfw, nfh = round(FW * GS), round(FH * GS)
subs = re.findall(r'<SubTexture name="([^"]+)" x="(\d+)" y="(\d+)"', xml)
cols = 6; rows = math.ceil(len(subs) / cols)
sheet = Image.new('RGBA', (nfw * cols, nfh * rows), (0, 0, 0, 0))
out = ['<?xml version="1.0" encoding="utf-8"?>', '<TextureAtlas imagePath="glubbb.png">',
       '  <!-- Glubbb: Alejandro\'s colored sketch (WORLDS FUNKIN\' v6 sheet), transforms only, no AI. Untrimmed frames, feet at the same spot. -->']
for i, (name, x, y) in enumerate(subs):
    fr = src.crop((int(x), int(y), int(x) + FW, int(y) + FH)).resize((nfw, nfh), Image.Resampling.LANCZOS)
    X, Y = (i % cols) * nfw, (i // cols) * nfh
    sheet.alpha_composite(fr, (X, Y))
    out.append(f'  <SubTexture name="{name}" x="{X}" y="{Y}" width="{nfw}" height="{nfh}"/>')
out.append('</TextureAtlas>')
save_png(sheet, IMG / 'characters/glubbb.png')
(IMG / 'characters/glubbb.xml').write_text('\n'.join(out) + '\n')
print('glubbb sheet', sheet.size, 'frame', nfw, nfh, 'feet', round(270 * GS), round(680 * GS))

# story menu prop: idle bop + HEY as "confirm", smaller
PS = 0.6
prop = Image.new('RGBA', (round(FW * PS) * 6, round(FH * PS)), (0, 0, 0, 0))
pw, ph = round(FW * PS), round(FH * PS)
pout = ['<?xml version="1.0" encoding="utf-8"?>', '<TextureAtlas imagePath="glubbb.png">']
pick = [n for n in subs if n[0].startswith('Glubbb idle')] + [n for n in subs if n[0].startswith('Glubbb HEY')]
for i, (name, x, y) in enumerate(pick):
    fr = src.crop((int(x), int(y), int(x) + FW, int(y) + FH)).resize((pw, ph), Image.Resampling.LANCZOS)
    prop.alpha_composite(fr, (i * pw, 0))
    nm = ('idle' + name[-4:]) if 'idle' in name else ('confirm' + name[-4:])
    pout.append(f'  <SubTexture name="{nm}" x="{i * pw}" y="0" width="{pw}" height="{ph}"/>')
pout.append('</TextureAtlas>')
save_png(prop, IMG / 'storymenu/props/glubbb.png')
(IMG / 'storymenu/props/glubbb.xml').write_text('\n'.join(pout) + '\n')

# ---------- NIGHTMARE: transform poses from the one website drawing (it floats, so idle is a bob)
nm = Image.open(ART / 'nightmare_idle.png').convert('RGBA')
nm = nm.crop(nm.getbbox())
NH = 380
k = NH / nm.height
nm = nm.resize((round(nm.width * k), NH), Image.Resampling.LANCZOS)
ax, ay = nm.width / 2, nm.height
NFW, NFH, NAX, NAY = 520, 470, 260, 440
NPOSE = {
    'idle0': dict(sx=1.04, sy=0.96, dy=6), 'idle1': dict(sx=1.01, sy=0.99, dy=2), 'idle2': dict(sx=0.98, sy=1.03, dy=-6), 'idle3': dict(dy=-2),
    'left0': dict(rot=-12, skew=-0.14, dx=-16), 'left1': dict(rot=-8, skew=-0.09, dx=-10),
    'right0': dict(rot=12, skew=0.14, dx=16), 'right1': dict(rot=8, skew=0.09, dx=10),
    'up0': dict(sx=0.9, sy=1.14, dy=-14), 'up1': dict(sx=0.93, sy=1.09, dy=-8),
    'down0': dict(sx=1.14, sy=0.87, dy=8), 'down1': dict(sx=1.09, sy=0.92, dy=5),
}
NANIMS = [('NIGHTMARE idle', ['idle0', 'idle1', 'idle2', 'idle3']), ('NIGHTMARE LEFT', ['left0', 'left1']), ('NIGHTMARE DOWN', ['down0', 'down1']),
          ('NIGHTMARE UP', ['up0', 'up1']), ('NIGHTMARE RIGHT', ['right0', 'right1'])]
def M_aff(p):
    sx, sy, rot, skew, dx, dy = p.get('sx', 1), p.get('sy', 1), math.radians(p.get('rot', 0)), p.get('skew', 0), p.get('dx', 0), p.get('dy', 0)
    T = lambda tx, ty: np.array([[1, 0, tx], [0, 1, ty], [0, 0, 1.]])
    R = np.array([[math.cos(rot), -math.sin(rot), 0], [math.sin(rot), math.cos(rot), 0], [0, 0, 1]])
    K = np.array([[1, skew, 0], [0, 1, 0], [0, 0, 1.]]); S = np.diag([sx, sy, 1.])
    return T(NAX + dx, NAY + dy) @ R @ K @ S @ T(-ax, -ay)
frames = [(pre + str(i).zfill(4), pose) for pre, poses in NANIMS for i, pose in enumerate(poses)]
cols = 6; rows = math.ceil(len(frames) / cols)
ns = Image.new('RGBA', (NFW * cols, NFH * rows), (0, 0, 0, 0))
nout = ['<?xml version="1.0" encoding="utf-8"?>', '<TextureAtlas imagePath="nightmare.png">', '  <!-- NIGHTMARE: the website\'s code-drawn villain, transforms only. -->']
for i, (name, pose) in enumerate(frames):
    inv = np.linalg.inv(M_aff(NPOSE[pose]))
    fr = nm.transform((NFW, NFH), Image.AFFINE, tuple(inv[:2].reshape(-1)), resample=Image.Resampling.BICUBIC)
    X, Y = (i % cols) * NFW, (i // cols) * NFH
    ns.alpha_composite(fr, (X, Y)); nout.append(f'  <SubTexture name="{name}" x="{X}" y="{Y}" width="{NFW}" height="{NFH}"/>')
nout.append('</TextureAtlas>')
save_png(ns, IMG / 'characters/nightmare.png')
(IMG / 'characters/nightmare.xml').write_text('\n'.join(nout) + '\n')
print('nightmare sheet', ns.size)

# ---------- health icons (V-Slice: 300x150, [normal | losing])
def lose_of(im):
    w, h = im.size
    bb = im.getbbox(); body = im.crop(bb)
    sq = body.resize((body.width + 6, int(body.height * 0.86)), Image.Resampling.LANCZOS)
    a = np.array(sq).astype(np.float32); m = (a[:, :, 3] / 255.0) * 0.42
    for c in range(3): a[:, :, c] = a[:, :, c] * (1 - m) + PURPLE[c] * m
    sq = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    c = Image.new('RGBA', (w, h), (0, 0, 0, 0)); c.alpha_composite(sq, ((w - sq.width) // 2, bb[3] - sq.height)); return c
def mini(im, size=150, pad=3):
    im = im.crop(im.getbbox()); s = (size - 2 * pad) / max(im.size)
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.Resampling.LANCZOS)
    c = Image.new('RGBA', (size, size), (0, 0, 0, 0)); c.alpha_composite(im, ((size - im.width) // 2, size - pad - im.height)); return c
def pair(a, b):
    c = Image.new('RGBA', (300, 150), (0, 0, 0, 0)); c.alpha_composite(a, (0, 0)); c.alpha_composite(b, (150, 0)); return c
g_n, g_l = Image.open(ART / 'icon_glubbb_v7.png').convert('RGBA'), Image.open(ART / 'icon_glubbb_lose_v7.png').convert('RGBA')
pair(g_n, g_l).save(IMG / 'icons/icon-glubbb.png', optimize=True)
nm_full = Image.open(ART / 'nightmare_idle.png').convert('RGBA')
n_n = mini(nm_full); pair(n_n, lose_of(n_n)).save(IMG / 'icons/icon-nightmare.png', optimize=True)

# freeplay capsule pixel icons (small, crisp)
def pixel_icon(im, h=40):
    im = im.crop(im.getbbox()); s = h / im.height
    return im.resize((max(1, round(im.width * s)), h), Image.Resampling.LANCZOS)
pixel_icon(g_n).save(IMG / 'freeplay/icons/glubbbpixel.png')
pixel_icon(n_n).save(IMG / 'freeplay/icons/nightmarepixel.png')

# ---------- story menu title (white text with a dark outline, like the base week titles)
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 64)
txt = 'GLUBBB WEEK'
d0 = ImageDraw.Draw(Image.new('RGBA', (10, 10)))
l, t, r, b = d0.textbbox((0, 0), txt, font=font, stroke_width=5)
ti = Image.new('RGBA', (r - l + 8, b - t + 8), (0, 0, 0, 0))
ImageDraw.Draw(ti).text((4 - l, 4 - t), txt, font=font, fill=(255, 255, 255, 255), stroke_width=5, stroke_fill=(22, 18, 64, 255))
ti.save(IMG / 'storymenu/titles/glubbb-week.png', optimize=True)
print('title', ti.size)
