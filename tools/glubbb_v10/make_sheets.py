#!/usr/bin/env python3
"""Glubbb sheet v9 (his own pose drawings) and v10 (same + code-only cel shade).
Inputs (never changed): art/glubbb_colored_v6.png (idle, his cap sketch colored), art/glubbb_pose_<p>_colored_v9.png.
Per pose, only code polish: tiny see-through gaps between his lines and the fill are filled with the neighbouring
fill colour (an invisible bridge, no new lines). v10 adds one darker shadow tone on the lower-right side and a thin
lighter rim on the upper-left, plus slightly crisper ink edges. Same lines, same shapes.
Writes NEW files: art/glubbb_sheet_v9.png/.xml, art/glubbb_sheet_v10.png/.xml, art/glubbb_pose_*_fixed_v9.png.
"""
from pathlib import Path
import json, math, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]; ART = ROOT / 'art'
ANCH = json.load(open(ROOT / 'tools/glubbb_v6/anchor.json'))
CHAR_H = 560                     # idle: cap top to feet, same as sheet v6
POSE_S = 0.60                    # one common scale for all of his pose drawings (same iPad canvas), so small stays small, tall stays tall
FW, FH, COLS, AX, AY = 900, 760, 6, 450, 720

def disk(r):
    y, x = np.ogrid[-r:r + 1, -r:r + 1]; return x * x + y * y <= r * r

def fix_gaps(im, r=7, max_area=350):
    """Fill see-through pinholes/gaps that sit inside his drawing with the nearest fill colour (not ink)."""
    a = np.array(im.convert('RGBA')).astype(np.float32)
    al = a[:, :, 3] / 255; rgb = a[:, :, :3]; mx = rgb.max(axis=2)
    opaque = al > 0.5
    closed = ndimage.binary_closing(np.pad(opaque, r + 2), disk(r))[r + 2:-r - 2, r + 2:-r - 2]
    filled = ndimage.binary_fill_holes(closed)
    hole = filled & (al < 0.98)
    lab, n = ndimage.label(hole)                       # only small pinholes/gaps, never a whole open area
    if n:
        sizes = ndimage.sum(hole, lab, range(1, n + 1)); small = np.zeros(n + 1, bool); small[1:] = sizes <= max_area
        hole = small[lab]
    fill = opaque & (al > 0.98) & (mx > 110)          # coloured fill pixels (not ink / mic)
    if not fill.any() or not hole.any(): return im
    _, (iy, ix) = ndimage.distance_transform_edt(~fill, return_indices=True)
    src = rgb[iy, ix]
    k = hole.astype(np.float32)
    # keep his ink on top: blend fill colour under the existing (partly transparent) ink
    out = rgb * al[..., None] + src * (1 - al[..., None])
    rgb2 = np.where(hole[..., None], out, rgb); al2 = np.where(hole, 1.0, al)
    res = np.dstack([rgb2, al2 * 255]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(res)

def cel(im, k_frac=0.085, rim=4):
    """v10b: one shadow tone (right side) + subtle rim light (left side) on the coloured fills only; crisper ink.
    Build 14: the shadow offset is straight horizontal, so the shadow never cuts a diagonal across the cap or nose,
    and the cap is left flat (no shadow, no rim)."""
    a = np.array(im.convert('RGBA')).astype(np.float32)
    al = a[:, :, 3] / 255; rgb = a[:, :, :3]; mx = rgb.max(axis=2)
    sil = al > 0.5
    fill = sil & (mx > 110)
    ys, xs = np.where(sil); w = xs.max() - xs.min() + 1
    k = max(6, int(w * k_frac))
    def shifted(m, dx, dy):
        o = np.zeros_like(m); H, W = m.shape
        o[max(0, dy):H + min(0, dy), max(0, dx):W + min(0, dx)] = m[max(0, -dy):H + min(0, -dy), max(0, -dx):W + min(0, -dx)]
        return o
    lit = shifted(sil, -k, 0)                        # silhouette moved toward the light (left)
    shadow = fill & ~lit
    cap = (rgb[:, :, 0] > 180) & (rgb[:, :, 1] > 110) & (rgb[:, :, 2] < 130) & (rgb[:, :, 0] > rgb[:, :, 2] + 80)  # yellow cap
    shadow &= ~cap
    # smooth the terminator into a clean cel edge
    sm = ndimage.gaussian_filter(shadow.astype(np.float32), 2.2) > 0.5
    shadow = sm & fill
    rimm = fill & ~shifted(sil, rim, 0)
    rimm &= ~cap
    rimm = (ndimage.gaussian_filter(rimm.astype(np.float32), 1.0) > 0.5) & fill & ~shadow
    out = rgb.copy()
    SH = np.array([0.74, 0.80, 0.92], np.float32)   # multiply: a cool darker tone like FNF cel shading
    out[shadow] = rgb[shadow] * SH
    out[rimm] = rgb[rimm] + (255 - rgb[rimm]) * 0.22
    # crisper ink: dark pixels get a slightly stronger, cleaner edge (same strokes)
    ink = (mx < 90)
    al2 = al.copy(); al2[ink] = np.clip((al[ink] - 0.08) / 0.84, 0, 1)
    res = np.dstack([out, al2 * 255]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(res)

def feet_anchor(im):
    al = np.array(im)[:, :, 3] > 40; ys, xs = np.where(al)
    y1 = ys.max(); band = al[max(0, y1 - int(0.12 * im.height)):y1 + 1]
    cols = np.where(band.any(axis=0))[0]
    return (cols.min() + cols.max()) / 2, y1

def load_sources(shade):
    S = {}
    idle = Image.open(ART / 'glubbb_colored_v6.png').convert('RGBA')
    s = CHAR_H / ANCH['ay']
    idle = idle.resize((round(idle.width * s), round(idle.height * s)), Image.Resampling.LANCZOS)
    idle = fix_gaps(idle)
    S['idle'] = (cel(idle) if shade else idle, ANCH['ax'] * s, ANCH['ay'] * s)
    for p in ['right', 'left', 'up', 'down', 'miss']:
        im = Image.open(ART / f'glubbb_pose_{p}_colored_v9.png').convert('RGBA')
        k = POSE_S * (1.8 if p == 'down' else 1)      # his DOWN is drawn tiny: kept small (shrunken) but readable
        im = im.resize((round(im.width * k), round(im.height * k)), Image.Resampling.LANCZOS)
        im = fix_gaps(im, 9 if p == 'up' else 7)
        if not shade: im.save(ART / f'glubbb_pose_{p}_fixed_v9.png')
        if shade: im = cel(im)
        ax, ay = feet_anchor(im)
        S[p] = (im, ax, ay)
    return S

ANIMS = [('Glubbb idle', ['idle0', 'idle1', 'idle2', 'idle3']), ('Glubbb LEFT', ['left0', 'left1']), ('Glubbb DOWN', ['down0', 'down1']),
         ('Glubbb UP', ['up0', 'up1']), ('Glubbb RIGHT', ['right0', 'right1']), ('Glubbb LEFT MISS', ['miss0']), ('Glubbb DOWN MISS', ['miss0']),
         ('Glubbb UP MISS', ['miss0']), ('Glubbb RIGHT MISS', ['miss0']), ('Glubbb HEY', ['hey0', 'hey1'])]
POSE = {  # (source, transform) — transforms only: the first frame of a sing pose pops, the second settles
    'idle0': ('idle', dict(sx=1.06, sy=0.95)), 'idle1': ('idle', dict(sx=1.02, sy=0.99)), 'idle2': ('idle', dict(sx=0.97, sy=1.05)), 'idle3': ('idle', {}),
    'left0': ('left', dict(sx=1.05, sy=0.96)), 'left1': ('left', {}),
    'right0': ('right', dict(sx=1.05, sy=0.96)), 'right1': ('right', {}),
    'up0': ('up', dict(sx=0.95, sy=1.06)), 'up1': ('up', {}),
    'down0': ('down', dict(sx=1.08, sy=0.92)), 'down1': ('down', {}),
    'miss0': ('miss', {}),
    'hey0': ('idle', dict(sx=0.94, sy=1.10, dy=-16)), 'hey1': ('idle', dict(sx=0.97, sy=1.06, dy=-8)),
}

def render(S, key):
    src, p = POSE[key]; im, ax, ay = S[src]
    sx, sy, dy = p.get('sx', 1), p.get('sy', 1), p.get('dy', 0)
    M = np.array([[sx, 0, AX - ax * sx], [0, sy, AY + dy - ay * sy], [0, 0, 1]]); inv = np.linalg.inv(M)
    return im.transform((FW, FH), Image.AFFINE, tuple(inv[:2].ravel()), resample=Image.Resampling.BICUBIC)

def build(ver, shade):
    S = load_sources(shade)
    frames = [(pre + str(i).zfill(4), k) for pre, ks in ANIMS for i, k in enumerate(ks)]
    rows = math.ceil(len(frames) / COLS)
    sheet = Image.new('RGBA', (FW * COLS, FH * rows), (0, 0, 0, 0)); recs = []
    for i, (name, k) in enumerate(frames):
        x, y = (i % COLS) * FW, (i // COLS) * FH
        sheet.alpha_composite(render(S, k), (x, y)); recs.append((name, x, y))
    png = ART / f'glubbb_sheet_{ver}.png'
    if png.exists(): sys.exit(f'refusing to overwrite {png}')
    sheet.save(png, optimize=True)
    xml = ['<?xml version="1.0" encoding="utf-8"?>',
           f'<TextureAtlas imagePath="glubbb_sheet_{ver}.png" anchorX="{AX}" anchorY="{AY}" shadowW="150" shadowH="18" unitScale="1">',
           f'<!-- Glubbb {ver}: Alejandro\'s own pose drawings, coloured by code{" + code cel shade" if shade else ""}. No AI. Anchor = feet. -->']
    for name, x, y in recs:
        xml.append(f'  <SubTexture name="{name}" x="{x}" y="{y}" width="{FW}" height="{FH}" frameX="0" frameY="0" frameWidth="{FW}" frameHeight="{FH}"/>')
    xml.append('</TextureAtlas>')
    (ART / f'glubbb_sheet_{ver}.xml').write_text('\n'.join(xml) + '\n')
    print(ver, sheet.size, png.stat().st_size // 1024, 'KB')
    return S

if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else 'v10b', True)
