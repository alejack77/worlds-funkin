"""Code-only polish of Alejandro's Glubbb drawing (no AI).
Keeps his shapes: long nose, two antennae, C-bracket grin, shades, headphones, mic.
Writes versioned files; never overwrites art/glubbb_idle.png.
usage: python3 tools/polish_glubbb_v2.py <src.png> art/glubbb_idle_v2.png
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

src, dst = Path(sys.argv[1]), Path(sys.argv[2])
im = Image.open(src).convert('RGBA')
arr = np.array(im)
h, w = arr.shape[:2]
rgb = arr[..., :3].astype(np.int16)
al0 = arr[..., 3]
lum = rgb.mean(axis=2)
mx, mn = rgb.max(axis=2), rgb.min(axis=2)
sat = (mx - mn) / np.maximum(mx, 1)
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]

paper = (al0 < 20) | ((lum > 200) & (sat < 0.18)) | ((lum > 230) & (sat < 0.28))

def flood_from_edges(mask):
    h, w = mask.shape
    bg = np.zeros((h, w), dtype=bool)
    seen = np.zeros((h, w), dtype=bool)
    q = []
    for x in range(w):
        q.append((0, x)); q.append((h - 1, x))
    for y in range(h):
        q.append((y, 0)); q.append((y, w - 1))
    while q:
        y, x = q.pop()
        if y < 0 or x < 0 or y >= h or x >= w or seen[y, x]:
            continue
        seen[y, x] = True
        if not mask[y, x]:
            continue
        bg[y, x] = True
        q.extend(((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)))
    return bg

bg = flood_from_edges(paper)
# enclosed paper holes
seen = np.zeros((h, w), dtype=bool)
for y in range(h):
    for x in range(w):
        if bg[y, x] or seen[y, x] or not paper[y, x]:
            continue
        q = [(y, x)]; seen[y, x] = True; reg = []
        while q:
            cy, cx = q.pop(); reg.append((cy, cx))
            for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                ny, nx = cy + dy, cx + dx
                if 0 <= ny < h and 0 <= nx < w and not seen[ny, nx] and not bg[ny, nx] and paper[ny, nx]:
                    seen[ny, nx] = True; q.append((ny, nx))
        if len(reg) > 40:
            for cy, cx in reg:
                bg[cy, cx] = True

ink = ~bg
greenish = ink & (g > r + 8) & (g > b) & (g > 40)
# true black/gray ink (lines, shades) — not dark-green marker fill
not_green = ink & ~((g > r + 8) & (g > b))
true_black = not_green & (lum < 48)
gray_stroke = not_green & (lum < 170)

def dilate(mask, k):
    if k < 3: k = 3
    if k % 2 == 0: k += 1
    im = Image.fromarray((mask.astype(np.uint8) * 255))
    return np.array(im.filter(ImageFilter.MaxFilter(k))) > 127

def erode(mask, k):
    if k < 3: k = 3
    if k % 2 == 0: k += 1
    im = Image.fromarray((mask.astype(np.uint8) * 255))
    return np.array(im.filter(ImageFilter.MinFilter(k))) > 127

def blur01(mask, rad):
    im = Image.fromarray((mask.astype(np.uint8) * 255))
    return np.array(im.filter(ImageFilter.GaussianBlur(radius=rad))).astype(np.float32) / 255.0

def largest(mask, eight=False):
    lab = np.zeros(mask.shape, dtype=np.int32); lid = 0; sz = {}
    neigh = [(-1, 0), (1, 0), (0, -1), (0, 1)]
    if eight:
        neigh += [(-1, -1), (-1, 1), (1, -1), (1, 1)]
    hh, ww = mask.shape
    for y in range(hh):
        for x in range(ww):
            if not mask[y, x] or lab[y, x]:
                continue
            lid += 1
            q = [(y, x)]; lab[y, x] = lid; n = 0
            while q:
                cy, cx = q.pop(); n += 1
                for dy, dx in neigh:
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < hh and 0 <= nx < ww and mask[ny, nx] and not lab[ny, nx]:
                        lab[ny, nx] = lid; q.append((ny, nx))
            sz[lid] = n
    if not sz:
        return np.zeros_like(mask), lab, sz
    return lab == max(sz, key=sz.get), lab, sz

# body = green fill, close small gaps, main component only (excludes the mic)
body = greenish.copy()
body = dilate(body, 7)
body = erode(body, 7)
body = blur01(body, 2.8) > 0.42
body, _, _ = largest(body)

# sunglasses: compact true-black blob in the upper half of the body
by, bx = np.where(body)
y0, y1, x0, x1 = by.min(), by.max(), bx.min(), bx.max()
bh, bw = y1 - y0 + 1, x1 - x0 + 1
sun = true_black & (np.arange(h)[:, None] > y0 + int(bh * 0.12)) & (np.arange(h)[:, None] < y0 + int(bh * 0.58))
sun = sun & (np.arange(w)[None, :] > x0 + int(bw * 0.02)) & (np.arange(w)[None, :] < x0 + int(bw * 0.62))
sun, _, sz = largest(sun, eight=True)
# slightly close gaps inside the lenses, but do not grow far into the headphones
if sun.any():
    sun = erode(dilate(sun, 5), 5)
    sun = sun & dilate(true_black, 5)  # stay near real black ink

# grin: thin true-black/dark stroke in the lower-middle of the body (C-bracket)
grin_band = np.zeros_like(body)
grin_band[y0 + int(bh * 0.48): y0 + int(bh * 0.80), x0 + int(bw * 0.10): x0 + int(bw * 0.88)] = True
# the grin is black ink sitting on the body, so it may sit just outside the green fill mask
grin = (true_black | (gray_stroke & (lum < 90))) & grin_band & dilate(body, 17) & ~sun
_, lab, sz = largest(grin, eight=True)
keep = {i for i, n in sz.items() if n >= 80}
grin = np.isin(lab, list(keep)) if keep else grin
grin = dilate(grin, 5) & dilate(body, 9) & ~sun  # a clean, readable C-stroke

# accessories: headphones, antennae, mic, legs, arms — gray/black strokes that are not body-fill, shades, or grin
acc = gray_stroke & ~sun & ~grin & ~greenish
# legs/antennae/mic may slightly touch the body; allow gray strokes just outside or on the body edge
body_edge = body ^ erode(body, 5)
acc = acc | (gray_stroke & body_edge & ~sun & ~grin)

# ---- paint ----
NAVY = np.array([27, 24, 70], dtype=np.float32)
GREEN = np.array([70, 196, 74], dtype=np.float32)
GREEN_S = np.array([38, 138, 60], dtype=np.float32)
GREEN_H = np.array([150, 232, 128], dtype=np.float32)
SHADE = np.array([16, 14, 26], dtype=np.float32)
GRAY = np.array([96, 94, 118], dtype=np.float32)
GRAY_D = np.array([52, 50, 72], dtype=np.float32)

out = np.zeros((h, w, 4), dtype=np.float32)

# cel shade: light from upper-left, fake normals from blurred coverage
bm = blur01(body, 16.0)
gy, gx = np.gradient(bm)
lx, ly = -0.55, -0.85
mag = np.sqrt(gx * gx + gy * gy) + 1e-6
ndot = ((-gx) * lx + (-gy) * ly) / np.maximum(mag, 0.02)
edge_d = blur01(body, 1.2)
near_edge = body & (edge_d < 0.90) & (edge_d > 0.18)
# mix the fake normal with a top-left light plane so the shade band really reads
yy, xx = np.ogrid[:h, :w]
plane = -0.55 * ((xx - x0) / max(1, bw) - 0.42) - 0.65 * ((yy - y0) / max(1, bh) - 0.32)
lit = 0.55 * ndot + 0.45 * plane
shadow = body & (lit < -0.02)
rim = body & (lit > 0.28) & near_edge
mid = body & ~shadow & ~rim
out[mid, :3] = GREEN
out[shadow, :3] = GREEN_S
out[rim, :3] = GREEN_H
out[body, 3] = 255

# sunglasses
out[sun, :3] = SHADE
out[sun, 3] = 255
if sun.any():
    sy, sx = np.where(sun)
    cy = sy.min() + 6
    cx = sx.min() + int(0.18 * (sx.max() - sx.min() + 1))
    yy, xx = np.ogrid[:h, :w]
    hi = sun & (((yy - cy) ** 2 / 80 + (xx - cx) ** 2 / 110) < 1)
    out[hi, :3] = np.array([64, 62, 84], dtype=np.float32)

# accessories: mid-gray fill, navy for darker strokes — no heavy dilation
acc_dark = acc & (lum < 80)
acc_mid = acc & (lum >= 80)
out[acc_mid, :3] = GRAY
out[acc_mid, 3] = 255
out[acc_dark, :3] = NAVY
out[acc_dark, 3] = 255

# grin on top of the body, crisp navy
out[grin, :3] = NAVY
out[grin, 3] = 255

# ---- FNF-style silhouette outline (navy ring), behind the drawing ----
alpha = out[..., 3] > 40
# 11px ring at source res (~4px at 620px tall)
dil = dilate(alpha, 11)
ring = dil & ~alpha
canvas = np.zeros_like(out)
canvas[dil, :3] = NAVY
canvas[dil, 3] = 255
# composite character over the ring
src_a = (out[..., 3] / 255.0)[..., None]
canvas = canvas * (1.0 - src_a) + out * src_a

# crop
aa = canvas[..., 3] > 16
ys, xs = np.where(aa)
pad = 18
y0c, y1c = max(0, ys.min() - pad), min(h, ys.max() + 1 + pad)
x0c, x1c = max(0, xs.min() - pad), min(w, xs.max() + 1 + pad)
canvas = canvas[y0c:y1c, x0c:x1c]

img = Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8), 'RGBA')
th = 620
k = th / img.height
img = img.resize((max(1, round(img.width * k)), th), Image.Resampling.LANCZOS)

# flatten interior alpha, keep antialiased cut-out edge
px = np.array(img)
hh, ww = px.shape[:2]
al = px[..., 3]
interior = np.ones((hh, ww), dtype=bool)
interior[0, :] = interior[-1, :] = interior[:, 0] = interior[:, -1] = False
for dy in (-1, 0, 1):
    for dx in (-1, 0, 1):
        if dy == 0 and dx == 0:
            continue
        shifted = np.zeros_like(al)
        sy0, sy1 = max(0, dy), hh + min(0, dy)
        sx0, sx1 = max(0, dx), ww + min(0, dx)
        shifted[sy0:sy1, sx0:sx1] = al[sy0 - dy:sy1 - dy, sx0 - dx:sx1 - dx]
        interior &= shifted > 0
interior &= al > 0
px[..., 3] = np.where(interior, 255, al)
Image.fromarray(px, 'RGBA').save(dst)
print('wrote', dst, img.size, 'sun', int(sun.sum()), 'grin', int(grin.sum()), 'body', int(body.sum()), 'acc', int(acc.sum()))
