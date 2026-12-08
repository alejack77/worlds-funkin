#!/usr/bin/env python3
"""v8 health icon: Alejandro's own Glubbb icon drawing (art/ref/glubbb_icon_drawing_2026-12-07.png, an iPad screenshot).
Code-only cleanup: crop his drawing, turn the white paper into transparency (soft edge from luminance), drop the tiny
blue selection-handle speck at the top, trim, fit into 150x150. No redraw, no recolour.
Losing icon: same purple tint + droop as v7.
Writes art/icon_glubbb_v8.png and art/icon_glubbb_lose_v8.png."""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'art'
SRC = ART / 'ref/glubbb_icon_drawing_2026-12-07.png'
PURPLE = np.array([128, 40, 210], np.float32)
CROP = (500, 180, 760, 450)  # normal icon drawing on the 1024-wide screenshot
LOSE_SRC = ART / 'ref/glubbb_icon_losing_drawing_2026-12-07.png'
LOSE_CROP = (370, 200, 680, 560)  # Alejandro's own losing icon (X eyes, open mouth, spiky cap)

def extract():
    im = Image.open(SRC).convert('RGB')
    k = im.width / 1024
    crop = im.crop(tuple(int(v * k) for v in CROP))
    a = np.array(crop).astype(np.float32)
    lum = a.mean(axis=2)
    # alpha: 0 on white paper (>=246), 1 on ink (<=200), linear in between -> clean antialiased edges
    alpha = np.clip((246 - lum) / (246 - 200), 0, 1)
    blue = (a[:, :, 2] > a[:, :, 0] + 30) & (a[:, :, 2] > a[:, :, 1] + 20)
    alpha[blue] = 0
    # un-premultiply the paper so edge pixels keep his colour instead of a white fringe
    rgb = a.copy()
    m = alpha > 0.02
    for c in range(3):
        ch = rgb[:, :, c]
        ch[m] = np.clip((ch[m] - 255 * (1 - alpha[m])) / alpha[m], 0, 255)
    out = np.dstack([rgb, alpha * 255]).astype(np.uint8)
    img = Image.fromarray(out)
    bb = img.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    return img.crop(bb)

def fit(img, size=150, pad=4):
    box = size - 2 * pad
    s = box / max(img.size)
    r = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.Resampling.LANCZOS)
    c = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    c.alpha_composite(r, ((size - r.width) // 2, (size - r.height) // 2))
    return c

def lose_of(icon):
    bb = icon.getbbox(); body = icon.crop(bb)
    sq = body.resize((body.width + 6, max(1, int(body.height * 0.86))), Image.Resampling.LANCZOS)
    a = np.array(sq).astype(np.float32); m = (a[:, :, 3] / 255.0) * 0.42
    for c in range(3):
        a[:, :, c] = a[:, :, c] * (1 - m) + PURPLE[c] * m
    sq = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    c = Image.new('RGBA', icon.size, (0, 0, 0, 0))
    c.alpha_composite(sq, ((icon.width - sq.width) // 2, bb[3] - sq.height))
    return c

def body_metrics(img):
    """Return (scale-independent) body box: full bbox, and the lowest opaque row (feet)."""
    return img.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()

if __name__ == '__main__':
    d = extract()
    d.save(ART / 'icon_glubbb_v8_source.png')  # trimmed transparent crop of his drawing, full resolution
    ic = fit(d)
    ic.save(ART / 'icon_glubbb_v8.png')
    # losing: his own drawing, same pixels-per-unit as the normal icon if both screenshots are at the same zoom.
    SRC, CROP = LOSE_SRC, LOSE_CROP
    dl = extract()
    dl.save(ART / 'icon_glubbb_lose_v8_source.png')
    print('normal src', d.size, 'losing src', dl.size)
