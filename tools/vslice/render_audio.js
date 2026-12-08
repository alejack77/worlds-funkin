// Render WORLDS FUNKIN' songs offline (OfflineAudioContext in headless Chromium) into V-Slice stems:
//   Inst.ogg (band), Voices-bf.ogg (player side), Voices-<opp>.ogg (opponent side); the NIGHTMARE remix as the "night" variation.
// Uses the game's own audio.js synth + seeded song generator, so the mod plays the same music and the same charts as the website.
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const { chromium } = require(require.resolve('playwright-core', { paths: ['/workspace/worlds-funkin-test'] }));
const ROOT = path.resolve(__dirname, '../..');
const OUT = (process.argv[2] && !/^\d$/.test(process.argv[2])) ? process.argv[2] : path.join(ROOT, 'vslice-mod/glubbb-week/songs');
const ONLY = process.argv.find(a => /^\d$/.test(a));
const TMP = '/workspace/worlds-funkin-test/tmp/vslice-wav'; fs.mkdirSync(TMP, { recursive: true });
const PAGE_JS = `
window.renderStem = async function (which, stem) {
  const def = which === 'night' ? SONG_NIGHT : SONGS[which];
  const S = buildSong(def), sr = 44100, len = Math.ceil((S.endT + 2.5) * sr);
  const ac = new OfflineAudioContext(2, len, sr); AU.ac = ac;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
  AU.master = ac.createGain(); AU.master.gain.value = 0.85; AU.master.connect(comp); comp.connect(ac.destination);
  const nb = ac.createBuffer(1, sr, sr), d = nb.getChannelData(0); for (let i = 0; i < sr; i++) d[i] = Math.random() * 2 - 1; AU.noise = nb;
  const n = 40, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25); AU.pulse = ac.createPeriodicWave(re, im);
  const buses = { music: ac.createGain(), p: ac.createGain(), o: ac.createGain() };
  buses.music.gain.value = 0.8; buses.p.gain.value = 1; buses.o.gain.value = 0.9; for (const k in buses) buses[k].connect(AU.master);
  if (def.night || def.creepy) { const dl = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(); dl.delayTime.value = 60 / def.bpm * 0.75; fb.gain.value = 0.34; wet.gain.value = 0.22;
    for (const k in buses) buses[k].connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(AU.master); }
  const voices = { player: def.creepy ? 'glubbb' : 'bf', opp: def.opp === 'nightmare' ? 'nightmare' : 'glubbb', partner: 'glubbb' };
  for (const e of S.ev) {
    if (stem === 'inst' ? e.k === 'lead' : (e.k !== 'lead' || e.side !== stem)) continue;
    playEvent(e, e.t, buses, voices);
  }
  const buf = await ac.startRendering();
  const L = buf.getChannelData(0), R = buf.getChannelData(1), out = new Int16Array(len * 2);
  for (let i = 0; i < len; i++) { out[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; out[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; }
  const u8 = new Uint8Array(out.buffer); let s = ''; const CH = 0x8000;
  for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
  return { b64: btoa(s), endT: S.endT, len, bpm: def.bpm };
};`;
function wav(pcm, sr = 44100) {
  const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40); return Buffer.concat([h, pcm]);
}
const JOBS = [ // [song index or 'night', song id, opponent voice id, file suffix]
  [0, 'glubbb-glubbb', 'glubbb', ''],
  [1, 'nose-to-nose', 'glubbb', ''], [2, 'almond-water', 'glubbb', ''], [3, 'glubbb-nation', 'leafy', '', 'glubbb-player'],
];
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required', '--no-sandbox'] });
  const page = await browser.newPage();
  await page.setContent('<html><body></body></html>');
  await page.addScriptTag({ content: fs.readFileSync(path.join(ROOT, 'audio.js'), 'utf8') + '\n' + PAGE_JS });
  const info = {};
  for (const [which, id, opp, suf, pl] of JOBS) {
    if (ONLY !== undefined && String(which) !== ONLY) continue;
    fs.mkdirSync(path.join(OUT, id), { recursive: true });
    for (const [stem, name] of [['inst', 'Inst'], ['p', 'Voices-' + (pl || 'bf')], ['o', 'Voices-' + opp]]) {
      const r = await page.evaluate(([w, s]) => window.renderStem(w, s), [which, stem]);
      const w = path.join(TMP, `${id}${suf}-${name}.wav`); fs.writeFileSync(w, wav(Buffer.from(r.b64, 'base64')));
      const o = path.join(OUT, id, `${name}${suf}.ogg`);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', w, '-c:a', 'libvorbis', '-q:a', '5', o]);
      info[`${id}${suf}`] = { endT: r.endT, bpm: r.bpm };
      console.log(o, (fs.statSync(o).size / 1024).toFixed(0) + ' KB', r.endT.toFixed(2) + 's');
    }
  }
  fs.writeFileSync(path.join(TMP, 'info.json'), JSON.stringify(info, null, 1));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
