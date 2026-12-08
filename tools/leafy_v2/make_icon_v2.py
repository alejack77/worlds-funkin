#!/usr/bin/env python3
"""Leafy health icon from art/leafy_colored_v2.png (his drawing, colored): crop of his head (eyes + grin), 150x150.
Losing icon: same squash + purple tint as Glubbb's v7 losing icon. Writes NEW files art/icon_leafy_v2.png, art/icon_leafy_lose_v2.png."""
from pathlib import Path
import numpy as np
from PIL import Image
ART = Path(__file__).resolve().parents[2] / 'art'
src = Image.open(ART / 'leafy_colored_v2.png').convert('RGBA')
head = src.crop((235, 0, 735, 560))
def fit(img, size=150, pad=4):
    bb = img.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox(); img = img.crop(bb)
    s = (size - 2 * pad) / max(img.size); r = img.resize((round(img.width * s), round(img.height * s)), Image.Resampling.LANCZOS)
    c = Image.new('RGBA', (size, size), (0, 0, 0, 0)); c.alpha_composite(r, ((size - r.width) // 2, (size - r.height) // 2)); return c
ic = fit(head)
bb = ic.getbbox(); body = ic.crop(bb); sq = body.resize((body.width + 6, int(body.height * 0.86)), Image.Resampling.LANCZOS)
a = np.array(sq).astype(np.float32); m = a[:, :, 3] / 255 * 0.42
for c, v in enumerate([128, 40, 210]): a[:, :, c] = a[:, :, c] * (1 - m) + v * m
lose = Image.new('RGBA', ic.size, (0, 0, 0, 0)); lose.alpha_composite(Image.fromarray(a.clip(0, 255).astype(np.uint8)), ((150 - sq.width) // 2, bb[3] - sq.height))
for f, im in [('icon_leafy_v2.png', ic), ('icon_leafy_lose_v2.png', lose)]:
    p = ART / f
    if p.exists(): raise SystemExit('exists ' + f)
    im.save(p)
print('ok')
