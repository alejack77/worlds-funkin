#!/usr/bin/env python3
"""Color Alejandro's v9 pose drawings with the flat v6 palette. His lines are kept exactly (no redraw).
Region fills come from the closed shapes he drew; where a stroke does not quite meet, a small closing
(label-only, not drawn) joins it. No dark grin fill. Output: art/glubbb_pose_<name>_colored_v9.png (transparent bg).
"""
import sys, json
from common import *
from scipy import ndimage

BODY = (0x5B, 0xD3, 0x4A); NOSE = (0x7A, 0xDE, 0x62); CAP = (0xFF, 0xC0, 0x2E)
INK = (0x0C, 0x0C, 0x10); BAND = (0x3A, 0x3A, 0x46); MIC = (0x3C, 0x3E, 0x4A); MIC_HL = (0x6A, 0x6C, 0x78)
WHITE = (0xFA, 0xFA, 0xF4); LETTER_SH = (0xDD, 0xE6, 0xDA); TEAR = (0x3B, 0x82, 0xF6)

POSES = {
 'right': dict(f='glubbb_pose_right_dab_2026-12-07.png', box=(400, 170, 815, 585), close=7,
   fills=[('body', 267, 437), ('nose', 560, 609), ('cap', 358, 100), ('mic', 741, 396),
          ('mic', 619, 302), ('mic', 617, 247), ('mic', 668, 284), ('mic', 668, 231), ('mic', 719, 336), ('mic', 641, 344)],
   brim=(120, 170, 620, 215)),
 'left': dict(f='glubbb_pose_left_arrow_2026-12-07.png', box=(300, 230, 710, 460), close=7,
   fills=[('body', 324, 313), ('body', 503, 173), ('cap', 620, 214), ('mic', 525, 109)], brim=None),
 'up': dict(f='glubbb_pose_up_tall_2026-12-07.png', box=(360, 200, 760, 630), close=7,
   fills=[('body', 325, 516), ('nose', 466, 416), ('cap', 298, 107)], brim=(220, 150, 560, 200)),
 'down': dict(f='glubbb_pose_down_small_2026-12-07.png', box=(430, 420, 700, 620), close=5,
   fills=[('body', 332, 290), ('body', 250, 223), ('body', 219, 314), ('nose', 329, 235)], brim=None),
 'miss': dict(f='glubbb_pose_miss_sad_2026-12-07.png', box=(400, 210, 830, 570), close=7,
   fills=[('body', 644, 627), ('cap', 410, 98), ('cap', 505, 149), ('nose', 594, 411), ('mic', 113, 290),
          ('mic', 176, 154), ('mic', 162, 193), ('mic', 116, 173)], brim=(240, 140, 740, 185), tears=True),
 'logo': dict(f='glubbb_week_logo_2026-12-07.png', box=(240, 225, 850, 500), close=5,
   fills=[('white', 295, 336), ('white', 667, 434), ('white', 790, 222), ('white', 1161, 211), ('white', 1302, 196), ('white', 1288, 529), ('white', 1212, 534),
          ('green', 1077, 526), ('green', 1028, 136), ('green', 1122, 305), ('green', 1156, 353), ('green', 928, 470)], brim=None),
}
COL = dict(body=BODY, nose=NOSE, cap=CAP, mic=MIC, white=WHITE, green=BODY)

def run(name, cfg=None):
    cfg = cfg or POSES[name]
    rgb, org = load(cfg['f'], cfg['box'])
    H, W = rgb.shape[:2]
    lum = lum_of(rgb)
    barrier = lum < 200
    cl = cfg.get('close', 0)
    if cl:
        st = np.zeros((2 * cl + 1, 2 * cl + 1), bool)
        yy, xx = np.ogrid[-cl:cl + 1, -cl:cl + 1]; st = (xx * xx + yy * yy) <= cl * cl
        barrier_l = ndimage.binary_closing(barrier, st)
    else:
        barrier_l = barrier
    lab, n = ndimage.label(~barrier_l)
    border = set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1]); border.discard(0)
    out = np.zeros((H, W, 3), np.float32); alpha = np.zeros((H, W), np.float32)
    k = np.ones((9, 9), bool)
    for kind, x, y in cfg['fills']:
        li = int(lab[y, x])
        if li == 0 or li in border:
            print('  !! no interior for', kind, x, y, 'label', li); continue
        m = ndimage.binary_dilation(lab == li, k)
        mf = m.astype(np.float32)
        for c in range(3): out[:, :, c] = out[:, :, c] * (1 - mf) + COL[kind][c] * mf
        np.maximum(alpha, mf, out=alpha)
    cov = np.clip((248 - lum) / 248.0, 0, 1).astype(np.float32) ** 0.92
    cov[lum >= 240] = 0
    Y, X = np.ogrid[:H, :W]
    brim = np.zeros((H, W), bool)
    if cfg.get('brim'):
        x0, y0, x1, y1 = cfg['brim']; brim[y0:y1, x0:x1] = True
        brim &= (lum >= 40) & (cov > 0.05)
    ink_a = cov.copy(); ink_a[brim] = 0
    for c in range(3): out[:, :, c] = out[:, :, c] * (1 - ink_a) + INK[c] * ink_a
    np.maximum(alpha, ink_a, out=alpha)
    if brim.any():
        ba = np.clip(cov * brim, 0, 1) * 1.0
        for c in range(3): out[:, :, c] = out[:, :, c] * (1 - ba) + BAND[c] * ba
        np.maximum(alpha, ba, out=alpha)
    if cfg.get('tears'):
        r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
        tear = (b - r > 60) & (b > 200)
        tear &= (X > 250) & (X < 480) & (Y > 330) & (Y < 410)  # under the eyes only
        lab2, n2 = ndimage.label(tear)
        tear = ndimage.binary_dilation(tear, np.ones((3, 3), bool))
        ta = tear.astype(np.float32)
        for c in range(3): out[:, :, c] = out[:, :, c] * (1 - ta) + TEAR[c] * ta
        np.maximum(alpha, ta, out=alpha)
    res = np.zeros((H, W, 4), np.uint8)
    res[:, :, :3] = np.clip(np.rint(out), 0, 255).astype(np.uint8)
    res[:, :, 3] = np.clip(np.rint(alpha * 255), 0, 255).astype(np.uint8)
    ys, xs = np.where(res[:, :, 3] > 8)
    pad = 6
    x0, y0 = max(0, xs.min() - pad), max(0, ys.min() - pad)
    x1, y1 = min(W, xs.max() + 1 + pad), min(H, ys.max() + 1 + pad)
    img = Image.fromarray(res[y0:y1, x0:x1])
    dst = ROOT / 'art' / f'glubbb_pose_{name}_colored_v9.png'
    img.save(dst)
    prev = Image.new('RGBA', img.size, (110, 125, 165, 255)); prev.alpha_composite(img)
    p2 = prev.copy(); p2.thumbnail((700, 700)); p2.save(f'/workspace/worlds-funkin-test/tmp/col-{name}.png')
    print(name, img.size, 'saved')
    return img

if __name__ == '__main__':
    for nm in (sys.argv[1:] or POSES): run(nm)
