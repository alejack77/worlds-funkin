#!/usr/bin/env python3
"""Glubbb sheet v12 (anim fix, Alejandro: "they should be separate except for the last 2").
The sheet holds each of his drawings ONCE, one tile per animation, so the anims no longer look like copies of the same
part: idle (his cap sketch), LEFT (arrow), DOWN (small), UP (tall), RIGHT (dab), MISS (sad, shared by the 4 miss anims),
and the last 2 tiles are the HEY pair (two frames of one cheer). The moves (LEFT/RIGHT push sideways, UP rises, DOWN
squats, idle dips, misses shake) come from Sparrow frameX/frameY offsets on the same tile, not from duplicated pictures.
Colour + cel shade: same as v11 (cel11). No AI, his lines only. Writes NEW files art/glubbb_sheet_v12.png/.xml."""
from pathlib import Path
import sys
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).resolve().parent))
import make_sheet_v11 as v11
ART, FW, FH, AX, AY = v11.ART, v11.FW, v11.FH, v11.AX, v11.AY
M = 60                                   # frame padding so moved frames never get clipped
CEL = v11.cel11
VER = sys.argv[1] if len(sys.argv) > 1 else 'v12'

TILES = [('idle', 'idle', {}), ('left', 'left', {}), ('down', 'down', {}), ('up', 'up', {}), ('right', 'right', {}),
         ('miss', 'miss', {}), ('hey0', 'idle', dict(sx=0.94, sy=1.10, dy=-22)), ('hey1', 'idle', dict(sx=0.97, sy=1.05, dy=-10))]
def mv(tile, offs): return [(tile, dx, dy) for dx, dy in offs]
ANIMS = [
    ('Glubbb idle', mv('idle', [(0, 6), (0, 3), (0, -3), (0, 0)])),
    ('Glubbb LEFT', mv('left', [(-46, 0), (-28, 0), (-17, 0), (-14, 0)])),
    ('Glubbb DOWN', mv('down', [(0, 18), (0, 11), (0, 7), (0, 5)])),
    ('Glubbb UP', mv('up', [(0, -42), (0, -25), (0, -16), (0, -13)])),
    ('Glubbb RIGHT', mv('right', [(46, 0), (28, 0), (17, 0), (14, 0)])),
    ('Glubbb LEFT MISS', mv('miss', [(-14, 0), (8, 0)])),
    ('Glubbb DOWN MISS', mv('miss', [(-10, 6), (8, 0)])),
    ('Glubbb UP MISS', mv('miss', [(10, -8), (-8, 0)])),
    ('Glubbb RIGHT MISS', mv('miss', [(14, 0), (-8, 0)])),
    ('Glubbb HEY', [('hey0', 0, 0), ('hey1', 0, 0)]),
]

def build(S, ver):
    png = ART / f'glubbb_sheet_{ver}.png'
    if png.exists(): sys.exit(f'refusing to overwrite {png}')
    cols = 4; rows = (len(TILES) + cols - 1) // cols
    sheet = Image.new('RGBA', (FW * cols, FH * rows), (0, 0, 0, 0)); pos = {}
    for i, (name, src, p) in enumerate(TILES):
        x, y = (i % cols) * FW, (i // cols) * FH
        sheet.alpha_composite(v11.render(S, src, p), (x, y)); pos[name] = (x, y)
    sheet.save(png, optimize=True)
    xml = ['<?xml version="1.0" encoding="utf-8"?>',
           f'<TextureAtlas imagePath="glubbb_sheet_{ver}.png" anchorX="{AX + M}" anchorY="{AY + M}" shadowW="150" shadowH="18" unitScale="1">',
           f"<!-- Glubbb {ver}: each of Alejandro's pose drawings once (idle, LEFT, DOWN, UP, RIGHT, MISS) + the HEY pair. Moves = frame offsets. No AI. Anchor = feet. -->"]
    for pre, frames in ANIMS:
        for i, (tile, dx, dy) in enumerate(frames):
            x, y = pos[tile]
            xml.append(f'  <SubTexture name="{pre}{i:04d}" x="{x}" y="{y}" width="{FW}" height="{FH}" frameX="{-(M + dx)}" frameY="{-(M + dy)}" frameWidth="{FW + 2 * M}" frameHeight="{FH + 2 * M}"/>')
    xml.append('</TextureAtlas>')
    (ART / f'glubbb_sheet_{ver}.xml').write_text('\n'.join(xml) + '\n')
    print(ver, sheet.size, png.stat().st_size // 1024, 'KB')

if __name__ == '__main__':
    build(v11.load_sources(), VER)
