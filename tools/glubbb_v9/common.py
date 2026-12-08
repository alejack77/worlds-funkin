"""Shared helpers for the v9 pose coloring: clean ink out of his iPad screenshots (no redraw)."""
from pathlib import Path
from PIL import Image
import numpy as np
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
REF = ROOT / 'art' / 'ref'
K = 2420 / 1024

def load(name, box):
    """Crop a region (coords on the 1024-wide screenshot) and return ink-luminance + rgb.
    lum = max channel, so the blue guide box / selection box (B high) reads as paper."""
    im = Image.open(REF / name).convert('RGB')
    x0, y0, x1, y1 = [int(round(v * K)) for v in box]
    c = np.array(im.crop((x0, y0, x1, y1))).astype(np.int16)
    return c, (x0, y0)

def lum_of(rgb):
    return rgb.max(axis=2)

def clean_lum(rgb):
    """max-channel lum with tiny specks (<40 px ink blobs touching nothing big) dropped later by caller."""
    return lum_of(rgb)

def regions(lum, thr=200):
    barrier = lum < thr
    lab, n = ndimage.label(~barrier)
    border = set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1])
    border.discard(0)
    return barrier, lab, n, border
