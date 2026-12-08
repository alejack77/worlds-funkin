#!/usr/bin/env python3
"""Build 15 story panels 1-3 from Alejandro's drawings (raw crops in tools/story_v2/raw/).
Code-only flat color: paper white -> transparent, his lines kept exactly, forest stage behind, soft vignette.
Writes art/story_panel{1,2,3}_v2.png (never overwrites: refuses if the file exists)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
ROOT = Path(__file__).resolve().parents[2]; RAW = ROOT / 'tools/story_v2/raw'
STAGES = ROOT / 'vslice-mod/glubbb-week/images/stages/worlds'
OUTDIR = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'art'
GREEN, CAP, CUP = (91, 211, 74), (255, 192, 46), (196, 208, 228)
W = 1280

def labels(a, extra_lines=()):
    lum = a.max(2)
    ink = lum < 200
    m = Image.fromarray(ink.astype(np.uint8) * 255); d = ImageDraw.Draw(m)
    for ln in extra_lines: d.line(ln, fill=255, width=10)   # hidden: only blocks the fill, never drawn
    ink = np.array(m) > 0
    st = np.add.outer(np.arange(-3, 4) ** 2, np.arange(-3, 4) ** 2) <= 9
    bl = ndimage.binary_closing(ink, st)
    lab, n = ndimage.label(~bl)
    border = set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1]); border.discard(0)
    return lab, border, lum

def paper_alpha(lab, border, lum, extra_regions=()):
    bg = np.isin(lab, list(border) + list(extra_regions))
    bg = ndimage.binary_dilation(bg, iterations=3) & (lum >= 200)   # eat closing specks / light halos next to paper
    return np.where(bg, 0, 255).astype(np.uint8)

def fill(o, lab, ids, col):
    for i in ids: o[lab == i] = col

def white_enclosed(lab, border, a, bbox):
    """enclosed near-white regions centred inside bbox (x0,y0,x1,y1): paper caught between lines"""
    out = []; x0, y0, x1, y1 = bbox
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        if sl is None or i in border: continue
        cy, cx = (sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2
        if not (x0 <= cx <= x1 and y0 <= cy <= y1): continue
        m = lab[sl] == i
        if a[sl][m].min(1).mean() > 238: out.append(i)
    return out

def compose(rgba, stage, name):
    out = OUTDIR / name
    if out.exists(): raise SystemExit(f'{out} exists, not overwriting')
    im = Image.fromarray(rgba, 'RGBA'); h = round(im.height * W / im.width)
    im = im.resize((W, h), Image.LANCZOS)
    bg = Image.open(STAGES / stage).convert('RGB')
    k = max(W / bg.width, h / bg.height); bg = bg.resize((round(bg.width * k), round(bg.height * k)), Image.LANCZOS)
    l, t = (bg.width - W) // 2, (bg.height - h)  # keep the grass at the bottom
    bg = bg.crop((l, t, l + W, t + h))
    yy, xx = np.mgrid[0:h, 0:W]; r = np.hypot((xx - W / 2) / (W / 2), (yy - h / 2) / (h / 2))
    v = 1 - 0.45 * np.clip((r - 0.65) / 0.75, 0, 1) ** 1.6
    bg = Image.fromarray((np.array(bg) * v[..., None]).astype(np.uint8)).convert('RGBA')
    bg.alpha_composite(im)
    bg.convert('RGB').save(out, optimize=True); print('wrote', out, bg.size, out.stat().st_size // 1024, 'KB')

# ---- panel 1: his colors kept, paper transparent only
a = np.array(Image.open(RAW / 's1.png').convert('RGB'))
lab, border, lum = labels(a)
compose(np.dstack([a, paper_alpha(lab, border, lum)]), 'forest-dusk.png', 'story_panel1_v2.png')

# ---- panel 2: Glubbb green (6 body, 8 nose, 32 foot), cap yellow (3, 5), HUFF bubble (2) white; BF untouched
a = np.array(Image.open(RAW / 's2.png').convert('RGB'))
lab, border, lum = labels(a)
o = a.copy()
fill(o, lab, [6, 8, 32], GREEN); fill(o, lab, [3, 5], CAP)
extra = [i for i in white_enclosed(lab, border, a, (0, 0, 1050, 1176)) if i not in (2, 3, 5, 6, 8, 32)]
extra += white_enclosed(lab, border, a, (1050, 1000, 1844, 1176))
compose(np.dstack([o, paper_alpha(lab, border, lum, extra)]), 'forest-dusk.png', 'story_panel2_v2.png')

# ---- panel 3: Glubbb green (7 body, 6 nose, 11), cap yellow (3), cup (10) grey-blue, milk chocolate, BF cheek blush off
a = np.array(Image.open(RAW / 's3.png').convert('RGB'))[:, :1820].copy()
lab, border, lum = labels(a)
o = a.copy()
fill(o, lab, [7, 6, 11], GREEN); fill(o, lab, [3], CAP); fill(o, lab, [10], CUP)
ai = a.astype(int); r, g, b = ai[..., 0], ai[..., 1], ai[..., 2]
tan = (r > g + 15) & (g > b + 12) & (r > 120) & (r < 235) & (b < 190)
box = np.zeros_like(tan); box[650:905, 1003:1223] = True
tl, _ = ndimage.label(tan & box); sz = np.bincount(tl.ravel()); sz[0] = 0
milk = ndimage.binary_closing(tl == sz.argmax(), iterations=2) & box & (lum > 110)
L = ai.mean(2)[milk]; k = (L / L.mean())[:, None]
o[milk] = np.clip(np.array([118, 66, 34]) * k, 0, 255).astype(np.uint8)
blush = (r > 170) & (r - g > 40) & (r - b > 35) & (g > 90) & (b > 90)
bb = np.zeros_like(blush); bb[598:680, 1280:1346] = True
o[blush & bb] = (222, 170, 162)
extra = white_enclosed(lab, border, a, (0, 960, 1820, 1150))
compose(np.dstack([o, paper_alpha(lab, border, lum, extra)]), 'forest-eerie.png', 'story_panel3_v2.png')
