"""Polish one of Alejandro's drawings with code only (no AI): keeps his lines and shapes.
usage: python3 tools/polish_drawing.py drawing.png art/glubbb_idle.png [--crop x0,y0,x1,y1] [--max 600] [--no-holes]
 1. removes the white/paper background (flood fill from the edges + enclosed pure-white gaps, unless --no-holes)
 2. turns dark line pixels into Sonic-Jam-style dark navy and thickens them by ~1px
 3. evens out the green body fill into a flat green with one warm shadow tone
Everything else (sunglasses, headphones, mic...) keeps its original colour."""
import sys, colorsys
from collections import deque
from PIL import Image, ImageFilter
a = sys.argv[1:]; src, dst = a[0], a[1]
mx = int(a[a.index('--max') + 1]) if '--max' in a else 600
im = Image.open(src).convert('RGBA')
if '--crop' in a: im = im.crop(tuple(int(v) for v in a[a.index('--crop') + 1].split(',')))
k = min(1, 1400 / max(im.size)); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
w, h = im.size; px = im.load()
border = sorted(sum(px[x, y][:3]) for x in range(0, w, 2) for y in (0, h - 1)); paper = border[len(border) // 2] / 3
def ispaper(p): r, g, b, al = p; l = (r + g + b) / 3; return al < 20 or (l > paper - 50 and max(r, g, b) - min(r, g, b) < 50 and l > 120)
bg = bytearray(w * h); q = deque([(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)])
while q:
    x, y = q.popleft(); i = y * w + x
    if bg[i] or not ispaper(px[x, y]): continue
    bg[i] = 1
    for nx, ny in ((x-1, y), (x+1, y), (x, y-1), (x, y+1)):
        if 0 <= nx < w and 0 <= ny < h and not bg[ny * w + nx]: q.append((nx, ny))
if '--no-holes' not in a:  # enclosed white gaps (between arm and body etc.)
    seen = bytearray(w * h)
    for sy in range(h):
        for sx in range(w):
            si = sy * w + sx
            if bg[si] or seen[si] or not ispaper(px[sx, sy]): continue
            reg = []; q = deque([(sx, sy)]); seen[si] = 1
            while q:
                x, y = q.popleft(); reg.append(y * w + x)
                for nx, ny in ((x-1, y), (x+1, y), (x, y-1), (x, y+1)):
                    if 0 <= nx < w and 0 <= ny < h:
                        ni = ny * w + nx
                        if not seen[ni] and not bg[ni] and ispaper(px[nx, ny]): seen[ni] = 1; q.append((nx, ny))
            if len(reg) > 30:
                for i in reg: bg[i] = 1
NAVY = (27, 24, 70)
GREEN, GREEN_D = (74, 196, 72), (44, 150, 60)
out = Image.new('RGBA', (w, h), (0, 0, 0, 0)); op = out.load(); line = bytearray(w * h)
for y in range(h):
    for x in range(w):
        i = y * w + x
        if bg[i]: continue
        r, g, b, al = px[x, y]; l = (r + g + b) / 3
        hh, ss, vv = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if l < 95 and ss < 0.6: op[x, y] = NAVY + (255,); line[i] = 1
        elif 0.2 < hh < 0.45 and ss > 0.25 and vv > 0.25: op[x, y] = (GREEN if vv > 0.55 else GREEN_D) + (255,)
        else: op[x, y] = (r, g, b, 255)
# thicken lines by 1px into neighbouring (non-background-free) pixels and the background edge
th = out.copy(); tp = th.load()
for y in range(1, h - 1):
    for x in range(1, w - 1):
        if line[y * w + x]:
            for nx, ny in ((x-1, y), (x+1, y), (x, y-1), (x, y+1)): tp[nx, ny] = NAVY + (255,)
# soft outer outline so the drawing reads on any background
alpha = th.split()[3].filter(ImageFilter.MaxFilter(5))
final = Image.new('RGBA', (w, h), NAVY + (0,)); final.putalpha(alpha); final.alpha_composite(th)
final = final.crop(final.getbbox())
s = min(1, mx / max(final.size)); final = final.resize((round(final.width * s), round(final.height * s)), Image.LANCZOS)
final.save(dst); print(dst, final.size)
