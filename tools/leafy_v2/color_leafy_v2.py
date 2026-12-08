#!/usr/bin/env python3
"""Leafy v2: color Alejandro's Leafy drawing (tools/leafy_v1/leafy_crop_raw.png). Flat fills, his lines kept exactly.
Fixes from v1:
 - no "eye highlights" step (it put white boxes on his scribbled eyes); enclosed paper inside the eyes now just becomes leaf green
 - unfilled tip/face regions are leaf green: 2 (left top tip), 5, 4
 - strip beside the mouth on the left (23) is leaf green
 - teeth white: 40, 38, 39, 33 (lower teeth) and 29, 32, 34, 35, 28 (upper/side teeth triangles)
 - dark mouth interior: 24, 26, 36, 31, 37, 41, 43
Regions are addressed by label id (same labelling as v1: threshold 200, closing radius 4).
Writes art/leafy_colored_v2.png and art/icon_leafy_v2.png (new files)."""
from pathlib import Path
from PIL import Image
import numpy as np, sys
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'tools/leafy_v1/leafy_crop_raw.png'
LEAF = (0x3C, 0xA8, 0x36); MOUTH = (0x3A, 0x0E, 0x16); TEETH = (0xFA, 0xFA, 0xF2); INK = (0x0C, 0x0C, 0x10); MIC = (0x3C, 0x3E, 0x4A)

BODY_IDS = [2, 3, 4, 5, 8, 11, 21, 27, 42, 44, 20, 23]
TEETH_IDS = [40, 38, 39, 33, 29, 32, 34, 35, 28]
MOUTH_IDS = [24, 26, 36, 31, 37, 41, 43]
MIC_IDS = [17, 22, 6, 7, 9, 10, 12, 13, 14, 15, 16, 18, 19]

def disk(r):
    yy, xx = np.ogrid[-r:r + 1, -r:r + 1]; return xx * xx + yy * yy <= r * r

def main():
    a = np.array(Image.open(SRC).convert('RGB')).astype(int); H, W = a.shape[:2]
    lum = a.max(2)
    bl = ndimage.binary_closing(lum < 200, disk(4))
    lab, n = ndimage.label(~bl)
    border = set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1]); border.discard(0)
    out = np.zeros((H, W, 3), np.float32); alpha = np.zeros((H, W), np.float32)
    k = disk(6)
    def paint(mask, color):
        m = mask.astype(np.float32)
        for c in range(3): out[:, :, c] = out[:, :, c] * (1 - m) + color[c] * m
        np.maximum(alpha, m, out=alpha)
    for ids, col in [(BODY_IDS, LEAF), (TEETH_IDS, TEETH), (MOUTH_IDS, MOUTH), (MIC_IDS, MIC)]:
        for i in ids:
            if i in border: print('  !! region', i, 'is border'); continue
            paint(ndimage.binary_dilation(lab == i, k), col)
    # any other enclosed light region inside the silhouette (e.g. paper inside the scribbled eyes) -> leaf green
    inside = ~np.isin(lab, list(border)) & (lab != 0)
    rest = inside & (alpha == 0)
    ids_rest = sorted(set(np.unique(lab[rest])) - {0})
    print('other enclosed regions -> leaf green:', ids_rest)
    paint(rest, LEAF)

    cov = np.clip((250 - lum) / 250.0, 0, 1).astype(np.float32) ** 0.9
    cov[lum >= 246] = 0
    for c in range(3): out[:, :, c] = out[:, :, c] * (1 - cov) + INK[c] * cov
    np.maximum(alpha, cov, out=alpha)
    # enclosed see-through gaps (closing swallowed small paper gaps between his strokes): fill with the colour of the
    # painted region around them (mouth interior -> dark, gaps inside the scribbled eyes -> ink), never new lines.
    tr = alpha < 0.5
    lab_t, nt = ndimage.label(tr)
    bt = set(lab_t[0]) | set(lab_t[-1]) | set(lab_t[:, 0]) | set(lab_t[:, -1])
    holes = np.isin(lab_t, [i for i in range(1, nt + 1) if i not in bt])
    srcmask = (~tr)
    _, (iy, ix) = ndimage.distance_transform_edt(~srcmask, return_indices=True)
    for c in range(3): out[:, :, c] = np.where(holes, out[iy, ix, c], out[:, :, c])
    alpha = np.where(holes, 1.0, alpha)
    # gaps inside the scribbled eyes: the nearest painted pixel can be the green face; force ink there
    Y, X = np.ogrid[:H, :W]
    eyes = ((X > 360) & (X < 540) & (Y > 280) & (Y < 420)) | ((X > 540) & (X < 700) & (Y > 280) & (Y < 430))
    eh = holes & eyes
    for c in range(3): out[:, :, c] = np.where(eh, INK[c], out[:, :, c])
    res = np.zeros((H, W, 4), np.uint8)
    res[:, :, :3] = np.clip(np.rint(out), 0, 255).astype(np.uint8)
    res[:, :, 3] = np.clip(np.rint(alpha * 255), 0, 255).astype(np.uint8)
    ys, xs = np.where(res[:, :, 3] > 8); pad = 12
    x0, y0 = max(0, xs.min() - pad), max(0, ys.min() - pad); x1, y1 = min(W, xs.max() + 1 + pad), min(H, ys.max() + 1 + pad)
    img = Image.fromarray(res[y0:y1, x0:x1])
    dst = ROOT / 'art' / 'leafy_colored_v2.png'
    if dst.exists(): sys.exit('exists ' + str(dst))
    img.save(dst)
    prev = Image.new('RGBA', img.size, (255, 0, 255, 255)); prev.alpha_composite(img)
    prev.convert('RGB').save('/workspace/worlds-funkin-test/tmp/m1/leafy_v2.png')
    print('leafy v2', img.size, 'crop origin', x0, y0)

if __name__ == '__main__':
    main()
