// Bardak oyunu: Lostromo hides a sugar cube under one of three tin mugs and shuffles; pick the right one.
import { C, clamp, lerp, rr, panel, text, circle, woodBg, vignette, fx, flash, finish, wrapCtx, pill, shadowEllipse, easeOut } from './_kit.js';

const DUR = 28;
const TAUNT = ['Gözünü dört aç efendi kaptan!', 'Hızlı mı geldi? Hehe.', 'Bu el benim!', 'Lostromo eli, şeytan eli!', 'Bak bak... kayboldu!'];
const WIN_T = ['Hadi be! Şanslısın.', 'Vay, gözün keskinmiş!', 'Bu sefer sen kazandın...'];
const LOSE_T = ['Boş! Hehehe.', 'Çay benden değil, senden!', 'Gene mi yanıldın?'];

export default {
  id: 'cups',
  title: 'Bardak oyunu',
  help: 'Şekeri izle, karıştırma bitince doğru bardağa dokun. (klavye: 1-3)',
  duration: DUR,
  cat: 'general',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const rounds = clamp(P.rounds || 3, 1, 5);
    const needWin = Math.floor(rounds / 2) + 1;
    const swapDur = lerp(0.5, 0.27, D);
    let W = ctx.W, H = ctx.H, t = 0;
    const F = fx();
    let round = 0, wins = 0, losses = 0, phase = 'show', pt = 0, fl = 0, flCol = C.green;
    let mugs = [0, 1, 2].map((i) => ({ slot: i, lift: 1, x: i, yo: 0 }));
    let ball = 0, swaps = [], si = 0, picked = -1, taunt = '', tauntT = 0;
    const game = { progress: 0, done: false, result: null, update, draw, onPointer, onKey, timeout };

    function say(s) { taunt = s; tauntT = 2; }
    function newRound() {
      phase = 'show'; pt = 0; picked = -1;
      ball = (Math.random() * 3) | 0;
      mugs.forEach((m) => { m.lift = 1; m.yo = 0; m.x = m.slot; });
      const n = Math.round(lerp(4, 9, D)) + round;
      swaps = []; for (let i = 0; i < n; i++) { const a = (Math.random() * 3) | 0; let b = (Math.random() * 3) | 0; if (b === a) b = (a + 1) % 3; swaps.push([a, b]); }
      si = 0;
    }
    newRound();

    function layout() {
      const land = W > H * 1.15;
      const sp = Math.min(W * 0.28, land ? H * 0.7 : 150);
      const mw = Math.min(sp * 0.62, 90), mh = mw * 1.1;
      const ty = land ? H * 0.68 : H * 0.62;
      return { sp, mw, mh, ty, x: (s) => W / 2 + (s - 1) * sp };
    }

    function update(dt) {
      t += dt; fl = Math.max(0, fl - dt * 2); tauntT -= dt;
      F.update(dt);
      if (game.done) return;
      pt += dt;
      if (phase === 'show') {
        mugs.forEach((m) => { m.lift = pt < 1.1 ? 1 : Math.max(0, 1 - (pt - 1.1) * 4); });
        if (pt > 1.4) { phase = 'shuffle'; pt = 0; ctx.sfx('whoosh'); say(ctx.pick(TAUNT)); }
      } else if (phase === 'shuffle') {
        const sw = swaps[si];
        const k = clamp(pt / swapDur, 0, 1), e = easeOut(k);
        const A = mugs.find((m) => m.slot === sw[0]), B = mugs.find((m) => m.slot === sw[1]);
        A.x = lerp(sw[0], sw[1], e); B.x = lerp(sw[1], sw[0], e);
        A.yo = -Math.sin(k * Math.PI) * 0.35; B.yo = Math.sin(k * Math.PI) * 0.2;
        if (k >= 1) {
          A.slot = sw[1]; B.slot = sw[0]; A.yo = B.yo = 0; A.x = A.slot; B.x = B.slot;
          si++; pt = 0; ctx.sfx('tick');
          if (si >= swaps.length) { phase = 'pick'; ctx.sfx('click'); }
        }
      } else if (phase === 'reveal') {
        mugs.forEach((m, i) => { const target = i === picked || pt > 0.7 ? 1 : 0; m.lift = Math.min(target, m.lift + dt * 5); if (target === 0) m.lift = 0; });
        if (pt > 1.6) {
          round++;
          game.progress = clamp(round / rounds, 0, 1);
          if (wins >= needWin) finish(game, ctx, true, clamp(wins / rounds + 0.2, 0, 1), 'Lostromo çayları ısmarlıyor');
          else if (losses > rounds - needWin) finish(game, ctx, false, wins / rounds, 'Lostromo kazandı');
          else newRound();
        }
      }
    }

    function pick(i) {
      if (phase !== 'pick' || game.done) return;
      const m = mugs.find((q) => q.slot === i); const idx = mugs.indexOf(m);
      picked = idx; phase = 'reveal'; pt = 0;
      const L = layout(), x = L.x(i);
      if (idx === ball) {
        wins++; ctx.sfx('ok'); ctx.haptic(30); fl = 0.4; flCol = C.green;
        F.burst(x, L.ty - L.mh * 0.3, 18, { cols: [C.brass2, '#fff', C.green], speed: 220, r: 3 });
        F.pop(x, L.ty - L.mh * 1.6, 'BULDUN!', C.green, 24); say(ctx.pick(WIN_T));
      } else {
        losses++; ctx.sfx('bad'); ctx.haptic(70); ctx.shake(4); fl = 0.4; flCol = C.red;
        F.pop(x, L.ty - L.mh * 1.6, 'BOŞ!', C.red, 24); say(ctx.pick(LOSE_T));
      }
    }

    function timeout() {
      if (game.done) return;
      finish(game, ctx, wins >= needWin, wins / rounds, 'Süre bitti');
    }

    function drawMug(g, x, y, mw, mh, lift, hasBall, i) {
      const ly = y - lift * mh * 0.9;
      shadowEllipse(g, x, y + 4, mw * 0.55 * (1 - lift * 0.3), 8, 0.4 - lift * 0.2);
      if (hasBall && lift > 0.05) {
        g.save(); g.translate(x, y - 10);
        const sg = g.createLinearGradient(-10, -10, 10, 10); sg.addColorStop(0, '#ffffff'); sg.addColorStop(1, '#d6d2c8');
        g.fillStyle = sg; rr(g, -11, -11, 22, 20, 3); g.fill();
        g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(-11, 3, 22, 6);
        g.restore();
      }
      g.save(); g.translate(x, ly);
      // handle
      g.strokeStyle = '#8f9aa4'; g.lineWidth = mw * 0.09; g.beginPath(); g.arc(mw * 0.5, -mh * 0.5, mh * 0.24, -1.3, 1.3); g.stroke();
      // body (upside-down mug: wide at bottom)
      const bg = g.createLinearGradient(-mw / 2, 0, mw / 2, 0);
      bg.addColorStop(0, '#6f7c88'); bg.addColorStop(0.35, '#e7edf2'); bg.addColorStop(0.6, '#a9b4be'); bg.addColorStop(1, '#55616c');
      g.fillStyle = bg; g.beginPath(); g.moveTo(-mw * 0.42, -mh); g.lineTo(mw * 0.42, -mh); g.lineTo(mw / 2, 0); g.lineTo(-mw / 2, 0); g.closePath(); g.fill();
      // enamel rim + chips
      g.fillStyle = '#1f3d6a'; g.fillRect(-mw / 2, -6, mw, 6);
      g.fillStyle = '#1f3d6a'; g.fillRect(-mw * 0.42, -mh, mw * 0.84, 5);
      circle(g, -mw * 0.2, -mh * 0.45, 3, '#3a2a1a'); circle(g, mw * 0.15, -mh * 0.7, 2, '#3a2a1a');
      g.restore();
      if (phase === 'pick') text(g, `${i + 1}`, x, y + 22, { size: 14, color: 'rgba(240,211,138,.8)' });
    }

    function draw(g, w, h) {
      W = w; H = h;
      woodBg(g, W, H, { colors: ['#3c2a1e', '#2a1b11', '#170e08'] });
      const L = layout();
      // table cloth
      const cy = L.ty - L.mh * 1.2;
      panel(g, W * 0.04, cy, W * 0.92, L.ty - cy + L.mh * 0.6, { r: 18, top: '#7a2a24', bot: '#4b1612', stroke: 'rgba(240,211,138,.35)' });
      g.save(); g.globalAlpha = 0.12; g.fillStyle = '#fff';
      for (let x = W * 0.04; x < W * 0.96; x += 24) g.fillRect(x, cy, 12, L.ty - cy + L.mh * 0.6);
      g.restore();
      // Lostromo: face + beanie peeking at top
      const fx0 = W / 2, fy = Math.max(46, cy - 46);
      g.save(); g.translate(fx0, fy);
      circle(g, 0, 0, 34, '#c98d63');
      g.fillStyle = '#20324f'; g.beginPath(); g.arc(0, -6, 36, Math.PI, 0); g.fill(); g.fillRect(-36, -12, 72, 10);
      circle(g, 0, -42, 7, '#c03a2a');
      const look = phase === 'shuffle' ? Math.sin(t * 8) * 4 : 0;
      circle(g, -12, 4, 4, '#1a1a1a'); circle(g, 12, 4, 4, '#1a1a1a'); circle(g, -12 + look * 0.3, 3, 1.4, '#fff'); circle(g, 12 + look * 0.3, 3, 1.4, '#fff');
      g.fillStyle = '#3a2a1a'; g.beginPath(); g.moveTo(-18, 16); g.quadraticCurveTo(0, 10, 18, 16); g.quadraticCurveTo(0, 22, -18, 16); g.fill();
      g.strokeStyle = '#6a3a2a'; g.lineWidth = 2; g.beginPath(); g.arc(0, 22, 8, 0.2, Math.PI - 0.2); g.stroke();
      g.restore();
      if (tauntT > 0 && taunt) {
        g.save(); g.font = '700 14px system-ui, sans-serif'; const tw = g.measureText(taunt).width + 24; g.restore();
        const bx = clamp(fx0 + 44, 8, W - tw - 8), by = fy - 40;
        panel(g, bx, by, tw, 30, { r: 14, top: '#f7f0dc', bot: '#e5d9b8', stroke: null, blur: 6 });
        text(g, taunt, bx + tw / 2, by + 15, { size: 14, color: C.ink, shadow: false });
      }
      // mugs, sorted so lifted (arcing) ones draw on top
      const order = mugs.map((m, i) => i).sort((a, b) => mugs[b].yo - mugs[a].yo);
      for (const i of order) {
        const m = mugs[i];
        const x = L.x(m.x), y = L.ty + m.yo * L.mh * 0.6;
        drawMug(g, x, y, L.mw, L.mh, m.lift, i === ball, m.slot);
        if (phase === 'shuffle' && Math.abs(m.yo) > 0.02) { circle(g, x, y - L.mh * 1.05, 11, '#c98d63', '#8a5a3a', 2); }
      }
      if (phase === 'pick') text(g, 'Hangisi?', W / 2, Math.min(H - 20, L.ty + L.mh * 0.55), { size: 20, color: C.brass2 });
      F.draw(g);
      pill(g, 12, 8, `Tur ${Math.min(round + 1, rounds)}/${rounds}`);
      pill(g, W - 12, 8, `${wins} - ${losses}`, { align: 'right', color: wins >= losses ? '#a8f0c0' : '#ffb3a8' });
      vignette(g, W, H, 0.45);
      flash(g, W, H, flCol, fl * 0.3);
    }

    function onPointer(type, x, y) {
      if (type !== 'down' || phase !== 'pick') return;
      const L = layout();
      let best = -1, bd = 1e9;
      for (let s = 0; s < 3; s++) { const d = Math.abs(x - L.x(s)); if (d < L.sp / 2 && d < bd && y > L.ty - L.mh * 2 && y < L.ty + L.mh) { bd = d; best = s; } }
      if (best >= 0) pick(best);
    }
    function onKey(code, down) { if (down && /^Digit[1-3]$/.test(code)) pick(+code.slice(5) - 1); }
    return game;
  },
};
