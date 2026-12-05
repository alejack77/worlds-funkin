'use strict';
// ===================== FOREST stage, drawn in code: smooth layered parallax forest (no pixel art) =====================
// Layers are painted once into off-screen canvases, then scrolled at different speeds; fireflies and moon glow animate every frame.
const FP = [ // 0 Glubbb Glubbb (dusk) | 1 Nose to Nose (sunset) | 2 Almond Water (misty) | 3 Glubbb Nation (eerie) | 4 NIGHT (deep night)
  { sky: ['#1b2c68', '#6a58a6', '#c88ab0'], moon: [740, 120, 46, '#fff2c8'], far: '#2b4a78', mid: '#1c5a58', trunk: '#3a2438', leaf: '#2f9a58', leafL: '#6fd47a', gr: ['#2f8a4a', '#1f6a3c', '#46a85a'], mist: 'rgba(190,170,230,.20)', ff: 22, ffc: '#f6ff8a', stars: 40, beams: 'rgba(255,240,190,.10)' },
  { sky: ['#41206a', '#d6566a', '#ffb066'], moon: [250, 150, 70, '#ffe0a0'], far: '#5a3478', mid: '#2c5a46', trunk: '#3c2230', leaf: '#3c9a48', leafL: '#9edc62', gr: ['#3c8a3c', '#2a6a34', '#58a84a'], mist: 'rgba(255,170,150,.18)', ff: 18, ffc: '#ffe27a', stars: 12, beams: 'rgba(255,200,140,.14)' },
  { sky: ['#123c48', '#3f8c8c', '#9ad0bc'], moon: [700, 110, 38, '#e8fff0'], far: '#2a6670', mid: '#1b5a4a', trunk: '#2a2a38', leaf: '#2a9a72', leafL: '#78e0a8', gr: ['#2a7a52', '#1c5a42', '#3c9a68'], mist: 'rgba(200,255,235,.30)', ff: 26, ffc: '#d6ffb0', stars: 25, beams: 'rgba(210,255,230,.12)' },
  { sky: ['#0a0620', '#3a1a62', '#7a2a8a'], moon: [480, 112, 50, '#ffd6ee'], far: '#1c1238', mid: '#16303c', trunk: '#241630', leaf: '#1f6a5a', leafL: '#4ad0b0', gr: ['#1f4a44', '#14343a', '#2c6a5a'], mist: 'rgba(200,100,255,.18)', ff: 24, ffc: '#ff8aea', stars: 60, beams: 'rgba(255,140,230,.08)', aurora: true },
  { sky: ['#03061c', '#161a58', '#322a78'], moon: [725, 118, 64, '#f4f6ff'], far: '#0e1a48', mid: '#0c2a4c', trunk: '#161830', leaf: '#1a4a78', leafL: '#4a8ae0', gr: ['#143a5a', '#0c2848', '#1e5a78'], mist: 'rgba(110,130,255,.22)', ff: 54, ffc: '#a8fff0', stars: 120, beams: 'rgba(170,190,255,.10)', night: true },
];
const FOREST = {};
function mkc(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function hexA(h, a) { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function pine(c, x, by, h, w, col, hi, outline) {
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.fillStyle = '#2a1c2e'; if (outline) { c.fillRect(x - w * 0.07, by - h * 0.18, w * 0.14, h * 0.2); }
  const T = 4; for (let i = 0; i < T; i++) {
    const bot = by - h * 0.14 - (h * 0.8 / T) * i * 0.82, top = by - h * 0.14 - (h * 0.86 / T) * (i + 1.35), ww = w * (1 - i * 0.2) * 0.5;
    c.beginPath(); c.moveTo(x, top); c.lineTo(x + ww, bot); c.quadraticCurveTo(x, bot + h * 0.035, x - ww, bot); c.closePath();
    c.fillStyle = col; c.fill(); if (outline) { c.lineWidth = 3; c.strokeStyle = outline; c.stroke(); }
    if (hi) { c.beginPath(); c.moveTo(x - ww * 0.15, top + (bot - top) * 0.25); c.lineTo(x - ww * 0.78, bot - 3); c.strokeStyle = hi; c.lineWidth = 3; c.stroke(); }
  }
}
function oak(c, x, by, h, w, col, hi, trunk, outline) {
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - w * 0.06, by); c.quadraticCurveTo(x - w * 0.04, by - h * 0.4, x - w * 0.12, by - h * 0.62); c.lineTo(x + w * 0.12, by - h * 0.62); c.quadraticCurveTo(x + w * 0.05, by - h * 0.4, x + w * 0.08, by); c.closePath();
  c.fillStyle = trunk; c.fill(); if (outline) { c.lineWidth = 3; c.strokeStyle = outline; c.stroke(); }
  const blobs = [[0, -0.8, 0.5], [-0.3, -0.66, 0.34], [0.3, -0.68, 0.36], [-0.12, -0.92, 0.3], [0.2, -0.9, 0.28]];
  for (const pass of [0, 1]) for (const [bx, bh, br] of blobs) { c.beginPath(); c.arc(x + bx * w, by + bh * h, br * w * 0.5, 0, 7);
    if (pass === 0) { c.fillStyle = col; c.fill(); if (outline) { c.lineWidth = 3; c.strokeStyle = outline; c.stroke(); } } else { c.fillStyle = col; c.fill(); } }
  if (hi) { c.strokeStyle = hi; c.lineWidth = 4; for (const [bx, bh, br] of blobs.slice(0, 3)) { c.beginPath(); c.arc(x + bx * w, by + bh * h, br * w * 0.43, Math.PI * 1.05, Math.PI * 1.6); c.stroke(); } }
}
function forestLayers(si) {
  if (FOREST[si]) return FOREST[si]; const P = FP[si], R = rng(40 + si * 7), NAVYC = '#161240', L = {};
  // sky (static): gradient + stars + moon with glow
  { const c = mkc(VW, 400), x = c.getContext('2d'); const g1 = x.createLinearGradient(0, 0, 0, 400); g1.addColorStop(0, P.sky[0]); g1.addColorStop(0.62, P.sky[1]); g1.addColorStop(1, P.sky[2]); x.fillStyle = g1; x.fillRect(0, 0, VW, 400);
    if (P.aurora) { for (let i = 0; i < 5; i++) { const ag = x.createLinearGradient(0, 40, 0, 260); ag.addColorStop(0, 'rgba(255,255,255,0)'); ag.addColorStop(0.5, ['rgba(255,80,120,.20)', 'rgba(255,190,60,.18)', 'rgba(80,230,120,.18)', 'rgba(70,160,255,.22)', 'rgba(170,90,255,.22)'][i]); ag.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = ag; x.beginPath(); x.moveTo(480 + i * 10, 0); x.bezierCurveTo(560 + i * 40, 90, 520 + i * 80, 170, 700 + i * 50, 300); x.lineTo(740 + i * 50, 300); x.bezierCurveTo(580 + i * 80, 170, 620 + i * 40, 90, 520 + i * 10, 0); x.fill(); } }
    for (let i = 0; i < P.stars; i++) { const sx = R() * VW, sy = R() * 250, r = 0.8 + R() * 1.8; x.fillStyle = `rgba(255,255,255,${0.35 + R() * 0.6})`; x.beginPath(); x.arc(sx, sy, r, 0, 7); x.fill(); if (r > 2.2) { x.fillRect(sx - r * 2.5, sy - 0.7, r * 5, 1.4); x.fillRect(sx - 0.7, sy - r * 2.5, 1.4, r * 5); } }
    const [mx, my, mr, mc] = P.moon; const gl = x.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 3.4); gl.addColorStop(0, hexA(mc, 0.5)); gl.addColorStop(1, hexA(mc, 0)); x.fillStyle = gl; x.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
    x.beginPath(); x.arc(mx, my, mr, 0, 7); x.fillStyle = mc; x.fill(); x.fillStyle = 'rgba(120,120,170,.22)'; for (const [dx, dy, r] of [[-.3, -.2, .22], [.25, .15, .3], [-.05, .45, .15]]) { x.beginPath(); x.arc(mx + dx * mr, my + dy * mr, r * mr, 0, 7); x.fill(); }
    x.lineWidth = 4; x.strokeStyle = NAVYC; x.beginPath(); x.arc(mx, my, mr, 0, 7); x.stroke(); L.sky = c; }
  // far layer: soft silhouette trees
  { const c = mkc(1400, 540), x = c.getContext('2d'); let px = 10; while (px < 1400) { const h = 170 + R() * 130, w = 80 + R() * 60; if (R() < 0.7) pine(x, px, 410, h, w, P.far, null, null); else oak(x, px, 410, h * 0.75, w * 1.4, P.far, null, P.far, null); px += 46 + R() * 50; }
    const fg = x.createLinearGradient(0, 220, 0, 420); fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(1, P.mist); x.globalCompositeOperation = 'source-atop'; x.fillStyle = fg; x.fillRect(0, 0, 1400, 540); L.far = c; }
  // mid layer: outlined trees with trunks
  { const c = mkc(1400, 540), x = c.getContext('2d'); let px = -20; while (px < 1420) { const h = 230 + R() * 150, w = 120 + R() * 70, yb = 430 + R() * 14;
      if (R() < 0.55) pine(x, px, yb, h, w, P.mid, hexA(P.leafL, 0.35), NAVYC); else oak(x, px, yb, h * 0.85, w * 1.35, P.mid, hexA(P.leafL, 0.3), P.trunk, NAVYC);
      px += 120 + R() * 110; }
    x.globalCompositeOperation = 'source-atop'; const fg = x.createLinearGradient(0, 250, 0, 450); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, P.mist); x.fillStyle = fg; x.fillRect(0, 0, 1400, 540); L.mid = c; }
  // ground (static, no parallax): grass hill, lit clearing, dirt path, tufts, flowers
  { const c = mkc(VW, VH), x = c.getContext('2d'); const g1 = x.createLinearGradient(0, 380, 0, VH); g1.addColorStop(0, P.gr[0]); g1.addColorStop(1, P.gr[1]); x.fillStyle = g1;
    x.beginPath(); x.moveTo(0, 410); x.bezierCurveTo(200, 372, 420, 392, 520, 384); x.bezierCurveTo(700, 372, 820, 396, VW, 380); x.lineTo(VW, VH); x.lineTo(0, VH); x.closePath(); x.fill(); x.lineWidth = 5; x.strokeStyle = NAVYC; x.stroke();
    const cl = x.createRadialGradient(480, 470, 20, 480, 470, 420); cl.addColorStop(0, hexA(P.gr[2], 0.85)); cl.addColorStop(1, hexA(P.gr[2], 0)); x.fillStyle = cl; x.fillRect(0, 380, VW, 160);
    x.fillStyle = 'rgba(70,40,40,.22)'; x.beginPath(); x.ellipse(480, 500, 360, 34, 0, 0, 7); x.fill();
    x.lineCap = 'round'; for (let i = 0; i < 90; i++) { const gx = R() * VW, gy = 400 + R() * 140, hh = 8 + R() * 14; x.strokeStyle = R() < 0.5 ? P.gr[1] : P.leafL; x.globalAlpha = 0.55; x.lineWidth = 3; x.beginPath(); x.moveTo(gx, gy); x.quadraticCurveTo(gx - 3, gy - hh * 0.6, gx - 6, gy - hh); x.moveTo(gx + 4, gy); x.quadraticCurveTo(gx + 6, gy - hh * 0.6, gx + 10, gy - hh); x.stroke(); } x.globalAlpha = 1;
    for (let i = 0; i < 16; i++) { const fx = R() * VW, fy = 430 + R() * 100; x.fillStyle = ['#ffe27a', '#ff9ad0', '#9ad0ff', '#ffffff'][i % 4]; x.beginPath(); x.arc(fx, fy, 4.5, 0, 7); x.fill(); x.lineWidth = 2; x.strokeStyle = NAVYC; x.stroke(); }
    L.ground = c; }
  // soft firefly glow sprite
  { const c = mkc(48, 48), x = c.getContext('2d'); const g1 = x.createRadialGradient(24, 24, 1, 24, 24, 24); g1.addColorStop(0, hexA(P.ffc, 1)); g1.addColorStop(0.25, hexA(P.ffc, 0.55)); g1.addColorStop(1, hexA(P.ffc, 0)); x.fillStyle = g1; x.fillRect(0, 0, 48, 48); L.glow = c; }
  L.ff = Array.from({ length: P.ff }, () => ({ x: R() * 1000 - 20, y: 170 + R() * 330, p: R() * 6.28, sp: 0.2 + R() * 0.5, r: 5 + R() * 6 }));
  return (FOREST[si] = L);
}
function drawForest(si, camX, now, beatPh) {
  const P = FP[si] || FP[0], L = forestLayers(si);
  g.drawImage(L.sky, 0, 0);
  const pulse = 0.5 + 0.5 * Math.sin(now * 0.8);
  g.drawImage(L.far, -camX * 0.12 - 220, -70);
  // light / moon beams
  g.fillStyle = P.beams; for (let i = 0; i < 4; i++) { const bx = 180 + i * 230 + Math.sin(now * 0.3 + i) * 14; g.beginPath(); g.moveTo(bx - 20, 0); g.lineTo(bx + 30, 0); g.lineTo(bx + 150, 430); g.lineTo(bx - 60, 430); g.fill(); }
  g.drawImage(L.mid, -camX * 0.32 - 220, -40);
  g.drawImage(L.ground, 0, 0);
  // drifting mist banks
  const mg = g.createLinearGradient(0, 360, 0, 470); mg.addColorStop(0, 'rgba(255,255,255,0)'); mg.addColorStop(0.5, P.mist); mg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = mg; g.fillRect(0, 360, VW, 110);
  // fireflies (brighten on the beat)
  const bb = Math.exp(-beatPh * 4) * 0.5;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const f of L.ff) { const fx = ((f.x + Math.sin(now * f.sp + f.p) * 40 - camX * 0.5) % 1040 + 1040) % 1040 - 40, fy = f.y + Math.sin(now * f.sp * 1.7 + f.p * 2) * 24;
    const a = Math.min(1, 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(now * 2.2 + f.p * 3)) + bb); g.globalAlpha = a; const s = f.r * (2.2 + bb); g.drawImage(L.glow, fx - s, fy - s, s * 2, s * 2); }
  g.restore();
}
function drawForestFront(si, camX, now) { // low canopy on top + ferns in the corners (kept slim so notes stay readable)
  const P = FP[si] || FP[0]; g.save(); g.translate(-camX * 0.3, 0);
  const cg = g.createLinearGradient(0, 0, 0, 64); cg.addColorStop(0, hexA('#05030f', 0.7)); cg.addColorStop(1, 'rgba(5,3,15,0)'); g.fillStyle = cg; g.fillRect(camX * 0.3, 0, VW, 64);
  g.fillStyle = hexA(P.mid, 0.9); g.strokeStyle = '#161240'; g.lineWidth = 3; g.lineJoin = 'round';
  for (const bx of [-30, 60, 880, 980]) { const sw = Math.sin(now * 1.1 + bx) * 3; g.beginPath(); for (let k = 0; k < 4; k++) { const a = -2.2 + k * 0.5 + sw * 0.02; g.moveTo(bx, 560); g.quadraticCurveTo(bx + Math.cos(a) * 70, 560 + Math.sin(a) * 60 - 40, bx + Math.cos(a) * 110 + sw, 560 + Math.sin(a) * 130); g.quadraticCurveTo(bx + Math.cos(a) * 60 + 18, 560 + Math.sin(a) * 60 - 38, bx, 560); } g.fill(); g.stroke(); }
  g.restore();
}
function drawLog(x, y) { // the stump/log the speakers sit on
  g.save(); g.lineJoin = 'round';
  rrect(x - 190, y - 6, 380, 54, 24); g.fillStyle = '#6b3e2e'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#161240'; g.stroke();
  g.save(); rrect(x - 190, y - 6, 380, 54, 24); g.clip(); g.strokeStyle = 'rgba(40,16,24,.4)'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(x - 190, y + 6 + i * 8); g.quadraticCurveTo(x, y + 2 + i * 8 + (i % 2 ? 4 : -4), x + 190, y + 6 + i * 8); g.stroke(); }
  g.fillStyle = 'rgba(80,190,90,.8)'; g.beginPath(); g.moveTo(x - 190, y - 6); for (let i = 0; i <= 12; i++) g.lineTo(x - 190 + i * 31.7, y - 6 + (i % 2 ? 12 : 2)); g.lineTo(x + 190, y - 6); g.fill(); g.restore();
  g.beginPath(); g.ellipse(x + 190, y + 21, 14, 27, 0, 0, 7); g.fillStyle = '#c99060'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#161240'; g.stroke(); g.strokeStyle = '#8a5a3a'; g.lineWidth = 3; g.beginPath(); g.ellipse(x + 190, y + 21, 7, 15, 0, 0, 7); g.stroke();
  g.restore();
}
