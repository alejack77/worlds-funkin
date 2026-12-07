#!/usr/bin/env python3
"""Color Alejandro's exact cap-sketch line art (no retracing).

v6 is the same as v5, but with no dark fill inside the grin and no
invisible bridges. His '[' grin stays as the black lines he drew; the
inside is the same green as the body.
"""
from pathlib import Path
from PIL import Image
import numpy as np, json
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'art' / 'ref' / 'glubbb_sketch_2026-12-07_cap.png'
OUT = ROOT / 'art' / 'glubbb_colored_v6.png'

BODY = np.array([0x5B, 0xD3, 0x4A], np.int16)
SHADE = np.array([0x48, 0xC0, 0x3E], np.int16)
NOSE = np.array([0x7A, 0xDE, 0x62], np.int16)
CAP = np.array([0xFF, 0xC0, 0x2E], np.int16)
INK = np.array([0x0C, 0x0C, 0x10], np.int16)
BAND = np.array([0x3A, 0x3A, 0x46], np.int16)
MIC_HL = np.array([0x6A, 0x6C, 0x78], np.int16)

def main():
    src = Image.open(SRC).convert('RGBA')
    a = np.array(src)
    H, W = a.shape[:2]
    lum = a[:, :, 0].astype(np.int16)
    Y, X = np.ogrid[:H, :W]

    barrier = lum < 200
    lab, n = ndimage.label(~barrier)
    border = set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1])
    border.discard(0)

    def region_at(x, y, name):
        i = int(lab[y, x])
        if i == 0 or i in border:
            raise SystemExit(f'no interior for {name} at {x},{y} (label {i})')
        m = lab == i
        print(name, 'area', int(m.sum()))
        return m

    body = region_at(576, 1160, 'body')
    cap = region_at(470, 367, 'cap')
    nose = region_at(794, 724, 'nose')
    # The grin pocket is part of the body again (no barriers), so it stays green.

    k = np.ones((7, 7), bool)
    body_d = ndimage.binary_dilation(body, k)
    cap_d = ndimage.binary_dilation(cap, k)
    nose_d = ndimage.binary_dilation(nose, k)

    sh = np.zeros_like(body)
    ox, oy = 22, 18
    sh[oy:, ox:] = body[:-oy, :-ox]
    shade = body & ~sh
    ys, xs = np.where(body)
    cx, cy = float(xs.mean()), float(ys.mean())
    shade = shade & (((X - cx) * 0.9 + (Y - cy) * 1.0) > 10)
    dist_in = ndimage.distance_transform_edt(shade)
    feather = np.clip(dist_in / 8.0, 0, 1).astype(np.float32)
    feather[~shade] = 0

    rgb = np.zeros((H, W, 3), np.float32)
    alpha = np.zeros((H, W), np.float32)

    def paint(mask, color):
        m = mask.astype(np.float32)
        for c in range(3):
            rgb[:, :, c] = rgb[:, :, c] * (1 - m) + color[c] * m
        np.maximum(alpha, m, out=alpha)

    paint(body_d, BODY)
    for c in range(3):
        rgb[:, :, c] = rgb[:, :, c] * (1 - feather) + SHADE[c] * feather
    paint(cap_d, CAP)
    paint(nose_d, NOSE)

    mic_dark = lum < 90
    mic_zone = np.zeros((H, W), bool)
    mic_zone[700:980, 1080:1320] = True
    ell = ((X - 1148) / 48) ** 2 + ((Y - 790) / 36) ** 2 <= 1
    hl = (mic_dark & mic_zone & ell).astype(np.float32) * 0.28
    for c in range(3):
        rgb[:, :, c] = rgb[:, :, c] * (1 - hl) + MIC_HL[c] * hl
    np.maximum(alpha, hl, out=alpha)

    cov = np.clip((248 - lum) / 248.0, 0, 1).astype(np.float32) ** 0.92
    cov[lum >= 248] = 0

    brim_zone = np.zeros((H, W), bool)
    brim_zone[400:510, 200:900] = True
    brim = brim_zone & (lum >= 40) & (lum <= 200) & (cov > 0.05)
    brim = brim | (brim_zone & (lum >= 40) & (lum <= 230) & (Y < 500) & (X < 860) & (cov > 0.04) & (np.abs(Y - 455) < 45))

    ink_a = cov.copy(); ink_a[brim] = 0
    for c in range(3):
        rgb[:, :, c] = rgb[:, :, c] * (1 - ink_a) + INK[c] * ink_a
    np.maximum(alpha, ink_a, out=alpha)

    brim_a = np.clip(cov * brim.astype(np.float32) * 1.15, 0, 1)
    for c in range(3):
        rgb[:, :, c] = rgb[:, :, c] * (1 - brim_a) + BAND[c] * brim_a
    np.maximum(alpha, brim_a, out=alpha)

    out = np.zeros((H, W, 4), np.uint8)
    out[:, :, :3] = np.clip(np.rint(rgb), 0, 255).astype(np.uint8)
    out[:, :, 3] = np.clip(np.rint(alpha * 255), 0, 255).astype(np.uint8)

    ys, xs = np.where(out[:, :, 3] > 8)
    pad = 24
    x0, y0 = max(0, int(xs.min()) - pad), max(0, int(ys.min()) - pad)
    x1, y1 = min(W, int(xs.max()) + 1 + pad), min(H, int(ys.max()) + 1 + pad)
    cropped = out[y0:y1, x0:x1]
    Image.fromarray(cropped).save(OUT)
    feet = {'lx': 326 - x0, 'ly': 1779 - y0, 'rx': 914 - x0, 'ry': 1795 - y0,
            'ax': int(round((326 + 914) / 2)) - x0, 'ay': 1795 - y0, 'x0': x0, 'y0': y0}
    json.dump(feet, open(Path(__file__).with_name('anchor.json'), 'w'))
    print('wrote', OUT, cropped.shape, 'origin', x0, y0, 'bytes', OUT.stat().st_size)
    print('feet', feet)

if __name__ == '__main__':
    main()
