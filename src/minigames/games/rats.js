// Fare kov: whack rats popping out of holes in the store with a broom; spare Tekir the ship's cat.
import { C, clamp, lerp, rr, panel, text, circle, woodBg, vignette, fx, flash, finish, wrapCtx, pill, shadowEllipse } from './_kit.js';

const DUR = 25;

export default {
  id: 'rats',
  title: 'Fare kov',
  help: 'Çıkan farelere dokun, süpürgeyle kov. Tekir\'e vurma! (klavye: 1-6)',
  duration: DUR,
  cat: 'general',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const need = P.count || Math.round(10 + D * 4);
    const win = lerp(1.35, 0.7, D);
    let W = ctx.W, H = ctx.H, t = 0;
    const F = fx();
    let hits = 0, catHits = 0, escaped = 0, fl = 0, flCol = C.red, spawnT = 0.6;
    let bx = -1, by = -1, swing = 0;
    const holes = Array.from({ length: 6 }, (_, i) => ({ i, who: null, up: 0, life: 0, squash: 0, hit: false, seed: Math.random() * 9 }));
    const game = { progress: 0, done: false, result: null, update, draw, onPointer, onKey };

    function layout() {
      const land = W > H * 1.2, cols = land ? 3 : 2, rows = land ? 2 : 3;
      const top = 52, cw = W / cols, ch = (H - top - 20) / rows;
      const s = clamp(Math.min(cw, ch) / 120, 0.7, 1.4);
      return holes.map((_, i) => ({ x: cw * (i % cols + 0.5), y: top + ch * (Math.floor(i / cols) + 0.62), s }));
    }

    function update(dt) {
      if (game.done) { F.update(dt); return; }
      t += dt; fl = Math.max(0, fl - dt * 2); swing = Math.max(0, swing - dt * 6);
      spawnT -= dt;
      const active = holes.filter((h) => h.who).length;
      if (spawnT <= 0 && active < 2 + Math.round(D)) {
        const free = holes.filter((h) => !h.who);
        if (free.length) {
          const h = ctx.pick(free);
          h.who = D > 0.3 && Math.random() < 0.12 + D * 0.1 ? 'cat' : 'rat';
          h.life = h.who === 'cat' ? 1.3 : win * ctx.rand(0.85, 1.15); h.up = 0; h.hit = false; h.squash = 0;
          if (h.who === 'rat' && Math.random() < 0.3) ctx.sfx('tick');
        }
        spawnT = lerp(0.75, 0.4, D) * ctx.rand(0.7, 1.3);
      }
      const L = layout();
      holes.forEach((h, i) => {
        if (!h.who) return;
        h.squash = Math.max(0, h.squash - dt * 4);
        if (h.hit) { h.up -= dt * 5; if (h.up <= 0) h.who = null; return; }
        h.life -= dt;
        h.up = h.life > 0 ? Math.min(1, h.up + dt * 7) : h.up - dt * 6;
        if (h.up <= 0 && h.life <= 0) {
          if (h.who === 'rat') { escaped++; F.pop(L[i].x, L[i].y - 40 * L[i].s, 'kaçtı', '#c9b9a0', 15); }
          h.who = null;
        }
      });
      F.update(dt);
    }

    function whack(i) {
      if (game.done) return;
      const L = layout()[i], h = holes[i];
      bx = L.x + 30; by = L.y - 30 * L.s; swing = 1;
      if (!h.who || h.hit || h.up < 0.35) { ctx.sfx('tap'); F.burst(L.x, L.y, 6, { cols: ['#d8c9a0', '#9b8a66'], speed: 90, r: 2 }); return; }
      h.hit = true; h.squash = 1;
      if (h.who === 'cat') {
        catHits++; ctx.sfx('bad'); ctx.haptic(90); ctx.shake(6); fl = 0.6; flCol = C.red;
        F.pop(L.x, L.y - 60 * L.s, 'Miyav!', '#ffb0a0', 26);
        hits = Math.max(0, hits - 2);
        ctx.say('Pardon Tekir! Aşçı beni doğrayacak...');
      } else {
        hits++; ctx.sfx('hit'); ctx.haptic(20); ctx.shake(3);
        F.burst(L.x, L.y - 20 * L.s, 10, { cols: [C.brass2, '#fff6c8', '#d8c9a0'], speed: 220, r: 3, g: 200 });
        F.ring(L.x, L.y - 20 * L.s, '#fff3c0', 28 * L.s);
        F.pop(L.x, L.y - 60 * L.s, hits % 5 === 0 ? 'DEFOL!' : '+1', C.brass2, 22);
        if (hits % 5 === 0) ctx.sfx('ok');
      }
      game.progress = clamp(hits / need, 0, 1);
      if (hits >= need) finish(game, ctx, true, clamp(0.6 + 0.4 * (1 - t / DUR) - catHits * 0.15 - escaped * 0.01, 0.3, 1), 'Ambar faresiz');
    }

    function drawRat(g, x, y, s, k, sq, seed) {
      g.save(); g.translate(x, y); g.scale(s * (1 + sq * 0.35), s * (1 - sq * 0.4));
      const yy = 30 - 52 * k;
      g.strokeStyle = '#c48e8a'; g.lineWidth = 3; g.lineCap = 'round';
      g.beginPath(); g.moveTo(14, yy + 22); g.quadraticCurveTo(36, yy + 10 + Math.sin(t * 9 + seed) * 6, 40, yy - 6); g.stroke();
      const bg = g.createRadialGradient(-6, yy - 6, 2, 0, yy + 4, 26); bg.addColorStop(0, '#8d8278'); bg.addColorStop(1, '#433a33');
      g.fillStyle = bg; g.beginPath(); g.ellipse(0, yy + 8, 20, 24, 0, 0, 7); g.fill();
      circle(g, -13, yy - 14, 8, '#5a4f46'); circle(g, 13, yy - 14, 8, '#5a4f46');
      circle(g, -13, yy - 14, 4.5, '#d99b98'); circle(g, 13, yy - 14, 4.5, '#d99b98');
      g.fillStyle = '#6c6158'; g.beginPath(); g.ellipse(0, yy - 2, 14, 13, 0, 0, 7); g.fill();
      circle(g, -5, yy - 5, 3.5, sq > 0 ? '#111' : '#fff'); circle(g, 5, yy - 5, 3.5, sq > 0 ? '#111' : '#fff');
      if (!sq) { circle(g, -4.5, yy - 5, 2, '#d22'); circle(g, 5.5, yy - 5, 2, '#d22'); }
      circle(g, 0, yy + 5, 3, '#e58a91');
      g.strokeStyle = 'rgba(240,240,240,.6)'; g.lineWidth = 1;
      for (const sx of [-1, 1]) for (const dy of [-2, 2]) { g.beginPath(); g.moveTo(sx * 3, yy + 5); g.lineTo(sx * 16, yy + 3 + dy * 2); g.stroke(); }
      g.restore();
    }
    function drawCat(g, x, y, s, k, sq) {
      g.save(); g.translate(x, y); g.scale(s * (1 + sq * 0.3), s * (1 - sq * 0.3));
      const yy = 30 - 56 * k;
      g.fillStyle = '#d58a3a';
      g.beginPath(); g.moveTo(-20, yy - 8); g.lineTo(-16, yy - 30); g.lineTo(-4, yy - 16); g.lineTo(4, yy - 16); g.lineTo(16, yy - 30); g.lineTo(20, yy - 8); g.closePath(); g.fill();
      g.beginPath(); g.ellipse(0, yy + 2, 23, 21, 0, 0, 7); g.fill();
      g.strokeStyle = '#9a5518'; g.lineWidth = 3;
      for (const dx of [-8, 0, 8]) { g.beginPath(); g.moveTo(dx, yy - 18); g.lineTo(dx, yy - 10); g.stroke(); }
      circle(g, -8, yy - 2, 4, '#e8f27a'); circle(g, 8, yy - 2, 4, '#e8f27a');
      g.fillStyle = '#111'; g.fillRect(-9, yy - 5, 2, 6); g.fillRect(7, yy - 5, 2, 6);
      circle(g, 0, yy + 6, 2.5, '#f0a0a0');
      g.restore();
    }
    function drawBroom(g) {
      const x = bx < 0 ? W - 50 : bx, y = by < 0 ? H - 70 : by;
      g.save(); g.translate(x, y); g.rotate(-0.5 + swing * 1.1);
      shadowEllipse(g, -10, 40, 24, 6, 0.2);
      g.fillStyle = C.wood2; rr(g, -3, -80, 7, 90, 3); g.fill();
      g.fillStyle = '#c03a2a'; g.fillRect(-8, 6, 17, 8);
      const bg = g.createLinearGradient(0, 14, 0, 50); bg.addColorStop(0, '#e3c67a'); bg.addColorStop(1, '#a88a3c');
      g.fillStyle = bg; g.beginPath(); g.moveTo(-9, 14); g.lineTo(9, 14); g.lineTo(20, 50); g.lineTo(-20, 50); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(90,60,20,.5)'; g.lineWidth = 1;
      for (let i = -16; i <= 16; i += 4) { g.beginPath(); g.moveTo(i * 0.45, 16); g.lineTo(i, 50); g.stroke(); }
      g.restore();
    }

    function draw(g, w, h) {
      W = w; H = h;
      woodBg(g, W, H, { colors: ['#5a3a22', '#432916', '#2a190c'] });
      const L = layout();
      holes.forEach((hh, i) => {
        const p = L[i];
        // sacks / crate props behind
        const sx = p.x + (i % 2 ? -46 : 46) * p.s;
        g.save(); g.translate(sx, p.y - 16 * p.s); g.scale(p.s, p.s);
        if (i % 3 === 0) { panel(g, -24, -30, 48, 46, { r: 4, top: '#a47645', bot: '#6c4626', stroke: 'rgba(0,0,0,.4)' }); g.strokeStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.moveTo(-24, -30); g.lineTo(24, 16); g.stroke(); }
        else { g.fillStyle = '#c9b587'; g.beginPath(); g.ellipse(0, -4, 22, 26, 0, 0, 7); g.fill(); text(g, i % 2 ? 'UN' : 'PİRİNÇ', 0, -2, { size: 9, color: '#6b4c22', shadow: false }); }
        g.restore();
        // hole
        g.fillStyle = '#120a05'; g.beginPath(); g.ellipse(p.x, p.y, 34 * p.s, 12 * p.s, 0, 0, 7); g.fill();
        g.save(); g.beginPath(); g.rect(p.x - 60 * p.s, p.y - 120 * p.s, 120 * p.s, 120 * p.s); g.moveTo(p.x + 34 * p.s, p.y); g.ellipse(p.x, p.y, 34 * p.s, 12 * p.s, 0, 0, Math.PI); g.clip();
        if (hh.who === 'rat') drawRat(g, p.x, p.y, p.s, clamp(hh.up, 0, 1), hh.squash, hh.seed);
        if (hh.who === 'cat') drawCat(g, p.x, p.y, p.s, clamp(hh.up, 0, 1), hh.squash);
        g.restore();
        g.strokeStyle = 'rgba(160,110,60,.5)'; g.lineWidth = 3; g.beginPath(); g.ellipse(p.x, p.y, 35 * p.s, 13 * p.s, 0, 0, Math.PI); g.stroke();
        if (hh.hit && hh.who === 'rat') for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; text(g, '★', p.x + Math.cos(a) * 20, p.y - 46 * p.s + Math.sin(a) * 6, { size: 12, color: C.brass2, shadow: false }); }
      });
      if (ctx.night) {
        const lx = W / 2, ly = 0;
        const gr = g.createRadialGradient(lx, ly + H * 0.4, 20, lx, ly + H * 0.4, Math.max(W, H) * 0.65);
        gr.addColorStop(0, 'rgba(0,0,10,0)'); gr.addColorStop(1, 'rgba(0,0,10,.78)');
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(255,220,140,.06)'; g.beginPath(); g.moveTo(lx - 12, 14); g.lineTo(lx + 12, 14); g.lineTo(lx + W * 0.45, H); g.lineTo(lx - W * 0.45, H); g.closePath(); g.fill();
        circle(g, lx, 14, 9, '#ffe7a8'); g.strokeStyle = '#333'; g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, 6); g.stroke();
      }
      F.draw(g);
      drawBroom(g);
      pill(g, 12, 8, `Fare ${hits}/${need}`);
      if (catHits) pill(g, W - 12, 8, `Tekir ${catHits}`, { align: 'right', color: '#ffb3a8' });
      vignette(g, W, H, 0.45);
      flash(g, W, H, flCol, fl * 0.35);
    }

    function onPointer(type, x, y) {
      if (type === 'move') { bx = x; by = y; return; }
      if (type !== 'down') return;
      const L = layout();
      let best = -1, bd = 1e9;
      L.forEach((p, i) => { const d = Math.hypot(x - p.x, (y - (p.y - 25 * p.s)) * 0.8); if (d < 70 * p.s && d < bd) { bd = d; best = i; } });
      if (best >= 0) whack(best); else { bx = x; by = y; swing = 1; ctx.sfx('tap'); }
    }
    function onKey(code, down) { if (down && /^Digit[1-6]$/.test(code)) whack(+code.slice(5) - 1); }
    return game;
  },
};
