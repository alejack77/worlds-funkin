'use strict';
// ===================== WORLDS FUNKIN' — synth + song/chart generator (all original) =====================
const AU = { ac: null, master: null, sfx: null, noise: null, pulse: null, unlocked: false };
function auInit() {
  if (AU.ac) return AU.ac;
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  let ac; try { ac = new C({ latencyHint: 'interactive' }); } catch (e) { ac = new C(); }
  AU.ac = ac;
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -12; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
  AU.master = ac.createGain(); AU.master.gain.value = 0.85; AU.master.connect(comp); comp.connect(ac.destination);
  AU.sfx = ac.createGain(); AU.sfx.gain.value = 0.5; AU.sfx.connect(AU.master);
  const len = ac.sampleRate, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  AU.noise = b;
  const n = 40, re = new Float32Array(n), im = new Float32Array(n);
  for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25);
  AU.pulse = ac.createPeriodicWave(re, im);
  return ac;
}
function auUnlock() {
  const ac = auInit(); if (!ac) return;
  if (ac.state !== 'running' && !(window.G && G.paused)) { try { ac.resume(); } catch (e) {} }
  if (!AU.unlocked) {
    try { const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0); } catch (e) {}
    AU.unlocked = true;
  }
}
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function noiseSrc(t, dur) { const s = AU.ac.createBufferSource(); s.buffer = AU.noise; s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05); return s; }
function gainEnv(t, v, a, dec, dest) { const g = AU.ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); g.connect(dest); return g; }

const INST = {
  kick(t, dest, v = 1) {
    const ac = AU.ac, o = ac.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    o.connect(gainEnv(t, 0.9 * v, 0.002, 0.3, dest)); o.start(t); o.stop(t + 0.35);
  },
  snare(t, dest, v = 1) {
    const ac = AU.ac, n = noiseSrc(t, 0.2), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 0.6;
    n.connect(f); f.connect(gainEnv(t, 0.5 * v, 0.002, 0.17, dest));
    const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
    o.connect(gainEnv(t, 0.35 * v, 0.002, 0.08, dest)); o.start(t); o.stop(t + 0.12);
  },
  hat(t, dest, v = 1, open = false) {
    const ac = AU.ac, n = noiseSrc(t, open ? 0.3 : 0.06), f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7500;
    n.connect(f); f.connect(gainEnv(t, 0.16 * v, 0.001, open ? 0.25 : 0.04, dest));
  },
  crash(t, dest, v = 1) {
    const ac = AU.ac, n = noiseSrc(t, 1.4), f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 4000;
    n.connect(f); f.connect(gainEnv(t, 0.18 * v, 0.003, 1.3, dest));
  },
  clap(t, dest, v = 1) {
    const ac = AU.ac;
    for (let i = 0; i < 3; i++) { const n = noiseSrc(t + i * 0.011, 0.12), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 1.2; n.connect(f); f.connect(gainEnv(t + i * 0.011, 0.35 * v, 0.001, i === 2 ? 0.14 : 0.02, dest)); }
  },
  bass(t, dest, m, dur, v = 1, pop = false) { // slap / pop bass
    const ac = AU.ac, f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 5;
    f.frequency.setValueAtTime(pop ? 5000 : 2600, t); f.frequency.exponentialRampToValueAtTime(pop ? 900 : 420, t + 0.14);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * v, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.22 * v, t + 0.12); g.gain.setValueAtTime(0.22 * v, t + Math.max(0.13, dur)); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.13, dur) + 0.05);
    f.connect(g); g.connect(dest);
    const o1 = ac.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = mtof(m);
    const o2 = ac.createOscillator(); o2.type = 'square'; o2.frequency.value = mtof(m) * 0.5; const g2 = ac.createGain(); g2.gain.value = 0.5; o2.connect(g2); g2.connect(f);
    o1.connect(f); const end = t + Math.max(0.13, dur) + 0.08; o1.start(t); o2.start(t); o1.stop(end); o2.stop(end);
    const n = noiseSrc(t, 0.02), hf = ac.createBiquadFilter(); hf.type = 'highpass'; hf.frequency.value = 2500; n.connect(hf); hf.connect(gainEnv(t, (pop ? 0.25 : 0.15) * v, 0.001, 0.015, dest));
  },
  ep(t, dest, ms, dur, v = 1) { // bright electric piano stab
    const ac = AU.ac;
    for (const m of ms) {
      const f = mtof(m), end = t + dur + 0.25;
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09 * v, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.04 * v, t + 0.25); g.gain.setValueAtTime(0.04 * v, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, end); g.connect(dest);
      const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(g); o.start(t); o.stop(end);
      const o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2; const g2 = gainEnv(t, 0.05 * v, 0.003, 0.18, dest); o2.connect(g2); o2.start(t); o2.stop(t + 0.25);
    }
  },
  brass(t, dest, ms, dur, v = 1) {
    const ac = AU.ac, f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1;
    f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(3800, t + 0.04); f.frequency.exponentialRampToValueAtTime(1600, t + 0.25);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07 * v, t + 0.02); g.gain.setValueAtTime(0.07 * v, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
    f.connect(g); g.connect(dest);
    for (const m of ms) for (const dt of [-9, 9]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = dt; o.connect(f); o.start(t); o.stop(t + dur + 0.15); }
  },
  pad(t, dest, ms, dur, v = 1) { // slow spooky pad: detuned saws through a breathing low-pass
    const ac = AU.ac, f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(380, t); f.frequency.linearRampToValueAtTime(1500, t + dur * 0.5); f.frequency.linearRampToValueAtTime(420, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.055 * v, t + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.2); f.connect(g); g.connect(dest);
    for (const m of ms) for (const dt of [-12, 11]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m - 12); o.detune.value = dt; o.connect(f); o.start(t); o.stop(t + dur + 0.25); }
  },
  ping(t, dest, m, v = 1) { // glassy high ping
    const ac = AU.ac, o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(m); const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5; lg.gain.value = 9; l.connect(lg); lg.connect(o.detune);
    o.connect(gainEnv(t, 0.07 * v, 0.01, 1.4, dest)); o.start(t); l.start(t); o.stop(t + 1.5); l.stop(t + 1.5);
  },
  lead(t, dest, m, dur, v, voice) {
    const ac = AU.ac, f0 = mtof(m), d = Math.max(0.07, dur), end = t + d + 0.08;
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16 * v, t + 0.008);
    g.gain.setValueAtTime(0.13 * v, t + d); g.gain.exponentialRampToValueAtTime(0.0001, end); g.connect(dest);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.connect(g);
    const oscs = [];
    const mk = (type, mul, det, gv) => { const o = ac.createOscillator(); if (type === 'pulse') o.setPeriodicWave(AU.pulse); else o.type = type; o.frequency.value = f0 * mul; o.detune.value = det || 0; const gg = ac.createGain(); gg.gain.value = gv; o.connect(gg); gg.connect(lp); oscs.push(o); return o; };
    if (voice === 'glubbb') { // bubbly "glub" glide + wobble
      lp.frequency.value = 2600; const o = mk('square', 1, 0, 0.6); mk('sine', 0.5, 0, 0.5);
      o.frequency.setValueAtTime(f0 * 0.8, t); o.frequency.exponentialRampToValueAtTime(f0, t + 0.05);
    } else if (voice === 'nightmare') {
      lp.frequency.value = 1900; lp.Q.value = 4; mk('sawtooth', 1, -16, 0.45); mk('sawtooth', 1, 16, 0.45); mk('square', 0.5, 0, 0.35);
    } else { // bf: bright pulse "beep"
      lp.frequency.value = 4200; const o = mk('pulse', 1, 0, 0.8); mk('triangle', 2, 0, 0.12);
      o.frequency.setValueAtTime(f0 * 0.97, t); o.frequency.exponentialRampToValueAtTime(f0, t + 0.03);
    }
    if (d > 0.18) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(voice === 'glubbb' ? 22 : 12, t + 0.25); l.connect(lg); for (const o of oscs) lg.connect(o.detune); l.start(t); l.stop(end); }
    for (const o of oscs) { o.start(t); o.stop(end); }
  },
};
// little UI sounds
function sfx(kind) {
  const ac = AU.ac; if (!ac || ac.state !== 'running') return; const t = ac.currentTime + 0.005, d = AU.sfx;
  if (kind === 'blip') INST.lead(t, d, 84, 0.04, 0.6, 'bf');
  else if (kind === 'confirm') { [72, 76, 79, 84].forEach((m, i) => INST.lead(t + i * 0.05, d, m, 0.05, 0.7, 'bf')); }
  else if (kind === 'back') INST.lead(t, d, 64, 0.06, 0.6, 'bf');
  else if (kind === 'miss') { const o = ac.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.15); const f = ac.createBiquadFilter(); f.frequency.value = 600; o.connect(f); f.connect(gainEnv(t, 0.25, 0.003, 0.15, d)); o.start(t); o.stop(t + 0.2); }
  else if (kind === 'taunt') { INST.clap(t, d, 1.2); INST.brass(t, d, [79, 83, 86], 0.08, 1.3); }
  else if (kind === 'tick') INST.hat(t, d, 2);
  else if (kind === 'go') { INST.crash(t, d, 1); INST.brass(t, d, [72, 76, 79, 83], 0.25, 1.4); }
  else if (kind === 'gameover') { [64, 61, 58, 54].forEach((m, i) => INST.lead(t + i * 0.18, d, m, 0.16, 0.8, 'bf')); }
}

// ---------------------------------------------------------------- music theory
const CHORD = { maj7: [0, 4, 7, 11], maj9: [0, 4, 7, 11, 14], m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14], '9': [0, 4, 7, 10, 14], '7#9': [0, 4, 7, 10, 15], sus9: [0, 5, 7, 10, 14], m11: [0, 3, 7, 10, 14, 17], '6/9': [0, 4, 7, 9, 14] };
const MODES = { major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], mixo: [0, 2, 4, 5, 7, 9, 10], minor: [0, 2, 3, 5, 7, 8, 10] };
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- the four songs of Glubbb Week
const SONGS = [
  { id: 'glubbb-glubbb', name: 'Glubbb Glubbb', bpm: 104, key: 53, mode: 'major', seed: 7, pairs: 6, dens: [1, 1], simple: true, opp: 'glubbb', bg: 'bg_song1',
    prog: [[0, 'maj9'], [9, 'm9'], [2, 'm9'], [7, 'sus9'], [0, 'maj9'], [9, 'm9'], [5, 'maj7'], [7, '9']], speed: [1.25, 1.55, 1.9, 2.2, 2.6], blurb: 'Meet the Glubbb. The easy one!' },
  { id: 'nose-to-nose', name: 'Nose to Nose', bpm: 156, key: 55, mode: 'dorian', seed: 21, pairs: 8, dens: [2, 3], opp: 'glubbb', bg: 'bg_song2',
    prog: [[0, 'm9'], [5, '9'], [0, 'm9'], [5, '9'], [8, 'maj9'], [7, '7#9'], [3, 'maj7'], [7, '7#9']], speed: [1.6, 2.0, 2.5, 2.8, 3.1], blurb: 'Getting to know each other.' },
  { id: 'almond-water', name: 'Almond Water', bpm: 170, key: 57, mode: 'dorian', seed: 33, pairs: 9, dens: [2, 4], opp: 'glubbb', bg: 'bg_song3',
    prog: [[0, 'm9'], [5, '9'], [8, 'maj9'], [7, '7#9'], [0, 'm11'], [5, '9'], [3, 'maj9'], [7, '7#9']], speed: [1.7, 2.2, 2.7, 3.0, 3.3], blurb: 'Best friends... almost.' },
  { id: 'glubbb-nation', name: 'Glubbb Nation', bpm: 182, key: 45, mode: 'minor', seed: 45, pairs: 10, dens: [3, 4], opp: 'leafy', bg: 'bg_song4', creepy: true, // build 23: creepy .exe finale - lower key, dark minor (i - bII - iv - V), echo + pad + bell
    prog: [[0, 'm9'], [1, 'maj7'], [5, 'm9'], [7, '7#9'], [0, 'm11'], [8, 'maj7'], [1, 'maj7'], [7, '7#9']], speed: [1.8, 2.3, 2.9, 3.2, 3.5], blurb: 'The creepy finale: Glubbb vs Leafy.exe!' },
];
// NIGHTMARE difficulty of Glubbb Glubbb: the same moody minor-key remix and night forest, with a harder chart (dense 16ths, jacks, chords)
const SONG_NIGHT = { id: 'glubbb-glubbb-night', name: 'Glubbb Glubbb (Nightmare)', bpm: 140, key: 53, mode: 'minor', seed: 7, pairs: 10, dens: [4, 4], opp: 'glubbb', stage: 4, night: true, nightmareChart: true,
  prog: [[0, 'm9'], [8, 'maj9'], [5, 'm9'], [7, '7#9'], [0, 'm11'], [3, 'maj9'], [5, 'm9'], [10, '9']], speed: [2.65, 2.65, 2.65, 2.65], blurb: 'Glubbb Glubbb after dark.' };
const MENU_SONG = { id: 'menu', name: 'menu', bpm: 128, key: 55, mode: 'major', seed: 3, pairs: 0, dens: [1, 1], prog: [[0, 'maj9'], [4, 'm7'], [9, 'm9'], [2, '9']], menu: true };

const DRUMS = { // 2-bar breakbeat (32 steps). x = hit, o = soft/ghost
  kick:  'x.....x...x.....x.x.......x..x..',
  snare: '....x.......x.......x.......x.x.',
  ghost: '.......o.o.....o.......o.......o',
};
const BASSPAT = [ // [step, degree('r','o','5','7','3'), len, pop]
  [0, 'r', 2, 0], [3, 'r', 1, 0], [4, 'o', 1, 1], [6, 'r', 2, 0], [8, '5', 1, 0], [10, 'r', 1, 0], [11, 'o', 1, 1], [13, '7', 1, 0], [14, 'o', 2, 1],
];
const COMP = [[0, 3], [6, 2], [10, 2], [14, 2]];
const BASSNIGHT = [[0, 'r', 6, 0], [6, 'o', 2, 0], [8, '5', 4, 0], [12, 'r', 3, 0], [15, 'o', 1, 1]];
const COMPNIGHT = [[0, 6], [10, 4]];

function buildSong(def) {
  const R = rng(def.seed), sd = 60 / def.bpm / 4; // step duration
  const ev = [], notes = [], sections = [];
  const scale = []; for (let m = def.key; m < def.key + 48; m++) if (MODES[def.mode].includes((m - def.key + 120) % 12)) scale.push(m);
  const chordAt = bar => def.prog[((bar % def.prog.length) + def.prog.length) % def.prog.length];
  const chordTones = bar => { const [r, q] = chordAt(bar); return CHORD[q].map(i => (def.key + r + i) % 12); };
  const LO = def.key + 12, HI = def.key + 31, MID = def.key + 21;
  let pPrev = MID;
  function pitchFor(bar, step, prev, R) {
    if (step % 4 === 0 || R() < 0.25) { // chord tone near prev
      const ct = chordTones(bar), cands = [];
      for (let m = LO; m <= HI; m++) if (ct.includes(m % 12) && Math.abs(m - prev) <= 7 && m !== prev) cands.push(m);
      cands.sort((a, b) => Math.abs(a - prev) - Math.abs(b - prev));
      if (cands.length) return cands[Math.floor(R() * Math.min(3, cands.length))];
    }
    let i = scale.indexOf(prev); if (i < 0) i = scale.findIndex(m => m >= prev);
    let dir = R() < 0.5 ? -1 : 1; if (prev > MID + 6) dir = -1; if (prev < MID - 6) dir = 1;
    i = Math.max(0, Math.min(scale.length - 1, i + dir * (1 + (R() < 0.35 ? 1 : 0))));
    return Math.max(LO, Math.min(HI, scale[i]));
  }
  const PROB = def.simple ? [[0.72, 0, 0, 0]] : def.nightmareChart ? [[1, 0.78, 0.94, 0.82]] : [[0.85, 0, 0.4, 0], [0.88, 0, 0.6, 0.15], [0.9, 0.3, 0.7, 0.4], [0.95, 0.45, 0.8, 0.55]];
  function rhythm(L, steps, R) { // returns [{s,len,hold}]
    const P = PROB[def.simple || def.nightmareChart ? 0 : Math.min(4, L) - 1], bar1 = [];
    for (let s = 0; s < 16; s++) if (R() < P[s % 4]) bar1.push(s);
    if (bar1[0] !== 0) bar1.unshift(0);
    let all = bar1.slice();
    if (steps === 32) { for (const s of bar1) if (s < 8) all.push(s + 16); for (let s = 24; s < 32; s++) if (R() < P[s % 4]) all.push(s); }
    const endS = steps === 32 ? (L <= 1 ? 24 : 28) : 12;
    all = all.filter(s => s < endS - 1); all.push(endS); all = [...new Set(all)].sort((a, b) => a - b);
    return all.map((s, i) => { const nx = i + 1 < all.length ? all[i + 1] : steps; const len = nx - s; const hold = def.simple ? (i === all.length - 1 && steps === 32) : (i === all.length - 1) || (len >= 4 && R() < 0.55) || (len >= 3 && L <= 1 && R() < 0.3); return { s, len, hold }; });
  }
  function phrase(bar0, rh, R, copyFrom) {
    const out = []; let prev = pPrev;
    rh.forEach((n, i) => {
      const bar = bar0 + Math.floor(n.s / 16);
      let p;
      if (copyFrom && n.s < 16 && copyFrom[i]) p = copyFrom[i].p; else p = pitchFor(bar, n.s, prev, R);
      prev = p; out.push({ s: n.s, len: n.len, hold: n.hold, p });
    });
    pPrev = prev; return out;
  }
  function lanesFor(list) { // map pitches -> 4 lanes by rank
    const u = [...new Set(list.map(n => n.p))].sort((a, b) => a - b), nU = u.length;
    for (const n of list) { const r = u.indexOf(n.p); n.lane = nU <= 1 ? 2 : Math.round(r * 3 / (nU - 1)); }
    for (let i = 1; i < list.length; i++) { const a = list[i - 1], b = list[i];
      if (def.nightmareChart && (b.s - a.s) <= 2 && R() < 0.38) continue; // keep a jack (same lane, tight 16ths)
      if ((b.p !== a.p || def.simple) && b.lane === a.lane) b.lane = (b.lane + (b.p > a.p ? 1 : 3)) % 4; }
  }
  function emitPhrase(list, bar0, side, singer) {
    for (const n of list) {
      const t = (bar0 * 16 + n.s) * sd;
      const holdT = n.hold ? Math.max(sd * 1.5, (n.len - 1) * sd) : 0;
      ev.push({ t, k: 'lead', m: n.p, d: n.hold ? holdT + sd * 0.6 : Math.min(n.len, 2) * sd * 0.8, side, singer });
      notes.push({ t, lane: n.lane, side, singer, hold: holdT, step: n.s, bar: bar0 });
      // NIGHTMARE: two-note chords on stronger beats (fair: never 3-wide, not on a hold, not every note)
      if (def.nightmareChart && side === 'p' && !n.hold && (n.s % 4 === 0 || n.s % 4 === 2) && R() < 0.42) {
        const lane2 = (n.lane + (R() < 0.5 ? 1 : 3)) % 4;
        notes.push({ t, lane: lane2, side, singer, hold: 0, step: n.s, bar: bar0 });
      }
    }
  }
  // ---------- structure
  let bar = 0; const intro = def.menu ? 8 : 4;
  sections.push({ type: 'intro', bar0: 0, bars: intro, side: 'o' }); bar = intro;
  for (let i = 0; i < def.pairs; i++) {
    const L = def.dens[0] + Math.round((def.dens[1] - def.dens[0]) * i / Math.max(1, def.pairs - 1));
    const rh = rhythm(L, 32, R);
    const o = phrase(bar, rh, R), p = phrase(bar + 2, rh, R, o);
    lanesFor(o.concat(p));
    const pSinger = def.team ? (i % 2 === 0 ? 'player' : 'partner') : 'player';
    emitPhrase(o, bar, 'o', 'opp'); sections.push({ type: 'o', bar0: bar, bars: 2, side: 'o', singer: 'opp' });
    emitPhrase(p, bar + 2, 'p', pSinger); sections.push({ type: 'p', bar0: bar + 2, bars: 2, side: 'p', singer: pSinger });
    bar += 4;
  }
  if (!def.menu) { // fast back-and-forth finale (1-bar exchanges)
    for (let i = 0; i < 4; i++) {
      const L = Math.min(4, def.dens[1] + 1), rh = rhythm(L, 16, R), side = i % 2 ? 'p' : 'o';
      const ph = phrase(bar, rh, R); lanesFor(ph);
      const singer = side === 'o' ? 'opp' : (def.team ? 'both' : 'player');
      emitPhrase(ph, bar, side, singer); sections.push({ type: side, bar0: bar, bars: 1, side, singer, fast: true }); bar++;
    }
    sections.push({ type: 'outro', bar0: bar, bars: 2, side: 'p' });
  }
  const total = def.menu ? bar : bar + 2;
  // ---------- band
  for (let b = 0; b < total; b++) {
    const t0 = b * 16 * sd, [cr, cq] = chordAt(b), root = def.key + cr - 12, ints = CHORD[cq];
    const isOutro = !def.menu && b >= total - 2, isIntro = b < intro, fast = sections.some(s => s.fast && s.bar0 === b);
    const step = (s) => t0 + s * sd;
    if (isOutro) {
      if (b === total - 2) { ev.push({ t: t0, k: 'crash' }, { t: t0, k: 'kick' }, { t: t0, k: 'brass', ms: voice(root + 12, ints), d: sd * 12 }, { t: t0, k: 'bass', m: root, d: sd * 12, pop: 0 }); }
      continue;
    }
    // drums
    const half = isIntro && b < 2 && !def.menu;
    for (let s = 0; s < 16; s++) {
      const s2 = (b % 2) * 16 + s;
      if (DRUMS.kick[s2] === 'x') ev.push({ t: step(s), k: 'kick' });
      if (!half && DRUMS.snare[s2] === 'x') ev.push({ t: step(s), k: 'snare' });
      if (!half && DRUMS.ghost[s2] === 'o') ev.push({ t: step(s), k: 'snare', v: 0.3 });
      if (s % 2 === 0 || fast || (def.dens[1] >= 4 && !isIntro)) ev.push({ t: step(s), k: 'hat', v: s % 4 === 2 ? 1 : 0.6, open: s === 14 && b % 2 === 1 });
    }
    if (b % 8 === 0 || b === intro) ev.push({ t: t0, k: 'crash' });
    // slap bass
    if (!(isIntro && b === 0 && !def.menu)) for (const [s, deg, len, pop] of (def.night ? BASSNIGHT : BASSPAT)) {
      const m = root + ({ r: 0, o: 12, '5': 7, '7': ints[3] || 10, '3': ints[1] }[deg]);
      ev.push({ t: step(s), k: 'bass', m, d: len * sd * 0.9, pop });
    }
    // EP comp + brass
    const vs = voice(root + 12, ints);
    for (const [s, len] of (def.night ? COMPNIGHT : COMP)) ev.push({ t: step(s), k: 'ep', ms: vs, d: len * sd });
    if (def.night || def.creepy) { ev.push({ t: t0, k: 'pad', ms: vs, d: 16 * sd }); if (b % 2 === 0) ev.push({ t: step(8), k: 'ping', m: def.key + 36 + ints[(b / 2 | 0) % ints.length] }); }
    if (b % 4 === 3 || fast) ev.push({ t: step(14), k: 'brass', ms: voice(def.key + chordAt(b + 1)[0], CHORD[chordAt(b + 1)[1]]), d: sd * 2 });
  }
  if (def.night) for (const e of ev) if (e.k === 'kick' || e.k === 'snare' || e.k === 'hat' || e.k === 'crash') e.v = (e.v || 1) * 0.6;
  ev.sort((a, b) => a.t - b.t); notes.sort((a, b) => a.t - b.t);
  return { def, sd, beat: sd * 4, bar: sd * 16, ev, notes, sections, bars: total, endT: total * 16 * sd + 0.3 };
}

// ---------- ERECT (3) and NIGHTMARE (4) charts: built from the song's own Hard notes, same music and timing.
// Adds notes in the gaps on the 16th grid, two-note chords on strong beats and jacks (same lane twice in a row).
// Fair: never more than 2 notes at once on one side, no 32nds, nothing inside a hold on the same lane, chords never on holds.
function enhanceChart(S, def, level) {
  const sd = S.sd, R = rng((def.seed * 31 + (level === 4 ? 977 : 613)) >>> 0);
  const P = level === 4
    ? { gap4: 0.5, gap4dbl: 0.3, gap3: 0.45, gap2: 0.42, chord: 0.34, jack: 0.4 }
    : { gap4: 0.3, gap4dbl: 0, gap3: 0.2, gap2: 0.12, chord: 0.16, jack: 0.12 };
  const base = S.notes.map(n => Object.assign({}, n, { abs: Math.round(n.t / sd), holdS: Math.round((n.hold || 0) / sd) }));
  const out = base.slice();
  for (const side of ['o', 'p']) {
    const list = base.filter(n => n.side === side).sort((a, b) => a.abs - b.abs);
    const times = [...new Set(list.map(n => n.abs))];
    const at = t => list.filter(n => n.abs === t);
    const held = (lane, t) => list.some(n => n.lane === lane && n.holdS > 0 && n.abs < t && t <= n.abs + n.holdS);
    const add = (t, lane, from) => { if (held(lane, t)) return false; if (out.some(n => n.side === side && n.abs === t && n.lane === lane)) return false;
      out.push({ t: t * sd, lane, side, singer: from.singer === 'partner' || from.singer === 'both' ? 'player' : from.singer, hold: 0, step: from.step, bar: from.bar, abs: t, holdS: 0, extra: true }); return true; };
    for (let i = 0; i + 1 < times.length; i++) {
      const a = times[i], b = times[i + 1], gap = b - a, prev = at(a), next = at(b);
      if (prev.length !== 1) continue;
      const pn = prev[0];
      if (gap === 4) {
        const dbl = R() < P.gap4dbl;
        if (dbl) { add(a + 1, pn.lane, pn); add(a + 3, next[0].lane, next[0]); }
        else if (R() < P.gap4) add(a + 2, (pn.lane + (R() < 0.5 ? 1 : 3)) % 4, pn);
      } else if (gap === 3) { if (R() < P.gap3) add(a + (R() < 0.5 ? 1 : 2), (pn.lane + (R() < 0.5 ? 1 : 3)) % 4, pn); }
      else if (gap === 2) {
        if (R() < P.jack) add(a + 1, pn.lane, pn);            // jack: same lane as the note before
        else if (R() < P.gap2) add(a + 1, (pn.lane + (R() < 0.5 ? 1 : 3)) % 4, pn);
      }
    }
    // chords
    for (const t of times) {
      const ns = at(t); if (ns.length !== 1) continue; const n = ns[0];
      if (n.holdS > 0 || !(t % 4 === 0 || t % 4 === 2)) continue;
      if (out.filter(x => x.side === side && x.abs === t).length !== 1) continue;
      if (R() < P.chord) { const l2 = (n.lane + (R() < 0.5 ? 1 : 3)) % 4; if (!held(l2, t)) out.push(Object.assign({}, n, { lane: l2, extra: true })); }
    }
  }
  out.sort((a, b) => a.t - b.t || a.lane - b.lane);
  return out;
}

function voice(root, ints) { // close voicing in the mid register, without the root
  const out = []; for (const i of ints.slice(1)) { let m = root + i; while (m < 58) m += 12; while (m > 76) m -= 12; out.push(m); }
  return out.sort((a, b) => a - b);
}
function playEvent(e, at, buses, voices) {
  const mb = buses.music;
  switch (e.k) {
    case 'kick': INST.kick(at, mb, e.v || 1); break;
    case 'snare': INST.snare(at, mb, e.v || 1); break;
    case 'hat': INST.hat(at, mb, e.v || 1, e.open); break;
    case 'crash': INST.crash(at, mb, e.v || 1); break;
    case 'bass': INST.bass(at, mb, e.m, e.d, 1, e.pop); break;
    case 'ep': INST.ep(at, mb, e.ms, e.d); break;
    case 'brass': INST.brass(at, mb, e.ms, e.d); break;
    case 'pad': INST.pad(at, mb, e.ms, e.d); break;
    case 'ping': INST.ping(at, mb, e.m); break;
    case 'lead': {
      const dest = e.side === 'p' ? buses.p : buses.o;
      if (e.singer === 'both') { INST.lead(at, dest, e.m, e.d, 0.7, voices.player); INST.lead(at, dest, e.m + 12, e.d, 0.5, voices.partner); }
      else INST.lead(at, dest, e.m, e.d, 1, voices[e.singer] || 'bf');
      break;
    }
  }
}
