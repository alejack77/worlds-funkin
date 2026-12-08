// Render the code-drawn WORLDS forest (forest.js, same layers as the website) into V-Slice stage backgrounds:
// images/stages/worlds/forest-<name>-v2.png (v2 = realistic trees), at 3x the website's logical size (960 x 600 logical, 60 px extra ground at the bottom).
const path = require('path'), fs = require('fs');
const { chromium } = require(require.resolve('playwright-core', { paths: ['/workspace/worlds-funkin-test'] }));
const ROOT = path.resolve(__dirname, '../..'), OUT = path.join(ROOT, 'vslice-mod/glubbb-week/images/stages/worlds');
const S = 3, VER = process.argv[2] || '-v2', NAMES = ['dusk', 'sunset', 'misty', 'eerie', 'night'];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage();
  await p.setContent('<html><body></body></html>');
  const rngSrc = fs.readFileSync(path.join(ROOT, 'audio.js'), 'utf8').match(/function rng\(seed\)[^\n]*/)[0];
  await p.addScriptTag({ content: `const VW = 960, VH = 600; let g; ${rngSrc}\n` + fs.readFileSync(path.join(ROOT, 'forest.js'), 'utf8').replace("'use strict';", '') + `
    window.renderStage = function (si) {
      const S = ${S};
      // hi-res: every off-screen layer is S times bigger and pre-scaled, so the same drawing code paints it crisp
      const mk0 = mkc; mkc = (w, h) => { const c = mk0(w * S, h * S); c.getContext('2d').scale(S, S); return c; };
      const c = document.createElement('canvas'); c.width = VW * S; c.height = VH * S; g = c.getContext('2d'); g.scale(S, S);
      const P = FP[si]; g.fillStyle = P.gr[1]; g.fillRect(0, 380, VW, VH);   // extra ground under the website's 540 px
      const di = g.drawImage.bind(g);
      g.drawImage = (im, x, y, w, h) => w === undefined ? di(im, x, y, im.width / (im.width > 200 ? S : 1), im.height / (im.width > 200 ? S : 1)) : di(im, x, y, w, h);
      drawForest(si, 0, 1.3, 0.5);
      mkc = mk0; return c.toDataURL('image/png');
    };` });
  for (let si = 0; si < 5; si++) {
    const url = await p.evaluate(i => window.renderStage(i), si);
    const f = path.join(OUT, `forest-${NAMES[si]}${VER}.png`); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
    console.log(f, (fs.statSync(f).size / 1024).toFixed(0) + ' KB');
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
