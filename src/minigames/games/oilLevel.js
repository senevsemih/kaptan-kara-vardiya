// Yağ tankları: route a single transfer pump between draining tanks; keep all between MIN and MAX.
import { C, clamp, lerp, rr, panel, text, circle, steelBg, vignette, fx, flash, finish, wrapCtx, pill, valveWheel } from './_kit.js';

const DUR = 25;
const MIN = 0.2, MAX = 0.88;
const NAMES = ['M/E', 'D/G', 'HİD', 'DİŞLİ'];

export default {
  id: 'oilLevel',
  title: 'Yağ tankları',
  help: 'Dolduracağın tanka dokun; hepsini MIN–MAX arasında tut. (klavye: 1-4)',
  duration: DUR,
  cat: 'engine',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const n = clamp(P.tanks || (D > 0.5 ? 4 : 3), 2, 4);
    const pump = 0.2;
    let W = ctx.W, H = ctx.H, t = 0;
    const F = fx();
    let sel = -1, spills = 0, lowT = 0, fl = 0, flCol = C.red, failed = false;
    // drains sum stays well below pump rate → always winnable
    const ws = Array.from({ length: n }, () => ctx.rand(0.6, 1.4));
    const sum = ws.reduce((a, b) => a + b, 0);
    const total = pump * lerp(0.5, 0.75, D);
    const tanks = ws.map((w, i) => ({ lvl: ctx.rand(0.45, 0.7), rate: total * w / sum, over: false, low: false, valveA: 0, name: NAMES[i], wob: 0 }));
    const game = { progress: 0, done: false, result: null, update, draw, onPointer, onKey, timeout };

    function layout() {
      const top = 54, bottom = H - 70;
      const gap = W / n;
      const tw = Math.min(gap * 0.62, 110), th = Math.max(110, bottom - top - 40);
      return tanks.map((_, i) => ({ x: gap * (i + 0.5) - tw / 2, y: top + 34, w: tw, h: th, cx: gap * (i + 0.5) }));
    }

    function select(i) {
      if (game.done || i < 0 || i >= n) return;
      sel = sel === i ? -1 : i;
      ctx.sfx(sel === -1 ? 'click' : 'ratchet'); ctx.haptic(15);
      if (sel >= 0) { tanks[i].wob = 1; const r = layout()[i]; F.ring(r.cx, r.y - 18, C.brass2, 22); }
    }

    function update(dt) {
      if (game.done) { F.update(dt); return; }
      t += dt; fl = Math.max(0, fl - dt * 2);
      game.progress = clamp(t / DUR, 0, 1);
      const R = layout();
      tanks.forEach((k, i) => {
        k.wob = Math.max(0, k.wob - dt * 3);
        k.valveA += ((sel === i ? 1 : 0) - k.valveA) * Math.min(1, dt * 8);
        k.lvl -= k.rate * dt * (1 + 0.25 * Math.sin(t * 0.7 + i * 2));
        if (sel === i) k.lvl += pump * dt;
        const r = R[i];
        if (k.lvl > MAX) {
          if (!k.over) { k.over = true; spills++; ctx.sfx('splash'); ctx.shake(5); ctx.haptic(60); fl = 0.6; flCol = '#c7922a'; F.pop(r.cx, r.y - 10, 'TAŞTI!', C.amber, 22); if (spills === 1) ctx.say('Yağ güverteye! Başmühendis kafamı koparacak!'); }
          if (Math.random() < dt * 30) F.add({ x: r.x + r.w * Math.random(), y: r.y, vx: ctx.rand(-40, 40), vy: ctx.rand(-80, -20), g: 500, life: 0.8, r: ctx.rand(2, 4), col: '#3b2a0a' });
          k.lvl = Math.min(k.lvl, 1);
        } else if (k.lvl < MAX - 0.05) k.over = false;
        k.low = k.lvl < MIN;
        if (k.low) lowT += dt;
        if (k.lvl <= 0.01 && !failed) {
          failed = true; ctx.sfx('alarm'); ctx.shake(10); fl = 1; flCol = C.red;
          ctx.say('Tank kurudu! Makine durdu, bittim ben!');
          finish(game, ctx, false, game.progress * 0.4, `${k.name} tankı boşaldı`);
        }
      });
      if (sel >= 0 && Math.random() < dt * 12) {
        const r = R[sel]; const y = r.y + r.h * (1 - tanks[sel].lvl);
        F.add({ x: r.cx + ctx.rand(-6, 6), y: y - 2, vy: ctx.rand(-30, -10), g: 0, life: 0.6, r: ctx.rand(2, 4), col: 'rgba(255,210,120,.7)', kind: 'bubble' });
      }
      F.update(dt);
    }

    function timeout() {
      if (game.done) return;
      game.progress = 1;
      const score = clamp(1 - spills * 0.15 - lowT * 0.03, 0.2, 1);
      finish(game, ctx, spills < 4, score, spills ? `${spills} kez taştı` : 'Tanklar tamam');
    }

    function drawTank(g, k, r, i) {
      const s = 1 + Math.sin(k.wob * 18) * 0.03 * k.wob;
      g.save(); g.translate(r.cx, r.y + r.h); g.scale(s, 2 - s); g.translate(-r.cx, -r.y - r.h);
      panel(g, r.x, r.y, r.w, r.h, { r: r.w * 0.25, top: '#6d8199', bot: '#33445a', stroke: sel === i ? C.brass2 : 'rgba(0,0,0,.5)', lw: sel === i ? 3 : 2 });
      // bands
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(r.x, r.y + r.h * 0.25, r.w, 5); g.fillRect(r.x, r.y + r.h * 0.7, r.w, 5);
      // sight glass
      const gx = r.cx - 11, gy = r.y + 10, gh = r.h - 20;
      g.fillStyle = '#0c141e'; rr(g, gx, gy, 22, gh, 9); g.fill();
      const ly = gy + gh * (1 - clamp(k.lvl, 0, 1));
      g.save(); rr(g, gx + 2, gy + 2, 18, gh - 4, 7); g.clip();
      const og = g.createLinearGradient(gx, 0, gx + 22, 0); og.addColorStop(0, '#a8690f'); og.addColorStop(0.5, '#f1b23d'); og.addColorStop(1, '#8e5208');
      g.fillStyle = og; g.beginPath(); g.moveTo(gx, gy + gh);
      for (let x = 0; x <= 22; x += 2) g.lineTo(gx + x, ly + Math.sin(t * 6 + x * 0.5 + i) * (sel === i ? 2 : 0.8));
      g.lineTo(gx + 22, gy + gh); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(gx + 4, gy, 3, gh);
      g.restore();
      // marks
      for (const [v, lab, col] of [[MAX, 'MAX', C.red], [MIN, 'MIN', C.amber]]) {
        const y = gy + gh * (1 - v);
        g.fillStyle = col; g.fillRect(gx - 8, y - 1.5, 38, 3);
        text(g, lab, gx + 34 + (r.w > 70 ? 6 : 0), y, { size: 10, color: col, align: 'left' });
      }
      g.restore();
      if (k.low && Math.sin(t * 12) > 0) { g.strokeStyle = C.red; g.lineWidth = 3; rr(g, r.x - 3, r.y - 3, r.w + 6, r.h + 6, r.w * 0.25); g.stroke(); }
      text(g, k.name, r.cx, r.y + r.h + 16, { size: 14, color: sel === i ? C.brass2 : C.cream });
      text(g, `${i + 1}`, r.x + 10, r.y + 14, { size: 12, color: 'rgba(255,255,255,.6)' });
    }

    function draw(g, w, h) {
      W = w; H = h;
      steelBg(g, W, H, { colors: ['#2c3c50', '#1e2a3a', '#111925'] });
      const R = layout();
      // header pipe
      const py = R[0].y - 34;
      g.save(); g.lineCap = 'round';
      g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 14; g.beginPath(); g.moveTo(8, py); g.lineTo(W - 8, py); g.stroke();
      g.strokeStyle = '#7d6a3e'; g.lineWidth = 10; g.stroke();
      R.forEach((r) => { g.strokeStyle = '#7d6a3e'; g.lineWidth = 8; g.beginPath(); g.moveTo(r.cx, py); g.lineTo(r.cx, r.y); g.stroke(); });
      if (sel >= 0) {
        const r = R[sel];
        g.setLineDash([8, 10]); g.lineDashOffset = -t * 90; g.strokeStyle = '#ffd27a'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(8, py); g.lineTo(r.cx, py); g.lineTo(r.cx, r.y + 6); g.stroke(); g.setLineDash([]);
      }
      g.restore();
      // pump motor
      panel(g, 4, py - 18, 40, 36, { r: 8, top: '#4f7a55', bot: '#26412b' });
      g.save(); g.translate(24, py); g.rotate(sel >= 0 ? t * 12 : 0); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-10, -1.5, 20, 3); g.fillRect(-1.5, -10, 3, 20); g.restore();
      tanks.forEach((k, i) => {
        drawTank(g, k, R[i], i);
        valveWheel(g, R[i].cx, py + 2, 13, k.valveA * Math.PI, sel === i ? '#3fae5c' : '#9a2f25');
      });
      F.draw(g);
      pill(g, 12, 8, sel >= 0 ? `Pompa → ${tanks[sel].name}` : 'Pompa boşta', { size: 14 });
      if (spills) pill(g, W - 12, 8, `Taşma ${spills}`, { align: 'right', color: '#ffcf8a', size: 14 });
      if (t < 3) text(g, 'Tanka dokun → pompa oraya bassın', W / 2, H - 22, { size: 15, color: C.brass2 });
      vignette(g, W, H, 0.4);
      flash(g, W, H, flCol, fl * 0.3);
    }

    function onPointer(type, x, y) {
      if (type !== 'down') return;
      const R = layout();
      let best = -1, bd = 1e9;
      R.forEach((r, i) => { const d = Math.abs(x - r.cx); if (d < W / n / 2 && y > r.y - 60 && y < r.y + r.h + 30 && d < bd) { bd = d; best = i; } });
      if (best >= 0) select(best);
    }
    function onKey(code, down) { if (down && /^Digit[1-4]$/.test(code)) select(+code.slice(5) - 1); }
    return game;
  },
};
