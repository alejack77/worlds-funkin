#!/usr/bin/env python3
"""Label enclosed light regions of a story crop (ink barrier lum<TH, closing radius CL). Prints id, area, a deep-interior point."""
import sys
from PIL import Image, ImageDraw, ImageFont
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 34)
import numpy as np
from scipy import ndimage
src, out = sys.argv[1], sys.argv[2]
cl = int(sys.argv[3]) if len(sys.argv) > 3 else 3
th = int(sys.argv[4]) if len(sys.argv) > 4 else 200
a = np.array(Image.open(src).convert('RGB')).astype(int)
lum = a.max(2)
yy, xx = np.ogrid[-cl:cl+1, -cl:cl+1]; st = xx*xx+yy*yy <= cl*cl
bl = ndimage.binary_closing(lum < th, st) if cl else lum < th
lab, n = ndimage.label(~bl)
border = set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1]); border.discard(0)
areas = ndimage.sum(np.ones_like(lab), lab, range(1, n+1))
img = Image.fromarray(np.where(lum < th, 0, 255).astype(np.uint8)).convert('RGB'); d = ImageDraw.Draw(img)
for i in np.argsort(-areas):
    li = i+1
    if li in border or areas[i] < 200: continue
    dt = ndimage.distance_transform_edt(lab == li); py, px = np.unravel_index(dt.argmax(), dt.shape)
    print(li, int(areas[i]), int(px), int(py))
    d.text((int(px), int(py)), str(li), fill=(255, 0, 0), font=FONT, anchor='mm')
img.save(out)
