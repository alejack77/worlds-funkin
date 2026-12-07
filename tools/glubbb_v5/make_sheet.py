#!/usr/bin/env python3
"""Build the v5 Glubbb sheet from the single colored sketch, using transforms only
(the same kind of squash, lean, stretch and bounce as a base-game FNF bop).
Writes NEW versioned files only: art/glubbb_sheet_v5.png/.xml, art/icon_glubbb_v5.png,
art/icon_glubbb_lose_v5.png. Does not touch v3 or v4.
"""
from pathlib import Path
import json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'art'
SRC = Image.open(ART / 'glubbb_colored_v5.png').convert('RGBA')
ANCH = json.load(open(Path(__file__).with_name('anchor.json')))

# Scale so the character (tuft top to feet) is 560px; sits next to BF at unit scale 0.455.
CHAR_H = 560
SCALE = CHAR_H / ANCH['ay']  # ay is the ground line in the cropped colored image (top is near 0)
print('scale', SCALE, 'src', SRC.size, 'anchor', ANCH['ax'], ANCH['ay'])

sw, sh = SRC.size
src = SRC.resize((max(1, round(sw * SCALE)), max(1, round(sh * SCALE))), Image.Resampling.LANCZOS)
ax, ay = ANCH['ax'] * SCALE, ANCH['ay'] * SCALE

# Room for leans and stretches; feet sit on the same ground line as BF.
FW, FH, COLS = 620, 720, 6
AX, AY = 270, 680

ANIMS = [
    ('Glubbb idle', ['idle0', 'idle1', 'idle2', 'idle3']),
    ('Glubbb LEFT', ['left0', 'left1']),
    ('Glubbb DOWN', ['down0', 'down1']),
    ('Glubbb UP', ['up0', 'up1']),
    ('Glubbb RIGHT', ['right0', 'right1']),
    ('Glubbb LEFT MISS', ['leftmiss']),
    ('Glubbb DOWN MISS', ['downmiss']),
    ('Glubbb UP MISS', ['upmiss']),
    ('Glubbb RIGHT MISS', ['rightmiss']),
    ('Glubbb HEY', ['hey0', 'hey1']),
]
# Transforms only: scale / rotate / skew / offset about the feet. Miss = droop + purple tint, not a splat.
POSE = {
    'idle0': dict(sx=1.06, sy=0.95),
    'idle1': dict(sx=1.02, sy=0.99),
    'idle2': dict(sx=0.97, sy=1.05),
    'idle3': dict(),
    'left0': dict(sx=1.02, sy=0.98, rot=-13, skew=-0.16, dx=-18),
    'left1': dict(sx=1.01, sy=0.99, rot=-9, skew=-0.10, dx=-12),
    'right0': dict(sx=1.02, sy=0.98, rot=13, skew=0.16, dx=18),
    'right1': dict(sx=1.01, sy=0.99, rot=9, skew=0.10, dx=12),
    'up0': dict(sx=0.88, sy=1.16, rot=-3, dy=-6),
    'up1': dict(sx=0.92, sy=1.10, rot=-2, dy=-3),
    'down0': dict(sx=1.16, sy=0.86, rot=2),
    'down1': dict(sx=1.10, sy=0.92, rot=1),
    'leftmiss': dict(sx=1.04, sy=0.90, rot=-9, dy=10, tint=True),
    'rightmiss': dict(sx=1.04, sy=0.90, rot=9, dy=10, tint=True),
    'upmiss': dict(sx=1.02, sy=0.92, rot=4, dy=8, tint=True),
    'downmiss': dict(sx=1.10, sy=0.84, dy=12, tint=True),
    'hey0': dict(sx=0.94, sy=1.10, dy=-16),
    'hey1': dict(sx=0.97, sy=1.06, dy=-8),
}
PURPLE = np.array([128, 40, 210], np.float32)


def mat_translate(tx, ty):
    m = np.eye(3); m[0, 2] = tx; m[1, 2] = ty; return m

def mat_scale(sx, sy):
    m = np.eye(3); m[0, 0] = sx; m[1, 1] = sy; return m

def mat_rotate(deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    m = np.eye(3); m[0, 0] = c; m[0, 1] = -s; m[1, 0] = s; m[1, 1] = c; return m

def mat_skew(k):
    m = np.eye(3); m[0, 1] = k; return m

def render(pose):
    p = POSE[pose]
    sx, sy = p.get('sx', 1), p.get('sy', 1)
    rot, skew = p.get('rot', 0), p.get('skew', 0)
    dx, dy = p.get('dx', 0), p.get('dy', 0)
    # feet at origin, scale / skew / rotate, then place on the frame anchor
    M = (mat_translate(AX + dx, AY + dy) @ mat_rotate(rot) @ mat_skew(skew)
         @ mat_scale(sx, sy) @ mat_translate(-ax, -ay))
    inv = np.linalg.inv(M)
    coeffs = (inv[0, 0], inv[0, 1], inv[0, 2], inv[1, 0], inv[1, 1], inv[1, 2])
    fr = src.transform((FW, FH), Image.AFFINE, coeffs, resample=Image.Resampling.BICUBIC)
    if p.get('tint'):
        a = np.array(fr).astype(np.float32)
        m = (a[:, :, 3] / 255.0) * 0.32
        for c in range(3):
            a[:, :, c] = a[:, :, c] * (1 - m) + PURPLE[c] * m
        fr = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    return fr


def main():
    frames = []
    for pre, names in ANIMS:
        for i, pose in enumerate(names):
            frames.append((pre + str(i).zfill(4), pose))
    rows = math.ceil(len(frames) / COLS)
    sheet = Image.new('RGBA', (FW * COLS, FH * rows), (0, 0, 0, 0))
    recs = []
    for i, (name, pose) in enumerate(frames):
        x, y = (i % COLS) * FW, (i // COLS) * FH
        sheet.alpha_composite(render(pose), (x, y))
        recs.append((name, x, y))
    out_png = ART / 'glubbb_sheet_v5.png'
    # 256-color PNG: flat fills + antialiased lines, keeps the sheet small and sharp
    sheet.quantize(colors=256, method=Image.FASTOCTREE).save(out_png, optimize=True, compress_level=9)
    xml = ['<?xml version="1.0" encoding="utf-8"?>',
           f'<TextureAtlas imagePath="glubbb_sheet_v5.png" anchorX="{AX}" anchorY="{AY}" shadowW="150" shadowH="18" unitScale="1">',
           '<!-- Glubbb v5: Alejandro\'s colored sketch (tools/glubbb_v5), transforms only, no AI. Anchor = feet. -->']
    for name, x, y in recs:
        xml.append(f'  <SubTexture name="{name}" x="{x}" y="{y}" width="{FW}" height="{FH}" frameX="0" frameY="0" frameWidth="{FW}" frameHeight="{FH}"/>')
    xml.append('</TextureAtlas>')
    (ART / 'glubbb_sheet_v5.xml').write_text('\n'.join(xml) + '\n')
    print('sheet', out_png, sheet.size, 'bytes', out_png.stat().st_size)

    # Health icons: head + cap crop of the idle colored sketch, 150x150.
    # In source (unscaled) pixels, cap/tufts/eyes sit roughly (200, 0)-(780, 780).
    box = (int(200 * SCALE), int(0 * SCALE), int(800 * SCALE), int(800 * SCALE))
    head = src.crop(box)
    def icon(droop=False):
        im = head
        if droop:
            w, h = im.size
            im = im.resize((w, int(h * 0.88)), Image.Resampling.LANCZOS)
            # tint
            a = np.array(im).astype(np.float32)
            m = (a[:, :, 3] / 255.0) * 0.40
            for c in range(3):
                a[:, :, c] = a[:, :, c] * (1 - m) + PURPLE[c] * m
            im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
        # fit into 150x150, slightly top-weighted
        canvas = Image.new('RGBA', (150, 150), (0, 0, 0, 0))
        im.thumbnail((150, 150), Image.Resampling.LANCZOS)
        canvas.alpha_composite(im, ((150 - im.width) // 2, (150 - im.height) // 2))
        return canvas
    ic, lose = icon(False), icon(True)
    ic.save(ART / 'icon_glubbb_v5.png')
    lose.save(ART / 'icon_glubbb_lose_v5.png')
    print('icons written', ic.size)

    contact = Path('/workspace/worlds-funkin-shots/70-glubbb-v5-contact-sheet.png')
    cw, ch = 260, 320
    cs = Image.new('RGB', (cw * COLS, ch * rows), (75, 90, 130))
    d = ImageDraw.Draw(cs)
    try:
        font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 14)
    except Exception:
        font = ImageFont.load_default()
    for i, (name, x, y) in enumerate(recs):
        gx, gy = (i % COLS) * cw, (i // COLS) * ch
        d.rectangle((gx, gy, gx + cw, gy + ch), fill=(85, 100, 145) if i % 2 else (75, 90, 130))
        cell = sheet.crop((x, y, x + FW, y + FH)).resize((cw, int(cw * FH / FW)), Image.Resampling.LANCZOS)
        cs.paste(cell, (gx, gy), cell)
        d.text((gx + 6, gy + ch - 18), name, fill='white', font=font)
    cs.save(contact)
    print('contact', contact)


if __name__ == '__main__':
    main()
