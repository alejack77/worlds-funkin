#!/usr/bin/env python3
"""Glubbb sheet v11: same inputs as v10b (his own pose drawings, coloured by code), two fixes:
1. MOTION: v10b sing anims were 2 almost-identical frames with every pose pinned on the same feet spot, so in the mod
   (no extra code motion) the anims just swapped in place. v11 bakes FNF-style moves into the frames: LEFT/RIGHT push
   sideways, UP rises, DOWN squats, then each settles and holds; idle dips on the beat; misses shake.
2. SHADE: one shadow width for every pose (v10b used 8.5% of each pose's own width, so thin/small poses got almost
   none), and the cap now gets its own warm shadow tone too. Same lines, same shapes, transforms + flat tones only.
Writes NEW files only: art/glubbb_sheet_v11.png/.xml."""
from pathlib import Path
import math, sys
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'glubbb_v10'))
import make_sheets as v10   # fix_gaps, feet_anchor, ANCH, CHAR_H, POSE_S, FW, FH, AX, AY

ART = v10.ART; FW, FH, AX, AY, COLS = v10.FW, v10.FH, v10.AX, v10.AY, 6
K_SHADOW = 34   # px at sheet scale, same for every pose (~8.5% of the idle drawing's width)

def shifted(m, dx, dy):
    o = np.zeros_like(m); H, W = m.shape
    o[max(0, dy):H + min(0, dy), max(0, dx):W + min(0, dx)] = m[max(0, -dy):H + min(0, -dy), max(0, -dx):W + min(0, -dx)]
    return o

def cel11(im):
    a = np.array(im.convert('RGBA')).astype(np.float32)
    al = a[:, :, 3] / 255; rgb = a[:, :, :3]; mx = rgb.max(axis=2)
    sil = al > 0.5; fill = sil & (mx > 110)
    cap = fill & (rgb[:, :, 0] > 180) & (rgb[:, :, 1] > 110) & (rgb[:, :, 2] < 130) & (rgb[:, :, 0] > rgb[:, :, 2] + 80)
    body = fill & ~cap
    def band(region, k):
        sh = region & ~shifted(region | (sil & ~fill), -k, 0)        # far (right) side of each filled shape
        sh = ndimage.gaussian_filter(sh.astype(np.float32), 2.2) > 0.5
        return sh & region
    sh_body = band(body, K_SHADOW)
    sh_cap = band(cap, max(8, K_SHADOW // 2))
    rim = body & ~shifted(sil, 4, 0)
    rim = (ndimage.gaussian_filter(rim.astype(np.float32), 1.0) > 0.5) & body & ~sh_body
    out = rgb.copy()
    out[sh_body] = rgb[sh_body] * np.array([0.72, 0.79, 0.92], np.float32)   # cool cel shadow like FNF
    out[sh_cap] = rgb[sh_cap] * np.array([0.90, 0.74, 0.62], np.float32)     # warm shadow on the yellow cap
    out[rim] = rgb[rim] + (255 - rgb[rim]) * 0.24
    ink = mx < 90
    al2 = al.copy(); al2[ink] = np.clip((al[ink] - 0.08) / 0.84, 0, 1)
    return Image.fromarray(np.dstack([out, al2 * 255]).clip(0, 255).astype(np.uint8))

def load_sources():
    S = {}
    idle = Image.open(ART / 'glubbb_colored_v6.png').convert('RGBA')
    s = v10.CHAR_H / v10.ANCH['ay']
    idle = v10.fix_gaps(idle.resize((round(idle.width * s), round(idle.height * s)), Image.Resampling.LANCZOS))
    S['idle'] = (cel11(idle), v10.ANCH['ax'] * s, v10.ANCH['ay'] * s)
    for p in ['right', 'left', 'up', 'down', 'miss']:
        im = Image.open(ART / f'glubbb_pose_{p}_colored_v9.png').convert('RGBA')
        k = v10.POSE_S * (1.8 if p == 'down' else 1)
        im = v10.fix_gaps(im.resize((round(im.width * k), round(im.height * k)), Image.Resampling.LANCZOS), 9 if p == 'up' else 7)
        im = cel11(im); ax, ay = v10.feet_anchor(im); S[p] = (im, ax, ay)
    return S

# sing: hit hard toward the arrow's direction, settle, then hold a little off-centre (FNF style)
def sing(src, dx, dy, sx, sy):
    return [(src, dict(dx=dx, dy=dy, sx=sx, sy=sy)), (src, dict(dx=dx * 0.6, dy=dy * 0.6, sx=1 + (sx - 1) * 0.4, sy=1 + (sy - 1) * 0.4)),
            (src, dict(dx=dx * 0.38, dy=dy * 0.38)), (src, dict(dx=dx * 0.3, dy=dy * 0.3))]
ANIMS = [
    ('Glubbb idle', [('idle', dict(sx=1.07, sy=0.93)), ('idle', dict(sx=1.03, sy=0.97)), ('idle', dict(sx=0.98, sy=1.03, dy=-4)), ('idle', {})]),
    ('Glubbb LEFT', sing('left', -46, 0, 1.08, 0.94)),
    ('Glubbb DOWN', sing('down', 0, 18, 1.14, 0.86)),
    ('Glubbb UP', sing('up', 0, -42, 0.93, 1.09)),
    ('Glubbb RIGHT', sing('right', 46, 0, 1.08, 0.94)),
    ('Glubbb LEFT MISS', [('miss', dict(dx=-14)), ('miss', dict(dx=8))]),
    ('Glubbb DOWN MISS', [('miss', dict(dy=6, dx=-10)), ('miss', dict(dx=8))]),
    ('Glubbb UP MISS', [('miss', dict(dy=-8, dx=10)), ('miss', dict(dx=-8))]),
    ('Glubbb RIGHT MISS', [('miss', dict(dx=14)), ('miss', dict(dx=-8))]),
    ('Glubbb HEY', [('idle', dict(sx=0.94, sy=1.10, dy=-22)), ('idle', dict(sx=0.97, sy=1.05, dy=-10))]),
]

def render(S, src, p):
    im, ax, ay = S[src]; sx, sy, dx, dy = p.get('sx', 1), p.get('sy', 1), p.get('dx', 0), p.get('dy', 0)
    M = np.array([[sx, 0, AX + dx - ax * sx], [0, sy, AY + dy - ay * sy], [0, 0, 1]]); inv = np.linalg.inv(M)
    return im.transform((FW, FH), Image.Transform.AFFINE, tuple(inv[:2].ravel()), resample=Image.Resampling.BICUBIC)

if __name__ == '__main__':
    ver = 'v11'; png = ART / f'glubbb_sheet_{ver}.png'
    if png.exists(): sys.exit(f'refusing to overwrite {png}')
    S = load_sources()
    frames = [(pre + str(i).zfill(4), src, p) for pre, lst in ANIMS for i, (src, p) in enumerate(lst)]
    rows = math.ceil(len(frames) / COLS)
    sheet = Image.new('RGBA', (FW * COLS, FH * rows), (0, 0, 0, 0)); recs = []
    for i, (name, src, p) in enumerate(frames):
        x, y = (i % COLS) * FW, (i // COLS) * FH
        sheet.alpha_composite(render(S, src, p), (x, y)); recs.append((name, x, y))
    sheet.save(png, optimize=True)
    xml = ['<?xml version="1.0" encoding="utf-8"?>',
           f'<TextureAtlas imagePath="glubbb_sheet_{ver}.png" anchorX="{AX}" anchorY="{AY}" shadowW="150" shadowH="18" unitScale="1">',
           f"<!-- Glubbb {ver}: Alejandro's own pose drawings, coloured by code + even cel shade, FNF-style moves baked in. No AI. Anchor = feet. -->"]
    xml += [f'  <SubTexture name="{n}" x="{x}" y="{y}" width="{FW}" height="{FH}" frameX="0" frameY="0" frameWidth="{FW}" frameHeight="{FH}"/>' for n, x, y in recs]
    xml.append('</TextureAtlas>')
    (ART / f'glubbb_sheet_{ver}.xml').write_text('\n'.join(xml) + '\n')
    print(ver, sheet.size, len(recs), 'frames', png.stat().st_size // 1024, 'KB')
