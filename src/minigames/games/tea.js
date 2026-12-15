// Çay doldur: hold to pour demlik tea to the ordered line, then kettle water to the rim.
import { C, clamp, lerp, rr, panel, text, circle, woodBg, vignette, fx, flash, finish, wrapCtx, pill, shadowEllipse, easeOut } from './_kit.js';

const DUR = 28;
const TOP = 0.88, LAG = 0.15;
const ORDERS = [
  ['Lostromo', 'koyu', 0.68], ['Kaptan', 'açık', 0.32], ['Umut', 'tavşan kanı', 0.5], ['Başmühendis', 'demli', 0.6],
  ['Aşçı', 'tavşan kanı', 0.48], ['Birinci Zabit', 'açık', 0.3], ['Kılavuz', 'koyu', 0.7],
];
// glass half-width as fraction of glass height, v from 0 (bottom) to 1 (rim): ince belli tulip
const half = (v) => 0.2 + 0.07 * Math.cos(v * Math.PI * 1.6 + 0.3) * (v < 0.95 ? 1 : 1) + v * 0.1;

export default {
  id: 'tea',
  title: 'Çay doldur',
  help: 'Basılı tut: önce demlik çizgiye, sonra su ağza kadar. Bırak, durur! (klavye: Boşluk)',
  duration: DUR,
  cat: 'general',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const n = clamp(P.count || (D < 0.5 ? 3 : 4), 1, 5);
    const rate = lerp(0.34, 0.52, D);
    const orders = ORDERS.slice().sort(() => Math.random() - 0.5).slice(0, n);
    let W = ctx.W, H = ctx.H, t = 0;
    const F = fx();
    let gi = 0, stage = 0, tea = 0, water = 0, holding = false, flowT = 0, pourStart = -1, slide = 1, fl = 0, steamT = 0;
    const scores = [];
    const game = { progress: 0, done: false, result: null, update, draw, onPointer, onKey };

    const lay = () => {
      const gh = Math.min(H * 0.42, W * 0.5), cx = H > W ? W * 0.5 : W * 0.42, by = H * 0.86;
      return { gh, cx, by, top: by - gh };
    };
    const level = () => tea + water;

    function press(on) {
      if (game.done || slide < 1) return;
      if (on && !holding) { holding = true; pourStart = level(); ctx.sfx('pour'); }
      if (!on && holding) { holding = false; flowT = LAG; }
    }

    function endStage() {
      if (level() - pourStart < 0.04) return; // ignore accidental tiny taps
      if (stage === 0) { stage = 1; ctx.sfx('click'); const L = lay(); F.pop(L.cx, L.top - 10, 'Şimdi su!', '#9fd3ff', 18); }
      else scoreGlass(false);
    }

    function scoreGlass(spilt) {
      const target = orders[gi][2];
      const acc = spilt ? 0 : clamp(0.5 * clamp(1 - Math.abs(tea - target) / 0.22, 0, 1) + 0.5 * clamp(1 - Math.abs(level() - TOP) / 0.14, 0, 1), 0, 1);
      scores.push(acc);
      const L = lay();
      const [s, col] = spilt ? ['TAŞTI!', C.red] : acc > 0.85 ? ['MÜKEMMEL', C.brass2] : acc > 0.6 ? ['İYİ', C.green] : acc > 0.35 ? ['İDARE EDER', C.amber] : ['BERBAT', C.red];
      F.pop(L.cx, L.top - 30, s, col, 26);
      if (spilt) { fl = 0.6; ctx.sfx('splash'); ctx.sfx('bad'); ctx.haptic(90); ctx.shake(5); }
      else { ctx.sfx(acc > 0.6 ? 'ok' : 'tap'); ctx.haptic(20); if (acc > 0.85) F.burst(L.cx, L.top, 16, { cols: [C.brass2, '#fff'], speed: 200, r: 3 }); }
      if (!spilt && acc < 0.35 && Math.random() < 0.6) ctx.say(`${orders[gi][0]} bunu içerse beni denize atar.`);
      gi++; game.progress = gi / n;
      if (gi >= n) {
        const avg = scores.reduce((a, b) => a + b, 0) / n;
        finish(game, ctx, avg >= 0.6, avg, avg >= 0.6 ? 'Çaylar dağıtıldı' : 'Çaylar rezalet');
      } else { slide = 0; stage = 0; tea = 0; water = 0; holding = false; flowT = 0; }
    }

    function update(dt) {
      t += dt; fl = Math.max(0, fl - dt * 2); slide = Math.min(1, slide + dt * 1.8); steamT -= dt;
      const flowing = holding || flowT > 0;
      if (!game.done && flowing) {
        if (stage === 0) tea += rate * dt; else water += rate * 1.15 * dt;
        const L = lay();
        if (Math.random() < dt * 20) F.add({ x: L.cx + ctx.rand(-6, 6), y: L.by - level() * L.gh, vy: -ctx.rand(20, 60), vx: ctx.rand(-30, 30), g: 200, life: 0.4, r: 2.5, col: stage ? '#d6eef4' : '#a8541c', kind: 'bubble' });
        if (level() > 1) {
          for (let i = 0; i < 26; i++) F.add({ x: L.cx + ctx.rand(-L.gh * 0.3, L.gh * 0.3), y: L.top, vx: ctx.rand(-160, 160), vy: ctx.rand(-160, -40), g: 600, life: 0.8, r: 3, col: '#b8601e' });
          holding = false; flowT = 0; scoreGlass(true);
        }
      }
      if (!holding && flowT > 0) { flowT -= dt; if (flowT <= 0 && !game.done) endStage(); }
      if (steamT <= 0 && level() > 0.1) { steamT = 0.12; const L = lay(); F.add({ x: L.cx + ctx.rand(-15, 15), y: L.top - 4, vx: ctx.rand(-8, 8), vy: -30, g: -10, life: 1.4, r: 6, col: 'rgba(255,255,255,.18)', drag: 0.5 }); }
      F.update(dt);
    }

    function glassPath(g, cx, by, gh) {
      g.beginPath();
      for (let i = 0; i <= 20; i++) { const v = i / 20; g.lineTo(cx - half(v) * gh, by - v * gh); }
      for (let i = 20; i >= 0; i--) { const v = i / 20; g.lineTo(cx + half(v) * gh, by - v * gh); }
      g.closePath();
    }

    function drawPot(g, x, y, s, kettle, tilt) {
      g.save(); g.translate(x, y); g.rotate(tilt);
      const gr = g.createLinearGradient(-s, -s, s, s);
      if (kettle) { gr.addColorStop(0, '#e8edf1'); gr.addColorStop(1, '#7d8894'); } else { gr.addColorStop(0, '#e85a46'); gr.addColorStop(1, '#7c1a12'); }
      g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, s, s * 0.8, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = kettle ? '#9aa5b0' : '#e85a46'; g.beginPath(); g.moveTo(-s * 0.8, -s * 0.1); g.quadraticCurveTo(-s * 1.4, -s * 0.2, -s * 1.6, -s * 0.6); g.lineTo(-s * 1.45, -s * 0.65); g.quadraticCurveTo(-s * 1.25, -s * 0.05, -s * 0.7, s * 0.2); g.closePath(); g.fill();
      g.strokeStyle = '#2b2b2b'; g.lineWidth = s * 0.12; g.beginPath(); g.arc(s * 0.2, -s * 0.5, s * 0.6, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      circle(g, 0, -s * 0.8, s * 0.15, '#2b2b2b');
      circle(g, -s * 0.35, -s * 0.3, s * 0.18, 'rgba(255,255,255,.35)');
      if (!kettle) { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(s * 0.2, s * 0.1, s * 0.18, 0, 7); g.fill(); g.fillStyle = '#2b6fd1'; g.beginPath(); g.arc(s * 0.2, s * 0.1, s * 0.1, 0, 7); g.fill(); }
      g.restore();
    }

    function draw(g, w, h) {
      W = w; H = h;
      woodBg(g, W, H);
      const L = lay();
      // tray + saucer
      const sx = L.cx + (1 - easeOut(slide)) * W * 0.6;
      g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 14; g.shadowOffsetY = 6;
      const tg = g.createLinearGradient(0, L.by, 0, L.by + 24); tg.addColorStop(0, '#d9dee2'); tg.addColorStop(1, '#7e8892');
      g.fillStyle = tg; g.beginPath(); g.ellipse(L.cx, L.by + 8, L.gh * 0.75, 14, 0, 0, 7); g.fill(); g.restore();
      shadowEllipse(g, sx, L.by + 4, L.gh * 0.3, 7, 0.4);
      g.fillStyle = '#f4f1ea'; g.beginPath(); g.ellipse(sx, L.by + 2, L.gh * 0.36, 8, 0, 0, 7); g.fill();
      g.strokeStyle = '#c33'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(sx, L.by + 2, L.gh * 0.3, 6, 0, 0, 7); g.stroke();
      // liquid
      g.save(); glassPath(g, sx, L.by, L.gh); g.clip();
      g.fillStyle = 'rgba(200,230,240,.12)'; g.fillRect(sx - L.gh, L.top, L.gh * 2, L.gh);
      const lv = Math.min(1, level()), ratio = tea / Math.max(0.001, level());
      if (lv > 0) {
        const wav = (holding || flowT > 0) ? Math.sin(t * 25) * 2 : Math.sin(t * 3);
        const yy = L.by - lv * L.gh;
        const lg = g.createLinearGradient(0, yy, 0, L.by);
        const r1 = Math.round(lerp(220, 92, clamp(ratio, 0, 1))), g1 = Math.round(lerp(120, 22, clamp(ratio, 0, 1))), b1 = Math.round(lerp(50, 6, clamp(ratio, 0, 1)));
        lg.addColorStop(0, `rgba(${r1 + 20},${g1 + 30},${b1 + 10},.92)`); lg.addColorStop(1, `rgba(${r1 - 30},${Math.max(0, g1 - 15)},${b1},.98)`);
        g.fillStyle = lg; g.beginPath(); g.moveTo(sx - L.gh, yy + wav); g.lineTo(sx + L.gh, yy - wav); g.lineTo(sx + L.gh, L.by); g.lineTo(sx - L.gh, L.by); g.fill();
        g.fillStyle = 'rgba(255,220,170,.35)'; g.fillRect(sx - L.gh, yy - 1 + wav * 0.5, L.gh * 2, 3);
      }
      g.restore();
      // glass outline + shine
      g.save(); glassPath(g, sx, L.by, L.gh); g.strokeStyle = 'rgba(230,245,255,.8)'; g.lineWidth = 2.5; g.stroke(); g.restore();
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(sx - half(0.75) * L.gh + 6, L.by - 0.75 * L.gh); g.lineTo(sx - half(0.15) * L.gh + 6, L.by - 0.15 * L.gh); g.stroke();
      // target lines
      if (!game.done && slide >= 1) {
        const target = orders[gi][2];
        const mark = (v, col, lab) => { const y = L.by - v * L.gh, hw = half(v) * L.gh + 14; g.save(); g.setLineDash([6, 4]); g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(sx - hw, y); g.lineTo(sx + hw, y); g.stroke(); g.restore(); text(g, lab, sx + hw + 6, y, { size: 12, color: col, align: 'left' }); };
        mark(target, stage === 0 ? C.brass2 : 'rgba(240,211,138,.35)', 'çay');
        mark(TOP, stage === 1 ? '#bfe6ff' : 'rgba(191,230,255,.35)', 'su');
      }
      // pots + stream
      const flowing = (holding || flowT > 0) && !game.done;
      const ps = L.gh * 0.2, px = sx + L.gh * 0.55, py = L.top - ps * 1.4;
      drawPot(g, px, py, ps, stage === 1, flowing ? -0.55 : -0.1);
      if (flowing) {
        const spx = px - ps * 1.45, spy = py - ps * 0.2 + ps * 0.4;
        const sy2 = L.by - Math.min(1, level()) * L.gh;
        g.save(); g.lineCap = 'round'; g.strokeStyle = stage ? 'rgba(210,235,245,.85)' : 'rgba(140,50,10,.9)'; g.lineWidth = 5;
        g.beginPath(); g.moveTo(spx, spy); g.quadraticCurveTo(sx + 4, spy + 10, sx + Math.sin(t * 30), sy2); g.stroke(); g.restore();
      }
      F.draw(g);
      // order card
      if (!game.done) {
        const o = orders[gi], cw = Math.min(170, W * 0.42), cxx = H > W ? 12 : W - cw - 14, cyy = 40;
        g.save(); g.translate(cxx + cw / 2, cyy + 36); g.rotate(-0.04); g.translate(-cw / 2, -36);
        panel(g, 0, 0, cw, 72, { r: 6, top: C.paper, bot: C.paperD, stroke: 'rgba(90,70,40,.5)' });
        text(g, o[0], cw / 2, 22, { size: 15, color: C.ink, shadow: false });
        text(g, `“${o[1]}”`, cw / 2, 48, { size: 19, color: C.rust, shadow: false });
        g.restore();
        text(g, stage === 0 ? 'DEMLİK' : 'SU', px, py - ps * 1.3, { size: 14, color: stage ? '#bfe6ff' : C.brass2 });
      }
      scores.forEach((s, i) => circle(g, 22 + i * 22, H - 18, 8, s > 0.85 ? C.brass2 : s > 0.6 ? C.green : s > 0.35 ? C.amber : C.red, 'rgba(0,0,0,.5)', 2));
      pill(g, W - 10, 6, `Bardak ${Math.min(gi + 1, n)}/${n}`, { align: 'right' });
      if (t < 2.5) text(g, 'Basılı tut = dök', W / 2, H - 46, { size: 17, color: C.brass2 });
      vignette(g, W, H, 0.4);
      flash(g, W, H, C.red, fl * 0.3);
    }

    function onPointer(type) { if (type === 'down') press(true); else if (type === 'up') press(false); }
    function onKey(code, down) { if (code === 'Space' || code === 'Enter') press(down); }
    return game;
  },
};
