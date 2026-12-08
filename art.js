'use strict';
// ===================== swappable art loader =====================
// Every picture lives in art/<name>.png (or .jpg). Drop in a new file with the same name and reload: no code changes.
// Characters/icons/crowd: if the picture has no transparency (e.g. a photo of a drawing on white paper), the paper colour
// is flood-filled away from the edges (so white INSIDE the drawing, like BF's shirt or eyes, is kept), then the picture is
// trimmed to the drawing and scaled to the character's on-stage height.
const ART = {};
const ART_VER = '24';
const ART_LIST = {
  char: ['bf_idle', 'bf_left', 'bf_down', 'bf_up', 'bf_right', 'bf_miss', 'bf_taunt',
    'glubbb_idle', 'glubbb_left', 'glubbb_down', 'glubbb_up', 'glubbb_right', 'glubbb_miss', 'glubbb_taunt', 'leafy_idle', 'leafy_miss', 'leafy_glitch'],
  sprite: ['icon_bf', 'icon_bf_lose', 'icon_glubbb', 'icon_glubbb_lose', 'icon_leafy', 'icon_leafy_lose', 'week_logo',
    'crowd_pool', 'crowd_almond', 'crowd_icecream', 'crowd_party', 'speakers', 'logo'],
  plain: ['bg_song1', 'bg_song2', 'bg_song3', 'bg_song4', 'bg_song5', 'bg_menu',
    'cut_intro_1', 'cut_intro_2', 'cut_after1', 'cut_after2', 'cut_after3_1', 'cut_after3_2', 'cut_end_1', 'cut_end_2', 'story_panel1', 'story_panel2', 'story_panel3', 'story_panel4', 'story_panel5', 'story_panel6'],
};
const ART_FILE = { glubbb_idle: 'glubbb_idle_v2', icon_glubbb: 'icon_glubbb_v8', icon_glubbb_lose: 'icon_glubbb_lose_v8', leafy_idle: 'leafy_exe_v2', leafy_miss: 'leafy_xeyes_v2', leafy_glitch: 'leafy_exe_glitch_v2', icon_leafy: 'icon_leafy_exe_v2', icon_leafy_lose: 'icon_leafy_exe_lose_v2', week_logo: 'glubbb_pose_logo_colored_v9', cut_after3_2: 'cut_after3_2_v2', cut_end_1: 'cut_end_1_v2', story_panel1: 'story_panel1_v3', story_panel2: 'story_panel2_v3', story_panel3: 'story_panel3_v3', story_panel4: 'story_panel4_v3', story_panel5: 'story_panel5_v3', story_panel6: 'story_panel6_v3' };
function loadOne(name, kind) {
  return new Promise(res => {
    const exts = ['png', 'jpg', 'jpeg', 'webp']; let i = 0; const file = ART_FILE[name] || name;
    const tryNext = () => {
      if (i >= exts.length) return res(null);
      const ext = exts[i++]; if (loadOne.files && !loadOne.files.includes(file + '.' + ext)) return tryNext();
      const im = new Image();
      im.onload = () => { try { res(kind === 'sprite' ? prepSprite(im, true) : kind === 'char' ? prepSprite(im, false) : im); } catch (e) { console.warn('art prep failed', name, e); res(im); } };
      im.onerror = () => tryNext();
      im.src = 'art/' + file + '.' + ext + '?v=' + ART_VER;
    };
    tryNext();
  });
}
function prepSprite(im, trimIt) {
  let w = im.naturalWidth, h = im.naturalHeight; const k = Math.min(1, 900 / Math.max(w, h)); w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
  const id = x.getImageData(0, 0, w, h), d = id.data;
  const A = (px, py) => d[(py * w + px) * 4 + 3];
  const corners = [A(0, 0), A(w - 1, 0), A(0, h - 1), A(w - 1, h - 1)];
  if (Math.min(...corners) > 200) removePaper(d, w, h);
  flattenInterior(d, w, h); // solid fills, keep only the cut-out edge antialiased
  if (!trimIt) { x.putImageData(id, 0, 0); return c; }
  // trim
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) if (d[(py * w + px) * 4 + 3] > 24) { if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
  x.putImageData(id, 0, 0);
  if (x1 < 0) return c;
  const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
  o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return o;
}
function flattenInterior(d, w, h) {
  const n = w * h, mark = new Uint8Array(n);
  const A = p => d[p * 4 + 3];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const p = y * w + x; if (!A(p)) continue;
    let inr = true;
    for (let dy = -1; dy <= 1 && inr; dy++) for (let dx = -1; dx <= 1; dx++) if (!A(p + dy * w + dx)) inr = false;
    if (inr) mark[p] = 1;
  }
  for (let p = 0; p < n; p++) if (mark[p]) d[p * 4 + 3] = 255;
}
function removePaper(d, w, h) {
  // paper colour = median of the border pixels
  const br = []; const push = (px, py) => { const i = (py * w + px) * 4; br.push(d[i] + d[i + 1] + d[i + 2]); };
  for (let px = 0; px < w; px += 2) { push(px, 0); push(px, h - 1); } for (let py = 0; py < h; py += 2) { push(0, py); push(w - 1, py); }
  br.sort((a, b) => a - b); const paper = br[br.length >> 1] / 3;
  const isPaper = i => { const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b); return (r + g + b) / 3 > paper - 48 && mx - mn < 48 && (r + g + b) / 3 > 120; };
  const seen = new Uint8Array(w * h), stack = new Int32Array(w * h); let sp = 0;
  const seed = p => { if (!seen[p] && isPaper(p * 4)) { seen[p] = 1; stack[sp++] = p; } };
  for (let px = 0; px < w; px++) { seed(px); seed((h - 1) * w + px); } for (let py = 0; py < h; py++) { seed(py * w); seed(py * w + w - 1); }
  while (sp) { const p = stack[--sp]; d[p * 4 + 3] = 0; const px = p % w, py = (p / w) | 0;
    if (px > 0) seed(p - 1); if (px < w - 1) seed(p + 1); if (py > 0) seed(p - w); if (py < h - 1) seed(p + w); }
  // soften light fringe pixels next to removed paper
  for (let p = 0; p < w * h; p++) { if (seen[p]) continue; const px = p % w, py = (p / w) | 0;
    if ((px > 0 && seen[p - 1]) || (px < w - 1 && seen[p + 1]) || (py > 0 && seen[p - w]) || (py < h - 1 && seen[p + w])) {
      const i = p * 4, l = (d[i] + d[i + 1] + d[i + 2]) / 3; if (l > paper - 90) d[i + 3] = Math.min(d[i + 3], Math.max(40, 255 - (l - (paper - 90)) * 2.8)); } }
}
async function loadArt(onProgress) {
  // art/manifest.json lists which files exist (avoids 404 noise). Run tools/update_art_list.py after adding NEW file names.
  let have = null; try { const r = await fetch('art/manifest.json?v=' + Date.now()); if (r.ok) { loadOne.files = await r.json(); have = loadOne.files.map(f => f.replace(/\.[a-z]+$/, '')); } } catch (e) {}
  const all = []; for (const k in ART_LIST) for (const n of ART_LIST[k]) if (!have || have.includes(n) || have.includes(ART_FILE[n])) all.push([n, k]); // files listed under their versioned file name
  let done = 0;
  await Promise.all(all.map(([n, k]) => loadOne(n, k).then(im => { if (im) ART[n] = im; done++; onProgress && onProgress(done / all.length); })));
  normalizeChars();
}
// All poses of one character share one crop box (union of the drawings), so poses line up exactly like FNF sprite sheets
// (feet stay in the same place). Then they are shrunk with smooth halving steps to ~2x on-screen size: no jaggies.
function normalizeChars() {
  for (const ch of ['bf', 'glubbb', 'leafy']) {
    const names = ART_LIST.char.filter(n => n.startsWith(ch + '_') && ART[n]); if (!names.length) continue;
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (const n of names) { const c = ART[n], d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
      for (let py = 0; py < c.height; py++) for (let px = 0; px < c.width; px++) if (d[(py * c.width + px) * 4 + 3] > 24) { if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; } }
    if (x1 < 0) continue;
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    for (const n of names) { const src = ART[n]; const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(src, x0, y0, w, h, 0, 0, w, h); ART[n] = o; }
    const idle = ART[ch + '_idle'] || ART[names[0]], target = 560, k = Math.min(1, target / idle.height);
    if (k < 1) for (const n of names) ART[n] = smoothScale(ART[n], k);
  }
}
function smoothScale(c, k) {
  let cur = c, w = c.width, h = c.height; const tw = Math.max(1, Math.round(w * k)), th = Math.max(1, Math.round(h * k));
  while (w / 2 > tw) { w = Math.round(w / 2); h = Math.round(h / 2); const n = document.createElement('canvas'); n.width = w; n.height = h; const x = n.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(cur, 0, 0, w, h); cur = n; }
  const n = document.createElement('canvas'); n.width = tw; n.height = th; const x = n.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(cur, 0, 0, tw, th); return n;
}
// tinted / derived copies (cached)
const DERIVED = {};
function tinted(key, img, rgba) {
  if (DERIVED[key]) return DERIVED[key];
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d');
  x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = rgba; x.fillRect(0, 0, c.width, c.height);
  return (DERIVED[key] = c);
}
function iconFor(ch, losing) {
  if (ch === 'bf' && OFFBF.icon) return { img: losing ? OFFBF.iconLose : OFFBF.iconNorm, fake: false };
  const lk = 'icon_' + ch + (losing ? '_lose' : '');
  if (ART[lk]) return { img: ART[lk], fake: false };
  let base = ART['icon_' + ch];
  if (!base) { // derive a head icon from the idle drawing
    const key = 'auto_icon_' + ch;
    if (!DERIVED[key]) { const src = ART[ch + '_idle']; if (!src) return null;
      // head crop (a square on the face), not the full body — a tiny full-body icon disappears on the bar
      const side = Math.min(src.width, Math.round(src.height * (ch === 'glubbb' ? 0.58 : 0.55)));
      const sx = 0, sy = 0, c = document.createElement('canvas'); c.width = c.height = 300;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(src, sx, sy, Math.min(side, src.width), Math.min(side, src.height), 0, 0, 300, 300);
      DERIVED[key] = c; }
    base = DERIVED[key];
  }
  if (losing) return { img: tinted('lose_' + ch, base, 'rgba(120,40,160,.45)'), fake: true };
  return { img: base, fake: false };
}

// ===================== official Boyfriend (Sparrow atlas, loaded from the Funkin' Crew's public repo) =====================
// The game's art licence does not allow re-hosting the files, so they are NOT copied into this repo: the browser loads
// BOYFRIEND.png + BOYFRIEND.xml and the BF health icon straight from FunkinCrew/funkin.assets on GitHub at start-up.
// If that fails (offline first run, blocked), the game falls back to the hand-coded Boyfriend in art/bf_*.png.
const OFFICIAL_BASE = 'https://raw.githubusercontent.com/FunkinCrew/funkin.assets/main/';
const OFFBF = { ok: false, img: null, anims: {}, base: null };
// build 24: no blush on BF. The official sheet paints his cheeks/face shade in a pink salmon (248,149,135); we recolor it to a
// warm tan skin shade by code, per frame on first use (cached), so the big 8192px sheet is never read whole on the iPad.
function noBlush(d) { for (let i = 0; i < d.length; i += 4) { const r = d[i], gg = d[i + 1], b = d[i + 2];
  if (d[i + 3] > 0 && r > 200 && gg > 110 && gg < 185 && b > 95 && b < 175 && r - gg > 55 && gg - b > -12 && gg - b < 40) { const k = (gg - 110) / 75; d[i] = 238; d[i + 1] = Math.round(184 + 10 * k); d[i + 2] = Math.round(146 + 10 * k); } } }
const BFNB = {};
function bfFrame(f) { const key = f.sx + ',' + f.sy + ',' + f.w + ',' + f.h; if (BFNB[key]) return BFNB[key];
  const c = document.createElement('canvas'); c.width = f.w; c.height = f.h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(OFFBF.img, f.sx, f.sy, f.w, f.h, 0, 0, f.w, f.h);
  try { const id = x.getImageData(0, 0, f.w, f.h); noBlush(id.data); x.putImageData(id, 0, 0); } catch (e) { /* tainted: keep as is */ }
  return (BFNB[key] = c); }
// animation offsets from the base game's Character setup (idle -5,0 / left 12,-6 / down -10,-50 / up -29,27 / right -38,-7 ...)
const BF_ANIMS = {
  idle: ['BF idle dance', -5, 0], left: ['BF NOTE LEFT', 12, -6], down: ['BF NOTE DOWN', -10, -50], up: ['BF NOTE UP', -29, 27], right: ['BF NOTE RIGHT', -38, -7],
  leftmiss: ['BF NOTE LEFT MISS', 12, 24], downmiss: ['BF NOTE DOWN MISS', -11, -19], upmiss: ['BF NOTE UP MISS', -29, 27], rightmiss: ['BF NOTE RIGHT MISS', -30, 21], hey: ['BF HEY!!', 7, 4],
  // game over (base game offsets firstDeath 37,11 / deathLoop 37,5 / deathConfirm 37,69); optional: the game falls back to the old screen
  dies: ['BF dies', 37, 11, true], deadLoop: ['BF Dead Loop', 37, 5, true], deadConfirm: ['BF Dead confirm', 37, 69, true],
};
function loadImgCORS(url) { return new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => rej(new Error('img ' + url)); i.src = url; }); }
async function loadOfficialBF() {
  try {
    const [xmlText, img] = await Promise.all([
      fetch(OFFICIAL_BASE + 'shared/images/characters/BOYFRIEND.xml').then(r => { if (!r.ok) throw new Error('xml ' + r.status); return r.text(); }),
      loadImgCORS(OFFICIAL_BASE + 'shared/images/characters/BOYFRIEND.png'),
    ]);
    const doc = new DOMParser().parseFromString(xmlText, 'text/xml'), by = {};
    for (const st of doc.querySelectorAll('SubTexture')) { const nm = st.getAttribute('name'), base = nm.replace(/\d+$/, ''); (by[base] = by[base] || []).push({ nm, el: st }); }
    for (const [key, [prefix, ox, oy, optional]] of Object.entries(BF_ANIMS)) {
      const list = (by[prefix] || []).sort((a, b) => a.nm.localeCompare(b.nm)); if (!list.length) { if (optional) continue; throw new Error('missing ' + prefix); }
      OFFBF.anims[key] = list.map(({ el }) => { const n = a => +(el.getAttribute(a) || 0), w = n('width'), h = n('height');
        // flixel: trimmed picture is drawn at (-frameX, -frameY) inside the frame box; the animation offset then shifts the whole box
        return { sx: n('x'), sy: n('y'), w, h, dx: -n('frameX') - ox, dy: -n('frameY') - oy }; });
    }
    OFFBF.img = img; const f0 = OFFBF.anims.idle[0]; OFFBF.base = { x: f0.dx + f0.w / 2, y: f0.dy + f0.h, h: f0.h + 28 }; // feet-centre of the idle pose
    loadOfficialBFIcon().catch(e => console.warn('official icon unavailable', e.message));
    OFFBF.ok = true;
  } catch (e) { console.warn('official Boyfriend unavailable, using the built-in drawing:', e.message); }
}
// Official FNF health icon (300x150, normal | losing). Kept on OFFBF so loadArt cannot overwrite it with the fallback drawing.
async function loadOfficialBFIcon() {
  const ic = await loadImgCORS(OFFICIAL_BASE + 'preload/images/icons/icon-bf.png');
  const mk = i => { const c = document.createElement('canvas'); c.width = c.height = 150; const x = c.getContext('2d'); x.translate(150, 0); x.scale(-1, 1); x.drawImage(ic, i * 150, 0, 150, 150, 0, 0, 150, 150); try { const id = x.getImageData(0, 0, 150, 150); noBlush(id.data); x.putImageData(id, 0, 0); } catch (e) {} return c; };
  OFFBF.iconNorm = mk(0); OFFBF.iconLose = mk(1); OFFBF.icon = true;
  ART.icon_bf = OFFBF.iconNorm; ART.icon_bf_lose = OFFBF.iconLose;
}

// ===================== Glubbb v6: Alejandro's colored sketch (no dark grin fill; tools/glubbb_v6, transforms only, no AI) =====================
const GLS = { ok: false, img: null, anims: {}, ax: 320, ay: 680 };
async function loadGlubbbSheet() {
  try {
    const [xmlText, img] = await Promise.all([
      fetch('art/glubbb_sheet_v12.xml?v=' + ART_VER).then(r => { if (!r.ok) throw new Error('xml ' + r.status); return r.text(); }),
      new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('sheet png')); i.src = 'art/glubbb_sheet_v12.png?v=' + ART_VER; }),
    ]);
    const doc = new DOMParser().parseFromString(xmlText, 'text/xml'), atlas = doc.querySelector('TextureAtlas');
    GLS.ax = +(atlas.getAttribute('anchorX') || 320); GLS.ay = +(atlas.getAttribute('anchorY') || 680); GLS.shw = +(atlas.getAttribute('shadowW') || 64); GLS.shh = +(atlas.getAttribute('shadowH') || 11); GLS.unit = +(atlas.getAttribute('unitScale') || 0) ? 1 : 0;
    const keyOf = { 'Glubbb idle': 'idle', 'Glubbb LEFT': 'left', 'Glubbb DOWN': 'down', 'Glubbb UP': 'up', 'Glubbb RIGHT': 'right',
      'Glubbb LEFT MISS': 'leftmiss', 'Glubbb DOWN MISS': 'downmiss', 'Glubbb UP MISS': 'upmiss', 'Glubbb RIGHT MISS': 'rightmiss', 'Glubbb HEY': 'hey' };
    for (const st of doc.querySelectorAll('SubTexture')) {
      const nm = st.getAttribute('name'), key = keyOf[nm.replace(/\d+$/, '')]; if (!key) continue;
      const n = a => +(st.getAttribute(a) || 0);
      (GLS.anims[key] = GLS.anims[key] || []).push({ nm, sx: n('x'), sy: n('y'), w: n('width'), h: n('height'), fx: n('frameX'), fy: n('frameY') });
    }
    for (const k in GLS.anims) GLS.anims[k].sort((a, b) => a.nm.localeCompare(b.nm));
    if (!GLS.anims.idle) throw new Error('no idle');
    GLS.img = img; GLS.ok = true;
  } catch (e) { console.warn('Glubbb sheet unavailable, using the drawing:', e.message); }
}

// ===================== official note arrows (NOTE_assets, Funkin' Crew) — loaded at runtime, never re-hosted =====================
// If loading fails the game keeps its own code-drawn arrows (arrowCanvas in game.js).
const OFFNOTE = { ok: false, img: null, note: [], strum: [], press: [], confirm: [], piece: [], end: [] };
async function loadOfficialNotes() {
  try {
    const [xmlText, img] = await Promise.all([
      fetch(OFFICIAL_BASE + 'preload/images/NOTE_assets.xml').then(r => { if (!r.ok) throw new Error('xml ' + r.status); return r.text(); }),
      loadImgCORS(OFFICIAL_BASE + 'preload/images/NOTE_assets.png'),
    ]);
    const doc = new DOMParser().parseFromString(xmlText, 'text/xml'), by = {};
    for (const st of doc.querySelectorAll('SubTexture')) { const nm = st.getAttribute('name'), base = nm.replace(/\d{4}$/, '');
      const n = a => +(st.getAttribute(a) || 0), w = n('width'), h = n('height');
      (by[base] = by[base] || []).push({ nm, sx: n('x'), sy: n('y'), w, h, fx: n('frameX'), fy: n('frameY'), fw: n('frameWidth') || w, fh: n('frameHeight') || h }); }
    for (const k in by) by[k].sort((a, b) => a.nm.localeCompare(b.nm));
    const one = k => { const l = by[k]; if (!l || !l.length) throw new Error('missing ' + k); return l; };
    const col = ['purple', 'blue', 'green', 'red'], dir = ['left', 'down', 'up', 'right'], stat = [1, 2, 4, 3]; // static 1 L, 2 D, 3 R, 4 U
    for (let l = 0; l < 4; l++) {
      OFFNOTE.note[l] = one(col[l] + ' instance 1')[0];
      OFFNOTE.strum[l] = one('arrow static instance ' + stat[l])[0];
      OFFNOTE.press[l] = one(dir[l] + ' press instance 1');
      OFFNOTE.confirm[l] = one(dir[l] + ' confirm instance 1');
      OFFNOTE.piece[l] = one(col[l] + ' hold piece instance 1')[0];
      OFFNOTE.end[l] = one(l === 0 ? 'pruple end hold instance 1' : col[l] + ' hold end instance 1')[0];
    }
    OFFNOTE.img = img; OFFNOTE.ok = true;
  } catch (e) { console.warn('official arrows unavailable, using the built-in arrows:', e.message); }
}
// official game-over sounds (mp3 plays everywhere, iPad too); decoded on first use
const GO_SND = { raw: {}, buf: {} };
function loadGameOverSounds() {
  const L = { loss: 'shared/sounds/gameplay/gameover/fnf_loss_sfx.mp3', music: 'shared/music/gameplay/gameover/gameOver.mp3', end: 'shared/music/gameplay/gameover/gameOverEnd.mp3' };
  for (const k in L) fetch(OFFICIAL_BASE + L[k]).then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (b) GO_SND.raw[k] = b; }).catch(() => {});
}
async function goSound(k) {
  if (GO_SND.buf[k]) return GO_SND.buf[k];
  const raw = GO_SND.raw[k]; if (!raw || !AU.ac) return null;
  try { GO_SND.buf[k] = await AU.ac.decodeAudioData(raw.slice(0)); } catch (e) { return null; }
  return GO_SND.buf[k];
}
