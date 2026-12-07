// WORLDS FUNKIN' - Glubbb v4 (slime), drawn 100% with canvas paths + gradients (no AI, no pixel art, no 3D engine).
// Design source: Alejandro's sketch art/ref/glubbb_sketch_2026-12-07_cap.png -> pear slime body (narrow top, wide round bottom),
// baseball cap with a flat brim + band + two leaf tufts, two oval eyes, long thin pointy nose across the face, "[" grin + long smile,
// stubby left flipper, right arm holding a big mic, two short legs.
// Rendering: smooth gradient volume, jelly translucency (lighter core + subsurface glow), glossy specular streak, rim light,
// soft AO at the base, and a clean dark outline so he sits next to BF.
// Units: sketch px * 0.6. Origin = ground between the feet; up is negative y; character faces RIGHT.
const K4 = 0.6;
const U4 = (x, y) => [(x - 310) * K4, (y - 900) * K4];
const G4 = {
  ink: '#08140f',
  cap: ['#fff0a0', '#ffc02e', '#f0791c', '#b8470f'], capBand: ['#6a52d8', '#3a2a8a', '#241a5c'],
  shoe: '#8a4dff', shoeS: '#5a2fc4', sole: '#ffffff', soleS: '#c9c4e8',
  mouth: '#3a0d22', tongue: '#ff6f8e', teeth: '#ffffff',
};
// body contour in sketch px (clockwise from the top-left of the neck); two small drips on the bottom edge
const PEAR4 = [[170, 285], [237, 266], [305, 285], [340, 385], [405, 470], [480, 545], [535, 615], [552, 690], [525, 765], [465, 805], [408, 826], [398, 862], [386, 828], [332, 832], [286, 832], [276, 850], [266, 830], [232, 818], [165, 785], [112, 725], [78, 650], [70, 550], [92, 450], [128, 360]].map(p => U4(p[0], p[1]));
const Y0 = (830 - 900) * K4, BODYH = 337;
function slPose(name) {
  const P = { sx: 1, sy: 1, lean: 0, dx: 0, dy: 0, ba: 0, bk: 0, wob: 0, ph: 0, sag: 0, legs: 0, pw: 0, mouth: 0.3, micA: -0.12, micR: 1, micT: 0, offA: 2.4, frown: 0, sweat: 0, hey: 0, ant: 0, nose: 0, capR: 0 };
  const set = o => Object.assign(P, o);
  switch (name) {
    case 'idle0': set({ sx: 1.05, sy: 0.955, wob: 0.8, ph: 0.0, ant: 0.3, mouth: 0.35 }); break;
    case 'idle1': set({ sx: 1.02, sy: 0.985, wob: 0.8, ph: 1.6, ant: 0.1, mouth: 0.3 }); break;
    case 'idle2': set({ sx: 0.985, sy: 1.035, wob: 0.8, ph: 3.2, ant: -0.2, mouth: 0.25 }); break;
    case 'idle3': set({ sx: 1.0, sy: 1.005, wob: 0.8, ph: 4.7, ant: 0, mouth: 0.3 }); break;
    case 'left0': set({ sx: 1.03, sy: 0.95, lean: -62, dx: -20, ba: Math.PI * 0.92, bk: 0.2, wob: 1, ph: 0.5, mouth: 1, micA: -1.1, micR: 0.95, micT: -0.25, offA: 3.0, legs: -1, nose: -0.1, ant: 0.6, capR: -0.12 }); break;
    case 'left1': set({ sx: 1.02, sy: 0.97, lean: -46, dx: -14, ba: Math.PI * 0.92, bk: 0.14, wob: 1, ph: 2.0, mouth: 0.85, micA: -1.05, micR: 0.95, micT: -0.2, offA: 2.9, legs: -1, nose: -0.07, ant: 0.4, capR: -0.08 }); break;
    case 'right0': set({ sx: 1.03, sy: 0.95, lean: 62, dx: 20, ba: Math.PI * 0.08, bk: 0.2, wob: 1, ph: 0.5, mouth: 1, micA: -0.35, micR: 1.1, micT: 0.1, offA: 2.1, legs: 1, nose: 0.1, ant: -0.6, capR: 0.1 }); break;
    case 'right1': set({ sx: 1.02, sy: 0.97, lean: 46, dx: 14, ba: Math.PI * 0.08, bk: 0.14, wob: 1, ph: 2.0, mouth: 0.85, micA: -0.3, micR: 1.1, micT: 0.08, offA: 2.15, legs: 1, nose: 0.07, ant: -0.4, capR: 0.07 }); break;
    case 'up0': set({ sx: 0.88, sy: 1.2, lean: -8, dy: -4, ba: -Math.PI / 2, bk: 0.08, wob: 1, ph: 1.0, mouth: 1, micA: -1.35, micR: 1.2, micT: -0.1, offA: 2.0, nose: -0.2, ant: -0.7, capR: -0.06 }); break;
    case 'up1': set({ sx: 0.92, sy: 1.13, lean: -5, wob: 1, ph: 2.6, mouth: 0.85, micA: -1.3, micR: 1.15, micT: -0.08, offA: 2.05, nose: -0.15, ant: -0.4, capR: -0.04 }); break;
    case 'down0': set({ sx: 1.2, sy: 0.74, dy: 0, ba: Math.PI * 0.5, bk: 0.1, wob: 1, ph: 0.2, mouth: 1, micA: 0.9, micR: 1.0, micT: 0.35, offA: 2.0, legs: 2, pw: 0.55, nose: 0.28, ant: 0.8, capR: 0.05 }); break;
    case 'down1': set({ sx: 1.14, sy: 0.82, wob: 1, ph: 1.7, mouth: 0.85, micA: 0.8, micR: 1.0, micT: 0.3, offA: 2.1, legs: 2, pw: 0.35, nose: 0.22, ant: 0.5, capR: 0.03 }); break;
    case 'leftmiss': set({ sx: 1.12, sy: 0.82, lean: -50, dx: -14, sag: 1, bk: 0.12, ba: Math.PI * 0.9, mouth: 0.5, frown: 1, sweat: 1, micA: 1.25, micR: 0.9, micT: 0.5, offA: 1.7, nose: 0.3, ant: 1, pw: 0.9, capR: -0.18 }); break;
    case 'rightmiss': set({ sx: 1.12, sy: 0.82, lean: 50, dx: 14, sag: 1, bk: 0.12, ba: Math.PI * 0.1, mouth: 0.5, frown: 1, sweat: 1, micA: 0.5, micR: 0.95, micT: 0.3, offA: 2.3, nose: 0.34, ant: 1, pw: 0.9, capR: 0.18 }); break;
    case 'upmiss': set({ sx: 1.02, sy: 0.9, lean: 12, sag: 1, mouth: 0.5, frown: 1, sweat: 1, micA: -0.7, micR: 0.9, micT: 0.3, offA: 2.2, nose: 0.28, ant: 0.9, pw: 0.6, capR: 0.12 }); break;
    case 'downmiss': set({ sx: 1.3, sy: 0.66, sag: 1.2, mouth: 0.5, frown: 1, sweat: 1, micA: 0.7, micR: 0.9, micT: 0.55, offA: 1.9, nose: 0.42, ant: 1, legs: 2, pw: 1.25, capR: 0.14 }); break;
    case 'hey0': set({ sx: 0.93, sy: 1.12, dy: -24, wob: 1, ph: 0.4, mouth: 1, micA: -1.2, micR: 1.15, micT: -0.2, offA: -1.9, hey: 1, nose: -0.2, ant: -0.7, pw: 0.25, capR: -0.05 }); break;
    case 'hey1': set({ sx: 0.96, sy: 1.07, dy: -10, wob: 1, ph: 1.9, mouth: 0.9, micA: -1.15, micR: 1.1, micT: -0.15, offA: -1.95, hey: 1, nose: -0.15, ant: -0.4, pw: 0.15, capR: -0.03 }); break;
  }
  return P;
}
function slDraw(c, P, opts = {}) {
  const I = G4.ink;
  c.lineJoin = 'round'; c.lineCap = 'round';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // ---- jelly deformation of the undeformed (unit) body space
  const cyC = Y0 - 140;
  const D = (x, y) => {
    const f = clamp((Y0 - y) / BODYH, 0, 1.3);
    let X = x * P.sx * (opts.vx || 1), Y = Y0 + (y - Y0) * P.sy * (opts.vy || 1);
    if (P.bk) { let dx = X, dy = Y - cyC; const a = Math.atan2(dy, dx); let d = Math.abs(a - P.ba); d = Math.min(d, 2 * Math.PI - d); const k = 1 + P.bk * Math.exp(-d * d / 0.45); X = dx * k; Y = cyC + dy * k; }
    X += P.lean * Math.pow(f, 1.5);
    X += P.wob * 5 * Math.sin(f * 6 + P.ph) * f;
    Y += P.wob * 3 * Math.sin(X * 0.05 + P.ph * 1.3) * f + P.sag * f * f * 16;
    return [X + P.dx, Y + P.dy];
  };
  const frame = (ax, ay, damp) => { const p = D(ax, ay), e = 6, px = D(ax + e, ay), py = D(ax, ay + e); const a = 1 + ((px[0] - p[0]) / e - 1) * damp, b = ((px[1] - p[1]) / e) * damp, cc = ((py[0] - p[0]) / e) * damp, d = 1 + ((py[1] - p[1]) / e - 1) * damp; c.transform(a, b, cc, d, p[0], p[1]); };
  const lg = (x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
  const rg = (x, y, r0, x2, y2, r1, st) => { const g = c.createRadialGradient(x, y, r0, x2, y2, r1); st.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
  const stroke = (w, col = I) => { c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
  // smooth closed catmull-rom path
  const smooth = (pts, closed = true) => { const n = pts.length; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) { const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]); }
    if (closed) c.closePath(); };
  const pts = PEAR4.map(p => D(p[0], p[1]));
  let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9; pts.forEach(p => { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); miny = Math.min(miny, p[1]); maxy = Math.max(maxy, p[1]); });
  const bw = maxx - minx, bh = maxy - miny, bcx = (minx + maxx) / 2;
  const bodyPath = () => smooth(pts);
  // slime gradient helpers
  const slimeFill = (x0, y0, x1, y1) => lg(x0, y0, x1, y1, [[0, '#9bf27a'], [0.5, '#3fc54c'], [1, '#1a8a46']]);
  // ---- ground: soft AO + optional gooey puddle
  if (!opts.noShadow) { c.save(); c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(0, 4, 150, 20, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
  if (P.pw > 0.05) {
    const rx = 70 + P.pw * 110, ry = 10 + P.pw * 9; c.save(); c.translate(0, -8);
    c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = rg(-rx * 0.2, -ry * 0.4, 2, 0, 0, rx, [[0, '#8ff078'], [0.55, '#37b84a'], [1, '#17783f']]); c.fill(); stroke(8);
    c.beginPath(); c.ellipse(-rx * 0.25, -ry * 0.35, rx * 0.35, ry * 0.2, 0, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fill();
    if (P.sag) { for (const [bx, by, br] of [[rx * 0.95, -4, 11], [-rx * 1.0, 0, 8], [rx * 0.7, 14, 6]]) { c.beginPath(); c.ellipse(bx, by, br, br * 0.6, 0, 0, Math.PI * 2); c.fillStyle = '#3fc54c'; c.fill(); stroke(5); } }
    c.restore();
  }
  // ---- legs (feet fixed on the ground) + small sneakers
  const feet = [[-93 - P.legs * 8, -16], [91 + P.legs * 8, -16]];
  const hipsU = [D(-80, -48), D(84, -50)];
  for (let i = 0; i < 2; i++) {
    const [fx, fy] = feet[i], [hx, hy] = hipsU[i];
    c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo((hx + fx) / 2 + (i ? 6 : -6), (hy + fy) / 2, fx, fy);
    c.lineWidth = 30; c.strokeStyle = I; c.stroke(); c.lineWidth = 17; c.strokeStyle = lg(fx - 10, 0, fx + 10, 0, [[0, '#2fb44a'], [0.4, '#6fe45a'], [1, '#1d8f47']]); c.stroke();
    c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.moveTo(hx - 3, hy + 6); c.lineTo(fx - 3, fy - 4); c.stroke();
  }
  for (let i = 0; i < 2; i++) {
    const x = feet[i][0]; c.save(); c.translate(x - 6, 0); c.scale(0.62, 0.62);
    const sp = () => { c.beginPath(); c.moveTo(-34, -8); c.bezierCurveTo(-40, -40, -14, -54, 10, -50); c.bezierCurveTo(40, -46, 64, -30, 66, -10); c.lineTo(66, 0); c.lineTo(-36, 0); c.closePath(); };
    sp(); c.fillStyle = lg(0, -54, 0, 0, [[0, '#a778ff'], [1, G4.shoeS]]); c.fill(); stroke(10);
    c.beginPath(); c.moveTo(-38, -14); c.lineTo(68, -14); c.lineTo(68, 4); c.quadraticCurveTo(15, 10, -38, 4); c.closePath(); c.fillStyle = lg(0, -14, 0, 6, [[0, '#fff'], [1, G4.soleS]]); c.fill(); stroke(8);
    c.beginPath(); c.moveTo(34, -18); c.bezierCurveTo(48, -40, 62, -28, 66, -14); c.fillStyle = '#fff'; c.fill(); stroke(7);
    c.beginPath(); c.ellipse(-8, -40, 10, 4, -0.3, 0, 7); c.fillStyle = 'rgba(255,255,255,0.7)'; c.fill();
    c.restore();
  }
  // ---- helper: jelly limb (tube) with gradient volume
  const tube = (x0, y0, x1, y1, w, back) => {
    const mx = (x0 + x1) / 2 + (y1 - y0) * 0.12, my = (y0 + y1) / 2 - (x1 - x0) * 0.12;
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.lineWidth = w + 14; c.strokeStyle = I; c.stroke();
    c.lineWidth = w; c.strokeStyle = lg(x0, y0 - w, x1, y1 + w, back ? [[0, '#2a9d4b'], [1, '#157a42']] : [[0, '#7bea62'], [0.5, '#3dc04b'], [1, '#1c8a46']]); c.stroke();
    c.beginPath(); c.moveTo(x0 + (y1 - y0) * 0.02, y0 - w * 0.25); c.quadraticCurveTo(mx, my - w * 0.25, x1, y1 - w * 0.25); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,0.65)'; c.stroke();
  };
  const ball = (x, y, r, back) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = rg(x - r * 0.35, y - r * 0.4, 1, x, y, r * 1.1, back ? [[0, '#4fc060'], [1, '#157a42']] : [[0, '#c4ffa0'], [0.45, '#48cc4e'], [1, '#1a8a46']]); c.fill(); stroke(8); c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.42, r * 0.28, r * 0.17, -0.6, 0, 7); c.fillStyle = 'rgba(255,255,255,0.9)'; c.fill(); };
  // ---- left flipper (behind body)
  const offRoot = D(...U4(76, 548)); const offLen = P.hey ? 70 : 46;
  const offHand = [offRoot[0] + Math.cos(P.offA) * offLen, offRoot[1] + Math.sin(P.offA) * offLen];
  tube(offRoot[0], offRoot[1], offHand[0], offHand[1], 22, true);
  // ---- leaf tufts behind the cap (drawn first, cap covers their roots)
  const capA = U4(245, 262), capP = D(capA[0], capA[1]);
  // ---- BODY
  c.save(); bodyPath(); c.clip();
  c.fillStyle = rg(bcx - bw * 0.22, miny + bh * 0.38, 0, bcx, miny + bh * 0.55, Math.max(bw * 0.8, bh * 0.62), [[0, '#c4ffa0'], [0.22, '#6ae857'], [0.55, '#33bb4b'], [0.82, '#17894a'], [1, '#0e5f40']]); c.fillRect(minx - 40, miny - 40, bw + 80, bh + 80);
  // subsurface glow near the base (light travelling through the jelly) + lighter translucent core
  c.fillStyle = rg(bcx + bw * 0.08, maxy - bh * 0.22, 0, bcx + bw * 0.08, maxy - bh * 0.22, bw * 0.5, [[0, 'rgba(240,255,110,0.62)'], [0.5, 'rgba(190,255,100,0.25)'], [1, 'rgba(190,255,100,0)']]); c.fillRect(minx - 40, miny - 40, bw + 80, bh + 80);
  c.fillStyle = rg(bcx, miny + bh * 0.52, 0, bcx, miny + bh * 0.52, bw * 0.34, [[0, 'rgba(215,255,185,0.42)'], [1, 'rgba(215,255,185,0)']]); c.fillRect(minx - 40, miny - 40, bw + 80, bh + 80);
  // AO at the base + soft inner edge shading
  c.fillStyle = lg(0, maxy, 0, maxy - bh * 0.3, [[0, 'rgba(4,50,56,0.55)'], [1, 'rgba(4,50,56,0)']]); c.fillRect(minx - 40, miny - 40, bw + 80, bh + 80);
  bodyPath(); c.lineWidth = 34; c.strokeStyle = 'rgba(6,80,60,0.38)'; c.stroke();
  // rim light on the lower right + top-left kiss of light
  bodyPath(); c.lineWidth = 18; c.strokeStyle = lg(bcx - bw * 0.1, 0, maxx, 0, [[0, 'rgba(150,255,225,0)'], [0.7, 'rgba(150,255,225,0.0)'], [1, 'rgba(170,255,235,0.9)']]); c.stroke();
  bodyPath(); c.lineWidth = 12; c.strokeStyle = lg(0, miny, 0, miny + bh * 0.5, [[0, 'rgba(215,255,170,0.9)'], [1, 'rgba(215,255,170,0)']]); c.stroke();
  c.restore();
  // glossy specular window on the upper-left + dots (inset copy of the left contour)
  const cen = [bcx, miny + bh * 0.55];
  const inset = (p, k) => [p[0] + (cen[0] - p[0]) * k, p[1] + (cen[1] - p[1]) * k];
  const L = [pts[23], pts[22], pts[21], pts[20]].map(p => inset(p, 0.16));
  c.save(); bodyPath(); c.clip();
  c.beginPath(); c.moveTo(L[0][0], L[0][1]); c.bezierCurveTo(L[1][0], L[1][1], L[2][0], L[2][1], L[3][0], L[3][1]);
  c.lineWidth = 16; c.strokeStyle = lg(0, L[0][1], 0, L[3][1], [[0, 'rgba(255,255,255,0)'], [0.25, 'rgba(255,255,255,0.85)'], [0.8, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]); c.stroke();
  c.beginPath(); c.ellipse(L[0][0] + 20, L[0][1] + 6, 9, 5, 0.9, 0, 7); c.fillStyle = 'rgba(255,255,255,0.95)'; c.fill();
  c.beginPath(); c.arc(L[3][0] + 6, L[3][1] + 30, 5, 0, 7); c.fillStyle = 'rgba(255,255,255,0.8)'; c.fill();
  // jelly bubbles inside
  for (const [bxk, byk, br] of [[0.2, 0.24, 11], [0.3, 0.36, 6], [-0.05, 0.14, 5], [0.14, 0.12, 4]]) { const bx = bcx + bw * bxk, by = maxy - bh * byk; c.beginPath(); c.arc(bx, by, br, 0, 7); c.fillStyle = 'rgba(255,255,255,0.1)'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = 'rgba(255,255,255,0.4)'; c.stroke(); c.beginPath(); c.arc(bx - br * 0.35, by - br * 0.4, br * 0.28, 0, 7); c.fillStyle = 'rgba(255,255,255,0.95)'; c.fill(); }
  c.restore();
  bodyPath(); stroke(10.5);
  // ---- FACE (features follow the jelly deformation, damped)
  // eyes
  c.save(); frame(...U4(210, 396), 0.6); c.translate(0, 0);
  const eye = (ex, ey, rx, ry, rot) => { c.save(); c.translate(ex, ey); c.rotate(rot + (P.frown ? (ex < 0 ? 0.25 : -0.25) : 0)); c.beginPath(); c.ellipse(0, 0, rx, ry * (P.frown ? 0.7 : 1), 0, 0, 7); c.fillStyle = rg(-rx * 0.3, -ry * 0.4, 1, 0, 0, ry * 1.2, [[0, '#4b5470'], [0.5, '#161a28'], [1, '#07090f']]); c.fill(); stroke(5); c.beginPath(); c.ellipse(-rx * 0.3, -ry * 0.38, rx * 0.34, ry * 0.26, -0.5, 0, 7); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.arc(rx * 0.3, ry * 0.35, rx * 0.12, 0, 7); c.fillStyle = 'rgba(255,255,255,0.7)'; c.fill(); c.restore(); };
  const e1 = U4(165, 410), e2 = U4(252, 382), ea = U4(210, 396);
  eye(e1[0] - ea[0], e1[1] - ea[1], 13, 15, 0); eye(e2[0] - ea[0], e2[1] - ea[1], 16, 11, -0.28);
  if (P.frown) { c.beginPath(); c.moveTo(e1[0] - ea[0] - 18, e1[1] - ea[1] - 22); c.lineTo(e1[0] - ea[0] + 14, e1[1] - ea[1] - 32); c.moveTo(e2[0] - ea[0] - 18, e2[1] - ea[1] - 30); c.lineTo(e2[0] - ea[0] + 18, e2[1] - ea[1] - 24); stroke(7); }
  c.restore();
  // mouth: "[" grin + long smile
  c.save(); const ma = U4(250, 640); frame(ma[0], ma[1], 0.7);
  const TL = [-120 - ma[0], -199 - ma[1]], R = [78 - ma[0], -155 - ma[1]], BL = [-117 - ma[0], -168 - ma[1] + P.mouth * 30], o = P.mouth;
  if (P.frown) {
    c.beginPath(); c.moveTo(TL[0], TL[1] + 22); c.quadraticCurveTo(-10 - ma[0], -222 - ma[1], 76 - ma[0], -168 - ma[1]); c.quadraticCurveTo(-10 - ma[0], -196 - ma[1], TL[0], TL[1] + 40); c.closePath();
    c.fillStyle = G4.mouth; c.fill(); stroke(8);
    c.beginPath(); c.moveTo(TL[0] - 14, TL[1] + 20); c.lineTo(TL[0], TL[1] + 22); c.moveTo(TL[0] - 14, TL[1] + 40); c.lineTo(TL[0], TL[1] + 40); stroke(10);
  } else {
    const mp = () => { c.beginPath(); c.moveTo(TL[0], TL[1]); c.quadraticCurveTo(-10 - ma[0], -178 - ma[1], R[0], R[1]); c.bezierCurveTo(52 - ma[0], -146 - ma[1] + o * 34, -60 - ma[0], -142 - ma[1] + o * 40, BL[0], BL[1]); c.closePath(); };
    mp(); c.fillStyle = lg(0, TL[1], 0, BL[1] + 30, [[0, '#2a0a1c'], [1, '#5c1633']]); c.fill();
    c.save(); mp(); c.clip();
    c.beginPath(); c.moveTo(TL[0] - 10, TL[1] - 4); c.quadraticCurveTo(-10 - ma[0], -178 - ma[1], R[0] + 8, R[1] - 6); c.lineTo(R[0] + 8, R[1] + 10); c.quadraticCurveTo(-10 - ma[0], -164 - ma[1], TL[0] - 10, TL[1] + 12); c.closePath(); c.fillStyle = lg(0, TL[1], 0, TL[1] + 22, [[0, '#fff'], [1, '#d8d6f0']]); c.fill();
    if (o > 0.3) { c.beginPath(); c.ellipse(-14 - ma[0], -118 - ma[1] + o * 14, 34, 9 + o * 10, -0.08, 0, 7); c.fillStyle = lg(0, -130 - ma[1], 0, -100 - ma[1], [[0, '#ff98ad'], [1, G4.tongue]]); c.fill(); }
    c.restore(); mp(); stroke(7);
    c.beginPath(); c.moveTo(TL[0] - 16, TL[1] - 1); c.lineTo(TL[0] + 2, TL[1]); c.moveTo(BL[0] - 16, BL[1] + 1); c.lineTo(BL[0] + 2, BL[1]); stroke(11);
    c.beginPath(); c.moveTo(R[0] + 2, R[1] - 3); c.quadraticCurveTo(R[0] + 14, R[1] - 6, R[0] + 16, R[1] - 18); stroke(7); // dimple
  }
  c.restore();
  // ---- NOSE: very long thin pointy cone from the lower-left of the face to up-right
  c.save(); const na = U4(190, 540); frame(na[0], na[1], 0.4); c.rotate(-0.66 + P.nose);
  const NL = 289, NW = 20;
  const nosePath = () => { c.beginPath(); c.moveTo(-10, -NW); c.quadraticCurveTo(NL * 0.5, -NW * 0.5, NL, 0); c.quadraticCurveTo(NL * 0.5, NW * 0.62, -10, NW); c.quadraticCurveTo(-30, 0, -10, -NW); c.closePath(); };
  nosePath(); c.fillStyle = lg(0, -NW, 0, NW, [[0, '#c4ffa0'], [0.3, '#5ce053'], [0.7, '#2fb449'], [1, '#14774a']]); c.fill();
  c.save(); nosePath(); c.clip(); c.beginPath(); c.moveTo(0, NW * 0.5); c.quadraticCurveTo(NL * 0.5, NW * 0.28, NL, 2); c.lineTo(NL, NW * 2); c.lineTo(0, NW * 2); c.fillStyle = 'rgba(8,80,60,0.28)'; c.fill();
  c.beginPath(); c.moveTo(14, -NW * 0.58); c.quadraticCurveTo(NL * 0.42, -NW * 0.42, NL * 0.8, -3); c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,0.85)'; c.stroke();
  c.beginPath(); c.moveTo(NL * 0.12, NW * 0.58); c.quadraticCurveTo(NL * 0.5, NW * 0.36, NL * 0.88, 2); c.lineWidth = 4; c.strokeStyle = 'rgba(170,255,235,0.8)'; c.stroke(); c.restore();
  nosePath(); stroke(9.5);
  c.restore();
  // ---- CAP (contrasting sunny orange, purple band) + leaf tufts
  c.save(); frame(capA[0], capA[1] + 4, 0.55); c.rotate(-0.08 + P.capR);
  const blade = (bx, by, ang, len, w) => { c.save(); c.translate(bx, by); c.rotate(ang); c.beginPath(); c.moveTo(0, -w); c.quadraticCurveTo(len * 0.6, -w * 1.1, len, 0); c.quadraticCurveTo(len * 0.5, w * 0.9, 0, w); c.closePath(); c.fillStyle = lg(0, -w, 0, w, [[0, '#a8f57e'], [1, '#1f9a46']]); c.fill(); stroke(7); c.beginPath(); c.moveTo(6, -w * 0.4); c.quadraticCurveTo(len * 0.5, -w * 0.45, len * 0.8, -1); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,0.8)'; c.stroke(); c.restore(); };
  blade(44, -92, -1.35 + P.ant * 0.35, 56, 9); blade(62, -84, -0.5 + P.ant * 0.3, 54, 8.5);
  const dome = () => { c.beginPath(); c.moveTo(-84, 8); c.bezierCurveTo(-90, -58, -52, -102, 2, -102); c.bezierCurveTo(54, -102, 94, -66, 92, 8); c.closePath(); };
  // brim (flat, pointing right), under the dome
  c.beginPath(); c.moveTo(40, -10); c.lineTo(150, -9); c.quadraticCurveTo(164, -2, 148, 10); c.lineTo(30, 16); c.closePath(); c.fillStyle = lg(0, -10, 0, 16, [[0, '#ffb62e'], [1, '#c8540f']]); c.fill(); stroke(8.5);
  c.beginPath(); c.moveTo(56, -4); c.lineTo(138, -4); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,0.7)'; c.stroke();
  dome(); c.fillStyle = rg(-34, -66, 2, -6, -40, 128, [[0, G4.cap[0]], [0.3, G4.cap[1]], [0.75, G4.cap[2]], [1, G4.cap[3]]]); c.fill();
  c.save(); dome(); c.clip();
  c.beginPath(); c.moveTo(-70, -30); c.bezierCurveTo(-72, -72, -40, -92, -6, -94); c.lineWidth = 12; c.strokeStyle = lg(-70, -30, 0, -94, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,0.8)'], [1, 'rgba(255,255,255,0.1)']]); c.stroke();
  c.beginPath(); c.moveTo(34, -90); c.lineTo(34, 6); c.lineWidth = 3; c.strokeStyle = 'rgba(160,60,0,0.35)'; c.stroke(); // seam
  c.beginPath(); c.moveTo(-8, -100); c.lineTo(-8, 6); c.stroke();
  c.restore(); dome(); stroke(9.5);
  // button + shaded band
  c.beginPath(); c.ellipse(2, -100, 7, 4, 0, 0, 7); c.fillStyle = '#ffd25a'; c.fill(); stroke(4);
  c.beginPath(); c.moveTo(-86, -2); c.quadraticCurveTo(0, -12, 94, -4); c.lineTo(94, 16); c.quadraticCurveTo(0, 22, -86, 18); c.closePath(); c.fillStyle = lg(0, -10, 0, 20, [[0, G4.capBand[0]], [0.45, G4.capBand[1]], [1, G4.capBand[2]]]); c.fill(); stroke(8.5);
  c.beginPath(); c.moveTo(-70, 2); c.quadraticCurveTo(0, -5, 80, 0); c.lineWidth = 3.5; c.strokeStyle = 'rgba(255,255,255,0.55)'; c.stroke();
  c.restore();
  // sweat drop on a miss
  if (P.sweat) { const sp = D(...U4(110, 330)); c.save(); c.translate(sp[0] - 18, sp[1]); c.beginPath(); c.moveTo(0, -26); c.quadraticCurveTo(18, 0, 10, 10); c.quadraticCurveTo(0, 20, -10, 10); c.quadraticCurveTo(-18, 0, 0, -26); c.closePath(); c.fillStyle = lg(-10, -20, 10, 14, [[0, '#d8f6ff'], [1, '#5ec4f0']]); c.fill(); stroke(5); c.beginPath(); c.ellipse(-3, 3, 3, 6, 0.3, 0, 7); c.fillStyle = '#fff'; c.fill(); c.restore(); }
  // ---- flipper hand (peace sign when taunting) drawn over the body edge
  if (P.hey) { c.save(); c.translate(offHand[0], offHand[1]); c.rotate(P.offA + Math.PI / 2); for (const fx of [-9, 9]) { c.beginPath(); c.roundRect(fx - 7, -40, 14, 36, 7); c.fillStyle = lg(fx - 7, 0, fx + 7, 0, [[0, '#9cf47c'], [1, '#27a047']]); c.fill(); stroke(6); } ball(0, 0, 18, false); c.restore(); }
  else ball(offHand[0], offHand[1], 14, true);
  // ---- right arm + BIG MIC (like the sketch)
  const mRoot = D(...U4(432, 492)), mLen = 74 * P.micR;
  const mHand = [mRoot[0] + Math.cos(P.micA) * mLen, mRoot[1] + Math.sin(P.micA) * mLen];
  tube(mRoot[0], mRoot[1], mHand[0], mHand[1], 22, false);
  c.save(); c.translate(mHand[0] + 8, mHand[1] + 6); c.rotate(P.micT);
  const hp = () => { c.beginPath(); c.roundRect(-18, -34, 36, 104, 15); };
  hp(); c.fillStyle = lg(-18, 0, 18, 0, [[0, '#4a4e66'], [0.35, '#1c1e2b'], [1, '#07080e']]); c.fill(); stroke(7);
  c.beginPath(); c.roundRect(-11, -20, 6, 70, 3); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fill();
  c.beginPath(); c.roundRect(-20, -38, 40, 14, 5); c.fillStyle = lg(0, -38, 0, -24, [[0, '#d7dbea'], [1, '#6b7090']]); c.fill(); stroke(6);
  c.beginPath(); c.arc(0, -72, 40, 0, 7); c.fillStyle = rg(-14, -86, 2, 0, -72, 46, [[0, '#6a6f8c'], [0.5, '#262836'], [1, '#0b0c14']]); c.fill(); stroke(8);
  c.save(); c.beginPath(); c.arc(0, -72, 36, 0, 7); c.clip(); c.lineWidth = 3.2; c.strokeStyle = 'rgba(190,196,225,0.75)';
  for (let k = -36; k <= 36; k += 12) { c.beginPath(); c.moveTo(k, -110); c.lineTo(k, -34); c.stroke(); c.beginPath(); c.moveTo(-40, -72 + k); c.lineTo(40, -72 + k); c.stroke(); }
  c.beginPath(); c.ellipse(-14, -90, 11, 6, -0.6, 0, 7); c.fillStyle = 'rgba(255,255,255,0.85)'; c.fill(); c.restore();
  c.restore();
  ball(mHand[0] - 2, mHand[1] + 4, 19, false);
}
if (typeof module !== 'undefined') module.exports = { slPose, slDraw, G4 };
