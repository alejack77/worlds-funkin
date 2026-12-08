#!/usr/bin/env python3
"""v3 (build 21): same panels on the realistic-tree forest (forest-*-v2.png), panel 1 bush colored flat green with a shade side,
speech bubbles (text boxes) filled soft cream with his outline and words kept. Was: Build 15 story panels 1-3 from Alejandro's drawings (raw crops in tools/story_v2/raw/).
Code-only flat color: paper white -> transparent, his lines kept exactly, forest stage behind, soft vignette.
Writes art/story_panel{1..6}_v2.png. Pass panel numbers after the out dir to build only some, e.g. `make_panels.py art 4 5 6` (never overwrites: refuses if the file exists)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
ROOT = Path(__file__).resolve().parents[2]; RAW = ROOT / 'tools/story_v2/raw'  # his crops (gitignored)
STAGES = ROOT / 'vslice-mod/glubbb-week/images/stages/worlds'
OUTDIR = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'art'
ONLY = set(int(x) for x in sys.argv[2:]) or {1, 2, 3, 4, 5, 6}
TEST = ROOT.parent / 'worlds-funkin-test/tmp'
LEAF, MOUTH = (0x3C, 0xA8, 0x36), (0x3A, 0x0E, 0x16)   # Leafy colors from tools/leafy_v2/color_leafy_v2.py
RED = (230, 52, 52)
GREEN, CAP, CUP = (91, 211, 74), (255, 192, 46), (196, 208, 228)
W = 1280
BUBBLE = (255, 242, 204)                              # soft cream text boxes
BUSH, BUSH_SH = (72, 164, 76), (38, 104, 56)          # forest green + its shade side

def cel(o, lab, i, col, sh, light=(0.6, -0.8)):
    """flat fill with a cel shade crescent on the side away from the light (light from the moon, upper right)"""
    m = lab == i; ys, xs = np.nonzero(m); cx, cy = xs.mean(), ys.mean(); rx, ry = np.ptp(xs) / 2, np.ptp(ys) / 2
    ox, oy = cx + light[0] * rx * 0.35, cy + light[1] * ry * 0.35
    lit = ((xs - ox) / rx) ** 2 + ((ys - oy) / ry) ** 2 < 0.85
    o[ys, xs] = sh; o[ys[lit], xs[lit]] = col

def labels(a, extra_lines=(), cl=3):
    lum = a.max(2)
    ink = lum < 200
    m = Image.fromarray(ink.astype(np.uint8) * 255); d = ImageDraw.Draw(m)
    for ln in extra_lines: d.line(ln, fill=255, width=10)   # hidden: only blocks the fill, never drawn
    ink = np.array(m) > 0
    st = np.add.outer(np.arange(-cl, cl + 1) ** 2, np.arange(-cl, cl + 1) ** 2) <= cl * cl
    bl = ndimage.binary_closing(ink, st)
    lab, n = ndimage.label(~bl)
    border = set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1]); border.discard(0)
    return lab, border, lum

def paper_alpha(lab, border, lum, extra_regions=()):
    bg = np.isin(lab, list(border) + list(extra_regions))
    bg = ndimage.binary_dilation(bg, iterations=3) & (lum >= 200)   # eat closing specks / light halos next to paper
    return np.where(bg, 0, 255).astype(np.uint8)

def fill(o, lab, ids, col):
    for i in ids:
        if i: o[lab == i] = col   # never 0 (= the ink itself)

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
if 1 in ONLY:
  a = np.array(Image.open(RAW / 's1.png').convert('RGB'))
  lab, border, lum = labels(a)
  o = a.copy(); cel(o, lab, int(lab[720, 250]), BUSH, BUSH_SH)   # the bush he left white
  a = o
  compose(np.dstack([a, paper_alpha(lab, border, lum)]), 'forest-dusk-v2.png', 'story_panel1_v3.png')

# ---- panel 2: Glubbb green (6 body, 8 nose, 32 foot), cap yellow (3, 5), HUFF bubble (2) white; BF untouched
if 2 in ONLY:
  a = np.array(Image.open(RAW / 's2.png').convert('RGB'))
  lab, border, lum = labels(a)
  o = a.copy()
  fill(o, lab, [6, 8, 32], GREEN); fill(o, lab, [3, 5], CAP); fill(o, lab, [2], BUBBLE)
  extra = [i for i in white_enclosed(lab, border, a, (0, 0, 1050, 1176)) if i not in (2, 3, 5, 6, 8, 32)]
  extra += white_enclosed(lab, border, a, (1050, 1000, 1844, 1176))
  compose(np.dstack([o, paper_alpha(lab, border, lum, extra)]), 'forest-dusk-v2.png', 'story_panel2_v3.png')

# ---- panel 3: Glubbb green (7 body, 6 nose, 11), cap yellow (3), cup (10) grey-blue, milk chocolate, BF cheek blush off
if 3 in ONLY:
  a = np.array(Image.open(RAW / 's3.png').convert('RGB'))[:, :1820].copy()
  lab, border, lum = labels(a)
  o = a.copy()
  fill(o, lab, [7, 6, 11], GREEN); fill(o, lab, [3], CAP); fill(o, lab, [10], CUP); fill(o, lab, [int(lab[139, 568])], BUBBLE)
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
  compose(np.dstack([o, paper_alpha(lab, border, lum, extra)]), 'forest-eerie-v2.png', 'story_panel3_v3.png')


def pad_to(a, aspect=1.6):
    """small crops: pad with paper on top so the forest fills the frame (paper -> transparent later)"""
    h, w = a.shape[:2]; H = max(h, round(w / aspect))
    out = np.full((H, w, 3), 255, np.uint8); out[H - h:] = a; return out

def remove_handles(a, pts, r=16):
    """iPad selection handles (light grey rings): whiten them; where one sat on a line, refill the line by copying
    that line's own pixels from just outside the handle, shifted to follow the line."""
    a = a.copy(); ai = a.astype(int); H, W = a.shape[:2]
    lum = ai.max(2); sat = ai.max(2) - ai.min(2)
    for cx, cy in pts:
        yy, xx = np.mgrid[0:H, 0:W]; disk = (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r
        hm = disk & (lum > 150) & (sat < 30)
        a[hm] = 255
        def centre(x):
            col = lum[cy - 45:cy + 46, x]; d = np.where(col < 100)[0]
            return None if len(d) == 0 else cy - 45 + (d.min() + d.max()) / 2
        xl, xr = cx - r - 3, cx + r + 3; yl, yr = centre(xl), centre(xr)
        if yl is None or yr is None: continue
        for x in range(cx - r, cx + r + 1):
            t = (x - xl) / (xr - xl); yc = yl + (yr - yl) * t
            src = xl if t < 0.5 else xr; ys = yl if t < 0.5 else yr
            for y in range(cy - r, cy + r + 1):
                if not hm[y, x]: continue
                sy = int(round(y - yc + ys))
                if 0 <= sy < H and lum[sy, src] < 200: a[y, x] = a[sy, src]
    return a

# ---- panel 4 (Leafy arrives): handles off; Glubbb green (13 body, 14 nose, 11/12 bits), cap (10) yellow;
#      Leafy leaf green (2, 3, 4, 5, 6, 8, 9), open mouth (7) dark; BF untouched
if 4 in ONLY:
    a = np.array(Image.open(RAW / 's4.png').convert('RGB'))
    a = remove_handles(a, [(1095, 360), (1282, 360), (1465, 360), (1095, 600), (1465, 600), (1095, 826), (1282, 826), (1465, 826)])
    lab, border, lum = labels(a)
    # region ids were read on the raw crop (with handles); map them by a deep interior point so renumbering can't bite
    lab0, _, _ = labels(np.array(Image.open(RAW / 's4.png').convert('RGB')))
    def ids(old):
        out = []
        for i in old:
            dt = ndimage.distance_transform_edt(lab0 == i); y, x = np.unravel_index(dt.argmax(), dt.shape); out.append(int(lab[y, x]))
        return out
    o = a.copy()
    fill(o, lab, ids([13, 14, 11, 12]), GREEN); fill(o, lab, ids([10]), CAP)
    fill(o, lab, ids([2, 3, 4, 5, 6, 8, 9]), LEAF); fill(o, lab, ids([7]), MOUTH)
    extra = ids([27]) + white_enclosed(lab, border, a, (1050, 800, 1900, 910))
    al = paper_alpha(lab, border, lum, extra)
    H = max(o.shape[0], round(o.shape[1] / 1.6)); oo = np.full((H, o.shape[1], 3), 255, np.uint8); oo[H - o.shape[0]:] = o
    aa = np.zeros((H, o.shape[1]), np.uint8); aa[H - o.shape[0]:] = al
    compose(np.dstack([oo, aa]), 'forest-eerie-v2.png', 'story_panel4_v3.png')

# ---- panel 5 (Leafy peeking over the hill): Leafy's two arches (closing radius 2 joins the loose lines, mask only)
if 5 in ONLY:
    a = pad_to(np.array(Image.open(TEST / 's5-crop.png').convert('RGB')))
    lab, border, lum = labels(a, cl=2)
    o = a.copy()
    ids = [i for i in range(1, lab.max() + 1) if i not in border and (lab == i).sum() > 1000]
    print('panel5 leafy regions', ids)
    fill(o, lab, ids, LEAF)
    small = [i for i in range(1, lab.max() + 1) if i not in border and i not in ids]
    compose(np.dstack([o, paper_alpha(lab, border, lum, small)]), 'forest-eerie-v2.png', 'story_panel5_v3.png')

# ---- panel 6 (ending: Glubbb in his cap waves with BF): body = region 2 (+10 under the brim) green, cap (5) red;
#      region 9 is the empty paper between Glubbb and BF; BF untouched
if 6 in ONLY:
    raw = np.array(Image.open(TEST / 's6-crop.png').convert('RGB'))
    lab0, _, _ = labels(raw, cl=1)
    a = pad_to(raw); off = a.shape[0] - raw.shape[0]
    lab, border, lum = labels(a, cl=1)
    pick = lambda x, y: int(lab[y + off, x])
    body, under, cap, gap, nose = pick(220, 170), pick(126, 130), pick(85, 95), pick(327, 218), pick(294, 119)
    print('panel6 regions body/under/cap/gap/nose', body, under, cap, gap, nose)
    o = a.copy(); fill(o, lab, [body, under, nose], GREEN); fill(o, lab, [cap], RED)
    compose(np.dstack([o, paper_alpha(lab, border, lum, [gap])]), 'forest-dusk-v2.png', 'story_panel6_v3.png')
