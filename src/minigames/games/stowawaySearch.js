// Baltic stowaway search: dark cargo hold full of containers. Your torch beam follows your finger;
// faint sounds ripple out of the dark (cough/knock = a person, squeak/drip = rats, pipes).
// Hold your finger on a container door to open it. Find the frightened stowaway — gently.
// params: { cols?: number, rows?: number, falseRate?: 0..1 share of decoy sounds }
import { C, clamp, TAU, hit, rr, vgrad, panel, text, fx, finish, banner, hint } from './_evkit.js';

const TRUE_S = ['öhö', 'tık tık', 'hıh…', 'şşş'], FALSE_S = ['cik cik', 'damla', 'gıcırt', 'tın'];

export default {
  id: 'stowawaySearch',
  title: 'Ambarda kaçak yolcu',
  help: 'Parmağınla feneri gezdir, seslere kulak ver; kapıya basılı tutup aç. Fareler zaman yer.',
  duration: 36,
  cat: 'night',
  create(ctx) {
    const P = ctx.params || {};
    const d = ctx.diff || 0;
    const falseRate = P.falseRate != null ? P.falseRate : 0.35 + d * 0.3;
    let W = ctx.W || 360, H = ctx.H || 520;
    let cols = P.cols || 4, rows = P.rows || 3;
    const N = 12;
    const target = (ctx.rand(0, N) | 0) % N;
    const boxes = [];
    const pal = ['#8e3b2c', '#2d5f8a', '#3f7a4a', '#9a7b2c', '#5b4a7a', '#7a3a4a'];
    const rats = new Set();
    while (rats.size < 2 + Math.round(d * 2)) { const k = (ctx.rand(0, N) | 0) % N; if (k !== target) rats.add(k); }
    for (let i = 0; i < N; i++) boxes.push({ col: pal[i % pal.length], open: 0, checked: false, rat: rats.has(i), shake: 0, code: 'MSKU ' + (100000 + ((i * 7919) % 899999)) });
    let lx = W / 2, ly = H / 2, tlx = lx, tly = ly, t = 0, nextSound = 1.2, holdI = -1, holdT = 0, wrong = 0, found = -1, end = 0, said = 0;
    const ripples = [];
    const F = fx();
    const L = { cells: [] };
    function layout() {
      const land = W > H * 1.3;
      cols = P.cols || (land ? 6 : 3); rows = Math.ceil(N / cols);
      const top = 46, bot = H - 30, gap = 8;
      const cw = (W - 24 - gap * (cols - 1)) / cols, chh = (bot - top - gap * (rows - 1)) / rows;
      L.cells = [];
      for (let i = 0; i < N; i++) { const c = i % cols, r = (i / cols) | 0; L.cells.push({ x: 12 + c * (cw + gap), y: top + r * (chh + gap), w: cw, h: chh }); }
    }
    layout();
    const center = (i) => { const c = L.cells[i]; return [c.x + c.w / 2, c.y + c.h / 2]; };
    function sound() {
      const real = ctx.rand(0, 1) > falseRate || t > 18;
      let i = target;
      if (!real) { const arr = [...rats]; i = ctx.rand(0, 1) < 0.6 && arr.length ? arr[(ctx.rand(0, arr.length) | 0) % arr.length] : (ctx.rand(0, N) | 0) % N; }
      const [cx, cy] = center(i), c = L.cells[i];
      const blur = (0.15 + d * 0.5) * (t > 18 ? 0.4 : 1);
      ripples.push({ x: cx + ctx.rand(-1, 1) * c.w * blur, y: cy + ctx.rand(-1, 1) * c.h * blur, a: 0, s: real ? TRUE_S[(ctx.rand(0, 4) | 0) % 4] : FALSE_S[(ctx.rand(0, 4) | 0) % 4], real });
      if (real) boxes[target].shake = 0.5;
      ctx.sfx(real ? 'tap' : 'tick');
    }
    function openBox(i) {
      const b = boxes[i]; b.checked = true; b.open = 0.01;
      ctx.sfx('metal'); ctx.haptic(30);
      const [cx, cy] = center(i);
      if (i === target) {
        found = i; end = 1.6; ctx.sfx('ok'); ctx.haptic(80);
        F.burst(cx, cy, 20, C.brassL, 80, 1, 0, 2);
        ctx.say('Korkma… korkma. Kimse sana bir şey yapmayacak. Su ister misin?');
      } else if (b.rat) {
        wrong++; ctx.shake(6); ctx.sfx('bad'); F.pop(cx, cy, 'FARE!', C.red, 20);
        F.burst(cx, cy, 10, '#776', 200, 0.5, 300, 2);
        if (!said++) ctx.say('Ulan fare! Kalbim durdu!');
      } else { wrong++; F.pop(cx, cy, 'Boş', C.dim, 16); }
    }
    const game = {
      progress: 0, done: false, result: null,
      update(dt) {
        F.update(dt);
        if (game.done) return;
        t += dt;
        lx += (tlx - lx) * Math.min(1, dt * 10); ly += (tly - ly) * Math.min(1, dt * 10);
        for (const b of boxes) { b.shake = Math.max(0, b.shake - dt); if (b.open > 0 && b.open < 1) b.open = Math.min(1, b.open + dt * 3); }
        for (let k = ripples.length - 1; k >= 0; k--) { ripples[k].a += dt; if (ripples[k].a > 2) ripples.splice(k, 1); }
        if (end) { end -= dt; if (end <= 0) finish(game, ctx, true, clamp(1 - wrong * 0.1 - Math.max(0, t - 12) * 0.015, 0.3, 1), 'Kaçak yolcu bulundu, kaptana haber verildi.'); return; }
        nextSound -= dt;
        if (nextSound <= 0) { sound(); nextSound = ctx.rand(1.6, 2.8) + d * 1.2; }
        if (holdI >= 0) {
          const c = L.cells[holdI];
          if (!hit(c, tlx, tly, 10)) { holdI = -1; holdT = 0; }
          else { holdT += dt; if (holdT >= 0.55) { openBox(holdI); holdI = -1; holdT = 0; } }
        }
        game.progress = clamp(t / 30, 0, 0.95);
      },
      draw(g, w, h) {
        W = w; H = h; layout();
        g.fillStyle = vgrad(g, 0, 0, 1, H, '#1a1612', '#0a0806'); g.fillRect(0, 0, W, H);
        // hold frames
        g.strokeStyle = 'rgba(120,90,60,0.35)'; g.lineWidth = 6;
        for (let x = 0; x < W; x += 90) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
        for (let i = 0; i < N; i++) {
          const c = L.cells[i], b = boxes[i];
          const sh = b.shake > 0 ? Math.sin(t * 60) * 2 * b.shake : 0;
          g.save(); g.translate(sh, 0);
          g.fillStyle = vgrad(g, 0, c.y, 1, c.h, b.col, '#140c08'); g.fillRect(c.x, c.y, c.w, c.h);
          g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 2;
          for (let k = 1; k < 9; k++) { g.beginPath(); g.moveTo(c.x + c.w * k / 9, c.y + 4); g.lineTo(c.x + c.w * k / 9, c.y + c.h - 4); g.stroke(); }
          g.fillStyle = '#c9c0a8'; g.fillRect(c.x + 3, c.y + 3, 2, c.h - 6); g.fillRect(c.x + c.w - 5, c.y + 3, 2, c.h - 6);
          text(g, b.code, c.x + c.w / 2, c.y + 12, Math.min(11, c.w / 9), 'rgba(255,255,255,0.6)');
          if (b.open > 0) {
            const ow = c.w * 0.5 * b.open;
            g.fillStyle = '#050403'; g.fillRect(c.x + c.w / 2 - ow, c.y + 18, ow * 2, c.h - 22);
            if (i === found) {
              // frightened young man curled up, blanket, water bottle
              const cx = c.x + c.w / 2, cy = c.y + c.h - 10, k = Math.min(c.w, c.h) / 70;
              g.fillStyle = '#3d5a6e'; g.beginPath(); g.ellipse(cx, cy - 10 * k, 18 * k, 12 * k, 0, 0, TAU); g.fill();
              g.fillStyle = '#c99a78'; g.beginPath(); g.arc(cx - 4 * k, cy - 26 * k, 8 * k, 0, TAU); g.fill();
              g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - 7 * k, cy - 27 * k, 1.8 * k, 0, TAU); g.arc(cx - 1 * k, cy - 27 * k, 1.8 * k, 0, TAU); g.fill();
              g.fillStyle = 'rgba(160,200,230,0.8)'; g.fillRect(cx + 14 * k, cy - 14 * k, 5 * k, 12 * k);
            } else if (b.rat) {
              g.fillStyle = '#f33'; g.beginPath(); g.arc(c.x + c.w / 2 - 4, c.y + c.h - 14, 2, 0, TAU); g.arc(c.x + c.w / 2 + 4, c.y + c.h - 14, 2, 0, TAU); g.fill();
            }
          } else {
            g.fillStyle = C.brassD; g.fillRect(c.x + c.w / 2 - 2, c.y + c.h * 0.35, 4, c.h * 0.4);
            if (i === target && d < 0.4) { g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillRect(c.x + c.w / 2 + 2, c.y + 20, 3, c.h - 26); }
          }
          if (b.checked && i !== found) { g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(c.x + 10, c.y + 10); g.lineTo(c.x + c.w - 10, c.y + c.h - 10); g.stroke(); }
          g.restore();
        }
        // darkness with torch hole + beam from bottom
        const R = Math.min(W, H) * (0.2 - d * 0.04) * (ctx.weather === 'storm' ? 0.9 : 1);
        const dark = g.createRadialGradient(lx, ly, R * 0.35, lx, ly, R * 1.25);
        dark.addColorStop(0, 'rgba(0,0,0,0)'); dark.addColorStop(1, `rgba(2,2,4,${found >= 0 ? 0.6 : 0.95})`);
        g.fillStyle = dark; g.fillRect(0, 0, W, H);
        g.save(); g.globalCompositeOperation = 'lighter';
        const beam = g.createRadialGradient(lx, ly, 0, lx, ly, R);
        beam.addColorStop(0, 'rgba(255,235,180,0.22)'); beam.addColorStop(1, 'rgba(255,235,180,0)');
        g.fillStyle = beam; g.beginPath(); g.arc(lx, ly, R, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,235,180,0.05)'; g.beginPath(); g.moveTo(W / 2 - 10, H); g.lineTo(lx - R * 0.6, ly); g.lineTo(lx + R * 0.6, ly); g.lineTo(W / 2 + 10, H); g.closePath(); g.fill();
        g.restore();
        // sound ripples (visible in the dark)
        for (const r of ripples) {
          const a = clamp(1 - r.a / 2, 0, 1);
          g.strokeStyle = r.real ? `rgba(244,213,141,${a * 0.7})` : `rgba(160,190,220,${a * 0.6})`; g.lineWidth = 2;
          for (let k = 0; k < 3; k++) { const rr2 = (r.a * 40 + k * 12); g.beginPath(); g.arc(r.x, r.y, rr2, 0, TAU); g.stroke(); }
          g.save(); g.globalAlpha = a; text(g, r.s, r.x, r.y - 10 - r.a * 10, 14, r.real ? C.brassL : C.dim, 'center', 700); g.restore();
        }
        if (holdI >= 0) {
          const [cx, cy] = center(holdI);
          g.strokeStyle = C.brassL; g.lineWidth = 5; g.lineCap = 'round';
          g.beginPath(); g.arc(cx, cy, 24, -Math.PI / 2, -Math.PI / 2 + TAU * holdT / 0.55); g.stroke();
        }
        F.draw(g);
        hint(g, W, found >= 0 ? 'Korkmuş… Sakin ol, Dördüncü.' : `Açılan boş kapı: ${wrong}`, 18, found >= 0 ? C.brassL : C.dim);
        if (end && end < 1) banner(g, W, H, 'BULUNDU', C.brassL);
      },
      onPointer(type, x, y) {
        if (game.done || end) return;
        if (type === 'down' || type === 'move') { tlx = x; tly = y; if (type === 'down') { lx = lx + (x - lx) * 0.6; ly = ly + (y - ly) * 0.6; } }
        if (type === 'down') {
          for (let i = 0; i < N; i++) if (hit(L.cells[i], x, y) && !boxes[i].checked) { holdI = i; holdT = 0; ctx.sfx('click'); return; }
        }
        if (type === 'up') { holdI = -1; holdT = 0; }
      },
      timeout() { finish(game, ctx, false, 0.15, 'Bulamadık; kaptan herkesi ambara indirdi.'); },
    };
    return game;
  },
};
