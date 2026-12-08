import sys
from common import *
from PIL import ImageDraw
POSES = {
 'right': ('glubbb_pose_right_dab_2026-12-07.png', (400, 170, 815, 585)),
 'left': ('glubbb_pose_left_arrow_2026-12-07.png', (300, 230, 710, 460)),
 'up': ('glubbb_pose_up_tall_2026-12-07.png', (360, 200, 760, 630)),
 'down': ('glubbb_pose_down_small_2026-12-07.png', (430, 420, 700, 620)),
 'miss': ('glubbb_pose_miss_sad_2026-12-07.png', (400, 210, 830, 570)),
 'logo': ('glubbb_week_logo_2026-12-07.png', (240, 225, 850, 500)),
}
for k, (f, box) in POSES.items():
    rgb, org = load(f, box)
    lum = lum_of(rgb)
    barrier, lab, n, border = regions(lum)
    areas = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
    img = Image.fromarray(np.where(barrier, 0, 255).astype(np.uint8)).convert('RGB')
    d = ImageDraw.Draw(img)
    print(k, rgb.shape)
    for i in np.argsort(-areas)[:14]:
        li = i + 1
        if li in border or areas[i] < 800: continue
        ys, xs = np.nonzero(lab == li)
        cx, cy = int(xs.mean()), int(ys.mean())
        # pick a point surely inside
        dt = ndimage.distance_transform_edt(lab == li); py, px = np.unravel_index(dt.argmax(), dt.shape)
        print('  label', li, 'area', int(areas[i]), 'inside', int(px), int(py), 'bbox', xs.min(), ys.min(), xs.max(), ys.max())
        d.text((int(px), int(py)), str(li), fill=(255, 0, 0))
    img.thumbnail((900, 900)); img.save(f'/workspace/worlds-funkin-test/tmp/scan-{k}.png')
