"""Turn a drawing (photo/scan/JPG on white paper) into a transparent, trimmed PNG for art/.
usage: python3 tools/import_drawing.py input.jpg art/glubbb_idle.png [--max 700] [--crop x0,y0,x1,y1] [--holes] [--scale 0.6]
--scale resizes by a fixed factor (keeps poses drawn on same-size paper at the same relative size).
--holes also clears big pure-white areas enclosed by lines (gaps between arm and body etc.).
White paper is removed by flood fill from the edges, so white inside the drawing is kept.
(The game also does this automatically at load time; this tool just makes smaller, cleaner files.)"""
import sys
from PIL import Image
from collections import deque
def main():
    a = sys.argv[1:]; src, dst = a[0], a[1]; mx = 700; crop = None
    if '--max' in a: mx = int(a[a.index('--max') + 1])
    if '--crop' in a: crop = tuple(int(v) for v in a[a.index('--crop') + 1].split(','))
    im = Image.open(src).convert('RGBA')
    if crop: im = im.crop(crop)
    w, h = im.size; px = im.load()
    border = sorted(sum(px[x, y][:3]) for x in range(0, w, 2) for y in (0, h - 1)) 
    paper = border[len(border) // 2] / 3
    def ispaper(p): r, g, b, _ = p; return (r + g + b) / 3 > paper - 48 and max(r, g, b) - min(r, g, b) < 48 and (r + g + b) / 3 > 120
    seen = bytearray(w * h); q = deque()
    for x in range(w):
        for y in (0, h - 1): q.append((x, y))
    for y in range(h):
        for x in (0, w - 1): q.append((x, y))
    while q:
        x, y = q.popleft(); i = y * w + x
        if seen[i] or not ispaper(px[x, y]): continue
        seen[i] = 1; px[x, y] = (0, 0, 0, 0)
        if x > 0: q.append((x - 1, y))
        if x < w - 1: q.append((x + 1, y))
        if y > 0: q.append((x, y - 1))
        if y < h - 1: q.append((x, y + 1))
    if '--holes' in a:
        def white(p): r, g, b, al = p; return al and min(r, g, b) > 228 and max(r, g, b) - min(r, g, b) < 24
        comp = bytearray(w * h)
        for sy in range(h):
            for sx in range(w):
                si = sy * w + sx
                if seen[si] or comp[si] or not white(px[sx, sy]): continue
                reg = []; q = deque([(sx, sy)]); comp[si] = 1
                while q:
                    x, y = q.popleft(); reg.append((x, y))
                    for nx, ny in ((x-1, y), (x+1, y), (x, y-1), (x, y+1)):
                        if 0 <= nx < w and 0 <= ny < h:
                            ni = ny * w + nx
                            if not comp[ni] and not seen[ni] and white(px[nx, ny]): comp[ni] = 1; q.append((nx, ny))
                if len(reg) > w * h * 0.00008:
                    for x, y in reg: seen[y * w + x] = 1; px[x, y] = (0, 0, 0, 0)
    for y in range(h):
        for x in range(w):
            i = y * w + x
            if seen[i]: continue
            if (x > 0 and seen[i - 1]) or (x < w - 1 and seen[i + 1]) or (y > 0 and seen[i - w]) or (y < h - 1 and seen[i + w]):
                r, g, b, al = px[x, y]; l = (r + g + b) / 3
                if l > paper - 90: px[x, y] = (r, g, b, int(min(al, max(40, 255 - (l - (paper - 90)) * 2.8))))
    im = im.crop(im.getbbox())
    k = float(a[a.index('--scale') + 1]) if '--scale' in a else min(1, mx / max(im.size)); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(dst); print(dst, im.size)
main()
