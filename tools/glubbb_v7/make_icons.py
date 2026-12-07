#!/usr/bin/env python3
"""v7 health icons: the WHOLE v6 colored Glubbb (his own lines), scaled down to 150x150.
Code-only polish: a slight line thickening so his strokes read at small size. No redraw.
Losing icon: same purple tint + droop (squash) as before.
Writes art/icon_glubbb_v7.png and art/icon_glubbb_lose_v7.png (never overwrites v6)."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'art'
PURPLE = np.array([128, 40, 210], np.float32)

def thicken(im, px):
    """Grow only the near-black ink by px (max filter on an ink mask), then paint it back in ink."""
    a = np.array(im).astype(np.float32)
    ink = ((a[:, :, :3].max(axis=2) < 70) & (a[:, :, 3] > 60)).astype(np.uint8) * 255
    grown = np.array(Image.fromarray(ink).filter(ImageFilter.MaxFilter(px * 2 + 1)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255
    for c, v in enumerate((12, 12, 16)):
        a[:, :, c] = a[:, :, c] * (1 - grown) + v * grown
    a[:, :, 3] = np.maximum(a[:, :, 3], grown * 255)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

def make(lose=False, size=150, pad=3):
    full = Image.open(ART / 'glubbb_colored_v6.png').convert('RGBA')
    full = full.crop(full.getbbox())
    full = thicken(full, 5)  # ~5 px at 1350 px wide = still his line, just heavier at 150 px
    box = size - 2 * pad
    s = box / max(full.width, full.height)
    small = full.resize((max(1, round(full.width * s)), max(1, round(full.height * s))), Image.Resampling.LANCZOS)
    if lose:
        small = small.resize((small.width + 6, int(small.height * 0.86)), Image.Resampling.LANCZOS)
        a = np.array(small).astype(np.float32)
        m = (a[:, :, 3] / 255.0) * 0.42
        for c in range(3):
            a[:, :, c] = a[:, :, c] * (1 - m) + PURPLE[c] * m
        small = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    out = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    out.alpha_composite(small, ((size - small.width) // 2, size - pad - small.height))  # feet at the bottom
    return out

if __name__ == '__main__':
    make(False).save(ART / 'icon_glubbb_v7.png')
    make(True).save(ART / 'icon_glubbb_lose_v7.png')
    print('wrote v7 icons')
