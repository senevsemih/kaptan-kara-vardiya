// Procedural canvas textures (no image files needed, all generated at boot).
import * as THREE from 'three';

let seed = 1337;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export const rr = (a, b) => a + rnd() * (b - a);

export function canvas(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  return c;
}
export function tex(c, rx = 1, ry = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// soft noise blotches
export function blotches(g, w, h, n, col, rMin, rMax, aMin = .05, aMax = .2) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, r = rr(rMin, rMax);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col.replace('A', rr(aMin, aMax).toFixed(3))); gr.addColorStop(1, col.replace('A', '0'));
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}
export function grain(g, w, h, amt = 14, n = 0) {
  const d = g.getImageData(0, 0, w, h), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const v = (rnd() - .5) * amt; a[i] += v; a[i + 1] += v; a[i + 2] += v; }
  g.putImageData(d, 0, 0);
}
// rust drip streaks from a point downward
export function streak(g, x, y, len, wid, alpha = .35) {
  const gr = g.createLinearGradient(x, y, x, y + len);
  gr.addColorStop(0, `rgba(120,52,22,${alpha})`); gr.addColorStop(.4, `rgba(140,70,30,${alpha * .6})`); gr.addColorStop(1, 'rgba(140,70,30,0)');
  g.fillStyle = gr;
  g.beginPath(); g.moveTo(x - wid / 2, y); g.quadraticCurveTo(x - wid * .2, y + len * .6, x + rr(-wid, wid) * .3, y + len);
  g.quadraticCurveTo(x + wid * .2, y + len * .6, x + wid / 2, y); g.fill();
}

// ---- material library ----
const cache = {};
export function paintTex(base, rust = .5, size = 512, opts = {}) {
  const key = base + rust + size + JSON.stringify(opts);
  if (cache[key]) return cache[key];
  const c = canvas(size, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 40, 'rgba(255,255,255,A)', 20, 90, .01, .05);
    blotches(g, w, h, 50, 'rgba(0,0,0,A)', 15, 80, .02, .08);
    blotches(g, w, h, Math.floor(60 * rust), 'rgba(130,58,24,A)', 4, 30, .1, .45);
    if (opts.plates) { g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; for (let x = 0; x < w; x += w / opts.plates) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }
    if (opts.streaks) for (let i = 0; i < opts.streaks; i++) streak(g, rnd() * w, rnd() * h * .5, rr(30, 160), rr(3, 9), rr(.15, .4));
    grain(g, w, h, 12);
  });
  return (cache[key] = tex(c));
}

export function deckTex() {
  const c = canvas(1024, 1024, (g, w, h) => {
    g.fillStyle = '#4f5f52'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 80, 'rgba(255,255,255,A)', 30, 140, .01, .04);
    blotches(g, w, h, 90, 'rgba(20,24,20,A)', 20, 120, .04, .12);
    blotches(g, w, h, 70, 'rgba(140,64,28,A)', 5, 40, .15, .5);
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2;
    for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * w / 8, 0); g.lineTo(i * w / 8, h); g.stroke(); }
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); }
    // scuffs
    g.strokeStyle = 'rgba(30,30,28,.25)'; g.lineWidth = 1;
    for (let i = 0; i < 120; i++) { const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-40, 40), y + rr(-8, 8)); g.stroke(); }
    grain(g, w, h, 16);
  });
  return tex(c);
}
export function walkwayTex() {
  const c = canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#6b6e3a'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 30, 'rgba(0,0,0,A)', 10, 50, .05, .15);
    g.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 400; i++) g.fillRect(rnd() * w, rnd() * h, 2, 2);
    grain(g, w, h, 18);
  });
  return tex(c);
}
export function hatchTex() {
  const c = canvas(512, 512, (g, w, h) => {
    g.fillStyle = '#7a3526'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 60, 'rgba(60,20,10,A)', 20, 90, .1, .3);
    blotches(g, w, h, 80, 'rgba(170,90,40,A)', 5, 30, .1, .5);
    blotches(g, w, h, 30, 'rgba(255,230,210,A)', 20, 60, .02, .06);
    for (let i = 0; i < 18; i++) streak(g, rnd() * w, rnd() * h * .4, rr(40, 200), rr(4, 10), .3);
    grain(g, w, h, 14);
  });
  return tex(c);
}
export function linoTex(col = '#8a7f6a') {
  const c = canvas(512, 512, (g, w, h) => {
    g.fillStyle = col; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,.14)'; g.lineWidth = 2;
    for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * w / 8, 0); g.lineTo(i * w / 8, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 8); g.lineTo(w, i * h / 8); g.stroke(); }
    blotches(g, w, h, 40, 'rgba(0,0,0,A)', 20, 80, .03, .1);
    blotches(g, w, h, 20, 'rgba(255,255,255,A)', 20, 80, .02, .06);
    grain(g, w, h, 10);
  });
  return tex(c);
}
export function wallTex(col = '#d9d2c0') {
  const c = canvas(512, 256, (g, w, h) => {
    g.fillStyle = col; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, h * .72, w, h * .28);
    g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); }
    blotches(g, w, h, 30, 'rgba(90,70,40,A)', 10, 60, .03, .1);
    for (let i = 0; i < 6; i++) streak(g, rnd() * w, rnd() * h * .3, rr(20, 90), rr(2, 5), .12);
    grain(g, w, h, 8);
  });
  return tex(c);
}
export function woodTex() {
  const c = canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#7a5532'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(${rnd() < .5 ? '40,24,10' : '150,110,70'},${rr(.03, .12)})`; g.fillRect(0, y, w, 2); }
    g.strokeStyle = 'rgba(30,18,8,.4)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0, i * h / 5); g.lineTo(w, i * h / 5); g.stroke(); }
    grain(g, w, h, 10);
  });
  return tex(c);
}
// hull side: starboard art in top half, port art (mirrored layout, readable text) in bottom half
export function hullTex(L, yTop, yBot, waterY, sternX, name) {
  const W = 2048, Hh = 256;
  const c = canvas(W, Hh * 2, (g) => {
    for (let side = 0; side < 2; side++) {
      const oy = side * Hh;
      const vy = y => oy + (yTop - y) / (yTop - yBot) * Hh;
      const ux = x => side === 0 ? (x - sternX) / L * W : W - (x - sternX) / L * W;
      // topsides
      const tg = g.createLinearGradient(0, oy, 0, vy(waterY));
      tg.addColorStop(0, '#1f2a2c'); tg.addColorStop(1, '#151d20');
      g.fillStyle = tg; g.fillRect(0, oy, W, vy(waterY) - oy);
      // boot top + antifouling
      g.fillStyle = '#d8d6cf'; g.fillRect(0, vy(waterY + .25), W, vy(waterY - .35) - vy(waterY + .25));
      g.fillStyle = '#6e2a1f'; g.fillRect(0, vy(waterY - .35), W, oy + Hh - vy(waterY - .35));
      g.save(); g.beginPath(); g.rect(0, oy, W, Hh); g.clip();
      blotches(g, W, Hh * 2, 140, 'rgba(255,255,255,A)', 10, 60, .01, .04);
      blotches(g, W, Hh * 2, 100, 'rgba(120,50,20,A)', 4, 30, .1, .4);
      // plate seams
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5;
      for (let x = sternX; x < sternX + L; x += 4.5) { g.beginPath(); g.moveTo(ux(x), oy); g.lineTo(ux(x), oy + Hh); g.stroke(); }
      for (const y of [-2.5, -5]) { g.beginPath(); g.moveTo(0, vy(y)); g.lineTo(W, vy(y)); g.stroke(); }
      // rust streaks from scuppers and deck edge
      for (let x = sternX + 3; x < sternX + L - 3; x += rr(2.5, 6)) streak(g, ux(x), vy(rr(-.2, .4)), rr(20, 120), rr(3, 8), rr(.25, .6));
      // hawse pipe + anchor streak near bow
      streak(g, ux(64), vy(-1.6), 120, 18, .7);
      g.fillStyle = '#0b0f10'; g.beginPath(); g.ellipse(ux(64), vy(-1.6), 9, 6, 0, 0, 7); g.fill();
      // name at bow and draft marks
      g.font = '900 34px system-ui, sans-serif'; g.fillStyle = '#e8e4da'; g.textBaseline = 'middle';
      g.textAlign = 'center';
      g.fillText(name, ux(54), vy(-1.4));
      g.font = '700 10px system-ui'; g.fillStyle = 'rgba(232,228,218,.9)';
      for (const x of [68, 0, -66]) for (let d = 2; d <= 8; d += 1) g.fillText(String(d * 2) + 'M', ux(x), vy(-9.6 + d));
      // plimsoll
      const px = ux(-2), py = vy(waterY + 1);
      g.strokeStyle = 'rgba(232,228,218,.85)'; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 9, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(px - 14, py); g.lineTo(px + 14, py); g.stroke();
      g.restore();
    }
    grain(g, W, Hh * 2, 10);
  });
  return tex(c, 1, 1);
}
export function sternTex(name) {
  const c = canvas(512, 256, (g, w, h) => {
    g.fillStyle = '#1b2427'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 30, 'rgba(120,50,20,A)', 4, 30, .1, .4);
    for (let i = 0; i < 12; i++) streak(g, rnd() * w, rnd() * 30, rr(40, 160), rr(4, 10), .5);
    g.fillStyle = '#e8e4da'; g.textAlign = 'center'; g.font = '900 64px system-ui'; g.fillText(name, w / 2, 110);
    g.font = '800 30px system-ui'; g.fillText('İSTANBUL', w / 2, 160);
    grain(g, w, h, 10);
  });
  return tex(c, 1, 1);
}
export function flagTex() {
  const c = canvas(256, 170, (g, w, h) => {
    g.fillStyle = '#e30a17'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(w * .38, h / 2, h * .25, 0, 7); g.fill();
    g.fillStyle = '#e30a17'; g.beginPath(); g.arc(w * .42, h / 2, h * .2, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.save(); g.translate(w * .56, h / 2); g.rotate(-.3); g.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? h * .05 : h * .125, a = i / 10 * Math.PI * 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.fill(); g.restore();
  });
  return tex(c, 1, 1);
}
export function signTex(text, bg = '#1d2a24', fg = '#e8e4da', w = 512, h = 128, font = 'bold 56px system-ui') {
  const c = canvas(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2);
  });
  return tex(c, 1, 1);
}
export function softDot(size = 64, inner = 'rgba(255,255,255,1)') {
  const c = canvas(size, size, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, inner); gr.addColorStop(.4, inner.replace(/[\d.]+\)$/, '.45)')); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
  return tex(c, 1, 1);
}
export function smokeTex() {
  const c = canvas(128, 128, (g, w) => {
    for (let i = 0; i < 26; i++) {
      const x = w / 2 + rr(-26, 26), y = w / 2 + rr(-26, 26), r = rr(14, 34);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
    }
  });
  return tex(c, 1, 1);
}
