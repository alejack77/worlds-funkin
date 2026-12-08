#!/usr/bin/env python3
"""Color Alejandro's Leafy drawing (no redraw). Flat fills only.
leaf green body, teeth white, mouth interior dark, mic dark, small eye highlights white (opaque)."""
from pathlib import Path
from PIL import Image
import numpy as np, json
from scipy import ndimage

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SRC = HERE / 'leafy_crop_raw.png'

LEAF = (0x3C, 0xA8, 0x36)        # darker / bolder than Glubbb's #5BD34A
LEAF_SH = (0x2E, 0x8A, 0x2C)
MOUTH = (0x3A, 0x0E, 0x16)
TEETH = (0xFA, 0xFA, 0xF2)
WHITE = (0xFF, 0xFF, 0xFF)
INK = (0x0C, 0x0C, 0x10)
MIC = (0x3C, 0x3E, 0x4A)
MIC_HL = (0x6A, 0x6C, 0x78)

# seeds (x, y) in the raw crop
BODY = [(410, 473), (585, 563), (477, 843), (556, 399), (623, 909), (584, 807), (446, 229), (511, 162)]
MICG = [(995, 394), (979, 485)]
TEETH_S = [(381, 629), (418, 641), (460, 675), (571, 704), (631, 679), (671, 688), (702, 615)]
MOUTH_S = [(374, 592), (351, 557), (425, 693), (506, 688), (670, 633), (610, 739), (421, 726)]

def disk(r):
    yy, xx = np.ogrid[-r:r+1, -r:r+1]
    return xx*xx + yy*yy <= r*r

def main():
    a = np.array(Image.open(SRC).convert('RGB')).astype(int)
    H, W = a.shape[:2]
    lum = a.max(2)
    barrier = lum < 200
    bl = ndimage.binary_closing(barrier, disk(4))
    lab, n = ndimage.label(~bl)
    border = set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1]); border.discard(0)

    out = np.zeros((H, W, 3), np.float32); alpha = np.zeros((H, W), np.float32)
    k = disk(6)

    def paint(mask, color):
        m = mask.astype(np.float32)
        for c in range(3): out[:, :, c] = out[:, :, c] * (1 - m) + color[c] * m
        np.maximum(alpha, m, out=alpha)

    def region(x, y):
        li = int(lab[y, x])
        if li == 0 or li in border:
            print('  !! no interior at', x, y); return None
        return ndimage.binary_dilation(lab == li, k)

    for kind, seeds, col in [('body', BODY, LEAF), ('teeth', TEETH_S, TEETH), ('mouth', MOUTH_S, MOUTH), ('mic', MICG, MIC)]:
        for (x, y) in seeds:
            m = region(x, y)
            if m is not None: paint(m, col)

    # mic grille cells: enclosed light cells in the grille bbox
    grille = np.zeros((H, W), bool); grille[190:330, 800:1000] = True
    interior = ~np.isin(lab, list(border)) & (lab != 0)
    paint(grille & interior & (alpha == 0), MIC)

    cov = np.clip((250 - lum) / 250.0, 0, 1).astype(np.float32) ** 0.9
    cov[lum >= 246] = 0
    for c in range(3): out[:, :, c] = out[:, :, c] * (1 - cov) + INK[c] * cov
    np.maximum(alpha, cov, out=alpha)

    # eye highlights: enclosed paper inside the scribbled eyes -> opaque white
    Y, X = np.ogrid[:H, :W]
    eyes = np.zeros((H, W), bool)
    eyes[250:420, 380:520] = True; eyes[260:440, 560:680] = True
    hl = eyes & interior & (lum >= 200)
    paint(hl, WHITE)

    res = np.zeros((H, W, 4), np.uint8)
    res[:, :, :3] = np.clip(np.rint(out), 0, 255).astype(np.uint8)
    res[:, :, 3] = np.clip(np.rint(alpha * 255), 0, 255).astype(np.uint8)
    ys, xs = np.where(res[:, :, 3] > 8)
    pad = 12
    x0, y0 = max(0, xs.min() - pad), max(0, ys.min() - pad)
    x1, y1 = min(W, xs.max() + 1 + pad), min(H, ys.max() + 1 + pad)
    img = Image.fromarray(res[y0:y1, x0:x1])
    img.save(ROOT / 'art' / 'leafy_colored_v1.png')
    prev = Image.new('RGBA', img.size, (110, 125, 165, 255)); prev.alpha_composite(img)
    prev.convert('RGB').save('/workspace/worlds-funkin-test/tmp/leafy-col.png')
    print('leafy', img.size, 'crop origin', x0, y0)

if __name__ == '__main__':
    main()
