'use strict';
// ===================== swappable art loader =====================
// Every picture lives in art/<name>.png (or .jpg). Drop in a new file with the same name and reload: no code changes.
// Characters/icons/crowd: if the picture has no transparency (e.g. a photo of a drawing on white paper), the paper colour
// is flood-filled away from the edges (so white INSIDE the drawing, like BF's shirt or eyes, is kept), then the picture is
// trimmed to the drawing and scaled to the character's on-stage height.
const ART = {};
const ART_VER = '3';
const ART_LIST = {
  char: ['bf_idle', 'bf_left', 'bf_down', 'bf_up', 'bf_right', 'bf_miss', 'bf_taunt',
    'glubbb_idle', 'glubbb_left', 'glubbb_down', 'glubbb_up', 'glubbb_right', 'glubbb_miss', 'glubbb_taunt',
    'nightmare_idle', 'nightmare_left', 'nightmare_down', 'nightmare_up', 'nightmare_right'],
  sprite: ['icon_bf', 'icon_bf_lose', 'icon_glubbb', 'icon_glubbb_lose', 'icon_nightmare', 'icon_nightmare_lose',
    'crowd_pool', 'crowd_almond', 'crowd_icecream', 'crowd_party', 'speakers', 'logo'],
  plain: ['bg_song1', 'bg_song2', 'bg_song3', 'bg_song4', 'bg_menu',
    'cut_intro_1', 'cut_intro_2', 'cut_after1', 'cut_after2', 'cut_after3_1', 'cut_after3_2', 'cut_end_1', 'cut_end_2'],
};
function loadOne(name, kind) {
  return new Promise(res => {
    const exts = ['png', 'jpg', 'jpeg', 'webp']; let i = 0;
    const tryNext = () => {
      if (i >= exts.length) return res(null);
      const ext = exts[i++]; if (loadOne.files && !loadOne.files.includes(name + '.' + ext)) return tryNext();
      const im = new Image();
      im.onload = () => { try { res(kind === 'sprite' ? prepSprite(im, true) : kind === 'char' ? prepSprite(im, false) : im); } catch (e) { console.warn('art prep failed', name, e); res(im); } };
      im.onerror = () => tryNext();
      im.src = 'art/' + name + '.' + ext + '?v=' + ART_VER;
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
  const all = []; for (const k in ART_LIST) for (const n of ART_LIST[k]) if (!have || have.includes(n)) all.push([n, k]);
  let done = 0;
  await Promise.all(all.map(([n, k]) => loadOne(n, k).then(im => { if (im) ART[n] = im; done++; onProgress && onProgress(done / all.length); })));
  normalizeChars();
}
// All poses of one character share one crop box (union of the drawings), so poses line up exactly like FNF sprite sheets
// (feet stay in the same place). Then they are shrunk with smooth halving steps to ~2x on-screen size: no jaggies.
function normalizeChars() {
  for (const ch of ['bf', 'glubbb', 'nightmare']) {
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
  const lk = 'icon_' + ch + (losing ? '_lose' : '');
  if (ART[lk]) return { img: ART[lk], fake: false };
  let base = ART['icon_' + ch];
  if (!base) { // derive a head icon from the idle drawing
    const key = 'auto_icon_' + ch;
    if (!DERIVED[key]) { const src = ART[ch + '_idle']; if (!src) return null;
      const ch_h = ch === 'bf' ? Math.min(src.height, Math.round(src.width * 0.62)) : src.height;
      const c = document.createElement('canvas'); c.width = src.width; c.height = ch_h; c.getContext('2d').drawImage(src, 0, 0); DERIVED[key] = c; }
    base = DERIVED[key];
  }
  if (losing) return { img: tinted('lose_' + ch, base, 'rgba(120,40,160,.45)'), fake: true };
  return { img: base, fake: false };
}
