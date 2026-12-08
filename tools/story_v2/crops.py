#!/usr/bin/env python3
"""Step 1: crop Alejandro's story drawings (iPad UI, selection boxes, handles, pins, home bar removed). Writes raw crops to tools/story_v2/raw/."""
from pathlib import Path
from PIL import Image
import numpy as np
ROOT = Path(__file__).resolve().parents[2]; REF = ROOT / 'art/ref'; OUT = ROOT / 'tools/story_v2/raw'; OUT.mkdir(exist_ok=True)
def ui_to_white(a):
    for col in [(156, 182, 249), (51, 109, 217)]:
        m = np.abs(a.astype(int) - np.array(col)).sum(2) < 40
        a[m] = 255
    return a
def save(name, img): img.save(OUT / (name + '.png')); print(name, img.size)
# 1: already cropped (UI removed) in art/story_intro_bf_rustle_v1.png; re-cut from the ref so selection boxes are gone
a = np.array(Image.open(REF / 'story_intro_bf_rustle_2026-12-07.png').convert('RGB'))
save('s1', Image.fromarray(ui_to_white(a[400:1562, 290:2130].copy())))
a = np.array(Image.open(REF / 'story_scene2_huff_puff_2026-12-07.png').convert('RGB'))
save('s2', Image.fromarray(ui_to_white(a[362:1538, 152:1996].copy())))
a = np.array(Image.open(REF / 'story_scene3_milk_2026-12-07.png').convert('RGB'))
save('s3', Image.fromarray(ui_to_white(a[330:1480, 290:2140].copy())))
a = np.array(Image.open(REF / 'story_scene4_leafy_arrives_2026-12-07.png').convert('RGB'))
save('s4', Image.fromarray(ui_to_white(a[190:1100, 260:2160].copy())))
