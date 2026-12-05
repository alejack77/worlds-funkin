// node tools/export_art.js  -> renders tools/art_gen.html in headless Chrome (needs: npm i playwright-core, Google Chrome)
const { chromium } = require('playwright-core'); const fs = require('fs'), path = require('path');
const ART = path.join(__dirname, '..', 'art');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const p = await b.newPage(); p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()));
  await p.goto('file://' + path.join(__dirname, 'art_gen.html'));
  const save = async (name, expr) => { const d = await p.evaluate(expr); fs.writeFileSync(path.join(ART, name + '.png'), Buffer.from(d.split(',')[1], 'base64')); console.log('wrote', name); };
  const only = process.argv[2];
  for (const k of ['idle', 'left', 'down', 'up', 'right', 'miss', 'taunt']) if (!only || only === 'bf') await save('bf_' + k, `gen.bf('${k}').toDataURL()`);
  if (!only || only === 'bf') { await save('icon_bf', `gen.icon('bf').toDataURL()`); await save('icon_bf_lose', `gen.icon('bf_lose').toDataURL()`); }
  if (!only || only === 'nm') await save('nightmare_idle', `gen.nightmare().toDataURL()`);
  if (!only || only === 'misc') {
    await save('speakers', `gen.speakers().toDataURL()`);
    const gl = 'data:image/png;base64,' + fs.readFileSync(path.join(ART, 'glubbb_idle.png')).toString('base64');
    await p.evaluate(async u => { window.GL = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = u; }); }, gl);
    for (const k of ['pool', 'almond', 'icecream', 'party']) await save('crowd_' + k, `gen.crowd('${k}', GL).toDataURL()`);
  }
  await b.close();
})();
