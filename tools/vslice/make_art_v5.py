#!/usr/bin/env python3
"""V-Slice art for Glubbb Week mod v5 (Leafy.exe v2 from his new drawing, X-eyes losing pose; BF no-blush + dim spectator BF; creepy Glubbb Nation stage).
Based on mod v4 (Glubbb sheet v12: each pose drawing once, moves via frame offsets), made by code from the website art only (no AI, no redraw):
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

# ---------- Glubbb v12: each pose drawing once (+ HEY pair), moves = Sparrow frame offsets; scaled 0.82 next to BF
GS = 0.82
src = Image.open(ART / 'glubbb_sheet_v12.png').convert('RGBA'); xml = (ART / 'glubbb_sheet_v12.xml').read_text()
atl = re.search(r'anchorX="(\d+)" anchorY="(\d+)"', xml); AX, AY = int(atl.group(1)), int(atl.group(2))
recs = [dict(zip(['name', 'x', 'y', 'w', 'h', 'fx', 'fy', 'fw', 'fh'], [m[0]] + [int(v) for v in m[1:]]))
        for m in re.findall(r'<SubTexture name="([^"]+)" x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" frameX="(-?\d+)" frameY="(-?\d+)" frameWidth="(\d+)" frameHeight="(\d+)"', xml)]
sc = lambda v: round(v * GS)
tiles = sorted({(r['x'], r['y'], r['w'], r['h']) for r in recs})
sheet = Image.new('RGBA', (sc(src.width), sc(src.height)), (0, 0, 0, 0)); frames = {}
for (x, y, w, h) in tiles:
    t = src.crop((x, y, x + w, y + h)).resize((sc(w), sc(h)), Image.Resampling.LANCZOS); sheet.alpha_composite(t, (sc(x), sc(y))); frames[(x, y)] = t
out = ['<?xml version="1.0" encoding="utf-8"?>', '<TextureAtlas imagePath="glubbb.png">',
       "  <!-- Glubbb: each of Alejandro's pose drawings once (WORLDS FUNKIN' v12 sheet), code colour + cel shade, moves via frame offsets. No AI. -->"]
for r in recs:
    out.append(f'  <SubTexture name="{r["name"]}" x="{sc(r["x"])}" y="{sc(r["y"])}" width="{sc(r["w"])}" height="{sc(r["h"])}" frameX="{sc(r["fx"])}" frameY="{sc(r["fy"])}" frameWidth="{sc(r["fw"])}" frameHeight="{sc(r["fh"])}"/>')
out.append('</TextureAtlas>')
save_png(sheet, IMG / 'characters/glubbb.png'); (IMG / 'characters/glubbb.xml').write_text('\n'.join(out) + '\n')
nfw, nfh = sc(recs[0]['fw']), sc(recs[0]['fh'])
print('glubbb', sheet.size, 'offsets', [round(nfw / 2 - AX * GS), round(nfh - AY * GS)])

# story menu prop (idle + HEY as confirm), 0.6 of the in-game size, plain untrimmed frames
PS = 0.6 / GS
idle_t = frames[(recs[0]['x'], recs[0]['y'])]
hey = [r for r in recs if r['name'].startswith('Glubbb HEY')]
pick = [('idle0000', idle_t), ('confirm0000', frames[(hey[0]['x'], hey[0]['y'])]), ('confirm0001', frames[(hey[1]['x'], hey[1]['y'])])]
pw, ph = round(idle_t.width * PS), round(idle_t.height * PS)
prop = Image.new('RGBA', (pw * len(pick), ph), (0, 0, 0, 0))
pout = ['<?xml version="1.0" encoding="utf-8"?>', '<TextureAtlas imagePath="glubbb.png">']
for i, (nm, im) in enumerate(pick):
    prop.alpha_composite(im.resize((pw, ph), Image.Resampling.LANCZOS), (i * pw, 0))
    pout.append(f'  <SubTexture name="{nm}" x="{i * pw}" y="0" width="{pw}" height="{ph}"/>')
pout.append('</TextureAtlas>')
save_png(prop, IMG / 'storymenu/props/glubbb.png'); (IMG / 'storymenu/props/glubbb.xml').write_text('\n'.join(pout) + '\n')

# ---------- Leafy: his drawing, transform poses (website: Leafy h 330 vs Glubbb 318)
SRCS = {k: Image.open(ART / f).convert('RGBA') for k, f in [('exe', 'leafy_exe_v2.png'), ('glitch', 'leafy_exe_glitch_v2.png'), ('xeyes', 'leafy_xeyes_v2.png')]}
BB = SRCS['exe'].getbbox(); lf = SRCS['exe'].crop(BB)  # all three share one canvas, so one crop box keeps the feet in place
LH = round(525 * GS * 330 / 318); k = LH / lf.height
SRCS = {n: im.crop(BB).resize((round(lf.width * k), LH), Image.Resampling.LANCZOS) for n, im in SRCS.items()}; lf = SRCS['exe']
ax, ay = lf.width / 2, lf.height
LFW, LFH = lf.width + 140, LH + 90; LAX, LAY = LFW / 2, LFH - 30
POSE = {
    'idle0': dict(sx=1.03, sy=0.97), 'idle1': dict(sx=1.01, sy=0.99), 'idle2': dict(sx=0.99, sy=1.02), 'idle3': dict(),
    'left0': dict(rot=-9, skew=-0.12, dx=-14), 'left1': dict(rot=-6, skew=-0.08, dx=-9),
    'right0': dict(rot=9, skew=0.12, dx=14), 'right1': dict(rot=6, skew=0.08, dx=9),
    'up0': dict(sx=0.92, sy=1.12), 'up1': dict(sx=0.95, sy=1.07),
    'down0': dict(sx=1.12, sy=0.88), 'down1': dict(sx=1.07, sy=0.93),
}
POSE.update({'gleft': dict(POSE['left0'], src='glitch'), 'gright': dict(POSE['right0'], src='glitch'), 'gup': dict(POSE['up0'], src='glitch'), 'gdown': dict(POSE['down0'], src='glitch'),
             'x0': dict(src='xeyes', sx=1.04, sy=0.95), 'x1': dict(src='xeyes')})
# .exe: every sing starts on a glitch frame (RGB split), like the website flicker; miss = his X-eyes drawing
ANIMS = [('Leafy idle', ['idle0', 'idle1', 'idle2', 'idle3']), ('Leafy LEFT', ['gleft', 'left0', 'left1']), ('Leafy DOWN', ['gdown', 'down0', 'down1']),
         ('Leafy UP', ['gup', 'up0', 'up1']), ('Leafy RIGHT', ['gright', 'right0', 'right1']), ('Leafy MISS', ['x0', 'x1'])]
def M(p):
    sx, sy, rot, skew, dx, dy = p.get('sx', 1), p.get('sy', 1), math.radians(p.get('rot', 0)), p.get('skew', 0), p.get('dx', 0), p.get('dy', 0)
    T = lambda tx, ty: np.array([[1, 0, tx], [0, 1, ty], [0, 0, 1.]])
    R = np.array([[math.cos(rot), -math.sin(rot), 0], [math.sin(rot), math.cos(rot), 0], [0, 0, 1]])
    K = np.array([[1, skew, 0], [0, 1, 0], [0, 0, 1.]]); S = np.diag([sx, sy, 1.])
    return T(LAX + dx, LAY + dy) @ R @ K @ S @ T(-ax, -ay)
fl = [(pre + str(i).zfill(4), pose) for pre, poses in ANIMS for i, pose in enumerate(poses)]
cols = 6; rows = math.ceil(len(fl) / cols)
ls = Image.new('RGBA', (LFW * cols, LFH * rows), (0, 0, 0, 0))
lout = ['<?xml version="1.0" encoding="utf-8"?>', '<TextureAtlas imagePath="leafy.png">', "  <!-- Leafy: Alejandro's drawing coloured by code (leafy_exe_v2 + glitch + X-eyes), transforms only, no AI. -->"]
for i, (name, pose) in enumerate(fl):
    inv = np.linalg.inv(M(POSE[pose]))
    fr = SRCS[POSE[pose].get('src', 'exe')].transform((LFW, LFH), Image.Transform.AFFINE, tuple(inv[:2].reshape(-1)), resample=Image.Resampling.BICUBIC)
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
for cid, n, l in [('glubbb', 'icon_glubbb_v8', 'icon_glubbb_lose_v8'), ('leafy', 'icon_leafy_exe_v2', 'icon_leafy_exe_lose_v2')]:
    a, b = Image.open(ART / f'{n}.png').convert('RGBA'), Image.open(ART / f'{l}.png').convert('RGBA')
    pair(a, b).save(IMG / f'icons/icon-{cid}.png', optimize=True)
    pixel_icon(a).save(IMG / f'freeplay/icons/{cid}pixel.png')

# ---------- week title: his Week logo drawing (base-game titles are ~100 px tall)
logo = Image.open(ART / 'glubbb_pose_logo_colored_v9.png').convert('RGBA'); logo = logo.crop(logo.getbbox())
TH = 130; logo = logo.resize((round(logo.width * TH / logo.height), TH), Image.Resampling.LANCZOS)
logo.save(IMG / 'storymenu/titles/glubbb-week.png', optimize=True)
print('title', logo.size)

# ---------- BF without blush (bf-noblush) + small dim spectator BF for Glubbb Nation (code recolor of the base game's sheet)
BFDIR = Path('/workspace/worlds-funkin-test/fnf-linux/game/assets/shared/images/characters')
def noblush(a):
    r, g, b, al = [a[..., i].astype(np.int32) for i in range(4)]
    m = (al > 0) & (r > 200) & (g > 110) & (g < 185) & (b > 95) & (b < 175) & (r - g > 55) & (g - b > -12) & (g - b < 40)
    k = (g - 110) / 75
    a[..., 0][m] = 238; a[..., 1][m] = (184 + 10 * k)[m].round(); a[..., 2][m] = (146 + 10 * k)[m].round(); return a
bfa = noblush(np.array(Image.open(BFDIR / 'BOYFRIEND.png').convert('RGBA')))
Image.fromarray(bfa).save(IMG / 'characters/bf-noblush.png', optimize=True)
bxml = (BFDIR / 'BOYFRIEND.xml').read_text(); (IMG / 'characters/bf-noblush.xml').write_text(bxml.replace('BOYFRIEND.png', 'bf-noblush.png'))
print('bf-noblush', bfa.shape)
# spectator: only the idle dance frames, half size, darkened (he stands in the dark back)
SS = 0.55
idle = [dict(zip(['name', 'x', 'y', 'w', 'h', 'fx', 'fy', 'fw', 'fh'], [m[0]] + [int(v) for v in m[1:]]))
        for m in re.findall(r'<SubTexture name="(BF idle dance\d+)" x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" frameX="(-?\d+)" frameY="(-?\d+)" frameWidth="(\d+)" frameHeight="(\d+)"', bxml)]
uniq = {}; [uniq.setdefault((f['x'], f['y'], f['w'], f['h']), None) for f in idle]
bfi = Image.fromarray(bfa); x = 0; place = {}
tiles = []
for (X, Y, W, H) in uniq:
    t = bfi.crop((X, Y, X + W, Y + H)).resize((max(1, round(W * SS)), max(1, round(H * SS))), Image.Resampling.LANCZOS)
    t = np.array(t).astype(np.float32); t[..., :3] *= np.array([0.55, 0.45, 0.48]); t = Image.fromarray(t.clip(0, 255).astype(np.uint8))
    place[(X, Y, W, H)] = (x, t.width, t.height); tiles.append((x, t)); x += t.width + 2
sp = Image.new('RGBA', (x, max(t.height for _, t in tiles))); [sp.alpha_composite(t, (px, 0)) for px, t in tiles]
sp.save(IMG / 'characters/bf-spectator.png', optimize=True)
out = ['<?xml version="1.0" encoding="utf-8"?>', '<TextureAtlas imagePath="bf-spectator.png">', '  <!-- base-game BF idle, no blush, 0.55x, darkened: watches Glubbb vs Leafy.exe from the back -->']
for f in idle:
    px, w, h = place[(f['x'], f['y'], f['w'], f['h'])]
    out.append(f'  <SubTexture name="{f["name"]}" x="{px}" y="0" width="{w}" height="{h}" frameX="{round(f["fx"] * SS)}" frameY="{round(f["fy"] * SS)}" frameWidth="{round(f["fw"] * SS)}" frameHeight="{round(f["fh"] * SS)}"/>')
out.append('</TextureAtlas>'); (IMG / 'characters/bf-spectator.xml').write_text('\n'.join(out) + '\n')
print('bf-spectator', sp.size, len(idle), 'frames')
# ---------- creepy Glubbb Nation stage: the eerie forest made blood-red, red moon glow, fog bands, red vignette (like the website build 23)
st = np.array(Image.open(MOD / 'images/stages/worlds/forest-eerie-v2.png').convert('RGB')).astype(np.float32); H, W = st.shape[:2]
st *= np.array([1.0, 70 / 255, 64 / 255])
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); S3 = 3
sky = np.clip(1 - yy / (H * 0.6 * 540 / 600), 0, 1)[..., None] * 0.55; st = st * (1 - sky) + np.array([70, 0, 8]) * sky
mg = np.exp(-((xx - 510 * S3) ** 2 + (yy - 110 * S3) ** 2) / (2 * (60 * S3) ** 2))[..., None] * 0.45; st = st * (1 - mg) + np.array([255, 40, 30]) * mg
for i in range(3):
    y0 = (330 + i * 55) * S3; f = np.exp(-((yy - y0) / (22 * S3)) ** 2)[..., None] * (0.22 - i * 0.05); st = st * (1 - f) + np.array([90, 40, 50]) * f
d = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2); v = (np.clip((d - 0.55) / 0.75, 0, 1) * 0.7)[..., None]
st = st * (1 - v) + np.array([70, 0, 6]) * v
Image.fromarray(st.clip(0, 255).astype(np.uint8)).save(IMG / 'stages/worlds/forest-creepy-v1.png', optimize=True)
print('stage creepy', W, H)
