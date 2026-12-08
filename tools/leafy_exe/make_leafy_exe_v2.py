#!/usr/bin/env python3
"""Leafy.exe v2 from Alejandro's new drawing art/ref/leafy_exe_and_xeyes_2026-12-08.png (iPad screenshot; UI + blue box cropped out).
Left figure = Leafy.exe (sings), right figure with X eyes = Leafy losing (miss pose + losing icon). Code only: his lines kept,
paper made transparent, body a darker cold .exe green with a BF-style cel shadow + rim light, red pupils glow. Nothing gory.
Writes NEW files: art/leafy_exe_v2.png, leafy_exe_glitch_v2.png, leafy_xeyes_v2.png, icon_leafy_exe_v2.png, icon_leafy_exe_lose_v2.png"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
ROOT = Path(__file__).resolve().parents[2]; ART = ROOT / 'art'
def new(n):
    p = ART / n
    if p.exists(): raise SystemExit('exists ' + n)
    return p
REF = np.array(Image.open(ART / 'ref/leafy_exe_and_xeyes_2026-12-08.png').convert('RGB')).astype(np.float32)
def cutout(box):
    x0, y0, x1, y1 = box; rgb = REF[y0:y1, x0:x1].copy(); H, W = rgb.shape[:2]
    mx, mn = rgb.max(2), rgb.min(2)
    ink = mx < 90
    paper = (mn > 200) & (mx - mn < 30)
    seal = ndimage.binary_closing(ink, iterations=6) | ink
    lab, n = ndimage.label(paper & ~seal)
    edge = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    outside = np.isin(lab, list(edge))
    outside = ndimage.binary_dilation(outside, iterations=2) & ~ink  # eat anti-aliased paper fringe
    sil = ~outside
    lab2, n2 = ndimage.label(sil); sizes = ndimage.sum(sil, lab2, range(1, n2 + 1))
    sil = np.isin(lab2, [i + 1 for i, s in enumerate(sizes) if s > 400])
    return rgb, sil, ink & sil
def shade(rgb, sil, body):
    H, W = sil.shape; ys, xs = np.where(sil); k = max(10, int((xs.max() - xs.min()) * 0.13))
    sh = np.zeros_like(sil); sh[:, :W - k] = sil[:, k:]; sh = body & ~sh
    sh = (ndimage.gaussian_filter(sh.astype(np.float32), 3) > 0.5) & body
    rgb[sh] *= np.array([0.58, 0.62, 0.78])
    rm = np.zeros_like(sil); rm[:, 7:] = sil[:, :-7]; rm = body & ~rm & ~sh
    rm = (ndimage.gaussian_filter(rm.astype(np.float32), 1.2) > 0.5) & body
    rgb[rm] += (np.array([190, 215, 235]) - rgb[rm]) * 0.30
    # soft top highlight, like BF's lit cap/hair
    hi = body & ~sh & ~rm & (np.mgrid[0:H, 0:W][0] < ys.min() + (ys.max() - ys.min()) * 0.25)
    rgb[hi] += (255 - rgb[hi]) * 0.06
    return rgb
EXE_GREEN = np.array([74, 128, 70])
def recolor(rgb, sil, ink):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    green = sil & ~ink & (g > r + 25) & (g > b + 25)
    lum = (rgb[..., 1] / 210.0)[..., None]
    rgb[green] = (EXE_GREEN * np.clip(lum, 0.7, 1.1))[green]
    red = sil & ~ink & (r > g + 60) & (r > b + 50)
    white = sil & ~ink & ~green & ~red & (rgb.min(2) > 170)
    rgb[white] = np.array([226, 220, 200])  # teeth: off-white
    return rgb, green, red
def finish(rgb, sil, ink):
    rgb[ink] = np.array([10, 8, 14])
    a = (ndimage.gaussian_filter(sil.astype(np.float32), 0.8) * 255).clip(0, 255)
    return np.dstack([rgb.clip(0, 255), a]).astype(np.uint8)
# ---- left: Leafy.exe
rgb, sil, ink = cutout((560, 480, 1010, 1240))
rgb, green, red = recolor(rgb, sil, ink)
rgb[red] = np.array([196, 22, 34])  # his red eyes/tears, deeper red
rgb = shade(rgb, sil, green)
H, W = sil.shape; yy, xx = np.mgrid[0:H, 0:W]
lab, n = ndimage.label(red & (yy < H * 0.45)); glow = np.zeros((H, W), np.float32)
for sl in ndimage.find_objects(lab):
    cy, cx = (sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2
    if (sl[0].stop - sl[0].start) * (sl[1].stop - sl[1].start) < 60: continue
    glow = np.maximum(glow, np.exp(-((xx - cx) ** 2 + (yy - cy) ** 2) / (2 * 22 ** 2)))
gm = (glow * 0.55)[..., None] * sil[..., None] * (~red)[..., None]
rgb = rgb * (1 - gm) + np.array([255, 40, 40]) * gm
exe = finish(rgb, sil, ink); print('exe', exe.shape)
# ---- right: X-eyes Leafy (losing)
rgb2, sil2, ink2 = cutout((1150, 410, 1930, 1400))
rgb2, green2, red2 = recolor(rgb2, sil2, ink2)
rgb2[red2] = np.array([150, 24, 36])  # open mouth, dark red
rgb2 = shade(rgb2, sil2, green2)
xe = finish(rgb2, sil2, ink2); print('xeyes', xe.shape)
def trim(a):
    ys, xs = np.where(a[..., 3] > 20); return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
exe, xe = trim(exe), trim(xe)
xi = Image.fromarray(xe); k = exe.shape[0] * 1.08 / xe.shape[0]; xi = xi.resize((int(xi.width * k), int(xi.height * k)), Image.LANCZOS)
ei = Image.fromarray(exe)
CW, CH = max(ei.width, xi.width) + 20, max(ei.height, xi.height) + 10
def place(im):  # same canvas, feet bottom-centre, so poses line up
    c = Image.new('RGBA', (CW, CH)); c.paste(im, ((CW - im.width) // 2, CH - im.height), im); return c
place(ei).save(new('leafy_exe_v2.png')); place(xi).save(new('leafy_xeyes_v2.png'))
# glitch: RGB split + shifted slices
gA = np.array(place(ei)).astype(np.int16); gl = gA.copy()
gl[:, 8:, 0] = gA[:, :-8, 0]; gl[:, :-8, 2] = gA[:, 8:, 2]
gl[..., 3] = np.maximum(gA[..., 3], np.maximum(np.roll(gA[..., 3], 8, 1), np.roll(gA[..., 3], -8, 1)))
rng = np.random.default_rng(7)
for _ in range(5):
    y = rng.integers(0, CH - 30); h = rng.integers(8, 28); s = rng.integers(-26, 26); gl[y:y + h] = np.roll(gl[y:y + h], s, 1)
Image.fromarray(gl.clip(0, 255).astype(np.uint8)).save(new('leafy_exe_glitch_v2.png'))
def icon(im, frac):
    w, h = im.size; sq = im.crop((0, 0, w, int(h * frac))); bb = sq.getbbox(); sq = sq.crop(bb)
    s = max(sq.size); c = Image.new('RGBA', (s, s)); c.paste(sq, ((s - sq.width) // 2, (s - sq.height) // 2), sq)
    return c.resize((150, 150), Image.LANCZOS)
icon(ei, 0.62).save(new('icon_leafy_exe_v2.png')); icon(xi, 0.55).save(new('icon_leafy_exe_lose_v2.png'))
print('ok', CW, CH)
