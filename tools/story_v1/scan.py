import sys
from PIL import Image, ImageDraw
import numpy as np
from scipy import ndimage
src, xmax, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
cl = int(sys.argv[4]) if len(sys.argv) > 4 else 4
a = np.array(Image.open(src).convert('RGB')).astype(int)
lum = a.max(2)
barrier = lum < 200
yy, xx = np.ogrid[-cl:cl+1, -cl:cl+1]; st = xx*xx+yy*yy <= cl*cl
bl = ndimage.binary_closing(barrier, st) if cl else barrier
lab, n = ndimage.label(~bl)
border = set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1]); border.discard(0)
areas = ndimage.sum(np.ones_like(lab), lab, range(1, n+1))
img = Image.fromarray(np.where(barrier, 0, 255).astype(np.uint8)).convert('RGB'); d = ImageDraw.Draw(img)
for i in np.argsort(-areas):
    li = i+1
    if li in border or areas[i] < 300: continue
    dt = ndimage.distance_transform_edt(lab == li); py, px = np.unravel_index(dt.argmax(), dt.shape)
    if px > xmax: continue
    print(li, int(areas[i]), int(px), int(py)); d.text((int(px), int(py)), str(li), fill=(255, 0, 0))
img.crop((0, 0, xmax, img.height)).save(out)
