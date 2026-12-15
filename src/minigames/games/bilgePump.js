// Sintine: work a hand pump lever up and down to drain the rising bilge; clear the clogged strainer.
import { C, clamp, lerp, rr, panel, text, circle, steelBg, vignette, fx, flash, finish, wrapCtx, pill } from './_kit.js';

const DUR = 28;
const TOP = 0.9, BOTTOM = 0.12;

export default {
  id: 'bilgePump',
  title: 'Sintine',
  help: 'Pompa kolunu aşağı-yukarı sür, suyu bas. Süzgeç tıkanırsa ona dokun. (klavye: ↑ ↓)',
  duration: DUR,
  cat: 'engine',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const start = P.level || lerp(0.6, 0.7, D);
    const storm = ctx.weather === 'storm' ? 1.35 : 1;
    const perStroke = 0.035;
    let W = ctx.W, H = ctx.H, t = 0;
    const F = fx();
    let lvl = start, lever = 0.5, leverT = 0.5, lastEnd = 0, strokes = 0, fl = 0, flCol = C.red;
    let clog = 0, clogT = lerp(4.5, 3, D) + ctx.rand(0, 2), drag = null, gush = 0, wasted = 0;
    const debris = [];
    const game = { progress: 0, done: false, result: null, update, draw, onPointer, onKey, onButton,
      buttons: [{ name: 'U', label: '▲', key: 'ArrowUp' }, { name: 'D', label: '▼', key: 'ArrowDown' }] };

    function layout() {
      const land = W > H * 1.15;
      const well = land ? { x: W * 0.06, y: 50, w: W * 0.5, h: H - 70 } : { x: W * 0.06, y: H * 0.36, w: W * 0.88, h: H * 0.6 };
      const pump = land ? { x: W * 0.74, y: H * 0.5 } : { x: W * 0.58, y: H * 0.2 };
      const strainer = { x: well.x + well.w * 0.3, y: well.y + well.h - 24 };
      const arm = Math.min(land ? H * 0.32 : H * 0.15, 110);
      return { land, well, pump, strainer, arm };
    }

    function stroke(end) {
      if (end === lastEnd) return;
      lastEnd = end;
      const L = layout();
      if (clog > 0) { wasted++; ctx.sfx('click'); F.pop(L.pump.x, L.pump.y - 40, 'TIKALI!', C.amber, 18); if (wasted % 3 === 1) ctx.say('Süzgeç yine tıkandı, kim attı bu üstüpüyü!'); return; }
      strokes++; lvl = Math.max(0, lvl - perStroke);
      ctx.sfx('pour'); ctx.haptic(12); gush = 1;
      const ox = L.land ? L.pump.x + 70 : L.pump.x + 80, oy = L.pump.y + 20;
      F.burst(ox, oy, 12, { angle: 0.2, spread: 0.6, speed: 200, cols: ['#8fd0e6', '#d6eef4', '#5aa6c0'], r: 3, g: 500, life: 0.7 });
    }

    function update(dt) {
      if (game.done) { F.update(dt); return; }
      t += dt; fl = Math.max(0, fl - dt * 2); gush = Math.max(0, gush - dt * 4);
      if (!drag) lever += (leverT - lever) * Math.min(1, dt * 9);
      if (lever > 0.85) stroke(1); else if (lever < 0.15) stroke(-1);
      const leak = (0.01 + 0.018 * D + t * 0.0005 * (1 + D)) * storm;
      lvl = Math.min(1, lvl + leak * dt);
      clogT -= dt;
      if (clogT <= 0 && clog <= 0) { clog = 1 + Math.round(D); clogT = lerp(8, 5, D) + ctx.rand(0, 3); ctx.sfx('beep'); debris.length = 0; for (let i = 0; i < 6; i++) debris.push({ a: Math.random() * 6, r: ctx.rand(6, 12), c: ctx.pick(['#d7cdb0', '#6b5a3a', '#a08a5a']) }); }
      game.progress = clamp((start - lvl) / (start - BOTTOM), 0, 1);
      const L = layout();
      if (Math.random() < dt * 4 * (0.5 + D)) F.add({ x: L.well.x + ctx.rand(10, L.well.w - 10), y: L.well.y + L.well.h * (1 - lvl), vy: -20, g: 0, life: 0.6, r: 3, col: 'rgba(200,230,240,.6)', kind: 'bubble' });
      if (lvl >= TOP) { fl = 1; ctx.sfx('alarm'); ctx.shake(10); ctx.say('Sintine taştı! Makine dairesi havuz oldu!'); finish(game, ctx, false, game.progress * 0.4, 'Sintine taştı'); }
      else if (lvl <= BOTTOM) finish(game, ctx, true, clamp(1 - t / DUR * 0.5 - wasted * 0.02, 0.4, 1), 'Sintine kuru');
      F.update(dt);
    }

    function clear() {
      if (clog <= 0 || game.done) return;
      const L = layout();
      clog--; ctx.sfx(clog ? 'tap' : 'ok'); ctx.haptic(20);
      F.burst(L.strainer.x, L.strainer.y, 10, { cols: ['#d7cdb0', '#6b5a3a'], speed: 150, r: 4, kind: 'flake', g: 200 });
      if (!clog) { F.pop(L.strainer.x, L.strainer.y - 30, 'TEMİZ!', C.green, 20); debris.length = 0; }
    }

    function draw(g, w, h) {
      W = w; H = h;
      steelBg(g, W, H, { colors: ['#2a3a4a', '#1a2533', '#0d141d'] });
      const L = layout(), wl = L.well;
      // well walls (hull frames)
      panel(g, wl.x, wl.y, wl.w, wl.h, { r: 14, top: '#3b4c5e', bot: '#151f2b', stroke: 'rgba(0,0,0,.5)' });
      g.save(); rr(g, wl.x, wl.y, wl.w, wl.h, 14); g.clip();
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 6;
      for (let x = wl.x + 30; x < wl.x + wl.w; x += 60) { g.beginPath(); g.moveTo(x, wl.y); g.lineTo(x, wl.y + wl.h); g.stroke(); }
      // water
      const wy = wl.y + wl.h * (1 - lvl);
      const wg = g.createLinearGradient(0, wy, 0, wl.y + wl.h); wg.addColorStop(0, 'rgba(70,120,110,.85)'); wg.addColorStop(1, 'rgba(20,40,40,.95)');
      g.fillStyle = wg; g.beginPath(); g.moveTo(wl.x, wl.y + wl.h);
      for (let x = 0; x <= wl.w; x += 8) g.lineTo(wl.x + x, wy + Math.sin(t * 3 + x * 0.05) * 3 * storm + Math.sin(t * 1.3) * 2);
      g.lineTo(wl.x + wl.w, wl.y + wl.h); g.closePath(); g.fill();
      g.fillStyle = 'rgba(160,120,40,.25)'; g.beginPath(); g.ellipse(wl.x + wl.w * 0.6, wy + 3, wl.w * 0.15, 3, 0, 0, 7); g.fill();
      g.restore();
      // marks
      for (const [v, lab, col] of [[TOP, 'TAŞMA', C.red], [BOTTOM, 'KURU', C.green]]) {
        const y = wl.y + wl.h * (1 - v);
        g.setLineDash([8, 6]); g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(wl.x + 4, y); g.lineTo(wl.x + wl.w - 4, y); g.stroke(); g.setLineDash([]);
        text(g, lab, wl.x + wl.w - 8, y - 9, { size: 11, color: col, align: 'right' });
      }
      // suction pipe from strainer to pump
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 16;
      g.beginPath(); g.moveTo(L.strainer.x, L.strainer.y); g.lineTo(L.strainer.x, L.pump.y + 30); g.lineTo(L.pump.x, L.pump.y + 30); g.stroke();
      g.strokeStyle = '#6f7f8f'; g.lineWidth = 11; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 3; g.stroke();
      g.restore();
      // strainer
      const s = L.strainer;
      panel(g, s.x - 26, s.y - 16, 52, 30, { r: 8, top: clog > 0 ? '#8a5a2a' : '#7a8a9a', bot: clog > 0 ? '#4a2a10' : '#3a4a5a', stroke: clog > 0 && Math.sin(t * 10) > 0 ? C.amber : 'rgba(0,0,0,.5)', lw: 3 });
      g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1.5;
      for (let i = -18; i <= 18; i += 6) { g.beginPath(); g.moveTo(s.x + i, s.y - 12); g.lineTo(s.x + i, s.y + 10); g.stroke(); }
      debris.forEach((d) => { g.fillStyle = d.c; g.beginPath(); g.ellipse(s.x + Math.cos(d.a) * 16, s.y + Math.sin(d.a) * 8, d.r, d.r * 0.6, d.a, 0, 7); g.fill(); });
      if (clog > 0) text(g, 'DOKUN!', s.x, s.y - 30, { size: 14, color: C.amber });
      // pump body + outlet
      const p = L.pump;
      panel(g, p.x - 24, p.y - 10, 48, 60, { r: 10, top: '#4e7a52', bot: '#1f3d24' });
      g.fillStyle = '#3a5a3c'; rr(g, p.x + 20, p.y + 8, L.land ? 50 : 60, 14, 6); g.fill();
      if (gush > 0) { g.fillStyle = `rgba(140,210,230,${gush})`; g.beginPath(); g.ellipse(p.x + (L.land ? 74 : 84), p.y + 15, 6 + gush * 6, 5, 0, 0, 7); g.fill(); }
      // lever arm pivoting at top of pump
      const ang = lerp(-0.7, 0.7, lever);
      const ex = p.x - Math.cos(ang) * L.arm, ey = p.y - 10 + Math.sin(ang) * L.arm;
      g.save(); g.lineCap = 'round';
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 12; g.beginPath(); g.moveTo(p.x, p.y - 6); g.lineTo(ex + 3, ey + 5); g.stroke();
      const lg = g.createLinearGradient(p.x, p.y, ex, ey); lg.addColorStop(0, '#777f88'); lg.addColorStop(1, '#c9d2db');
      g.strokeStyle = lg; g.lineWidth = 9; g.beginPath(); g.moveTo(p.x, p.y - 10); g.lineTo(ex, ey); g.stroke();
      g.restore();
      circle(g, p.x, p.y - 10, 8, C.brass, C.brassD, 2);
      circle(g, ex, ey, 18, drag ? '#e06a4a' : '#b23a28', 'rgba(255,255,255,.4)', 2);
      circle(g, ex - 5, ey - 5, 5, 'rgba(255,255,255,.35)');
      // stroke direction hint
      const hintUp = lastEnd === 1;
      if (t < 4 || strokes < 2) text(g, hintUp ? '▲ YUKARI' : '▼ AŞAĞI', p.x, Math.max(18, p.y - L.arm - 34), { size: 16, color: C.brass2 });
      F.draw(g);
      pill(g, 12, 8, `Su %${Math.round(lvl * 100)}`, { color: lvl > 0.75 ? '#ffb3a8' : C.brass2 });
      pill(g, W - 12, 8, `Basış ${strokes}`, { align: 'right', size: 14 });
      vignette(g, W, H, 0.45);
      flash(g, W, H, flCol, fl * 0.35 + (lvl > 0.78 ? 0.06 + 0.06 * Math.sin(t * 10) : 0));
    }

    function leverFromY(y) {
      const L = layout();
      const top = L.pump.y - 10 - L.arm * 0.64, bot = L.pump.y - 10 + L.arm * 0.64;
      return clamp((y - top) / (bot - top), 0, 1);
    }
    // lever: 0 = handle up (min y), 1 = handle down.
    function onPointer(type, x, y, id) {
      const L = layout();
      if (type === 'down') {
        if (Math.hypot(x - L.strainer.x, y - L.strainer.y) < 50) { clear(); return; }
        if (Math.abs(x - L.pump.x) < Math.max(L.arm * 1.3, 90) && Math.abs(y - L.pump.y) < L.arm * 1.4 + 30) { drag = id; lever = leverFromY(y); leverT = lever; ctx.sfx('ratchet'); }
      } else if (type === 'move' && drag === id) { lever = leverFromY(y); leverT = lever; }
      else if (type === 'up' && drag === id) drag = null;
    }
    function onButton(name, down) { if (!down) return; leverT = name === 'U' ? 0 : 1; }
    function onKey(code, down) {
      if (code === 'ArrowUp') onButton('U', down); else if (code === 'ArrowDown') onButton('D', down);
      else if (down && code === 'Space') clear();
    }
    return game;
  },
};
