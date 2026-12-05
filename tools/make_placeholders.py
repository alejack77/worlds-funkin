"""Generates the swappable placeholder art in ../art.
Boyfriend poses (classic look), NIGHTMARE placeholder, backgrounds, speakers and cutscene panels.
Default run makes only speakers.png and the cutscene panel placeholders; --all also redraws the old simple BF/NIGHTMARE/background stand-ins (overwrites!)."""
import math, os, sys
ALL = '--all' in sys.argv  # without --all only speakers + cutscene panels are (re)made
from PIL import Image, ImageDraw, ImageFont, ImageFilter
OUT = os.path.join(os.path.dirname(__file__), '..', 'art')
SS = 4
K = (27, 24, 70, 255)  # Sonic-Jam-style dark navy outline
def font(sz):
    for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf']:
        if os.path.exists(p): return ImageFont.truetype(p, sz)
    return ImageFont.load_default()

# ---------------------------------------------------------------- Boyfriend
SKIN=(250,214,184,255); SKIN_D=(236,170,130,255); HAIR=(52,170,240,255); HAIR_D=(30,110,200,255)
RED=(230,40,52,255); WHITE=(250,250,252,255); JEANS=(52,96,206,255); JEANS_D=(30,56,128,255)
MIC=(150,150,160,255); MICK=(60,60,70,255)

def bf(pose):
    W,H = 230, 290
    im = Image.new('RGBA', (W*SS, H*SS), (0,0,0,0)); d = ImageDraw.Draw(im)
    P = dict(lean=0, crouch=0, hand=(62,128), back=(150,190), tilt=0, mouth='o', eyes='n', hx=0)
    P.update({
      'idle': {}, 'miss': dict(mouth='sad', eyes='sad', lean=4, hand=(78,170)),
      'left': dict(lean=-10, hand=(18,120), hx=-6, mouth='O'),
      'right': dict(lean=10, hand=(190,118), back=(60,185), hx=6, mouth='O'),
      'up': dict(crouch=-6, hand=(70,40), tilt=-8, mouth='O'),
      'down': dict(crouch=18, hand=(64,200), tilt=8, mouth='O'),
      'taunt': dict(crouch=-4, hand=(55,128), back=(178,52), mouth='grin', eyes='wink'),
    }[pose])
    hip = (112, 182 + P['crouch'])
    a = math.radians(P['lean'])
    def T(x, y):
        x -= hip[0]; y -= hip[1]
        return (hip[0] + x*math.cos(a) - y*math.sin(a), hip[1] + x*math.sin(a) + y*math.cos(a) + 0)
    def S(pts): return [(x*SS, y*SS) for x, y in pts]
    def poly(pts, fill, w=4): d.polygon(S(pts), fill=fill, outline=K, width=w*SS)
    def limb(p0, p1, wid, col):
        d.line(S([p0, p1]), fill=K, width=(wid+8)*SS)
        for p in (p0, p1): d.ellipse(S([(p[0]-(wid+8)/2, p[1]-(wid+8)/2), (p[0]+(wid+8)/2, p[1]+(wid+8)/2)]), fill=K)
        d.line(S([p0, p1]), fill=col, width=wid*SS)
        for p in (p0, p1): d.ellipse(S([(p[0]-wid/2, p[1]-wid/2), (p[0]+wid/2, p[1]+wid/2)]), fill=col)
    def ell(c, rx, ry, fill, w=4): d.ellipse(S([(c[0]-rx, c[1]-ry), (c[0]+rx, c[1]+ry)]), fill=fill, outline=K, width=w*SS)
    # legs
    kneeL = (96, 222 + P['crouch']*0.5); kneeR = (128, 222 + P['crouch']*0.5)
    footL = (88, 262); footR = (136, 262)
    for hp, kn, ft in [((102, hip[1]), kneeL, footL), ((124, hip[1]), kneeR, footR)]:
        limb(hp, kn, 22, JEANS); limb(kn, ft, 20, JEANS)
    # sneakers (pointing left)
    for fx in (footL[0], footR[0]):
        poly([(fx-26, 272), (fx-24, 258), (fx-10, 252), (fx+12, 252), (fx+14, 272)], RED)
        poly([(fx-27, 280), (fx-27, 272), (fx+15, 272), (fx+15, 280)], WHITE, 2)
        d.line(S([(fx-14, 256), (fx-4, 262)]), fill=WHITE, width=3*SS)
    # back arm
    sh_b = T(132, 122)
    limb(sh_b, T(*P['back']) if pose not in ('right', 'taunt') else P['back'], 13, SKIN)
    # torso (tank top)
    tor = [T(84, 116), T(140, 116), T(146, 186), T(80, 186)]
    poly(tor, WHITE)
    d.polygon(S([T(122, 118), T(138, 118), T(144, 184), T(126, 184)]), fill=(214, 206, 236, 255))
    stripe = [T(83, 132), T(141, 132), T(142, 146), T(82, 146)]
    d.polygon(S(stripe), fill=RED)
    d.polygon(S([T(124, 132), T(141, 132), T(142, 146), T(125, 146)]), fill=(180, 24, 44, 255))
    d.line(S([T(84, 186), T(146, 186)]), fill=K, width=3*SS)
    # neck + head
    hc = T(108 + P['hx'], 78)
    hc = (hc[0], hc[1] + P['tilt']*0.3)
    limb(T(110, 118), (hc[0]+4, hc[1]+30), 16, SKIN)
    ell(hc, 40, 38, SKIN)
    d.chord(S([(hc[0]-36, hc[1]-34), (hc[0]+36, hc[1]+34)]), 300, 80, fill=SKIN_D)
    # blue spiky hair covering the back of the head (to the right)
    pts = []
    for i, ang in enumerate(range(-40, 131, 17)):
        r1 = math.radians(ang - 8); r2 = math.radians(ang); r3 = math.radians(ang + 8)
        L = 60 if i % 2 == 0 else 52
        pts += [(hc[0] + 30*math.cos(r1), hc[1] + 30*math.sin(r1)), (hc[0] + L*math.cos(r2), hc[1] + L*math.sin(r2) * 0.9)]
    pts += [(hc[0] + 6, hc[1] + 36), (hc[0] + 2, hc[1] - 20)]
    poly(pts, HAIR)
    d.polygon(S([(hc[0]+10, hc[1]-8), (hc[0]+30, hc[1]+4), (hc[0]+14, hc[1]+26)]), fill=HAIR_D)
    # ear
    ell((hc[0]+4, hc[1]+8), 7, 9, SKIN, 2)
    # cap (backwards): red dome + white panel, brim to the right
    cap = [(hc[0]-40, hc[1]-6), (hc[0]-36, hc[1]-30), (hc[0]-10, hc[1]-46), (hc[0]+22, hc[1]-44), (hc[0]+42, hc[1]-22), (hc[0]+42, hc[1]-6)]
    poly(cap, RED)
    poly([(hc[0]+40, hc[1]-14), (hc[0]+72, hc[1]-10), (hc[0]+70, hc[1]-2), (hc[0]+40, hc[1]-2)], RED)
    poly([(hc[0]-30, hc[1]-28), (hc[0]-8, hc[1]-42), (hc[0]+6, hc[1]-42), (hc[0]-4, hc[1]-12), (hc[0]-30, hc[1]-10)], WHITE, 2)
    # front fringe
    for fx, fy in [(-44, 4), (-38, 14), (-30, 0)]:
        poly([(hc[0]+fx+4, hc[1]-8), (hc[0]+fx-6, hc[1]+fy+10), (hc[0]+fx+14, hc[1]-4)], HAIR, 2)
    # face (looking left)
    ex = [hc[0]-26, hc[0]-6]; ey = hc[1] + 2
    for i, x in enumerate(ex):
        if P['eyes'] == 'wink' and i == 1:
            d.line(S([(x-6, ey), (x+6, ey-2)]), fill=K, width=3*SS); continue
        ell((x, ey), 7, 11, WHITE, 2)
        py = ey + (3 if P['eyes'] == 'sad' else 0)
        d.ellipse(S([(x-6, py-6), (x+1, py+5)]), fill=K)
        d.ellipse(S([(x-4, py-4), (x-2, py-2)]), fill=WHITE)
    if P['eyes'] == 'sad':
        for x in ex: d.line(S([(x-8, ey-16), (x+6, ey-12)]), fill=K, width=3*SS)
    else:
        for x in ex: d.line(S([(x-8, ey-14), (x+6, ey-16)]), fill=K, width=3*SS)
    m = (hc[0]-18, hc[1]+24)
    if P['mouth'] == 'O': ell(m, 8, 7, (120, 20, 40, 255), 2)
    elif P['mouth'] == 'o': ell(m, 5, 4, (120, 20, 40, 255), 2)
    elif P['mouth'] == 'grin': d.chord(S([(m[0]-10, m[1]-8), (m[0]+10, m[1]+8)]), 0, 180, fill=(120, 20, 40, 255), outline=K, width=2*SS)
    else: d.arc(S([(m[0]-8, m[1]-2), (m[0]+8, m[1]+10)]), 200, 340, fill=K, width=3*SS)
    # front arm + mic
    sh = T(88, 124); hand = P['hand']
    elb = ((sh[0]+hand[0])/2 + 6, (sh[1]+hand[1])/2 + 10)
    limb(sh, elb, 13, SKIN); limb(elb, hand, 12, SKIN)
    ang = math.atan2(hand[1]-elb[1], hand[0]-elb[0])
    if pose == 'taunt': ang = -math.pi/2
    tip = (hand[0] + math.cos(ang)*26, hand[1] + math.sin(ang)*26)
    if pose in ('idle', 'miss'): tip = (hand[0]-14, hand[1]-22)
    d.line(S([hand, tip]), fill=K, width=10*SS); d.line(S([hand, tip]), fill=MIC, width=5*SS)
    ell(tip, 8, 8, MICK, 2)
    ell(hand, 8, 7, SKIN, 2)
    im = im.resize((W, H), Image.LANCZOS)
    if pose == 'miss':
        px = im.load()
        for y in range(H):
            for x in range(W):
                r, g, b, al = px[x, y]
                if al: px[x, y] = (int(r*.55+60), int(g*.4+20), int(b*.6+90), al)
    return im

for p in (['idle', 'left', 'down', 'up', 'right', 'miss', 'taunt'] if ALL else []):
    bf(p).save(os.path.join(OUT, f'bf_{p}.png'))

# ---------------------------------------------------------------- NIGHTMARE placeholder
def nightmare():
    W, H = 240, 300
    im = Image.new('RGBA', (W*SS, H*SS), (0,0,0,0)); d = ImageDraw.Draw(im)
    def S(pts): return [(x*SS, y*SS) for x, y in pts]
    rainbow = [(255,60,60),(255,160,40),(255,240,60),(60,220,90),(60,160,255),(170,80,255)]
    # tentacles
    for i in range(7):
        x0 = 50 + i*23
        pts = [(x0 + 12*math.sin(t/3 + i), 220 + t*5) for t in range(14)]
        col = (90, 70, 230) if x0 < 120 else (10, 10, 14)
        d.line(S(pts), fill=rainbow[i % 6] + (255,), width=13*SS)
        d.line(S(pts), fill=col + (255,), width=8*SS)
    body = [(120, 10), (196, 70), (214, 160), (190, 236), (120, 252), (50, 236), (26, 160), (44, 70)]
    left = [(120, 10), (44, 70), (26, 160), (50, 236), (120, 252)]
    right = [(120, 10), (196, 70), (214, 160), (190, 236), (120, 252)]
    d.polygon(S(left), fill=(70, 60, 210, 255))
    d.polygon(S([(120, 40), (70, 80), (56, 160), (76, 220), (120, 230)]), fill=(140, 70, 230, 255))
    d.polygon(S([(120, 80), (94, 110), (86, 170), (120, 200)]), fill=(80, 230, 250, 255))
    d.polygon(S(right), fill=(8, 8, 12, 255))
    for i, c in enumerate(rainbow):
        o = i*2
        d.line(S([(120, 10+o), (196-o, 70), (214-o, 160), (190-o, 236-o), (120, 252-o)]), fill=c + (255,), width=2*SS)
    d.line(S(body + [body[0]]), fill=K, width=3*SS)
    d.line(S([(120, 10), (120, 252)]), fill=(255, 255, 255, 255), width=2*SS)
    d.ellipse(S([(100, 110), (140, 150)]), fill=(255, 255, 255, 255), outline=K, width=3*SS)
    d.ellipse(S([(110, 118), (130, 142)]), fill=(230, 20, 30, 255))
    d.ellipse(S([(116, 124), (122, 130)]), fill=(255, 220, 220, 255))
    d.line(S([(70, 190), (100, 200), (120, 190), (140, 200), (170, 190)]), fill=(255, 255, 255, 255), width=4*SS)
    return im.resize((W, H), Image.LANCZOS)
if ALL: nightmare().save(os.path.join(OUT, 'nightmare_idle.png'))

# ---------------------------------------------------------------- speakers
def speakers():
    W, H = 300, 170
    im = Image.new('RGBA', (W, H), (0,0,0,0)); d = ImageDraw.Draw(im)
    d.rectangle([4, 30, 296, 166], fill=(40, 40, 52, 255), outline=K, width=4)
    d.rectangle([4, 30, 296, 44], fill=(70, 70, 84, 255), outline=K, width=3)
    for cx in (60, 150, 240):
        for r, c in [(40, (20, 20, 26)), (30, (60, 60, 72)), (12, (20, 20, 26))]:
            d.ellipse([cx-r, 105-r, cx+r, 105+r], fill=c + (255,), outline=K, width=2)
    return im
speakers().save(os.path.join(OUT, 'speakers.png'))

# ---------------------------------------------------------------- backgrounds 960x540
def bg(name, top, bot, ground, deco):
    if not ALL: return
    W, H = 960, 540
    im = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(im)
    for y in range(H):
        t = y / H; d.line([(0, y), (W, y)], fill=tuple(int(top[i]*(1-t)+bot[i]*t) for i in range(3)) + (255,))
    deco(d, W, H)
    d.rectangle([0, 400, W, H], fill=ground + (255,))
    for x in range(0, W, 16):
        d.rectangle([x, 400, x+7, 404], fill=tuple(max(0, c-25) for c in ground) + (255,))
    d.text((W-8, H-8), 'placeholder background: ' + name, fill=(255, 255, 255, 120), anchor='rd', font=font(12))
    im.save(os.path.join(OUT, name))
def hills(d, W, H):
    for i, (y, c) in enumerate([(330, (110, 190, 100)), (360, (90, 170, 84))]):
        for x in range(-100, W+200, 260): d.ellipse([x+i*90, y-90, x+i*90+320, y+140], fill=c + (255,))
    for x in (120, 760): d.ellipse([x, 60, x+120, 100], fill=(255, 255, 255, 230)); d.ellipse([x+40, 40, x+160, 96], fill=(255, 255, 255, 230))
def sunset(d, W, H):
    d.ellipse([400, 200, 560, 360], fill=(255, 200, 90, 255))
    for x in range(-60, W, 140): d.polygon([(x, 400), (x+70, 250 + (x*37) % 70), (x+140, 400)], fill=(90, 50, 90, 255))
def backrooms(d, W, H):
    for x in range(0, W, 40): d.line([(x, 0), (x, 400)], fill=(200, 180, 90, 255), width=2)
    for x in range(60, W, 240): d.rectangle([x, 20, x+120, 34], fill=(255, 255, 230, 255), outline=(150, 140, 90, 255))
    d.rectangle([700, 180, 800, 400], fill=(110, 90, 50, 255), outline=K, width=3)
def void(d, W, H):
    import random; r = random.Random(4)
    for _ in range(120):
        x, y = r.randrange(W), r.randrange(400); c = r.choice([(255,60,60),(255,240,60),(60,220,90),(60,160,255),(170,80,255),(255,255,255)])
        d.rectangle([x, y, x+2, y+2], fill=c + (255,))
    d.rectangle([0, 0, W//2, 400], fill=(30, 30, 90, 90))
bg('bg_song1.png', (120, 200, 255), (190, 235, 255), (96, 168, 72), hills)
bg('bg_song2.png', (250, 120, 90), (255, 200, 120), (120, 120, 70), sunset)
bg('bg_song3.png', (214, 196, 110), (200, 182, 96), (150, 130, 80), backrooms)
bg('bg_song4.png', (8, 6, 20), (40, 20, 60), (30, 24, 40), void)

# ---------------------------------------------------------------- cutscene panels (placeholders)
PANELS = {
 'cut_intro_1': 'BF walks into a sunny WORLDS meadow, mic in hand. A bush rustles.',
 'cut_intro_2': 'A Glubbb pops out of the bush and points his long nose at the speakers.',
 'cut_after1': 'BF and the Glubbb catch their breath. The Glubbb proudly shows off his long nose.',
 'cut_after2': 'The Glubbb shares a cup of almond water with BF. A yellow Backrooms door appears.',
 'cut_after3_1': 'The sky goes dark and splits in two: blue on the left, rainbow on the right.',
 'cut_after3_2': 'NIGHTMARE rises onto the speakers. The Glubbb jumps next to BF, nose pointing at the villain.',
 'cut_end_1': 'NIGHTMARE tears down the middle and flickers out.',
 'cut_end_2': 'BF and the Glubbb do a high five (BF hand + Glubbb nose). Glubbb Nation cheers.',
}
def panel(name, desc):
    W, H = 960, 540
    im = Image.new('RGBA', (W, H), (245, 240, 225, 255)); d = ImageDraw.Draw(im)
    d.rectangle([10, 10, W-10, H-10], outline=K, width=8)
    for i in range(0, W+H, 24): d.line([(i, 10), (i-H, H)], fill=(232, 226, 205, 255), width=2)
    d.rectangle([60, 150, W-60, 330], fill=(255, 255, 255, 255), outline=K, width=4)
    d.text((W//2, 190), 'PLACEHOLDER PANEL - draw me!', fill=(200, 40, 50), anchor='mm', font=font(30))
    d.text((W//2, 235), f'art/{name}.png  (960 x 540)', fill=(60, 60, 60), anchor='mm', font=font(20))
    words, lines, cur = desc.split(), [], ''
    for w in words:
        if len(cur + ' ' + w) > 60: lines.append(cur); cur = w
        else: cur = (cur + ' ' + w).strip()
    lines.append(cur)
    for i, l in enumerate(lines): d.text((W//2, 275 + i*26), l, fill=(20, 20, 30), anchor='mm', font=font(20))
    im.save(os.path.join(OUT, name + '.png'))
for k, v in PANELS.items(): panel(k, v)
print('ok')
