// WORLDS FUNKIN' - Glubbb v3, drawn 100% with canvas paths (no AI), in the style of the base-game FNF sprites:
// thick black outlines, bright flat fills, one hard cel-shadow tone, small white highlights, chunky proportions.
// Design kept from Alejandro's drawing: green teardrop body, LONG POINTY NOSE, two antennae, shades, headphones, mic, C-bracket grin.
// Local coordinates: origin = between the feet on the ground, y up is negative. Character faces RIGHT.
const GL = {
  ink: '#0b0b12', green: '#55dd4f', greenS: '#249a3f', greenL: '#b6ff8c',
  shade: '#15151f', shadeL: '#3b3d5c', phone: '#3c3f58', phoneS: '#23253a', phoneL: '#7b80a8', accent: '#ff4fb0',
  mouth: '#3a0d22', tongue: '#ff6f8e', teeth: '#ffffff', shoe: '#8a4dff', shoeS: '#5a2fc4', sole: '#ffffff', soleS: '#c9c4e8', lace: '#ffffff',
  mic: '#22232f', micL: '#5a5d78', micGrid: '#0b0b12',
};
function glPose(name) {
  const P = { sx: 1, sy: 1, rot: 0, dx: 0, dy: 0, nose: 0, mouth: 0.25, micA: -0.9, micR: 1, offA: 2.6, frown: 0, sweat: 0, legs: 0, head: 0, hey: 0, ant: 0 };
  const set = o => Object.assign(P, o);
  switch (name) {
    case 'idle0': set({ sx: 1.05, sy: 0.94, dy: 6, ant: 0.25 }); break;
    case 'idle1': set({ sx: 1.02, sy: 0.98, dy: 2, ant: 0.12 }); break;
    case 'idle2': set({ sx: 0.99, sy: 1.015, dy: -1, ant: -0.06 }); break;
    case 'idle3': set({ sx: 1, sy: 1, ant: 0 }); break;
    case 'left0': set({ sx: 1.13, sy: 0.9, rot: -0.24, dx: -26, nose: -0.08, mouth: 1, micA: -1.2, micR: 1.05, offA: 3.1, legs: -1, ant: 0.5 }); break;
    case 'left1': set({ sx: 1.07, sy: 0.95, rot: -0.19, dx: -20, nose: -0.06, mouth: 0.85, micA: -1.15, micR: 1.0, offA: 3.05, legs: -1, ant: 0.3 }); break;
    case 'right0': set({ sx: 1.13, sy: 0.9, rot: 0.24, dx: 26, nose: 0.12, mouth: 1, micA: -0.3, micR: 1.05, offA: 2.9, legs: 1, ant: -0.5 }); break;
    case 'right1': set({ sx: 1.07, sy: 0.95, rot: 0.19, dx: 20, nose: 0.09, mouth: 0.85, micA: -0.32, micR: 1.0, offA: 2.85, legs: 1, ant: -0.3 }); break;
    case 'up0': set({ sx: 0.86, sy: 1.17, dy: -26, rot: -0.04, nose: -0.22, mouth: 1, micA: -1.45, micR: 1.25, offA: 2.2, head: -0.1, ant: -0.45 }); break;
    case 'up1': set({ sx: 0.9, sy: 1.11, dy: -18, rot: -0.03, nose: -0.17, mouth: 0.85, micA: -1.42, micR: 1.2, offA: 2.25, head: -0.07, ant: -0.3 }); break;
    case 'down0': set({ sx: 1.2, sy: 0.8, dy: 16, nose: 0.3, mouth: 1, micA: 1.0, micR: 1.0, offA: 2.3, legs: 2, ant: 0.7 }); break;
    case 'down1': set({ sx: 1.14, sy: 0.85, dy: 11, nose: 0.24, mouth: 0.85, micA: 0.95, micR: 0.95, offA: 2.35, legs: 2, ant: 0.45 }); break;
    case 'leftmiss': set({ sx: 1.04, sy: 0.93, rot: -0.14, dx: -14, nose: 0.25, mouth: 0.5, frown: 1, sweat: 1, micA: 1.3, micR: 0.95, offA: 1.6, ant: 0.9 }); break;
    case 'rightmiss': set({ sx: 1.04, sy: 0.93, rot: 0.14, dx: 14, nose: 0.3, mouth: 0.5, frown: 1, sweat: 1, micA: 0.2, micR: 0.95, offA: 2.8, ant: 0.9 }); break;
    case 'upmiss': set({ sx: 0.97, sy: 1.03, dy: -6, nose: 0.2, mouth: 0.5, frown: 1, sweat: 1, micA: -1.1, micR: 0.95, offA: 2.3, ant: 0.8 }); break;
    case 'downmiss': set({ sx: 1.08, sy: 0.88, dy: 10, nose: 0.4, mouth: 0.5, frown: 1, sweat: 1, micA: 0.9, micR: 0.95, offA: 2.0, ant: 1 }); break;
    case 'hey0': set({ sx: 0.92, sy: 1.1, dy: -16, nose: -0.2, mouth: 1, micA: -1.25, micR: 1.25, offA: -1.9, hey: 1, ant: -0.6 }); break;
    case 'hey1': set({ sx: 0.95, sy: 1.06, dy: -10, nose: -0.15, mouth: 0.9, micA: -1.2, micR: 1.2, offA: -1.95, hey: 1, ant: -0.4 }); break;
  }
  return P;
}
function glDraw(c, P, opts = {}) {
  const I = GL.ink, LW = 9;
  c.lineJoin = 'round'; c.lineCap = 'round';
  const hip = { x: 0, y: -92 };
  // body transform: scale + lean around the hips, then offset
  const M = new DOMMatrix().translate(P.dx, P.dy).translate(hip.x, hip.y).rotate(P.rot * 180 / Math.PI).scale(P.sx, P.sy).translate(-hip.x, -hip.y);
  const tp = (x, y) => { const p = M.transformPoint(new DOMPoint(x, y)); return [p.x, p.y]; };
  const stroke = (w = LW) => { c.lineWidth = w; c.strokeStyle = I; c.stroke(); };
  const fillStroke = (f, w = LW) => { c.fillStyle = f; c.fill(); stroke(w); };
  // ---------- ground shadow
  if (!opts.noShadow) { c.save(); c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(0, 4, 118, 18, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
  // ---------- legs (feet fixed on the ground, hips follow the body)
  const spread = 44 + P.legs * 6;
  const feet = [[-spread, -26], [spread, -26]];
  const hips = [tp(-38, -96), tp(38, -96)];
  for (let i = 0; i < 2; i++) {
    const [fx, fy] = feet[i], [hx, hy] = hips[i];
    c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo((hx + fx) / 2 + (i ? 10 : -10), (hy + fy) / 2, fx, fy);
    c.lineWidth = 30; c.strokeStyle = I; c.stroke(); c.lineWidth = 15; c.strokeStyle = GL.green; c.stroke();
  }
  // sneakers (purple, white soles): chunky, base-FNF style
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1, x = feet[i][0];
    c.save(); c.translate(x, 0); c.scale(s, 1);
    c.beginPath(); c.moveTo(-34, -8); c.bezierCurveTo(-40, -40, -14, -54, 10, -50); c.bezierCurveTo(40, -46, 64, -30, 66, -10); c.lineTo(66, 0); c.lineTo(-36, 0); c.closePath();
    fillStroke(GL.shoe);
    c.save(); c.clip(); c.fillStyle = GL.shoeS; c.fillRect(-40, -60, 30, 70); c.restore();
    c.beginPath(); c.moveTo(-34, -8); c.bezierCurveTo(-40, -40, -14, -54, 10, -50); c.bezierCurveTo(40, -46, 64, -30, 66, -10); c.lineTo(66, 0); c.lineTo(-36, 0); c.closePath(); stroke();
    c.beginPath(); c.moveTo(-38, -14); c.lineTo(68, -14); c.lineTo(68, 4); c.quadraticCurveTo(15, 10, -38, 4); c.closePath(); fillStroke(GL.sole, 7);
    c.beginPath(); c.moveTo(-36, -2); c.quadraticCurveTo(15, 4, 66, -2); c.lineWidth = 5; c.strokeStyle = GL.soleS; c.stroke();
    c.beginPath(); c.moveTo(34, -18); c.bezierCurveTo(48, -40, 62, -28, 66, -14); fillStroke(GL.sole, 6); // toe cap
    c.lineWidth = 5; c.strokeStyle = GL.lace; for (const lx of [2, 14, 26]) { c.beginPath(); c.moveTo(lx - 6, -44 + lx * 0.15); c.lineTo(lx + 8, -38 + lx * 0.15); c.stroke(); }
    c.restore();
  }
  // ---------- body group
  c.save(); c.setTransform(c.getTransform().multiply(M));
  const bodyPath = () => { c.beginPath(); c.moveTo(-16, -404); c.bezierCurveTo(40, -384, 130, -292, 130, -196); c.bezierCurveTo(130, -112, 72, -78, 2, -78); c.bezierCurveTo(-74, -78, -126, -118, -124, -202); c.bezierCurveTo(-122, -292, -68, -372, -16, -404); c.closePath(); };
  // off arm (behind body)
  const arm = (ox, oy, ang, len, behind) => {
    const hx = ox + Math.cos(ang) * len, hy = oy + Math.sin(ang) * len, mx = ox + Math.cos(ang) * len * 0.5 + Math.sin(ang) * 14, my = oy + Math.sin(ang) * len * 0.5 - Math.cos(ang) * 14;
    c.beginPath(); c.moveTo(ox, oy); c.quadraticCurveTo(mx, my, hx, hy); c.lineWidth = 28; c.strokeStyle = I; c.stroke(); c.lineWidth = 13; c.strokeStyle = behind ? GL.greenS : GL.green; c.stroke();
    return [hx, hy];
  };
  const offLen = P.hey ? 88 : (P.offA > 2.95 ? 96 : 78);
  const offHand = arm(-108, -168, P.offA, offLen, true);
  // antennae (behind the headphone band)
  const antenna = (bx, by, a, len) => {
    const tx = bx + Math.sin(a) * len, ty = by - Math.cos(a) * len;
    c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + Math.sin(a) * len * 0.3 + (bx < 0 ? -18 : 18), by - len * 0.6, tx, ty);
    c.lineWidth = 16; c.strokeStyle = I; c.stroke(); c.lineWidth = 6; c.strokeStyle = GL.greenS; c.stroke();
    c.beginPath(); c.arc(tx, ty, 15, 0, Math.PI * 2); fillStroke(GL.green, 7);
    c.beginPath(); c.arc(tx + 4, ty + 4, 9, 0.2, 1.9); c.lineWidth = 5; c.strokeStyle = GL.greenS; c.stroke();
    c.beginPath(); c.arc(tx - 5, ty - 5, 4, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill();
  };
  antenna(-40, -380, -0.42 + P.ant * 0.35, 86);
  antenna(6, -396, 0.2 + P.ant * 0.3, 92);
  // body: base, hard cel shadow (lower-right crescent), highlight
  bodyPath(); c.fillStyle = GL.greenS; c.fill();
  c.save(); bodyPath(); c.clip();
  c.translate(-30, -20); c.scale(0.97, 0.97); bodyPath(); c.fillStyle = GL.green; c.fill(); c.restore();
  c.save(); bodyPath(); c.clip();
  c.beginPath(); c.ellipse(-74, -286, 22, 52, 0.45, 0, Math.PI * 2); c.fillStyle = GL.greenL; c.fill();
  c.beginPath(); c.ellipse(-92, -186, 7, 18, 0.25, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.globalAlpha = 0.9; c.fill(); c.globalAlpha = 1;
  c.restore();
  bodyPath(); stroke(11);
  // headphones: band over the head, big cups on both sides
  c.save(); c.translate(0, -200); c.rotate(P.head); c.translate(0, 200);
  c.beginPath(); c.moveTo(-124, -236); c.bezierCurveTo(-136, -424, 118, -444, 126, -256);
  c.lineWidth = 34; c.strokeStyle = I; c.stroke(); c.lineWidth = 20; c.strokeStyle = GL.phone; c.stroke();
  c.beginPath(); c.moveTo(-114, -268); c.bezierCurveTo(-118, -408, 102, -426, 112, -286); c.lineWidth = 5; c.strokeStyle = GL.phoneL; c.stroke();
  const cup = (x, y, w, h, back) => {
    c.beginPath(); c.ellipse(x, y, w, h, 0, 0, Math.PI * 2); fillStroke(back ? GL.phoneS : GL.phone, 9);
    c.beginPath(); c.ellipse(x + (back ? 4 : -4), y, w * 0.55, h * 0.62, 0, 0, Math.PI * 2); fillStroke(GL.phoneS, 6);
    c.beginPath(); c.ellipse(x + (back ? 4 : -4), y, w * 0.24, h * 0.28, 0, 0, Math.PI * 2); c.fillStyle = GL.accent; c.fill();
    c.beginPath(); c.ellipse(x - w * 0.35, y - h * 0.45, w * 0.18, h * 0.12, -0.6, 0, Math.PI * 2); c.fillStyle = GL.phoneL; c.fill();
  };
  cup(124, -244, 26, 46, true);
  cup(-126, -226, 34, 56, false);
  // shades (left of the nose, the nose crosses over the right lens)
  c.save(); c.translate(-30, -258); c.rotate(-0.12);
  const lens = (x, w) => { c.beginPath(); c.moveTo(x, -22); c.lineTo(x + w, -24); c.quadraticCurveTo(x + w + 4, 14, x + w * 0.55, 20); c.quadraticCurveTo(x + 4, 20, x, -22); c.closePath(); fillStroke(GL.shade, 8); };
  c.beginPath(); c.moveTo(-58, -16); c.lineTo(108, -20); c.lineWidth = 16; c.strokeStyle = I; c.stroke();
  lens(-66, 70); lens(24, 66);
  c.fillStyle = GL.shadeL; for (const lx of [-50, 40]) { c.beginPath(); c.moveTo(lx, -14); c.lineTo(lx + 18, -15); c.lineTo(lx + 6, 10); c.lineTo(lx - 6, 10); c.closePath(); c.fill(); }
  c.fillStyle = '#fff'; for (const lx of [-42, 48]) { c.beginPath(); c.ellipse(lx, -10, 5, 3, -0.3, 0, Math.PI * 2); c.fill(); }
  if (P.frown) { c.beginPath(); c.moveTo(-60, -40); c.lineTo(-10, -30); c.moveTo(30, -32); c.lineTo(84, -44); c.lineWidth = 8; c.strokeStyle = I; c.stroke(); }
  c.restore();
  // C-bracket grin
  c.save(); c.translate(-6, -142);
  const o = P.mouth, mh = 16 + o * 30;
  if (P.frown) { // wobbly frown, still with the bracket corner
    c.beginPath(); c.moveTo(-62, 4); c.quadraticCurveTo(0, -18 - o * 8, 70, 6); c.quadraticCurveTo(0, 6, -62, 22); c.closePath(); fillStroke(GL.mouth, 8);
    c.beginPath(); c.moveTo(-74, -12); c.lineTo(-62, -12); c.lineTo(-62, 26); c.lineTo(-74, 26); c.lineWidth = 9; c.strokeStyle = I; c.stroke();
  } else {
    c.beginPath(); c.moveTo(-62, -14); c.lineTo(-62, mh - 6); c.quadraticCurveTo(-30, mh + 10, 30, mh - 8); c.quadraticCurveTo(70, mh - 22, 84, -30); c.quadraticCurveTo(30, -8, -62, -14); c.closePath();
    c.fillStyle = GL.mouth; c.fill();
    c.save(); c.clip();
    c.beginPath(); c.moveTo(-70, -20); c.quadraticCurveTo(30, -2, 90, -40); c.lineTo(90, -4 + o * 4); c.quadraticCurveTo(30, 12 + o * 4, -70, 2 + o * 4); c.closePath(); c.fillStyle = GL.teeth; c.fill();
    if (o > 0.4) { c.beginPath(); c.ellipse(-4, mh + 2, 34, 12 + o * 6, -0.08, 0, Math.PI * 2); c.fillStyle = GL.tongue; c.fill(); }
    c.restore();
    c.beginPath(); c.moveTo(-62, -14); c.lineTo(-62, mh - 6); c.quadraticCurveTo(-30, mh + 10, 30, mh - 8); c.quadraticCurveTo(70, mh - 22, 84, -30); c.quadraticCurveTo(30, -8, -62, -14); c.closePath(); stroke(8);
    // the bracket: serifs sticking out left of the corner = his signature "[" grin
    c.beginPath(); c.moveTo(-84, -17); c.lineTo(-62, -14); c.moveTo(-62, mh - 6); c.lineTo(-84, mh - 3); c.lineWidth = 11; c.strokeStyle = I; c.stroke();
    c.beginPath(); c.moveTo(86, -32); c.quadraticCurveTo(96, -38, 98, -48); c.lineWidth = 8; c.stroke(); // dimple
  }
  c.restore();
  // THE NOSE: long pointy cone from the middle of the face up to the upper right
  c.save(); c.translate(26, -214); c.rotate(-0.72 + P.nose);
  const L = 214, W = 30;
  const nosePath = () => { c.beginPath(); c.moveTo(-6, -W); c.quadraticCurveTo(L * 0.5, -W * 0.62, L, 0); c.quadraticCurveTo(L * 0.5, W * 0.7, -6, W); c.quadraticCurveTo(-26, 0, -6, -W); c.closePath(); };
  nosePath(); c.fillStyle = GL.green; c.fill();
  c.save(); nosePath(); c.clip(); c.beginPath(); c.moveTo(-30, 6); c.quadraticCurveTo(L * 0.5, 8, L + 4, 2); c.lineTo(L + 4, 60); c.lineTo(-30, 60); c.closePath(); c.fillStyle = GL.greenS; c.fill();
  c.beginPath(); c.moveTo(10, -18); c.quadraticCurveTo(L * 0.4, -16, L * 0.72, -6); c.lineWidth = 6; c.strokeStyle = GL.greenL; c.stroke();
  c.beginPath(); c.ellipse(24, -14, 9, 4, -0.05, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); c.restore();
  nosePath(); stroke(10);
  c.beginPath(); c.moveTo(-4, -W + 4); c.quadraticCurveTo(-22, 0, -4, W - 4); c.lineWidth = 6; c.strokeStyle = GL.greenS; c.stroke(); // base crease
  c.restore();
  c.restore(); // head tilt
  // sweat drop on a miss
  if (P.sweat) { c.save(); c.translate(-118, -312); c.beginPath(); c.moveTo(0, -26); c.quadraticCurveTo(18, 0, 10, 10); c.quadraticCurveTo(0, 20, -10, 10); c.quadraticCurveTo(-18, 0, 0, -26); c.closePath(); fillStroke('#8fe3ff', 6); c.beginPath(); c.ellipse(-3, 4, 3, 6, 0.3, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); c.restore(); }
  // off hand (peace sign on taunt, round mitt otherwise)
  if (P.hey) {
    c.save(); c.translate(offHand[0], offHand[1]); c.rotate(P.offA + Math.PI / 2);
    for (const fx of [-9, 9]) { c.beginPath(); c.roundRect(fx - 8, -46, 16, 40, 8); fillStroke(GL.green, 7); }
    c.beginPath(); c.arc(0, 0, 20, 0, Math.PI * 2); fillStroke(GL.green, 8); c.restore();
  } else { c.beginPath(); c.arc(offHand[0], offHand[1], 19, 0, Math.PI * 2); fillStroke(GL.greenS, 8); }
  // mic arm (in front) + mic like BF's
  const micHand = arm(104, -164, P.micA, 92 * P.micR, false);
  c.save(); c.translate(micHand[0], micHand[1]); c.rotate(P.micA + Math.PI / 2 + (P.micA > 1.6 ? 0.5 : -0.25));
  c.beginPath(); c.roundRect(-11, -8, 22, 62, 8); fillStroke(GL.mic, 7);
  c.beginPath(); c.roundRect(-5, 4, 6, 40, 3); c.fillStyle = GL.micL; c.fill();
  c.beginPath(); c.arc(0, -30, 30, 0, Math.PI * 2); fillStroke(GL.mic, 8);
  c.save(); c.beginPath(); c.arc(0, -30, 26, 0, Math.PI * 2); c.clip(); c.lineWidth = 3; c.strokeStyle = GL.micL;
  for (let k = -30; k <= 30; k += 10) { c.beginPath(); c.moveTo(k, -60); c.lineTo(k, 0); c.stroke(); c.beginPath(); c.moveTo(-30, -30 + k); c.lineTo(30, -30 + k); c.stroke(); }
  c.beginPath(); c.ellipse(-10, -42, 8, 5, -0.6, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,0.8)'; c.fill(); c.restore();
  c.restore();
  c.beginPath(); c.arc(micHand[0], micHand[1], 21, 0, Math.PI * 2); fillStroke(GL.green, 8);
  c.beginPath(); c.arc(micHand[0] - 6, micHand[1] - 7, 5, 0, Math.PI * 2); c.fillStyle = GL.greenL; c.fill();
  c.restore(); // body group
}
if (typeof module !== 'undefined') module.exports = { glPose, glDraw, GL };
