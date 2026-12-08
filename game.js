'use strict';
// ===================== WORLDS FUNKIN' : GLUBBB WEEK =====================
const VW = 960, VH = 540, NAVY = '#1b1846', YEL = '#ffd23a';
const cv = document.getElementById('c'), g = cv.getContext('2d');
const Q = new URLSearchParams(location.search);
let IS_TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
let SC = 1, OX = 0, OY = 0, DPR = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth, h = window.innerHeight;
  SC = Math.min(w / VW, h / VH); OX = (w - VW * SC) / 2; OY = (h - VH * SC) / 2;
  cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR); cv.style.width = w + 'px'; cv.style.height = h + 'px';
}
window.addEventListener('resize', resize); resize();
// ---------- save
const SAVE = Object.assign({ weekBeaten: false, best: {}, offset: 0, downscroll: false }, JSON.parse(localStorage.getItem('wf_save') || '{}'));
// score keys are songId:diff (+':g' when playing as Glubbb). Build 13 added ERECT as diff 3 and moved NIGHTMARE to diff 4,
// so old ':3' bests (the old NIGHTMARE) move to ':4'. A flag makes this run once.
{ let moved = false; for (const k of Object.keys(SAVE.best || {})) {
    const m = k.match(/^(glubbb-glubbb)-night(?::(\d+))?(?::g)?$/);
    if (!m) continue;
    const nk = 'glubbb-glubbb:4' + (k.endsWith(':g') ? ':g' : '');
    const cur = SAVE.best[k]; const prev = SAVE.best[nk];
    if (!prev || (cur && cur.score > prev.score)) SAVE.best[nk] = cur;
    delete SAVE.best[k]; moved = true;
  } if (moved) try { localStorage.setItem('wf_save', JSON.stringify(SAVE)); } catch (e) {} }
if (SAVE.diffScale !== 13) {
  for (const k of Object.keys(SAVE.best || {})) {
    const m = k.match(/^([a-z0-9-]+):3(:g)?$/); if (!m) continue;
    const nk = m[1] + ':4' + (m[2] || ''), cur = SAVE.best[k], prev = SAVE.best[nk];
    if (!prev || (cur && cur.score > prev.score)) SAVE.best[nk] = cur;
    delete SAVE.best[k];
  }
  SAVE.diffScale = 13; try { localStorage.setItem('wf_save', JSON.stringify(SAVE)); } catch (e) {}
}
function save() { try { localStorage.setItem('wf_save', JSON.stringify(SAVE)); } catch (e) {} }
// ---------- text
function txt(s, x, y, size = 20, col = YEL, align = 'left', outline = NAVY, lw) {
  g.font = `900 ${size}px "Arial Black", "Arial Rounded MT Bold", Impact, sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (outline) { g.lineWidth = lw || Math.max(3, size / 4); g.strokeStyle = outline; g.strokeText(s, x, y); }
  g.fillStyle = col; g.fillText(s, x, y);
}
function rrect(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// ---------- characters
const CHARS = {
  bf: { name: 'BOYFRIEND', h: 270, faces: 'left', color: '#31b0e8', voice: 'bf' },
  glubbb: { name: 'GLUBBB', h: 318, faces: 'right', color: '#5fd35a', voice: 'glubbb' },
  leafy: { name: 'LEAFY.EXE', h: 330, faces: 'right', color: '#3ca836', voice: 'glubbb' }, // finale opponent: his Leafy drawing, Glubbb's voice
};
const DIRS = ['left', 'down', 'up', 'right'];
const LANE_COL = ['#c24b99', '#00d8ff', '#12fa05', '#f9393f'];
function poseImg(ch, pose) {
  const own = ART[ch + '_' + pose];
  if (own) return { img: own, fake: false };
  if (pose === 'miss' && ART[ch + '_idle']) return { img: tinted('miss_' + ch, ART[ch + '_idle'], 'rgba(90,40,170,.4)'), fake: true };
  return { img: ART[ch + '_idle'], fake: true };
}
// anim: {pose, t (perf seconds when set), until}.  FNF-style: idle bops on every beat (squash + alternating lean),
// a sing pose snaps in with an overshoot, holds (with a tiny shake while a hold note is held), then eases back to idle.
let BEATN = 0;
const MISSFX = {};
function drawChar(ch, x, y, face, anim, beatPh, now, hOverride) {
  const C = CHARS[ch]; const charH = hOverride || C.h; const live = anim && now < anim.until;
  let pose = live ? anim.pose : 'idle';
  if (ch === 'leafy' && !live && G && G.opp === 'leafy' && G.health > 0.8 && ART.leafy_miss) pose = 'miss'; // Leafy losing: his X-eyes drawing
  const flip = (C.faces === 'right' && face === 'left') || (C.faces === 'left' && face === 'right');
  if (flip && (pose === 'left' || pose === 'right')) pose = pose === 'left' ? 'right' : 'left'; // mirrored: swap sides
  if (ch === 'bf' && OFFBF.ok) return drawOfficialBF(C, x, y, flip, pose, live, anim, beatPh, now);
  if (ch === 'glubbb' && GLS.ok) return drawGlubbbSheet(C, x, y, flip, pose, live, anim, beatPh, now, charH);
  const pi = poseImg(ch, pose); if (!pi.img) return;
  if (ch === 'leafy' && ART.leafy_glitch && ((live && pose !== 'miss' && pose !== 'idle' && (now - anim.t < 0.07 || Math.floor(now * 23) % 9 === 0)) || Math.floor(now * 7) % 37 === 0)) pi.img = ART.leafy_glitch; // .exe glitch flicker
  const idle = ART[ch + '_idle'] || pi.img; const s = charH / idle.height;
  let sx = 1, sy = 1, rot = 0, dx = 0, dy = 0;
  const age = anim ? now - anim.t : 9, since = anim ? now - anim.until : 9; // since: time since the pose ended
  const pop = Math.exp(-age * 11), wob = Math.cos(age * 26);               // snap + overshoot
  if (live && pose !== 'idle') {
    const o = pop * wob;
    sx = 1 + 0.07 * o; sy = 1 - 0.05 * o;
    if (anim.hold) { dx += Math.sin(now * 90) * 1.6; dy += Math.cos(now * 70) * 1.2; }
    if (pose === 'miss' && ch !== 'bf') dx += Math.sin(age * 60) * 5 * Math.max(0, 1 - age * 2);
  } else if (since >= 0 && since < 0.22 && anim) { // ease back to idle: little settle bounce
    const e = since / 0.22; const o = (1 - e) * Math.cos(e * 9) * 0.045; sy = 1 + o; sx = 1 - o * 0.6;
  } else { // smooth FNF idle bop (Bopeebo/Philly style): cosine dip on the beat, alternate lean
    const dip = 0.5 + 0.5 * Math.cos(beatPh * Math.PI * 2); // 1 on the beat, 0 at mid-beat
    const side = BEATN % 2 ? 1 : -1;
    sy = 1 - 0.055 * dip; sx = 1 + 0.04 * dip; dy = 5 * dip; rot = 0.028 * side * dip;
  }
  if (pi.fake) {      // one drawing -> directional poses (nose stays attached: the whole drawing moves as one piece)
    const k = live ? Math.exp(-Math.max(0, age - 0.12) * 2.5) : 0, p = Math.exp(-age * 9);
    if (live && (pose === 'left' || pose === 'right')) { const d = pose === 'left' ? -1 : 1; rot = 0.16 * d * (0.7 + 0.5 * p) * (0.6 + 0.4 * k); dx += 20 * d * (0.6 + 0.6 * p); sx *= 1.05; }
    else if (live && pose === 'up') { sy *= 1 + 0.16 * (0.5 + p); sx *= 1 - 0.09 * (0.5 + p); dy -= 14 * (0.5 + p); rot = -0.04; }
    else if (live && pose === 'down') { sy *= 1 - 0.17 * (0.5 + p); sx *= 1 + 0.13 * (0.5 + p); dy += 4; }
    else if (live && pose === 'miss') { sy *= 0.94; rot = 0.1; }
    else if (live && pose === 'taunt') { dy -= 30 * Math.sin(Math.min(1, age * 3) * Math.PI); rot = -0.1 * Math.sin(age * 12); }
  } else if (live && pose === 'taunt') dy -= 20 * Math.sin(Math.min(1, age * 3) * Math.PI);
  if (C.float) dy += Math.sin(now * 2.2) * 8;
  g.save();
  g.fillStyle = 'rgba(12, 10, 28, 0.38)';
  g.beginPath(); g.ellipse(x, y + 3, charH * 0.30, charH * 0.055, 0, 0, 7); g.fill(); // contact shadow stays on the ground
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.translate(x + dx, y + dy); g.rotate(rot); g.scale((flip ? -1 : 1) * sx * s, sy * s);
  const body = (G && G.night && ch !== 'glubbb') ? moonlit(pi.img, 'moon_' + ch + '_' + pose) : pi.img;
  g.drawImage(body, -body.width / 2, -body.height);
  if (live && pose === 'miss' && ch === 'bf') { // purple flash like FNF's miss
    const f = Math.max(0, 1 - age * 2.2) * (Math.sin(age * 55) > -0.2 ? 1 : 0.35);
    if (f > 0.02) { const key = 'missfx_' + ch; const tc = MISSFX[key] || (MISSFX[key] = tinted(key, pi.img, 'rgba(128,40,210,.62)')); g.globalAlpha = f; g.drawImage(tc, -pi.img.width / 2, -pi.img.height); g.globalAlpha = 1; }
  }
  g.restore();
}
function moonlit(img, key) { // cool multiply, alpha stays 1 — never a transparent wash
  if (DERIVED[key]) return DERIVED[key];
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d');
  x.drawImage(img, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#d4dcff'; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0);
  return (DERIVED[key] = c);
}
// The real Boyfriend by the Funkin' Crew: Sparrow atlas frames at 24fps, with the base game's per-animation offsets (art.js loadOfficialBF)
function drawOfficialBF(C, x, y, flip, pose, live, anim, beatPh, now) {
  let key = 'idle';
  if (live) key = pose === 'taunt' ? 'hey' : pose === 'miss' ? ((flip ? ({ left: 'right', right: 'left' }[anim.dir] || anim.dir) : anim.dir) || 'left') + 'miss' : pose;
  const list = OFFBF.anims[key] || OFFBF.anims.idle; let fi;
  if (key === 'idle') fi = Math.min(list.length - 1, Math.floor(beatPh * (G && G.S ? G.S.beat : 0.47) * 24)); // one idle cycle per beat
  else { const age = now - anim.t; fi = Math.min(list.length - 1, Math.floor(age * 24)); if (anim.hold && key !== 'hey' && live && fi >= list.length - 1) fi = Math.max(0, list.length - 2 + (Math.floor(now * 24) % 2)); }
  const f = list[Math.max(0, Math.min(list.length - 1, fi | 0))] || list[0], s = C.h * 0.88 / OFFBF.base.h;
  g.save();
  g.fillStyle = 'rgba(12, 10, 28, 0.38)';
  g.beginPath(); g.ellipse(x, y + 3, C.h * 0.26, C.h * 0.05, 0, 0, 7); g.fill();
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.translate(x, y); g.scale((flip ? -1 : 1) * s, s);
  const px = f.dx - OFFBF.base.x, py = f.dy - OFFBF.base.y;
  g.drawImage(OFFBF.img, f.sx, f.sy, f.w, f.h, px, py, f.w, f.h);
  const tint = (col, a, k) => { let c = MISSFX[k]; if (!c) c = MISSFX[k] = mkc(f.w, f.h); const cx = c.getContext('2d'); cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, f.w, f.h); cx.drawImage(OFFBF.img, f.sx, f.sy, f.w, f.h, 0, 0, f.w, f.h); cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = col; cx.fillRect(0, 0, f.w, f.h); g.globalAlpha = a; g.drawImage(c, px, py); g.globalAlpha = 1; };
  if (live && pose === 'miss') { const age = now - anim.t, fl = Math.max(0, 1 - age * 2.2) * (Math.sin(age * 55) > -0.2 ? 1 : 0.35); if (fl > 0.02) tint('rgba(128,40,210,1)', 0.62 * fl, 'offmiss'); }
  if (G && G.night) tint('rgba(40,55,140,1)', 0.12, 'offnight'); // light cool wash, still opaque
  if (C.dim) tint('rgba(40,0,12,1)', C.dim, 'offdim'); // spectator BF in the dark back
  g.restore();
}
// Glubbb v3 sprite sheet: frames at 24fps like the base game, idle restarts on every beat, sing frames hit then hold
function drawGlubbbSheet(C, x, y, flip, pose, live, anim, beatPh, now, charH) {
  let key = 'idle';
  if (live) key = pose === 'taunt' ? 'hey' : pose === 'miss' ? ((flip ? ({ left: 'right', right: 'left' }[anim.dir] || anim.dir) : anim.dir) || 'left') + 'miss' : pose;
  const list = GLS.anims[key] || GLS.anims.idle; let fi = 0, pop = 0;
  const beat = G && G.S ? G.S.beat : 0.47;
  if (key === 'idle') fi = Math.floor(beatPh * beat * 24 / 1.5);
  else { const age = Math.max(0, now - anim.t); fi = Math.floor(age * 24 / 2); pop = Math.exp(-age * 12) * Math.cos(age * 30); }
  const f = list[Math.max(0, Math.min(list.length - 1, fi))];
  const s = (GLS.unit ? 0.455 : 0.49) * (charH / 318), sx = 1 + 0.05 * pop, sy = 1 - 0.035 * pop;
  g.save();
  g.fillStyle = 'rgba(12, 10, 28, 0.38)'; g.beginPath(); g.ellipse(x, y + 3, (GLS.unit ? GLS.shw * s : 64 * s / 0.49), (GLS.unit ? GLS.shh * s : 11 * s / 0.49), 0, 0, 7); g.fill();
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.translate(x, y); g.scale((flip ? -1 : 1) * s * sx, s * sy);
  const px = -GLS.ax - f.fx, py = -GLS.ay - f.fy;
  g.drawImage(GLS.img, f.sx, f.sy, f.w, f.h, px, py, f.w, f.h);
  const tint = (col, a, k) => { let c = MISSFX[k]; if (!c || c.width !== f.w) c = MISSFX[k] = mkc(f.w, f.h); const cx = c.getContext('2d'); cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, f.w, f.h); cx.drawImage(GLS.img, f.sx, f.sy, f.w, f.h, 0, 0, f.w, f.h); cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = col; cx.fillRect(0, 0, f.w, f.h); g.globalAlpha = a; g.drawImage(c, px, py); g.globalAlpha = 1; };
  if (live && pose === 'miss') { const age = now - anim.t, fl = Math.max(0, 1 - age * 2.2) * (Math.sin(age * 55) > -0.2 ? 1 : 0.35); if (fl > 0.02) tint('rgba(128,40,210,1)', 0.5 * fl, 'glmiss'); }
  if (G && G.night) tint('rgba(40,55,140,1)', 0.12, 'glnight');
  g.restore();
}
function drawIcon(ch, x, y, size, losing, flip) {
  const ic = iconFor(ch, losing); if (!ic) return;
  const im = ic.img, k = size / Math.max(im.width, im.height);
  g.save(); g.translate(x, y + (losing ? Math.sin(performance.now() / 40) * 2 : 0)); if (flip) g.scale(-1, 1);
  g.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k); g.restore();
}
// ---------- arrows
const ARROW_CACHE = {};
function arrowCanvas(lane, kind) { // kind: note | strum | press | confirm
  const key = lane + kind; if (ARROW_CACHE[key]) return ARROW_CACHE[key];
  const S = 64, c = document.createElement('canvas'); c.width = c.height = S + 16; const x = c.getContext('2d');
  x.translate(c.width / 2, c.height / 2); x.rotate([-Math.PI / 2, Math.PI, 0, Math.PI / 2][lane]);
  const P = [[0, -1], [0.92, -0.02], [0.42, -0.02], [0.42, 0.9], [-0.42, 0.9], [-0.42, -0.02], [-0.92, -0.02]];
  const path = sc => { x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a * sc, b * sc) : x.moveTo(a * sc, b * sc)); x.closePath(); };
  x.lineJoin = 'round';
  path(S * 0.46); x.lineWidth = 10; x.strokeStyle = NAVY; x.stroke();
  if (kind === 'strum') { // dark checkered receptor
    path(S * 0.46); x.save(); x.clip(); for (let i = -40; i < 40; i += 8) for (let j = -40; j < 40; j += 8) { x.fillStyle = ((i + j) / 8) % 2 ? '#2b2d48' : '#3c3f62'; x.fillRect(i, j, 8, 8); } x.restore();
    path(S * 0.46); x.lineWidth = 3; x.strokeStyle = '#8d93c9'; x.stroke();
  } else {
    const col = LANE_COL[lane]; path(S * 0.46); x.fillStyle = kind === 'press' ? shade(col, -0.35) : col; x.fill();
    if (kind !== 'press') { path(S * 0.3); x.fillStyle = 'rgba(255,255,255,.35)'; x.fill(); }
    if (kind === 'confirm') { path(S * 0.46); x.lineWidth = 4; x.strokeStyle = '#fff'; x.stroke(); }
  }
  return (ARROW_CACHE[key] = c);
}
function shade(hex, f) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255; const t = f < 0 ? 0 : 255, p = Math.abs(f); r = Math.round((t - r) * p + r); gg = Math.round((t - gg) * p + gg); b = Math.round((t - b) * p + b); return `rgb(${r},${gg},${b})`; }
// ---------- stage: layered code-drawn forest (forest.js)
function drawStage(si, camX, t, beatPh) {
  const art = ART['bg_song' + (si + 1)];
  if (art) { const k = Math.max(VW / art.width, VH / art.height) * 1.08; g.drawImage(art, -camX * 0.3 + (VW - art.width * k) / 2, (VH - art.height * k) / 2, art.width * k, art.height * k); return; }
  drawForest(si, camX, t, beatPh); // forest.js
}
// ---------- gameplay
const DIFFS = ['EASY', 'NORMAL', 'HARD', 'ERECT', 'NIGHTMARE'], DIFF_COL = ['#9cff6a', YEL, '#ff5a6a', '#ff9a3a', '#e050ff'];
const WIN = { sick: 0.05, good: 0.1, bad: 0.15, miss: 0.175 }; // build 13: a little wider (was 45/90/135/160 ms)
const PTS = { sick: 350, good: 200, bad: 50 };
const ACC = { sick: 1, good: 0.75, bad: 0.35 };
const TAUNT_COMBO = 10, TAUNT_WIN = 0.11;
let G = null; window.G = null;
function filterNotes(notes, diff, def) {
  const out = []; let lastO = -9, lastP = -9;
  for (const n of notes) {
    const st = n.bar * 16 + n.step, last = n.side === 'o' ? lastO : lastP;
    if (diff === 0 && !(n.step % 4 === 0 || n.hold) ) continue;
    if (diff === 0 && st - last < (def.simple ? 8 : 4)) continue;
    if (diff === 1 && n.step % 2 === 1 && !n.hold) continue;
    if (diff === 1 && st - last < 2) continue;
    out.push(Object.assign({}, n, { hit: false, missed: false, done: false }));
    if (n.side === 'o') lastO = st; else lastP = st;
  }
  return out;
}
// Build 13 "a bit easier": every chart (all 5 difficulties) loses ~17% of its tap notes. Holds always stay.
// First to go: the 2nd note of a chord, then 16th off-beats, then 8th off-beats, then on-beat notes, spread evenly through the song.
const THIN = 0.17;
function thinChart(notes, S) {
  const keep = new Set(notes);
  for (const side of ['o', 'p']) {
    const list = notes.filter(n => n.side === side); let need = Math.round(list.length * THIN);
    const pos = n => Math.round(n.t / S.sd), seen = new Set(), cls = [[], [], [], []];
    for (const n of list) { if (n.hold) continue; const p = pos(n);
      if (seen.has(p)) { cls[0].push(n); continue; } seen.add(p);
      cls[p % 2 ? 1 : p % 4 ? 2 : 3].push(n); }
    for (const c of cls) { if (need <= 0) break; const k = Math.min(need, c.length), m = c.length;
      for (let i = 0; i < m; i++) if (Math.floor((i + 1) * k / m) > Math.floor(i * k / m)) keep.delete(c[i]);
      need -= k; }
  }
  return notes.filter(n => keep.has(n));
}
function chartFor(S, def, diff, thin = true) {
  const raw = diff >= 3 ? enhanceChart(S, def, diff).map(n => Object.assign({}, n, { hit: false, missed: false, done: false })) : filterNotes(S.notes, diff, def);
  return thin ? thinChart(raw, S) : raw;
}
function noteCounts() { // for the build report: player-side notes before/after thinning
  const out = []; SONGS.forEach((d, i) => { const S = buildSong(d); for (let df = 0; df < 5; df++) { const a = chartFor(S, d, df, false), b = chartFor(S, d, df, true);
    out.push({ song: d.name, diff: DIFFS[df], before: a.filter(n => n.side === 'p').length, after: b.filter(n => n.side === 'p').length, oppBefore: a.filter(n => n.side === 'o').length, oppAfter: b.filter(n => n.side === 'o').length }); } });
  return out;
}
function startSong(idx, diff, opts = {}) {
  auUnlock(); const ac = AU.ac;
  const def = SONGS[idx], S = buildSong(def);            // every difficulty uses the song's own music (NIGHTMARE is a difficulty, not a remix or a character)
  const asGlubbb = !!opts.asGlubbb;
  let player = asGlubbb ? 'glubbb' : 'bf', opp = def.opp, partner = null;
  if (asGlubbb) opp = 'bf';
  const creepy = !!def.creepy; if (creepy) { player = 'glubbb'; opp = 'leafy'; } // build 23: Glubbb Nation - you play as Glubbb vs Leafy.exe, BF watches from the back
  if (G && G.buses) stopMusic();
  const buses = { music: ac.createGain(), p: ac.createGain(), o: ac.createGain() };
  buses.music.gain.value = 0.8; buses.p.gain.value = 1; buses.o.gain.value = 0.9;
  for (const k in buses) buses[k].connect(AU.master);
  let fx = null; if (def.night || def.creepy) { // night: a dotted-eighth echo on everything, for the spooky tail
    const d = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(); d.delayTime.value = 60 / def.bpm * 0.75; fb.gain.value = 0.34; wet.gain.value = 0.22;
    for (const k in buses) buses[k].connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(AU.master); fx = [d, fb, wet]; }
  G = window.G = {
    mode: opts.mode || 'free', idx, diff, def, S, notes: chartFor(S, def, diff), player, opp, partner, asGlubbb, buses, fx, songId: SONGS[idx].id, night: !!def.night, creepy, spectator: creepy ? 'bf' : null,
    voices: { player: CHARS[player].voice, opp: CHARS[opp].voice, partner: partner ? CHARS[partner].voice : 'bf' },
    startAt: ac.currentTime + 0.4, ei: 0, health: 0.5, score: 0, combo: 0, maxCombo: 0, misses: 0, hits: 0, accSum: 0, judged: 0,
    counts: { sick: 0, good: 0, bad: 0 }, anims: {}, pressed: [false, false, false, false], strumFx: [0, 0, 0, 0, 0, 0, 0, 0],
    holding: [null, null, null, null], popups: [], bot: Q.has('bot') || !!opts.bot, paused: false, over: false, ended: false,
    taunt: { avail: false, chain: 0, lastBeat: -9, chains: [], broke: 0, bonus: 0, rating: null, ratingT: 0, sec: -1 },
    camX: 0, zoom: 1, lastBar: -1, speed: def.speed[diff], countdown: -1,
  };
  state = 'play';
}
function stopMusic() {
  if (!G || !G.buses) return; const ac = AU.ac, t = ac.currentTime;
  for (const k in G.buses) { const b = G.buses[k]; try { b.gain.cancelScheduledValues(t); b.gain.setTargetAtTime(0, t, 0.03); setTimeout(() => b.disconnect(), 400); } catch (e) {} }
  if (G.fx) { const fx = G.fx; try { fx[2].gain.setTargetAtTime(0, t, 0.05); } catch (e) {} setTimeout(() => fx.forEach(n => { try { n.disconnect(); } catch (e) {} }), 1500); G.fx = null; }
  G.buses = null;
}
let _lastAc = 0, _lastPerf = 0;
function songTime() {
  const ac = AU.ac; if (!ac || !G) return 0; const t = ac.currentTime;
  if (t !== _lastAc) { _lastAc = t; _lastPerf = performance.now(); }
  const est = ac.state === 'running' ? _lastAc + Math.min(0.06, (performance.now() - _lastPerf) / 1000) : _lastAc;
  const lat = (ac.outputLatency || ac.baseLatency || 0);
  return est - G.startAt - lat + SAVE.offset / 1000;
}
function pump() {
  if (!G || !G.buses || G.paused || G.over) return;
  const ac = AU.ac, now = ac.currentTime - G.startAt, ev = G.S.ev;
  while (G.ei < ev.length && ev[G.ei].t < now + 0.2) { const e = ev[G.ei++]; const at = G.startAt + e.t; if (at >= ac.currentTime - 0.02) playEvent(e, Math.max(at, ac.currentTime), G.buses, G.voices); }
}
setInterval(pump, 25);
function sectionAt(t) { const bar = t / G.S.bar; let cur = G.S.sections[0]; for (const s of G.S.sections) if (bar >= s.bar0) cur = s; return cur; }
function singerChar(singer) { return singer === 'opp' ? G.opp : singer === 'partner' ? G.partner : G.player; }
function setAnim(ch, pose, dur, hold, dir) { const now = performance.now() / 1000; G.anims[ch] = { pose, t: now, until: now + dur, hold: !!hold, dir }; }
function judge(dt) { const a = Math.abs(dt); return a <= WIN.sick ? 'sick' : a <= WIN.good ? 'good' : a <= WIN.bad ? 'bad' : null; }
function popup(text, col, big) { G.popups.push({ text, col, big, t: performance.now() / 1000 }); if (G.popups.length > 6) G.popups.shift(); }
function voiceOn(on) { if (!G.buses) return; const t = AU.ac.currentTime; G.buses.p.gain.setTargetAtTime(on ? 1 : 0, t, 0.015); }
function hitNote(n, t) {
  const j = judge(t - n.t) || 'bad'; n.hit = true;
  G.counts[j]++; G.score += PTS[j]; G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo); G.accSum += ACC[j]; G.judged++;
  G.health = Math.min(1, G.health + (j === 'sick' ? 0.023 : j === 'good' ? 0.015 : 0.004));
  popup(j === 'sick' ? 'SICK!!' : j === 'good' ? 'GOOD' : 'BAD', j === 'sick' ? '#7dffef' : j === 'good' ? '#9cff6a' : '#ffb35a');
  voiceOn(true); G.strumFx[4 + n.lane] = performance.now() / 1000;
  const chs = n.singer === 'both' ? [G.player, G.partner] : [singerChar(n.singer)];
  for (const ch of chs) setAnim(ch, DIRS[n.lane], Math.max(0.35, n.hold + 0.15), n.hold > 0);
  if (n.hold) G.holding[n.lane] = n; else n.done = true;
}
function missNote(n) {
  n.missed = true; n.done = true; G.misses++; G.combo = 0; G.judged++; G.score -= 10; G.health -= 0.035; // build 13: was 0.045
  voiceOn(false); sfx('miss'); setAnim(n.singer === 'partner' ? G.partner : G.player, 'miss', 0.45, false, DIRS[n.lane]); popup('MISS', '#ff5a6a');
}
function lanePress(l) {
  if (!G || state !== 'play' || G.paused || G.over) return;
  G.pressed[l] = true; (G.pressT || (G.pressT = []))[l] = performance.now() / 1000; const t = songTime();
  let best = null; for (const n of G.notes) { if (n.side !== 'p' || n.hit || n.missed || n.lane !== l) continue; if (n.t - t > WIN.bad) break; if (Math.abs(n.t - t) <= WIN.bad && (!best || n.t < best.t)) best = n; }
  if (best) hitNote(best, t); // ghost tapping is allowed: no penalty for empty presses
}
function laneRelease(l) {
  if (!G) return; G.pressed[l] = false; const h = G.holding[l];
  if (h && !G.bot) { const t = songTime(); if (t < h.t + h.hold - 0.12) { h.done = true; h.dropped = true; G.health -= 0.02; voiceOn(false); popup('DROP', '#ffb35a'); } else h.done = true; G.holding[l] = null; }
}
function tauntPress() {
  if (!G || state !== 'play' || G.paused || G.over) return;
  const T = G.taunt, t = songTime(), beat = Math.round(t / G.S.beat), d = Math.abs(t - beat * G.S.beat);
  if (!T.avail) { popup('NEED ' + TAUNT_COMBO + ' COMBO', '#aaa'); return; }
  if (d <= TAUNT_WIN && beat !== T.lastBeat) {
    T.chain++; T.lastBeat = beat; const bonus = Math.min(1000, 100 * Math.pow(2, T.chain - 1)); T.bonus += bonus; G.score += bonus;
    popup('+' + bonus, YEL, true); sfx('taunt'); setAnim(G.player, 'taunt', 0.35); if (G.partner) setAnim(G.partner, 'taunt', 0.35);
  } else { if (T.chain > 0) endChain(true); else { T.broke++; popup('OFF-BEAT!', '#ff5a6a'); } T.lastBeat = beat; }
}
function endChain(broken) {
  const T = G.taunt; if (T.chain <= 0) return;
  if (broken) { T.broke++; T.rating = 'Off-beat!'; }
  else { const n = T.chain; T.rating = n >= 6 ? 'Perfect!' : n >= 4 ? "Jammin'!" : n >= 2 ? 'Nice!' : 'Shoot!'; T.chains.push(n); }
  T.ratingT = performance.now() / 1000; T.chain = 0;
}
function updatePlay(dt) {
  if (G.paused || G.over) return;
  const t = songTime(), now = performance.now() / 1000;
  // opponent auto-sing
  for (const n of G.notes) {
    if (n.t > t + 0.5) break;
    if (n.side === 'o' && !n.hit && t >= n.t) { n.hit = true; n.done = true; G.strumFx[n.lane] = now;
      const ch = singerChar(n.singer); setAnim(ch, DIRS[n.lane], Math.max(0.35, n.hold + 0.15), n.hold > 0);  }
    if (n.side === 'p' && !n.hit && !n.missed) {
      if (G.bot && t >= n.t) { hitNote(n, n.t); G.pressed[n.lane] = true; setTimeout(() => { if (G) G.pressed[n.lane] = false; }, 90); }
      else if (t > n.t + WIN.miss) missNote(n);
    }
  }
  for (let l = 0; l < 4; l++) { const h = G.holding[l]; if (!h) continue;
    if (t >= h.t + h.hold) { h.done = true; G.holding[l] = null; }
    else { G.score += Math.round(dt * 300); G.health = Math.min(1, G.health + dt * 0.04); G.strumFx[4 + l] = now; const ch = h.singer === 'partner' ? G.partner : G.player; if (G.anims[ch]) G.anims[ch].until = now + 0.12; } }
  // sections / taunt window
  const sec = sectionAt(t), T = G.taunt, si = G.S.sections.indexOf(sec);
  if (si !== T.sec) { if (T.chain > 0) endChain(false); T.sec = si; T.avail = sec.side === 'o' && sec.type === 'o' && G.combo >= TAUNT_COMBO; T.lastBeat = -9; }
  if (T.chain > 0 && Math.round(t / G.S.beat) > T.lastBeat + 1 && t / G.S.beat > T.lastBeat + 1 + 0.25) endChain(false);
  if (G.bot && T.avail) { const b = Math.round(t / G.S.beat); if (Math.abs(t - b * G.S.beat) < 0.03 && b !== T.lastBeat && T.chain < 7) tauntPress(); }
  // camera
  const focus = sec.type === 'intro' ? 'o' : sec.side; const tx = focus === 'o' ? -70 : 70;
  G.camX += (tx - G.camX) * Math.min(1, dt * 3);
  const bar = Math.floor(t / G.S.bar); if (bar !== G.lastBar && t > 0) { G.lastBar = bar; G.zoom = 1.035; }
  G.zoom += (1 - G.zoom) * Math.min(1, dt * 4);
  // countdown in the intro (last 4 beats of bar 4... first 4 beats of bar 3)
  const beatN = Math.floor(t / G.S.beat); const cdStart = (G.S.sections[0].bars - 1) * 4;
  if (beatN >= cdStart && beatN < cdStart + 4 && beatN !== G.countdown) { G.countdown = beatN; sfx(beatN === cdStart + 3 ? 'go' : 'tick'); }
  if (G.health <= 0 && !G.bot) gameOver();
  if (t > G.S.endT) finishSong();
}
// ---------- game over: the real BF death (BF dies -> Dead Loop -> Dead confirm on retry) with the base game's sounds
function canDie() { return G.player === 'bf' && OFFBF.ok && OFFBF.anims.dies && OFFBF.anims.deadLoop && OFFBF.anims.deadConfirm; }
function gameOver() {
  G.over = true; stopMusic(); state = 'gameover'; stateT = performance.now() / 1000;
  const zx = G.zoom || 1, x = VW / 2 + (740 - (G.camX || 0) * 0.9 - VW / 2) * zx, y = VH / 2 + (482 - VH / 2) * zx;
  G.death = { phase: 'dies', t: stateT, x0: x, y0: y, bus: null, src: null };
  if (canDie()) { playGO('loss', false); } else sfx('gameover');
}
async function playGO(k, loop) {
  const D = G && G.death; if (!D) return; const b = await goSound(k); if (!b || !G || G.death !== D || !AU.ac) { if (k === 'loss' && !b) sfx('gameover'); return; }
  const ac = AU.ac, src = ac.createBufferSource(), bus = ac.createGain(); src.buffer = b; src.loop = loop; bus.gain.value = 0.8;
  src.connect(bus); bus.connect(AU.master); src.start();
  if (k !== 'loss') { stopGO(); D.src = src; D.bus = bus; }
}
function stopGO() { const D = G && G.death; if (!D || !D.bus) return; const bus = D.bus, src = D.src; try { bus.gain.setTargetAtTime(0, AU.ac.currentTime, 0.08); } catch (e) {} setTimeout(() => { try { src.stop(); bus.disconnect(); } catch (e) {} }, 600); D.bus = D.src = null; }
function retryFromDeath() {
  const D = G.death, now = performance.now() / 1000;
  if (!canDie() || !D) { if (now - stateT > 0.6) startSong(G.idx, G.diff, { mode: G.mode, asGlubbb: G.asGlubbb }); return; }
  if (D.phase === 'confirm') return;
  D.phase = 'confirm'; D.t = now; stopGO(); playGO('end', false);
  setTimeout(() => { if (state === 'gameover' && G && G.death === D) { stopGO(); startSong(G.idx, G.diff, { mode: G.mode, asGlubbb: G.asGlubbb }); } }, 2600);
}
function drawBFDeath(now) {
  const D = G.death, C = CHARS.bf, s = C.h * 0.88 / OFFBF.base.h, age = now - D.t;
  const L = D.phase === 'dies' ? OFFBF.anims.dies : D.phase === 'loop' ? OFFBF.anims.deadLoop : OFFBF.anims.deadConfirm;
  let fi = Math.max(0, Math.floor(age * 24));
  if (D.phase === 'dies' && fi >= L.length) { D.phase = 'loop'; D.t = now; fi = 0; playGO('music', true); }
  const list = D.phase === 'dies' ? OFFBF.anims.dies : D.phase === 'loop' ? OFFBF.anims.deadLoop : OFFBF.anims.deadConfirm;
  fi = D.phase === 'loop' ? fi % list.length : Math.min(list.length - 1, fi);
  const f = list[fi], since = now - stateT, e = Math.min(1, since / 1.6), ease = e * e * (3 - 2 * e);
  const x = D.x0 + (VW * 0.56 - D.x0) * ease, y = D.y0 + (VH * 0.78 - D.y0) * ease;
  g.fillStyle = '#000'; g.fillRect(0, 0, VW, VH);
  g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.translate(x, y); g.scale(s, s);
  g.drawImage(OFFBF.img, f.sx, f.sy, f.w, f.h, f.dx - OFFBF.base.x, f.dy - OFFBF.base.y, f.w, f.h); g.restore();
  if (D.phase === 'confirm') { const a = Math.max(0, Math.min(1, (age - 0.9) / 1.6)); if (a > 0) { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, 0, VW, VH); } }
  if (D.phase === 'loop') { g.globalAlpha = Math.min(1, age); txt(IS_TOUCH ? 'TAP TO RETRY' : 'ENTER: RETRY   ESC: QUIT', VW / 2, VH - 40, 22, YEL, 'center'); g.globalAlpha = 1; }
  if (IS_TOUCH && D.phase !== 'confirm') button(20, 20, 90, 40, 'QUIT', backKey, false, 16);
}
function accuracy() { return G.judged ? G.accSum / G.judged : 1; }
function rankFor(r) {
  const fc = r.misses === 0, perfect = r.chains.some(n => n >= 6);
  if (fc && perfect && r.acc >= 0.9) return 'P';
  return r.acc >= 0.95 ? 'S' : r.acc >= 0.9 ? 'A' : r.acc >= 0.8 ? 'B' : r.acc >= 0.7 ? 'C' : 'D';
}
let RESULT = null, WEEK = null;
function finishSong() {
  if (G.ended) return; G.ended = true; if (G.taunt.chain) endChain(false); stopMusic();
  const r = { idx: G.idx, name: G.def.name, score: G.score, acc: accuracy(), misses: G.misses, maxCombo: G.maxCombo, counts: G.counts, chains: G.taunt.chains.slice(), tauntBonus: G.taunt.bonus, bot: G.bot, asGlubbb: G.asGlubbb, diff: G.diff };
  r.rank = rankFor(r); RESULT = r;
  if (!r.bot) { const key = G.songId + ':' + G.diff + (G.asGlubbb ? ':g' : ''); const b = SAVE.best[key]; if (!b || b.score < r.score) SAVE.best[key] = { score: r.score, rank: r.rank }; save(); }
  if (G.mode === 'story') WEEK.results.push(r);
  state = 'results'; stateT = performance.now() / 1000; sfx('confirm');
}
// ---------- story
const PANELS = {
  cut_intro_1: [['', 'One night in WORLDS, BF follows a funky beat into a bright meadow stage...'], ['BF', 'Beep?']],
  cut_intro_2: [['GLUBBB', 'glubbb! u sing? me sing too. glubbb glubbb!'], ['', 'The Glubbb points his long nose at the speakers. It is ON.']],
  cut_after1: [['GLUBBB', 'u gud!! me name Glubbb. dis my nose. it very long.'], ['BF', 'Bep bop! (Nice nose.)'], ['GLUBBB', 'again? AGAIN!']],
  cut_after2: [['GLUBBB', 'u thirsty? me share almond water. we frends now?'], ['BF', 'Beep! (Friends!)'], ['', 'A yellow door creaks open. The Backrooms hum along to the beat.']],
  cut_after3_1: [['', 'The last song of Glubbb Week: GLUBBB NATION!'], ['GLUBBB', 'big finale!! me vs u, BF. ready?']],
  cut_after3_2: [['BF', 'Beep bop!'], ['GLUBBB', 'ok!! nose to mic. GLUBBB NATION, GO!']],
  cut_end_1: [['', 'The last note rings out across the forest...']],
  cut_end_2: [['GLUBBB', 'we did it!! nose five!'], ['', 'BF high-fives the tip of the Glubbb\'s long nose. GLUBBB NATION cheers.'], ['', 'NEW: play as the Glubbb in Freeplay!']],
};
const STORY = [{ cut: ['story_panel1', 'story_panel2', 'story_panel3'] }, { song: 0 }, { cut: ['cut_after1'] }, { song: 1 }, { cut: ['cut_after2'] }, { song: 2 }, { cut: ['story_panel5', 'story_panel4'] }, { song: 3 }, { cut: ['story_panel6'] }, { done: true }];
let CUT = null;
function storyStart(diff) { WEEK = { diff, step: -1, results: [] }; storyNext(); }
function storyNext() {
  WEEK.step++; const s = STORY[WEEK.step];
  if (!s) { state = 'menu'; return; }
  if (s.cut) { CUT = { list: s.cut.slice(), panel: 0, line: 0, t: performance.now() / 1000 }; state = 'cutscene'; menuMusic(true); }
  else if (s.song != null) { menuMusic(false); startSong(s.song, WEEK.diff, { mode: 'story' }); }
  else { SAVE.weekBeaten = true; save(); state = 'weekdone'; stateT = performance.now() / 1000; sfx('confirm'); }
}
function cutAdvance() {
  const lines = PANELS[CUT.list[CUT.panel]] || [];
  const el = performance.now() / 1000 - CUT.t, full = (lines[CUT.line] || ['', ''])[1].length / 45;
  if (el < full) { CUT.t -= 99; return; } // finish typing first
  CUT.line++; CUT.t = performance.now() / 1000; sfx('blip');
  if (CUT.line >= lines.length) { CUT.line = 0; CUT.panel++; if (CUT.panel >= CUT.list.length) storyNext(); }
}
// ---------- menu music loop
let MM = null;
function menuMusic(on) {
  const ac = AU.ac; if (!ac) return;
  if (!on) { if (MM) { const b = MM.bus; b.gain.setTargetAtTime(0, ac.currentTime, 0.05); setTimeout(() => b.disconnect(), 500); MM = null; } return; }
  if (MM) return;
  const S = buildSong(MENU_SONG), bus = ac.createGain(); bus.gain.value = 0.6; bus.connect(AU.master);
  MM = { S, bus, startAt: ac.currentTime + 0.1, ei: 0 };
}
setInterval(() => {
  if (!MM || !AU.ac || AU.ac.state !== 'running') return;
  const ac = AU.ac; let now = ac.currentTime - MM.startAt;
  if (MM.ei >= MM.S.ev.length && now > MM.S.bars * MM.S.bar - 0.15) { MM.startAt += MM.S.bars * MM.S.bar; MM.ei = 0; now = ac.currentTime - MM.startAt; }
  const ev = MM.S.ev; const buses = { music: MM.bus, p: MM.bus, o: MM.bus };
  while (MM.ei < ev.length && ev[MM.ei].t < now + 0.2) { const e = ev[MM.ei++]; const at = MM.startAt + e.t; if (at >= ac.currentTime - 0.02 && e.k !== 'lead') playEvent(e, Math.max(at, ac.currentTime), buses, {}); }
}, 25);
function menuBeat() { if (!MM || !AU.ac) return (performance.now() / 1000 * 128 / 60) % 1; const b = (AU.ac.currentTime - MM.startAt) / MM.S.beat; return ((b % 1) + 1) % 1; }
// ---------- UI state
let state = 'boot', stateT = 0, sel = 0, diffSel = 1, loaded = 0, artReady = false, playAsGlubbb = false;
let BTN = [];
function button(x, y, w, h, label, fn, active, size = 22) {
  BTN.push({ x, y, w, h, fn });
  g.save(); rrect(x, y, w, h, 12); g.fillStyle = active ? '#ff9b2e' : 'rgba(27,24,70,.85)'; g.fill(); g.lineWidth = 4; g.strokeStyle = active ? YEL : '#5c58a8'; g.stroke(); g.restore();
  txt(label, x + w / 2, y + h / 2 + 1, size, active ? '#fff' : YEL, 'center');
}
function go(s) { state = s; sel = 0; stateT = performance.now() / 1000; }
const MENU_ITEMS = [['STORY MODE', () => go('story')], ['FREEPLAY', () => go('freeplay')], ['OPTIONS', () => go('options')]];
function confirmKey() {
  if (state === 'boot') { if (artReady) { auUnlock(); menuMusic(true); go('title'); sfx('confirm'); } }
  else if (state === 'title') { go('menu'); sfx('confirm'); }
  else if (state === 'menu') { sfx('confirm'); MENU_ITEMS[sel][1](); }
  else if (state === 'story') { sfx('confirm'); storyStart(diffSel); }
  else if (state === 'freeplay') { sfx('confirm'); menuMusic(false); startSong(sel, diffSel, { mode: 'free', asGlubbb: playAsGlubbb && SAVE.weekBeaten }); }
  else if (state === 'options') optionAct(sel, 0);
  else if (state === 'cutscene') cutAdvance();
  else if (state === 'results') { if (G && G.mode === 'story') storyNext(); else { go('freeplay'); sel = RESULT ? RESULT.idx : 0; menuMusic(true); } }
  else if (state === 'weekdone') { go('menu'); }
  else if (state === 'gameover') retryFromDeath();
}
function backKey() {
  if (state === 'menu') go('title');
  else if (['story', 'freeplay', 'options'].includes(state)) go('menu');
  else if (state === 'cutscene') { // skip all panels of this cutscene
    CUT.panel = CUT.list.length; storyNext();
  } else if (state === 'gameover') { stopGO(); if (G) G.death = null; menuMusic(true); go(G.mode === 'story' ? 'story' : 'freeplay'); }
  else if (state === 'play') togglePause();
  sfx('back');
}
function togglePause() {
  if (!G || G.over || G.ended) return; G.paused = !G.paused; sel = 0;
  if (G.paused) AU.ac.suspend(); else AU.ac.resume();
}
function pauseAct(i) {
  if (i === 0) togglePause();
  else if (i === 1) { G.paused = false; AU.ac.resume(); startSong(G.idx, G.diff, { mode: G.mode, asGlubbb: G.asGlubbb }); }
  else if (i === 2) { G.bot = !G.bot; }
  else { G.paused = false; AU.ac.resume(); stopMusic(); G.over = true; menuMusic(true); go(G.mode === 'story' ? 'story' : 'freeplay'); }
}
const OPTS = () => [['DOWNSCROLL: ' + (SAVE.downscroll ? 'ON' : 'OFF')], ['AUDIO OFFSET: ' + SAVE.offset + ' ms  (< >)'], ['RESET SAVE'], ['BACK']];
function optionAct(i, d) {
  if (i === 0) { SAVE.downscroll = !SAVE.downscroll; }
  else if (i === 1) { SAVE.offset = Math.max(-300, Math.min(300, SAVE.offset + (d || 10))); }
  else if (i === 2 && !d) { SAVE.weekBeaten = false; SAVE.best = {}; playAsGlubbb = false; }
  else if (i === 3 && !d) { go('menu'); }
  save(); sfx('blip');
}
// ---------- drawing: play
const LANE_X = i => i < 4 ? 92 + i * 70 : VW - 302 + (i - 4) * 70;
function strumY() { return SAVE.downscroll ? VH - 92 : 78; }
function drawWorld(si, t, beatPh, now) {
  BEATN = G && G.S ? Math.floor(t / G.S.beat) : Math.floor(now * 2);
  g.save(); g.translate(VW / 2, VH / 2); g.scale(G ? G.zoom : 1, G ? G.zoom : 1); g.translate(-VW / 2, -VH / 2);
  const camX = G ? G.camX : 0;
  drawStage(si, camX, now, beatPh);
  if (G && G.creepy) creepySky(now);
  g.translate(-camX * 0.9, 0);
  // speakers (GF spot)
  drawLog(485, 424);
  const sp = ART.speakers; if (sp) { const k = 0.9; g.drawImage(sp, 485 - sp.width * k / 2, 425 - sp.height * k, sp.width * k, sp.height * k + (beatPh < 0.15 ? 3 : 0)); }
  if (G && G.spectator) drawSpectatorBF(now, beatPh); // BF watches from on top of the speakers
  const A = G ? G.anims : {};
  if (G) {
    const team = G.def.team;
    if (team) { drawChar(G.opp, 485, 335, 'right', A[G.opp], beatPh, now); drawChar(G.partner, 600, 480, 'left', A[G.partner], beatPh, now); drawChar(G.player, 780, 482, 'left', A[G.player], beatPh, now); }
    else { drawChar(G.opp, 230, 480, 'right', A[G.opp], beatPh, now); drawChar(G.player, 740, 482, 'left', A[G.player], beatPh, now); }
  }
  g.translate(camX * 0.9, 0); drawForestFront(si, camX, now);
  g.restore();
  if (G && G.creepy) creepyFront(now, beatPh);
}
// ---------- build 23: creepy Glubbb Nation (red sky + red moon, fog, red vignette, glitch flashes; nothing gory)
function creepySky(now) {
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgb(255,70,64)'; g.fillRect(-60, -60, VW + 120, VH + 120); // everything goes blood-red / dark
  g.globalCompositeOperation = 'source-over';
  const sky = g.createLinearGradient(0, 0, 0, VH * 0.6); sky.addColorStop(0, 'rgba(70,0,8,.55)'); sky.addColorStop(1, 'rgba(70,0,8,0)'); g.fillStyle = sky; g.fillRect(-60, -60, VW + 120, VH * 0.6 + 60);
  const mg = g.createRadialGradient(510, 110, 20, 510, 110, 120); mg.addColorStop(0, 'rgba(255,40,30,.45)'); mg.addColorStop(1, 'rgba(255,40,30,0)'); g.fillStyle = mg; g.fillRect(380, 0, 260, 240); // red moon glow
  for (let i = 0; i < 3; i++) { // drifting fog bands
    const y = 330 + i * 55, a = (0.24 - i * 0.05) * (0.75 + 0.25 * Math.sin(now * 0.6 + i * 2));
    const fg = g.createLinearGradient(0, y - 40, 0, y + 40); fg.addColorStop(0, 'rgba(60,20,30,0)'); fg.addColorStop(0.5, 'rgba(90,40,50,' + a + ')'); fg.addColorStop(1, 'rgba(60,20,30,0)');
    g.fillStyle = fg; g.fillRect(-60, y - 40, VW + 120, 80);
  }
  g.restore();
}
function drawSpectatorBF(now, beatPh) { // BF in the back watching (like VS Metal Sonic): smaller, darker, idle-bopping
  g.save();
  const C = Object.assign({}, CHARS.bf, { h: 150, dim: 0.42 });
  if (OFFBF.ok) drawOfficialBF(C, 485, 300, false, 'idle', false, null, beatPh, now); else drawChar('bf', 485, 300, 'left', null, beatPh, now, 150);
  g.restore();
}
function creepyFront(now, beatPh) {
  const v = g.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VW * 0.65); v.addColorStop(0, 'rgba(60,0,0,0)'); v.addColorStop(1, 'rgba(70,0,6,.7)'); g.fillStyle = v; g.fillRect(0, 0, VW, VH);
  const k = Math.floor(now * 12), on = (k % 97) < 2 || (k % 53) === 0; // short, occasional glitch flashes
  if (on) { g.save(); g.globalAlpha = 0.35; for (let i = 0; i < 14; i++) { const y = (Math.sin(k * 7.1 + i * 3.3) * 0.5 + 0.5) * VH, h = 2 + (i * 7 + k) % 9; g.fillStyle = i % 3 ? 'rgba(255,255,255,.5)' : 'rgba(255,0,40,.7)'; g.fillRect(0, y, VW, h); } g.restore(); }
}
// official FNF arrows (art.js OFFNOTE). NS = scale: 157 px sprites -> ~66 px on the 960x540 stage
const NS = 0.42;
function offFrame(f, x, y, s, alpha) { // frame centred on its full (untrimmed) box
  const k = NS * (s || 1); if (alpha != null) g.globalAlpha = alpha;
  g.drawImage(OFFNOTE.img, f.sx, f.sy, f.w, f.h, x + (-f.fw / 2 - f.fx) * k, y + (-f.fh / 2 - f.fy) * k, f.w * k, f.h * k);
  if (alpha != null) g.globalAlpha = 1;
}
function drawOffArrow(lane, kind, x, y, alpha, age) {
  const O = OFFNOTE;
  if (kind === 'note') return offFrame(O.note[lane], x, y, 1, alpha);
  if (kind === 'strum') return offFrame(O.strum[lane], x, y, 1, alpha);
  const L = kind === 'press' ? O.press[lane] : O.confirm[lane];
  return offFrame(L[Math.max(0, Math.min(L.length - 1, Math.floor((age || 9) * 24)))], x, y, 1, alpha);
}
function drawOffHold(lane, x, y0, y1, missed, down) { // piece stretched from y0 to the tail, tail cap at y1
  const O = OFFNOTE, p = O.piece[lane], e = O.end[lane], w = p.w * NS, eh = e.h * NS;
  const len = Math.abs(y1 - y0); if (len < 2) return;
  g.save(); g.globalAlpha = missed ? 0.35 : 0.9; g.translate(x, y0); if (down) g.scale(1, -1);
  const body = Math.max(0, len - eh);
  if (body > 0) g.drawImage(O.img, p.sx, p.sy + 1, p.w, p.h - 2, -w / 2, 0, w, body + 1);
  const ch = Math.min(eh, len); g.drawImage(O.img, e.sx, e.sy + e.h - ch / NS, e.w, ch / NS, -w / 2, body, w, ch);
  g.restore();
}
function drawNotes(t) {
  const sy = strumY(), dir = SAVE.downscroll ? -1 : 1, pxs = 450 * G.speed, now = performance.now() / 1000;
  if (OFFNOTE.ok) {
    for (let i = 0; i < 8; i++) { const lane = i % 4, x = LANE_X(i), fx = now - G.strumFx[i];
      if (fx < 0.17) drawOffArrow(lane, 'confirm', x, sy, null, fx);
      else if (i >= 4 && G.pressed[lane]) drawOffArrow(lane, 'press', x, sy, null, now - (G.pressT ? G.pressT[lane] : 0));
      else drawOffArrow(lane, 'strum', x, sy); }
    for (const n of G.notes) {
      const dy = (n.t - t) * pxs; if (dy > VH + 80) break;
      const end = n.hold ? (n.t + n.hold - t) * pxs : dy; if (end < -80 || (n.done && !n.hold)) continue;
      if (n.missed && dy < -80) continue;
      const lane = n.lane, x = LANE_X(n.side === 'o' ? lane : lane + 4);
      if (n.hold && end > 0 && !n.dropped) drawOffHold(lane, x, sy + (n.hit ? 0 : Math.max(dy, 0)) * dir, sy + end * dir, n.missed, dir < 0);
      if (!n.hit && dy > -80) drawOffArrow(lane, 'note', x, sy + dy * dir, n.missed ? 0.35 : null);
    }
    return;
  }
  for (let i = 0; i < 8; i++) { // receptors
    const lane = i % 4, x = LANE_X(i), fx = now - G.strumFx[i];
    let kind = 'strum'; if (i >= 4 && G.pressed[lane]) kind = 'press'; if (fx < 0.15) kind = 'confirm';
    const c = arrowCanvas(lane, kind), s = kind === 'confirm' ? 1.08 : kind === 'press' ? 0.92 : 1;
    g.drawImage(c, x - c.width * s / 2, sy - c.height * s / 2, c.width * s, c.height * s);
  }
  for (const n of G.notes) {
    const dy = (n.t - t) * pxs; if (dy > VH + 80) break;
    const end = n.hold ? (n.t + n.hold - t) * pxs : dy; if (end < -80 || (n.done && !n.hold)) continue;
    if (n.missed && dy < -80) continue;
    const lane = n.lane, x = LANE_X(n.side === 'o' ? lane : lane + 4);
    if (n.hold && end > 0 && !n.dropped) { const y0 = sy + (n.hit ? 0 : Math.max(dy, 0)) * dir, y1 = sy + end * dir;
      g.fillStyle = n.missed ? 'rgba(120,120,140,.5)' : LANE_COL[lane]; g.strokeStyle = NAVY; g.lineWidth = 3;
      const top = Math.min(y0, y1), h = Math.abs(y1 - y0); if (h > 2) { g.fillRect(x - 9, top, 18, h); g.strokeRect(x - 9, top, 18, h); } }
    if (!n.hit && dy > -80) { const c = arrowCanvas(lane, 'note'); g.globalAlpha = n.missed ? 0.35 : 1; g.drawImage(c, x - c.width / 2, sy + dy * dir - c.height / 2); g.globalAlpha = 1; }
  }
}
function stopwatch(x, y, r, frac, label) {
  g.save(); g.fillStyle = NAVY; g.fillRect(x - 6, y - r - 12, 12, 10); g.beginPath(); g.arc(x, y, r + 4, 0, 7); g.fill();
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#fff6d8'; g.fill();
  g.beginPath(); g.moveTo(x, y); g.arc(x, y, r - 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); g.closePath(); g.fillStyle = '#ff9b2e'; g.fill();
  g.strokeStyle = NAVY; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(frac * 6.283) * (r - 4), y - Math.cos(frac * 6.283) * (r - 4)); g.stroke(); g.restore();
  txt(label, x + r + 12, y, 18, YEL, 'left');
}
function drawHUD(t, now) {
  drawNotes(t);
  const down = SAVE.downscroll, hy = down ? 62 : VH - 84, w = 460, x0 = VW / 2 - w / 2;
  g.fillStyle = NAVY; rrect(x0 - 5, hy - 5, w + 10, 22, 8); g.fill();
  const split = x0 + w * (1 - Math.max(0, Math.min(1, G.health)));
  g.fillStyle = CHARS[G.opp].color; g.fillRect(x0, hy, split - x0, 12); g.fillStyle = CHARS[G.player].color; g.fillRect(split, hy, x0 + w - split, 12);
  const bop = 1 + Math.max(0, 1 - beatPhase(t) * 4) * 0.12;
  drawIcon(G.opp, split - 34, hy + 6, 89 * bop, G.health > 0.8, CHARS[G.opp].faces === 'left');
  drawIcon(G.player, split + 34, hy + 6, 89 * bop, G.health < 0.2, CHARS[G.player].faces === 'right');
  const acc = (accuracy() * 100).toFixed(2);
  txt(`SCORE: ${G.score}   MISSES: ${G.misses}   ACCURACY: ${acc}%`, VW / 2, down ? 100 : VH - 36, 17, YEL, 'center');
  const total = G.S.endT, frac = Math.max(0, Math.min(1, t / total)), left = Math.max(0, total - t);
  stopwatch(40, down ? 34 : VH - 36, 18, frac, `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}  ${(SONGS[G.idx] || G.def).name.toUpperCase()}`);
  // popups (judgements)
  G.popups = G.popups.filter(p => now - p.t < 0.6);
  for (const p of G.popups) { const a = (now - p.t) / 0.6; g.globalAlpha = 1 - a; txt(p.text, VW / 2 + (p.big ? 0 : 0), (p.big ? 300 : 238) - a * 30, p.big ? 34 : 30, p.col, 'center'); g.globalAlpha = 1; }
  if (G.combo >= 5) txt(G.combo + ' COMBO', VW / 2, 272, 20, '#fff', 'center');
  // taunt UI
  const T = G.taunt;
  if (T.avail) { const fl = 0.6 + 0.4 * Math.sin(now * 10); g.globalAlpha = fl; txt(IS_TOUCH ? 'TAUNT ON THE BEAT!' : 'TAUNT! [SPACE] ON THE BEAT', VW / 2, down ? 470 : 170, 20, '#ff6ad5', 'center'); g.globalAlpha = 1;
    if (T.chain) txt('CHAIN x' + T.chain, VW / 2, down ? 440 : 198, 22, YEL, 'center'); }
  if (T.rating && now - T.ratingT < 1.2) { const a = (now - T.ratingT) / 1.2, s = 1 + Math.max(0, 0.3 - a) * 2; g.globalAlpha = 1 - a * a;
    txt(T.rating, VW / 2, 140, 44 * s, T.rating === 'Perfect!' ? '#7dffef' : T.rating === 'Off-beat!' ? '#ff5a6a' : YEL, 'center'); g.globalAlpha = 1; }
  if (G.bot) txt('BOTPLAY', VW / 2, down ? VH - 30 : 30, 22, '#fff', 'center');
  if (G.diff >= 3) txt(DIFFS[G.diff], VW / 2, down ? (G.bot ? VH - 52 : VH - 30) : (G.bot ? 52 : 30), 18, DIFF_COL[G.diff], 'center');
  // countdown
  const beat = t / G.S.beat, cd = (G.S.sections[0].bars - 1) * 4;
  if (beat >= cd && beat < cd + 4) { const i = Math.floor(beat - cd), a = beat - cd - i; g.globalAlpha = 1 - a; txt(['3', '2', '1', 'GO!'][i], VW / 2, VH / 2 - 20, 80 - a * 10, i === 3 ? '#7dffef' : YEL, 'center'); g.globalAlpha = 1; }
  if (t < 0.2 && G.mode) txt(G.def.name.toUpperCase(), VW / 2, VH / 2 - 90, 40, '#fff', 'center');
  // touch controls
  if (IS_TOUCH) {
    for (let l = 0; l < 4; l++) { const zx = l * VW / 4, zy = VH * 0.62; g.fillStyle = G.pressed[l] ? 'rgba(255,255,255,.22)' : 'rgba(27,24,70,.18)'; g.fillRect(zx + 4, zy, VW / 4 - 8, VH - zy - 4);
      g.strokeStyle = LANE_COL[l]; g.lineWidth = 3; g.strokeRect(zx + 4, zy, VW / 4 - 8, VH - zy - 4); if (OFFNOTE.ok) drawOffArrow(l, 'note', zx + VW / 8, VH - 80, 0.55); else { const c = arrowCanvas(l, G.pressed[l] ? 'press' : 'note'); g.globalAlpha = 0.55; g.drawImage(c, zx + VW / 8 - 30, VH - 110, 60, 60); g.globalAlpha = 1; } }
    const tb = TAUNT_BTN; g.beginPath(); g.arc(tb.x, tb.y, tb.r, 0, 7); g.fillStyle = T.avail ? 'rgba(255,106,213,.85)' : 'rgba(27,24,70,.6)'; g.fill(); g.lineWidth = 4; g.strokeStyle = YEL; g.stroke(); txt('TAUNT', tb.x, tb.y, 16, '#fff', 'center');
    rrect(VW / 2 - 34, 6, 68, 34, 8); g.fillStyle = 'rgba(27,24,70,.8)'; g.fill(); txt('II', VW / 2, 23, 18, YEL, 'center');
  }
}
const TAUNT_BTN = { x: VW / 2, y: VH * 0.5, r: 44 };
function beatPhase(t) { if (!G) return 0; const b = t / G.S.beat; return ((b % 1) + 1) % 1; }
// ---------- drawing: menus
function menuBg(now) { drawStage(0, Math.sin(now * 0.3) * 40, now, menuBeat()); g.fillStyle = 'rgba(27,24,70,.35)'; g.fillRect(0, 0, VW, VH); }
function logo(y, now) {
  const b = 1 + Math.max(0, 1 - menuBeat() * 4) * 0.05;
  g.save(); g.translate(VW / 2, y); g.scale(b, b); g.rotate(-0.04);
  if (ART.logo) { const im = ART.logo, k = 420 / im.width; g.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k); }
  else { txt("WORLDS", 0, -34, 64, '#5fd35a', 'center', NAVY, 14); txt("FUNKIN'", 0, 30, 72, YEL, 'center', NAVY, 14); }
  g.restore();
}
function drawMenus(now) {
  const bp = menuBeat();
  if (state === 'boot') { g.fillStyle = NAVY; g.fillRect(0, 0, VW, VH); logo(190, now);
    txt(artReady ? (IS_TOUCH ? 'TAP TO START' : 'CLICK OR PRESS ENTER') : 'LOADING ' + Math.round(loaded * 100) + '%', VW / 2, 380, 28, '#fff', 'center');
    txt('turn sound on (iPhone/iPad: silent switch off)', VW / 2, 430, 14, '#9aa0d8', 'center', null); return; }
  menuBg(now);
  if (state === 'title') {
    logo(150, now); const A = {};
    drawChar('glubbb', 250, 500, 'right', null, bp, now); drawChar('bf', 720, 500, 'left', null, bp, now);
    txt('GLUBBB WEEK', VW / 2, 268, 30, '#fff', 'center');
    if (Math.floor(now * 2) % 2) txt(IS_TOUCH ? 'TAP TO PLAY' : 'PRESS ENTER', VW / 2, 330, 30, YEL, 'center');
    txt('a WORLDS rhythm mod', VW / 2, VH - 38, 14, '#ccd', 'center', NAVY, 3);
    txt('Boyfriend by the Funkin\' Crew  -  fan mod, not affiliated with Friday Night Funkin\'', VW / 2, VH - 16, 12, '#dde', 'center', NAVY, 3);
  } else if (state === 'menu') {
    txt('Boyfriend by the Funkin\' Crew (Friday Night Funkin\')  -  fan mod, not affiliated', VW / 2, VH - 14, 12, '#dde', 'center');
    logo(110, now); MENU_ITEMS.forEach((it, i) => button(VW / 2 - 160, 220 + i * 78, 320, 60, it[0], () => { sel = i; confirmKey(); }, sel === i, 26));
  } else if (state === 'story') {
    txt('STORY MODE', VW / 2, 50, 36, YEL, 'center');
    g.fillStyle = 'rgba(27,24,70,.8)'; rrect(110, 90, 740, 270, 18); g.fill();
    g.save(); rrect(110, 90, 740, 270, 18); g.clip();
    drawChar('glubbb', 240, 350, 'right', null, bp, now, 200); drawChar('bf', 720, 350, 'left', null, bp, now);
    g.restore();
    if (ART.week_logo) { const L = ART.week_logo, k = Math.min(300 / L.width, 84 / L.height); g.drawImage(L, VW / 2 - L.width * k / 2, 128 - L.height * k / 2, L.width * k, L.height * k); }
    else txt('GLUBBB WEEK', VW / 2, 130, 36, '#5fd35a', 'center');
    SONGS.forEach((s, i) => txt(s.name.toUpperCase(), VW / 2, 185 + i * 36, 20, '#fff', 'center'));
    button(VW / 2 - 230, 390, 60, 56, '<', () => { diffSel = (diffSel + 4) % 5; sfx('blip'); }, false, 26);
    txt(DIFFS[diffSel], VW / 2, 418, 32, DIFF_COL[diffSel], 'center', diffSel >= 3 ? '#5a1fb0' : NAVY, diffSel >= 3 ? 8 : 6);
    if (diffSel >= 3) txt(diffSel === 3 ? 'Erect: harder than Hard' : 'NIGHTMARE: the hardest chart', VW / 2, 372, 15, '#e8b0ff', 'center');
    button(VW / 2 + 170, 390, 60, 56, '>', () => { diffSel = (diffSel + 1) % 5; sfx('blip'); }, false, 26);
    button(VW / 2 - 110, 462, 220, 56, 'PLAY', () => confirmKey(), true, 26);
    button(20, 20, 90, 40, 'BACK', backKey, false, 16);
  } else if (state === 'freeplay') {
    txt('FREEPLAY', VW / 2, 44, 34, YEL, 'center');
    SONGS.forEach((s, i) => { const key = s.id + ':' + diffSel + (playAsGlubbb ? ':g' : ''), b = SAVE.best[key];
      button(150, 80 + i * 70, 660, 56, '', () => { if (sel === i) confirmKey(); else { sel = i; sfx('blip'); } }, sel === i);
      txt(s.name.toUpperCase(), 180, 108 + i * 70, 24, sel === i ? '#fff' : YEL, 'left');
      txt(b ? `${b.score}  ${b.rank}` : '-', 790, 108 + i * 70, 20, '#fff', 'right'); });
    button(VW / 2 - 230, 372, 60, 50, '<', () => { diffSel = (diffSel + 4) % 5; sfx('blip'); }, false, 24);
    txt(DIFFS[diffSel], VW / 2, 397, 28, DIFF_COL[diffSel], 'center', diffSel >= 3 ? '#5a1fb0' : NAVY, diffSel >= 3 ? 8 : 6);
    if (diffSel >= 3) txt(diffSel === 3 ? 'Erect: harder than Hard' : 'NIGHTMARE: the hardest chart', VW / 2, 428, 14, '#e8b0ff', 'center');
    button(VW / 2 + 170, 372, 60, 50, '>', () => { diffSel = (diffSel + 1) % 5; sfx('blip'); }, false, 24);
    if (SAVE.weekBeaten) button(VW / 2 - 180, 436, 360, 46, 'PLAYING AS: ' + (playAsGlubbb ? 'GLUBBB' : 'BF') + (IS_TOUCH ? '' : ' [TAB]'), toggleChar, playAsGlubbb, 18);
    else txt('Beat Glubbb Week to unlock playing as the Glubbb', VW / 2, 458, 16, '#ccd', 'center');
    button(VW / 2 - 110, 490, 220, 44, 'PLAY', () => confirmKey(), true, 22);
    button(20, 20, 90, 40, 'BACK', backKey, false, 16);
  } else if (state === 'options') {
    txt('OPTIONS', VW / 2, 60, 36, YEL, 'center');
    OPTS().forEach((o, i) => button(VW / 2 - 240, 120 + i * 80, 480, 60, o[0], () => { sel = i; optionAct(i, 0); }, sel === i, 20));
    button(VW / 2 - 320, 200, 60, 60, '-', () => optionAct(1, -10), false, 26); button(VW / 2 + 260, 200, 60, 60, '+', () => optionAct(1, 10), false, 26);
    txt('Offset: raise it if notes feel early, lower it if they feel late.', VW / 2, 470, 14, '#ccd', 'center', NAVY, 3);
  } else if (state === 'cutscene') {
    const name = CUT.list[CUT.panel], im = ART[name], lines = PANELS[name] || [];
    g.fillStyle = '#000'; g.fillRect(0, 0, VW, VH);
    if (!PANELS[name]) { // full-screen picture panel (his story drawings): tap / space = next
      if (im) { const k = Math.min(VW / im.width, VH / im.height); g.drawImage(im, (VW - im.width * k) / 2, (VH - im.height * k) / 2, im.width * k, im.height * k); }
      txt(IS_TOUCH ? 'tap: next' : 'SPACE: next   ESC: skip', VW - 20, VH - 16, 13, '#fff', 'right', NAVY, 3);
      button(VW - 110, 14, 92, 38, 'SKIP', backKey, false, 16);
    } else {
    if (im) { const k = Math.min(VW / im.width, (VH - 130) / im.height); g.drawImage(im, (VW - im.width * k) / 2, 6, im.width * k, im.height * k); }
    const [who, line] = lines[CUT.line] || ['', '']; const shown = line.slice(0, Math.floor((now - CUT.t) * 45));
    g.fillStyle = '#fff6d8'; rrect(30, VH - 130, VW - 60, 112, 14); g.fill(); g.lineWidth = 6; g.strokeStyle = NAVY; g.stroke();
    if (who) { const ch = who === 'GLUBBB' ? 'glubbb' : who === 'BF' ? 'bf' : who === 'LEAFY' ? 'leafy' : null; if (ch) drawIcon(ch, 90, VH - 74, 80, false, ch === 'bf');
      txt(who, 150, VH - 112, 20, CHARS[(who === 'BF' ? 'bf' : who.toLowerCase())]?.color || YEL, 'left'); }
    g.font = '700 21px "Trebuchet MS", sans-serif'; g.fillStyle = NAVY; g.textAlign = 'left'; g.textBaseline = 'top';
    wrap(shown, who ? 150 : 60, VH - 92, VW - (who ? 210 : 120), 26);
    txt(IS_TOUCH ? 'tap: next   (skip ⏭ top-right)' : 'ENTER: next   ESC: skip', VW - 50, VH - 30, 12, '#6a6a8a', 'right', null);
    button(VW - 110, 14, 92, 38, 'SKIP', backKey, false, 16);
    }
  } else if (state === 'results' || state === 'weekdone') drawResults(now);
}
function wrap(s, x, y, maxW, lh) { const words = s.split(' '); let line = ''; for (const w of words) { const tst = line ? line + ' ' + w : w; if (g.measureText(tst).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = tst; } g.fillText(line, x, y); }
const RANK_COL = { P: '#ff6ad5', S: '#7dffef', A: '#9cff6a', B: YEL, C: '#ffb35a', D: '#ff5a6a' };
function drawResults(now) {
  g.fillStyle = 'rgba(27,24,70,.82)'; g.fillRect(0, 0, VW, VH);
  if (state === 'results') { const r = RESULT;
    txt(r.name.toUpperCase() + ' CLEAR!', VW / 2, 56, 38, YEL, 'center');
    const s = 1 + Math.max(0, 0.4 - (now - stateT)) * 2; txt(r.rank, 760, 240, 150 * s, RANK_COL[r.rank], 'center', NAVY, 18); txt('RANK', 760, 345, 22, '#fff', 'center');
    const L = [['SCORE', r.score], ['ACCURACY', (r.acc * 100).toFixed(2) + '%'], ['MISSES', r.misses], ['MAX COMBO', r.maxCombo], ['SICK / GOOD / BAD', `${r.counts.sick} / ${r.counts.good} / ${r.counts.bad}`], ['TAUNT BONUS', r.tauntBonus], ['BEST TAUNT CHAIN', r.chains.length ? Math.max(...r.chains) : 0]];
    L.forEach(([a, b], i) => { txt(a, 90, 130 + i * 44, 22, '#fff', 'left'); txt(String(b), 560, 130 + i * 44, 22, YEL, 'right'); });
    txt('P rank = no misses + a "Perfect!" taunt chain (6+) + 90% accuracy', VW / 2, 455, 15, '#ccd', 'center', NAVY, 3);
    if (r.bot) txt('(botplay - not saved)', VW / 2, 480, 14, '#ccd', 'center', null);
    if (Math.floor(now * 2) % 2) txt(IS_TOUCH ? 'TAP TO CONTINUE' : 'PRESS ENTER', VW / 2, 512, 22, '#fff', 'center');
  } else { const rs = WEEK.results; const tot = rs.reduce((a, r) => a + r.score, 0), acc = rs.reduce((a, r) => a + r.acc, 0) / Math.max(1, rs.length);
    const wr = rs.every(r => r.rank === 'P') ? 'P' : rankFor({ acc, misses: 1, chains: [] });
    txt('GLUBBB WEEK COMPLETE!', VW / 2, 60, 40, YEL, 'center');
    rs.forEach((r, i) => { txt(r.name.toUpperCase(), 140, 140 + i * 50, 24, '#fff', 'left'); txt(String(r.score), 600, 140 + i * 50, 24, YEL, 'right'); txt(r.rank, 680, 140 + i * 50, 30, RANK_COL[r.rank], 'center'); });
    txt('TOTAL ' + tot, 140, 360, 28, '#fff', 'left'); txt('WEEK RANK ' + wr, 600, 360, 28, RANK_COL[wr], 'right');
    drawChar('glubbb', 820, 470, 'left', { pose: 'taunt', t: now - (now % 0.6), until: now + 1 }, menuBeat(), now);
    txt('UNLOCKED: play as the GLUBBB in Freeplay!', VW / 2, 430, 22, '#5fd35a', 'center');
    if (Math.floor(now * 2) % 2) txt(IS_TOUCH ? 'TAP TO CONTINUE' : 'PRESS ENTER', VW / 2, 500, 22, '#fff', 'center'); }
}
function toggleChar() { if (!SAVE.weekBeaten) return; playAsGlubbb = !playAsGlubbb; sfx('blip'); }
// ---------- input
const KEYMAP = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3, KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 };
window.addEventListener('keydown', e => {
  auUnlock();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
  if (state === 'play' && G && !G.paused) {
    if (e.repeat) return;
    if (e.code in KEYMAP) return lanePress(KEYMAP[e.code]);
    if (e.code === 'Space') return tauntPress();
    if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'KeyP') return togglePause();
    if (e.code === 'KeyB') G.bot = !G.bot;
    return;
  }
  if (state === 'play' && G && G.paused) {
    if (e.code === 'ArrowUp' || e.code === 'KeyF') sel = (sel + 3) % 4; else if (e.code === 'ArrowDown' || e.code === 'KeyJ') sel = (sel + 1) % 4;
    else if (e.code === 'Enter' || e.code === 'Space') pauseAct(sel); else if (e.code === 'Escape') togglePause(); return;
  }
  const up = e.code === 'ArrowUp', dn = e.code === 'ArrowDown', lf = e.code === 'ArrowLeft', rt = e.code === 'ArrowRight';
  if (e.code === 'Enter' || e.code === 'Space') return confirmKey();
  if (e.code === 'Escape' || e.code === 'Backspace') return backKey();
  if (state === 'menu' && (up || dn)) { sel = (sel + (up ? 2 : 1)) % 3; sfx('blip'); }
  if (state === 'freeplay') { if (up || dn) { sel = (sel + (up ? 3 : 1)) % 4; sfx('blip'); } if (e.code === 'Tab') toggleChar(); }
  if ((state === 'story' || state === 'freeplay') && (lf || rt)) { diffSel = (diffSel + (lf ? 4 : 1)) % 5; sfx('blip'); }
  if (state === 'options') { if (up || dn) { sel = (sel + (up ? 3 : 1)) % 4; sfx('blip'); } if ((lf || rt) && sel === 1) optionAct(1, lf ? -10 : 10); }
});
window.addEventListener('keyup', e => { if (state === 'play' && e.code in KEYMAP) laneRelease(KEYMAP[e.code]); });
const PTR = new Map();
function toLogical(e) { return { x: (e.clientX - OX) / SC, y: (e.clientY - OY) / SC }; }
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); auUnlock(); if (e.pointerType === 'touch') IS_TOUCH = true;
  const p = toLogical(e);
  if (state === 'play' && G && !G.paused && !G.over) {
    if (IS_TOUCH && Math.hypot(p.x - TAUNT_BTN.x, p.y - TAUNT_BTN.y) < TAUNT_BTN.r + 10) return tauntPress();
    if (p.y < 46 && Math.abs(p.x - VW / 2) < 50) return togglePause();
    if (p.y > VH * 0.45 || !IS_TOUCH) { const l = Math.max(0, Math.min(3, Math.floor(p.x / (VW / 4)))); PTR.set(e.pointerId, l); lanePress(l); }
    return;
  }
  for (const b of BTN.slice().reverse()) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.fn(); return; }
  if (['boot', 'title', 'cutscene', 'results', 'weekdone', 'gameover'].includes(state)) confirmKey();
}, { passive: false });
function ptrUp(e) { auUnlock(); const l = PTR.get(e.pointerId); if (l != null) { PTR.delete(e.pointerId); if (![...PTR.values()].includes(l)) laneRelease(l); } }
cv.addEventListener('pointerup', ptrUp); cv.addEventListener('pointercancel', ptrUp);
document.addEventListener('touchstart', e => { if (e.target === cv) e.preventDefault(); }, { passive: false });
document.addEventListener('touchend', () => auUnlock());
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play' && G && !G.paused && !G.over && !G.ended) togglePause(); });
// ---------- main loop
let lastT = performance.now();
function frame() {
  const nowMs = performance.now(), dt = Math.min(0.05, (nowMs - lastT) / 1000); lastT = nowMs; const now = nowMs / 1000;
  BTN = [];
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
  g.setTransform(SC * DPR, 0, 0, SC * DPR, OX * DPR, OY * DPR); g.save(); g.beginPath(); g.rect(0, 0, VW, VH); g.clip();
  try {
    if ((state === 'play' || state === 'gameover') && G) {
      if (state === 'play') { pump(); updatePlay(dt); }
      const t = songTime();
      if (state === 'gameover' && G.death && canDie()) drawBFDeath(now);
      else { drawWorld(G.def.stage != null ? G.def.stage : G.idx, t, beatPhase(t), now);
      if (state === 'play') { drawHUD(t, now); if (G.paused) drawPause(); }
      else { g.fillStyle = 'rgba(10,8,30,.75)'; g.fillRect(0, 0, VW, VH); drawChar(G.player, VW / 2, 470, 'left', { pose: 'miss', t: now, until: now + 1 }, 0, now);
        txt('GAME OVER', VW / 2, 120, 64, '#ff5a6a', 'center'); txt(IS_TOUCH ? 'TAP: RETRY' : 'ENTER: RETRY   ESC: QUIT', VW / 2, 200, 24, YEL, 'center');
        if (IS_TOUCH) button(20, 20, 90, 40, 'QUIT', backKey, false, 16); } }
    } else drawMenus(now);
  } catch (err) { console.error(err); }
  g.restore(); requestAnimationFrame(frame);
}
function drawPause() {
  g.fillStyle = 'rgba(10,8,30,.7)'; g.fillRect(0, 0, VW, VH); txt('PAUSED', VW / 2, 90, 54, YEL, 'center');
  ['RESUME', 'RESTART', 'BOTPLAY: ' + (G.bot ? 'ON' : 'OFF'), 'EXIT TO MENU'].forEach((s, i) => button(VW / 2 - 170, 160 + i * 76, 340, 60, s, () => pauseAct(i), sel === i, 24));
}
// ---------- boot
loadGameOverSounds();
Promise.all([loadArt(p => loaded = p), Promise.race([loadOfficialBF(), new Promise(r => setTimeout(r, 8000))]), Promise.race([loadOfficialNotes(), new Promise(r => setTimeout(r, 8000))]), loadOfficialBFIcon().catch(() => {}), loadGlubbbSheet()]).then(() => {
  if (OFFBF.icon) { ART.icon_bf = OFFBF.iconNorm; ART.icon_bf_lose = OFFBF.iconLose; }
  artReady = true;
  if (Q.has('song')) { const go2 = () => { auUnlock(); startSong(+Q.get('song') || 0, Q.has('diff') ? +Q.get('diff') : 1, { mode: 'free', asGlubbb: Q.has('glubbb') }); };
    if (Q.has('auto')) go2(); else state = 'boot'; window.__startTest = go2; }
});
requestAnimationFrame(frame);
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && !Q.has('nosw')) {
  // new builds: the browser re-checks sw.js on every visit; the new worker activates at once and reloads open tabs (see sw.js)
  { const had = !!navigator.serviceWorker.controller; let rl = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !rl) { rl = true; location.reload(); } }); } // a newer build took over: reload into it
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { r.update().catch(() => {}); setInterval(() => r.update().catch(() => {}), 5 * 60 * 1000); }).catch(() => {});
}
window.WF = { noteCounts, gameOver: () => gameOver(), get state() { return state; }, get G() { return G; }, startSong, storyStart, confirmKey, backKey, lanePress, laneRelease, tauntPress, songTime, SONGS, SAVE, go };
