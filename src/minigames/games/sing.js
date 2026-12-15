// Tayfa şarkısı: 3-lane shanty rhythm game; tap the lane when the note reaches the line.
import { C, clamp, lerp, rr, panel, text, circle, vgrad, vignette, fx, flash, finish, wrapCtx, pill, shadowEllipse } from './_kit.js';

const DUR = 28;
const LYRICS = ['Hey ya-mo!', 'Ça-ka-lım!', 'Yel-ken fo-ra!', 'Ha-ydi ha!', 'Vi-ra vi-ra!', 'Ma-ni-na!', 'Ey-va-lla!', 'Ço-ban yıl-dı-zı!'];
const KEYS = { KeyA: 0, ArrowLeft: 0, KeyS: 1, ArrowDown: 1, KeyD: 2, ArrowRight: 2 };
const LANE_COL = ['#e0a33c', '#7fb6d6', '#e0644a'];

export default {
  id: 'sing',
  title: 'Tayfa şarkısı',
  help: 'Notalar çizgiye gelince o şeride dokun. (klavye: A S D / oklar)',
  duration: DUR,
  cat: 'general',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    let W = ctx.W, H = ctx.H, t = 0;
    const F = fx();
    const notes = [];
    const gap = P.gap || lerp(0.78, 0.4, D);
    const travel = lerp(1.9, 1.25, D); // seconds from top to hit line
    for (let tn = 2.0, lastLane = 1; tn < DUR - 2.2; tn += gap * (Math.random() < 0.2 ? 2 : 1)) {
      let lane = (Math.random() * 3) | 0;
      if (lane === lastLane && Math.random() < 0.5) lane = (lane + 1 + ((Math.random() * 2) | 0)) % 3;
      lastLane = lane;
      notes.push({ t: tn, lane, hit: 0, judged: false, kind: (Math.random() * 3) | 0 });
      if (D > 0.5 && Math.random() < (D - 0.5) * 0.5) notes.push({ t: tn, lane: (lane + 1 + ((Math.random() * 2) | 0)) % 3, hit: 0, judged: false, kind: 1 });
    }
    const total = notes.length, endT = notes[notes.length - 1].t + 0.8;
    let perfect = 0, good = 0, miss = 0, combo = 0, best = 0, fl = 0, flCol = '#fff', lyricT = 0;
    const press = [0, 0, 0];
    const game = { progress: 0, done: false, result: null, update, draw, onPointer, onKey, timeout };

    const acc = () => (perfect + good * 0.6) / total;
    const L = () => {
      const lw = Math.min(W * 0.27, 150), gx = (W - lw * 3) / 2;
      const top = H * 0.3, hitY = H - Math.max(60, H * 0.14);
      return { lw, gx, top, hitY };
    };
    function noteY(n) { const l = L(); return l.hitY - ((n.t - t) / travel) * (l.hitY - l.top); }

    function judge(note, dtAbs, x, y) {
      note.judged = true;
      if (dtAbs < 0.085) { perfect++; note.hit = 2; F.pop(x, y - 34, 'MÜKEMMEL', C.brass2, 20); ctx.sfx('ok'); }
      else { good++; note.hit = 1; F.pop(x, y - 34, 'İYİ', '#bfe3ff', 18); ctx.sfx('tap'); }
      combo++; best = Math.max(best, combo); ctx.haptic(12);
      F.burst(x, y, note.hit === 2 ? 16 : 9, { cols: [LANE_COL[note.lane], C.brass2, '#fff'], speed: 220, g: 200, r: 3 });
      F.ring(x, y, LANE_COL[note.lane], 26);
      if (combo > 0 && combo % 8 === 0) { F.pop(W / 2, H * 0.22, `${combo} KOMBO!`, C.amber, 26); ctx.sfx('beep'); ctx.shake(3); }
      lyricT -= 1;
      if (lyricT <= 0) { lyricT = 4; F.add({ x: lerp(W * 0.2, W * 0.8, Math.random()), y: H * 0.26, vy: -40, g: 0, life: 1.4, kind: 'text', s: ctx.pick(LYRICS), col: C.cream, r: 17 }); }
    }

    function tapLane(lane) {
      if (game.done || lane < 0 || lane > 2) return;
      press[lane] = 1;
      const l = L(), x = l.gx + l.lw * (lane + 0.5);
      let bestN = null, bd = 1e9;
      for (const n of notes) if (!n.judged && n.lane === lane) { const d = Math.abs(n.t - t); if (d < bd) { bd = d; bestN = n; } }
      if (bestN && bd < 0.2) judge(bestN, bd, x, l.hitY);
      else { combo = 0; ctx.sfx('click'); F.burst(x, l.hitY, 3, { cols: ['#8aa'], speed: 60, r: 2 }); }
    }

    function end() {
      const a = acc();
      finish(game, ctx, a >= 0.65, clamp(a, 0, 1), a >= 0.65 ? `İsabet %${Math.round(a * 100)}, en iyi kombo ${best}` : `İsabet %${Math.round(a * 100)}: tayfa güldü`);
    }
    function timeout() { end(); }

    function update(dt) {
      F.update(dt);
      for (let i = 0; i < 3; i++) press[i] = Math.max(0, press[i] - dt * 6);
      fl = Math.max(0, fl - dt * 2);
      if (game.done) return;
      t += dt;
      for (const n of notes) if (!n.judged && t - n.t > 0.2) {
        n.judged = true; n.hit = -1; miss++; combo = 0; fl = 0.3; flCol = C.red;
        const l = L(); F.pop(l.gx + l.lw * (n.lane + 0.5), l.hitY - 30, 'KAÇTI', '#ff9d8f', 16); ctx.sfx('bad');
        if (miss % 5 === 0) ctx.say('Detone olduk, Lostromo yine güler...');
      }
      game.progress = clamp((perfect + good + miss) / total, 0, 1);
      if (t > endT) end();
    }

    function drawCrew(g) {
      const n = 4, amp = 2 + Math.min(combo, 20) * 0.6;
      for (let i = 0; i < n; i++) {
        const x = W * (0.18 + i * 0.213), base = H * 0.25;
        const b = Math.abs(Math.sin(t * 4 + i * 1.3)) * amp;
        g.save(); g.translate(x, base - b);
        g.fillStyle = 'rgba(8,14,26,.92)';
        rr(g, -16, -34, 32, 38, 10); g.fill();
        circle(g, 0, -46, 12, 'rgba(8,14,26,.92)');
        g.fillStyle = i % 2 ? '#2b3e5c' : '#5a2e1e'; rr(g, -13, -60, 26, 8, 4); g.fill();
        const arm = Math.sin(t * 4 + i) * (0.3 + amp * 0.03);
        g.strokeStyle = 'rgba(8,14,26,.92)'; g.lineWidth = 7; g.lineCap = 'round';
        g.beginPath(); g.moveTo(-14, -26); g.lineTo(-26, -40 - arm * 20); g.moveTo(14, -26); g.lineTo(26, -40 + arm * 20); g.stroke();
        if (combo > 4) circle(g, 26, -42 + arm * 20, 5, C.brass);
        g.restore();
      }
    }

    function drawNote(g, n, x, y, s) {
      g.save(); g.translate(x, y); g.scale(s, s);
      shadowEllipse(g, 2, 18, 18, 5, 0.3);
      if (n.lane === 0) { // bell
        const gr = g.createLinearGradient(-18, 0, 18, 0); gr.addColorStop(0, C.brassD); gr.addColorStop(0.4, C.brass2); gr.addColorStop(1, C.brassD);
        g.fillStyle = gr; g.beginPath(); g.moveTo(-10, -16); g.quadraticCurveTo(-12, 6, -20, 12); g.lineTo(20, 12); g.quadraticCurveTo(12, 6, 10, -16); g.quadraticCurveTo(0, -22, -10, -16); g.fill();
        circle(g, 0, 15, 4, C.brassD); circle(g, 0, -20, 4, null, C.brass, 3);
      } else if (n.lane === 1) { // tin mug
        const gr = g.createLinearGradient(-14, 0, 14, 0); gr.addColorStop(0, '#5f7c96'); gr.addColorStop(0.45, '#dbe7f0'); gr.addColorStop(1, '#4a6178');
        g.fillStyle = gr; rr(g, -13, -15, 26, 28, 4); g.fill();
        g.strokeStyle = '#9fb6c9'; g.lineWidth = 4; g.beginPath(); g.arc(15, -1, 7, -1.4, 1.4); g.stroke();
        g.fillStyle = '#f7f1e0'; rr(g, -13, -18, 26, 6, 3); g.fill();
      } else { // life ring
        circle(g, 0, 0, 16, null, '#f2f2f2', 9);
        g.strokeStyle = C.red; g.lineWidth = 9;
        for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(0, 0, 16, k * 1.57, k * 1.57 + 0.6); g.stroke(); }
      }
      g.restore();
    }

    function draw(g, w, h) {
      W = w; H = h;
      const l = L();
      vgrad(g, 0, 0, W, H, ['#140d18', '#1f1a2c', '#0d1424']);
      const lg = g.createRadialGradient(W / 2, H * 0.12, 5, W / 2, H * 0.12, W * 0.6);
      lg.addColorStop(0, 'rgba(255,190,100,.35)'); lg.addColorStop(1, 'rgba(255,190,100,0)');
      g.fillStyle = lg; g.fillRect(0, 0, W, H);
      g.strokeStyle = C.brassD; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H * 0.07); g.stroke();
      circle(g, W / 2, H * 0.09, 9 + Math.sin(t * 9) * 0.6, '#ffd27a');
      drawCrew(g);
      for (let i = 0; i < 3; i++) {
        const x = l.gx + l.lw * i;
        const gr = g.createLinearGradient(0, l.top - 20, 0, H);
        gr.addColorStop(0, 'rgba(20,41,74,0)'); gr.addColorStop(0.25, 'rgba(20,41,74,.75)'); gr.addColorStop(1, `rgba(20,41,74,${0.85 + press[i] * 0.15})`);
        g.fillStyle = gr; g.fillRect(x + 3, l.top - 20, l.lw - 6, H - l.top + 20);
        if (press[i] > 0) { g.fillStyle = `rgba(255,220,150,${press[i] * 0.18})`; g.fillRect(x + 3, l.top, l.lw - 6, H - l.top); }
        g.strokeStyle = 'rgba(240,211,138,.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + l.lw / 2, l.top); g.lineTo(x + l.lw / 2, l.hitY); g.stroke();
      }
      g.save(); g.shadowColor = C.brass2; g.shadowBlur = 10;
      const bar = g.createLinearGradient(l.gx, 0, l.gx + l.lw * 3, 0); bar.addColorStop(0, C.brassD); bar.addColorStop(0.5, C.brass2); bar.addColorStop(1, C.brassD);
      g.fillStyle = bar; g.fillRect(l.gx, l.hitY - 3, l.lw * 3, 6); g.restore();
      for (let i = 0; i < 3; i++) {
        const x = l.gx + l.lw * (i + 0.5);
        circle(g, x, l.hitY, 24 + press[i] * 5, `rgba(0,0,0,${0.35})`, LANE_COL[i], 3);
        text(g, ['A', 'S', 'D'][i], x, Math.min(H - 14, l.hitY + 40), { size: 13, color: 'rgba(243,230,200,.55)' });
      }
      for (const n of notes) {
        if (n.judged && n.hit !== -1) continue;
        const y = noteY(n); if (y < l.top - 30 || y > H + 30) continue;
        const x = l.gx + l.lw * (n.lane + 0.5);
        g.globalAlpha = n.hit === -1 ? 0.35 : clamp((y - l.top + 30) / 40, 0, 1);
        drawNote(g, n, x, y, 1 + (n.hit === -1 ? 0 : Math.max(0, 1 - Math.abs(y - l.hitY) / 40) * 0.15));
        g.globalAlpha = 1;
      }
      F.draw(g);
      pill(g, 12, 8, `İsabet %${Math.round(((perfect + good * 0.6) / Math.max(1, perfect + good + miss)) * 100)}`);
      if (combo > 1) pill(g, W - 12, 8, `Kombo ${combo}`, { align: 'right', color: C.amber });
      if (t < 2) text(g, 'Notaya göre şeride dokun!', W / 2, H * 0.36, { size: 18, color: C.brass2 });
      vignette(g, W, H, 0.45);
      flash(g, W, H, flCol, fl * 0.25);
    }

    function onPointer(type, x, y) {
      if (type !== 'down') return;
      const l = L(); const lane = Math.floor((x - l.gx) / l.lw);
      tapLane(clamp(lane, 0, 2));
    }
    function onKey(code, down) { if (down && code in KEYS) tapLane(KEYS[code]); }
    return game;
  },
};
