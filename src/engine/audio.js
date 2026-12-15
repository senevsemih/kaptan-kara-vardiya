// WebAudio: synthesized sfx, ambience beds (sea, engine, wind, rain) and a small procedural music system.
let AC = null, master = null, sfxBus = null, musBus = null, ambBus = null;
export const SET = { sound: true, music: true };
const noiseBuf = () => {
  const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0);
  let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + .02 * w) / 1.02; d[i] = last * 3.5; }
  return b;
};
const whiteBuf = () => { const b = AC.createBuffer(1, AC.sampleRate, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
let BROWN, WHITE;

export function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = AC.createGain(); master.gain.value = SET.sound ? .9 : 0; master.connect(AC.destination);
  const comp = AC.createDynamicsCompressor(); comp.connect(master);
  sfxBus = AC.createGain(); sfxBus.gain.value = .8; sfxBus.connect(comp);
  musBus = AC.createGain(); musBus.gain.value = SET.music ? .22 : 0; musBus.connect(comp);
  ambBus = AC.createGain(); ambBus.gain.value = .7; ambBus.connect(comp);
  BROWN = noiseBuf(); WHITE = whiteBuf();
  startAmbience();
}
export function setSound(on) { SET.sound = on; if (master) master.gain.value = on ? .9 : 0; }
export function setMusic(on) { SET.music = on; if (musBus) musBus.gain.value = on ? .22 : 0; }

function env(g, t, a, d, v) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function tone(f, d = .1, type = 'square', v = .12, slide = 0, delay = 0, bus = sfxBus) {
  if (!AC) return; const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + d);
  env(g, t, .005, d, v); o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + .05);
}
function noise(d = .2, f = 1200, q = 1, v = .3, type = 'bandpass', delay = 0, buf = WHITE) {
  if (!AC) return; const t = AC.currentTime + delay, s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = buf; fl.type = type; fl.frequency.value = f; fl.Q.value = q; env(g, t, .004, d, v);
  s.connect(fl); fl.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + d + .05);
}
export const sfx = {
  tap: () => tone(660, .05, 'triangle', .1), click: () => tone(1200, .025, 'square', .05),
  ok: () => { tone(660, .08, 'triangle', .12); tone(990, .12, 'triangle', .1, 0, .07); },
  bad: () => { tone(200, .18, 'sawtooth', .1, -80); },
  hit: () => { noise(.08, 800, 1, .4); tone(110, .1, 'square', .1, -40); },
  metal: () => { tone(1800 + Math.random() * 400, .18, 'triangle', .07); tone(2700, .12, 'sine', .04); noise(.05, 4000, 2, .2); },
  splash: () => noise(.45, 900, .7, .4, 'lowpass'),
  whoosh: () => noise(.25, 1400, .6, .25),
  beep: () => tone(1046, .07, 'sine', .1),
  paper: () => noise(.09, 3000, .8, .22, 'highpass'),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .16, 'triangle', .12, 0, i * .09)),
  fail: () => [392, 330, 262].forEach((f, i) => tone(f, .2, 'sawtooth', .07, 0, i * .12)),
  horn: () => { tone(98, 1.6, 'sawtooth', .16); tone(147, 1.6, 'sawtooth', .1); },
  alarm: () => { for (let i = 0; i < 6; i++) tone(i % 2 ? 880 : 660, .14, 'square', .08, 0, i * .16); },
  pour: () => noise(.5, 2200, .5, .12),
  ratchet: () => { for (let i = 0; i < 4; i++) noise(.02, 3000, 3, .25, 'bandpass', i * .04); },
  tick: () => tone(1500, .02, 'square', .04),
  spark: () => noise(.06, 6000, 1, .25, 'highpass'),
  rope: () => noise(.18, 500, 1.5, .3),
  radio: () => { noise(.12, 2500, 3, .18); tone(1400, .05, 'square', .04, 0, .1); },
  step: () => noise(.04, 300 + Math.random() * 100, 2, .08, 'lowpass'),
  thunder: () => { if (!AC) return; noise(2.6, 120, .5, .9, 'lowpass', 0, BROWN); },
  wave: () => noise(1.4, 400, .4, .35, 'lowpass', 0, BROWN),
  bell: () => { tone(1318, 1.2, 'sine', .08); tone(2636, .8, 'sine', .03); },
  door: () => { noise(.1, 400, 2, .3); tone(180, .1, 'square', .05); },
  coin: () => { tone(1568, .06, 'square', .06); tone(2093, .1, 'square', .05, 0, .06); },
};

// --- ambience beds ---
const AMB = {};
function bed(name, buf, f, q, type) {
  const s = AC.createBufferSource(); s.buffer = buf; s.loop = true;
  const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = AC.createGain(); g.gain.value = 0;
  s.connect(fl); fl.connect(g); g.connect(ambBus); s.start();
  AMB[name] = { g, fl };
}
function startAmbience() {
  bed('sea', BROWN, 500, .3, 'lowpass');
  bed('wind', WHITE, 700, .6, 'bandpass');
  bed('rain', WHITE, 5000, .2, 'highpass');
  bed('room', BROWN, 160, .5, 'lowpass');
  // engine: detuned low saws
  const eg = AC.createGain(); eg.gain.value = 0; eg.connect(ambBus);
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; lp.connect(eg);
  for (const f of [41, 41.6, 82.3]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const g = AC.createGain(); g.gain.value = .2; o.connect(g); g.connect(lp); o.start(); }
  AMB.engine = { g: eg, fl: lp };
}
export function ambience(p) {
  if (!AC) return;
  const t = AC.currentTime, r = .6;
  const set = (n, v) => AMB[n] && AMB[n].g.gain.setTargetAtTime(v, t, r);
  set('sea', p.inside ? .05 : .2 + p.sea * .35);
  set('wind', (p.inside ? .01 : .02 + p.wind * .12));
  AMB.wind && AMB.wind.fl.frequency.setTargetAtTime(500 + p.wind * 900 + Math.sin(t * .3) * 200, t, 1);
  set('rain', p.rain * (p.inside ? .03 : .12));
  set('engine', p.engineRoom ? .5 : p.inside ? .1 : .05 * p.engine);
  set('room', p.inside ? .15 : 0);
}

// --- music: gentle accordion-ish pads + plucks per mood ---
const SC = { calm: [0, 3, 5, 7, 10], night: [0, 3, 7, 10], tense: [0, 1, 5, 6, 10], bright: [0, 2, 4, 7, 9], europe: [0, 2, 4, 5, 7, 9, 11], sad: [0, 2, 3, 7, 8] };
const ROOT = { calm: 110, night: 98, tense: 82.4, bright: 130.8, europe: 130.8, sad: 98 };
let mood = 'calm', step = 0, timer = null;
export function setMood(m) { mood = SC[m] ? m : 'calm'; }
export function startMusic() {
  if (!AC || timer) return;
  timer = setInterval(() => {
    if (!SET.music || AC.state !== 'running') return;
    const sc = SC[mood], r = ROOT[mood], bar = step % 16;
    const f = (i, o = 0) => r * Math.pow(2, (sc[((i % sc.length) + sc.length) % sc.length] + 12 * (o + Math.floor(i / sc.length))) / 12);
    if (bar === 0) { [0, 2, 4].forEach(i => tone(f(i, 0), 3.6, 'triangle', .05, 0, 0, musBus)); tone(f(0, -1), 3.8, 'sine', .08, 0, 0, musBus); }
    if (bar === 8) { [1, 3, 5].forEach(i => tone(f(i, 0), 3.6, 'triangle', .04, 0, 0, musBus)); tone(f(3, -1), 3.8, 'sine', .07, 0, 0, musBus); }
    const dens = mood === 'tense' ? .55 : mood === 'night' ? .2 : .32;
    if (Math.random() < dens) tone(f(Math.floor(Math.random() * 7), 1), .5, mood === 'europe' ? 'sine' : 'triangle', .04, 0, 0, musBus);
    step++;
  }, 240);
}
