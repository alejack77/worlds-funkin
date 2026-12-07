// Renders the code-drawn Glubbb v3 into an FNF Sparrow sheet + icons (no AI). Run from the repo:
//   node tools/glubbb_v3/make_sheet.js     (needs playwright-core + Chrome; tools/node_modules)
// Writes NEW versioned files only: art/glubbb_sheet_v3.png/.xml, art/icon_glubbb_v3.png, art/icon_glubbb_lose_v3.png
const path = require('path'), fs = require('fs');
const { chromium } = require(require.resolve('playwright-core', { paths: [__dirname, '/workspace/worlds-funkin-test'] }));
const ROOT = path.join(__dirname, '..', '..'), ART = path.join(ROOT, 'art');
const ANIMS = [ // Sparrow prefix -> frames
  ['Glubbb idle', ['idle0', 'idle1', 'idle2', 'idle3']],
  ['Glubbb LEFT', ['left0', 'left1']], ['Glubbb DOWN', ['down0', 'down1']], ['Glubbb UP', ['up0', 'up1']], ['Glubbb RIGHT', ['right0', 'right1']],
  ['Glubbb LEFT MISS', ['leftmiss']], ['Glubbb DOWN MISS', ['downmiss']], ['Glubbb UP MISS', ['upmiss']], ['Glubbb RIGHT MISS', ['rightmiss']],
  ['Glubbb HEY', ['hey0', 'hey1']],
];
const FW = 640, FH = 700, AX = 320, AY = 680, COLS = 6;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage();
  await p.goto('file://' + path.join(__dirname, 'page.html'));
  const out = await p.evaluate(({ ANIMS, FW, FH, AX, AY, COLS }) => {
    const frames = []; for (const [pre, list] of ANIMS) list.forEach((pose, i) => frames.push({ name: pre + String(i).padStart(4, '0'), pose }));
    const rows = Math.ceil(frames.length / COLS), cv = document.createElement('canvas'); cv.width = FW * COLS; cv.height = FH * rows;
    const c = cv.getContext('2d');
    frames.forEach((f, i) => { f.x = (i % COLS) * FW; f.y = Math.floor(i / COLS) * FH; c.save(); c.beginPath(); c.rect(f.x, f.y, FW, FH); c.clip(); c.translate(f.x + AX, f.y + AY); glDraw(c, glPose(f.pose), { noShadow: true }); c.restore(); });
    // icons: 150x150 head close-up, facing right (toward the bar centre) like FNF opponent icons
    const icon = lose => { const k = document.createElement('canvas'); k.width = k.height = 150; const x = k.getContext('2d');
      x.translate(62, 180); x.scale(0.4, 0.4); const P = glPose(lose ? 'downmiss' : 'idle3'); if (lose) { P.dy = 0; P.sx = 1; P.sy = 1; P.nose = 0.35; } else { P.mouth = 0.55; }
      glDraw(x, P, { noShadow: true }); return k.toDataURL('image/png'); };
    // contact sheet with labels on a checker background
    const cs = document.createElement('canvas'), cw = 280, ch = 330; cs.width = cw * COLS; cs.height = ch * rows; const x = cs.getContext('2d');
    x.fillStyle = '#4b5a8a'; x.fillRect(0, 0, cs.width, cs.height);
    frames.forEach((f, i) => { const gx = (i % COLS) * cw, gy = Math.floor(i / COLS) * ch; x.fillStyle = (i % 2) ? '#56679c' : '#4b5a8a'; x.fillRect(gx, gy, cw, ch);
      x.drawImage(cv, f.x, f.y, FW, FH, gx, gy, cw, cw * FH / FW); x.fillStyle = '#fff'; x.font = 'bold 16px sans-serif'; x.fillText(f.name, gx + 8, gy + ch - 8); });
    return { sheet: cv.toDataURL('image/png'), frames: frames.map(({ name, x, y }) => ({ name, x, y })), icon: icon(false), lose: icon(true), contact: cs.toDataURL('image/png') };
  }, { ANIMS, FW, FH, AX, AY, COLS });
  const save = (f, d) => fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64'));
  save(path.join(ART, 'glubbb_sheet_v3.png'), out.sheet);
  save(path.join(ART, 'icon_glubbb_v3.png'), out.icon);
  save(path.join(ART, 'icon_glubbb_lose_v3.png'), out.lose);
  const xml = ['<?xml version="1.0" encoding="utf-8"?>', `<TextureAtlas imagePath="glubbb_sheet_v3.png" anchorX="${AX}" anchorY="${AY}">`, '<!-- Glubbb v3: code-drawn (tools/glubbb_v3), no AI. Frames are untrimmed; anchor = feet. -->',
    ...out.frames.map(f => `  <SubTexture name="${f.name}" x="${f.x}" y="${f.y}" width="${FW}" height="${FH}" frameX="0" frameY="0" frameWidth="${FW}" frameHeight="${FH}"/>`), '</TextureAtlas>', ''].join('\n');
  fs.writeFileSync(path.join(ART, 'glubbb_sheet_v3.xml'), xml);
  const contact = process.argv[2]; if (contact) save(contact, out.contact);
  console.log('frames', out.frames.length, 'sheet written');
  await b.close();
})();
