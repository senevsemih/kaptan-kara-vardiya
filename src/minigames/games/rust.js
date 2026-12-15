// Pas vur: tap rust blisters on a steel plate with a chipping hammer; avoid fresh paint.
import { C, clamp, lerp, rr, panel, text, circle, steelBg, vignette, fx, flash, finish, wrapCtx, pill, shadowEllipse } from './_kit.js';

const DUR = 25;

export default {
  id: 'rust',
  title: 'Pas vur',
  help: 'Pas kabarcıklarına dokun, kır. Yaş boyaya vurma!',
  duration: DUR,
  cat: 'rust',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const need = P.count || Math.round(9 + D * 7);
    const maxHp = 1 + Math.round(D * 2);
    let W = ctx.W, H = ctx.H, t = 0;
    const F = fx();
    let broken = 0, mistakes = 0, combo = 0, comboT = 0, fl = 0, flCol = '#fff';
    let hx = -1, hy = -1, swing = 0, spawnT = 0;
    const spots = [];
    const game = { progress: 0, done: false, result: null, update, draw, onPointer, onKey };

    // play rect (plate) in CSS px
    const plate = () => { const m = Math.min(W, H) * 0.06; return { x: m, y: m + 30, w: W - m * 2, h: H - m * 2 - 30 }; };

    function overlaps(nx, ny) { return spots.some((s) => Math.hypot((s.nx - nx) * W, (s.ny - ny) * H) < 70); }
    function spawn(paint) {
      for (let k = 0; k < 20; k++) {
        const nx = ctx.rand(0.12, 0.88), ny = ctx.rand(0.15, 0.85);
        if (overlaps(nx, ny)) continue;
        const hp = paint ? 1 : 1 + Math.floor(Math.random() * maxHp);
        spots.push({ nx, ny, hp, max: hp, paint, grow: 0, life: paint ? ctx.rand(2.5, 4) : 99, wob: 0,
          seed: Math.random() * 10, r: ctx.rand(20, 30) });
        return;
      }
    }
    const rustCount = () => spots.filter((s) => !s.paint).length;
    for (let i = 0; i < 3; i++) spawn(false);

    function pos(s) { const p = plate(); return { x: p.x + s.nx * p.w, y: p.y + s.ny * p.h, r: s.r * (0.4 + 0.6 * Math.min(1, s.grow)) * Math.min(1.3, Math.max(0.85, Math.min(W, H) / 380)) }; }

    function hit(x, y) {
      if (game.done) return;
      hx = x; hy = y; swing = 1;
      let best = null, bd = 1e9;
      for (const s of spots) { const p = pos(s); const d = Math.hypot(p.x - x, p.y - y); if (d < Math.max(p.r + 14, 30) && d < bd) { bd = d; best = s; } }
      if (!best) { ctx.sfx('tap'); F.burst(x, y, 4, { cols: ['#9fb3c8', '#dfe8f0'], speed: 80, r: 1.5 }); return; }
      const p = pos(best);
      if (best.paint) {
        mistakes++; combo = 0; ctx.sfx('bad'); ctx.haptic(80); ctx.shake(6); fl = 0.5; flCol = C.red;
        F.burst(p.x, p.y, 16, { cols: ['#e9efe2', '#b8d6c0'], speed: 160, r: 3 });
        F.pop(p.x, p.y - 20, 'YAŞ BOYA!', C.red, 20);
        broken = Math.max(0, broken - 1);
        spots.splice(spots.indexOf(best), 1);
        if (Math.random() < 0.5) ctx.say('Hay boyasına... Lostromo görmesin!');
        return;
      }
      best.hp--; best.wob = 1;
      ctx.sfx('metal'); ctx.haptic(15); ctx.shake(2);
      F.burst(p.x, p.y, 8, { cols: [C.rust2, C.rust, C.rustD, '#c98a54'], kind: 'flake', speed: 200, r: 3.5, g: 500 });
      F.burst(p.x, p.y, 4, { cols: ['#ffe9a8', '#fff'], speed: 260, r: 1.4, g: 0, life: 0.25 });
      if (best.hp <= 0) {
        spots.splice(spots.indexOf(best), 1);
        broken++; combo = comboT > 0 ? combo + 1 : 1; comboT = 0.9;
        F.ring(p.x, p.y, C.brass2, p.r);
        F.burst(p.x, p.y, 14, { cols: [C.rust2, C.rust, '#7a3416'], kind: 'flake', speed: 260, r: 4, g: 600 });
        F.pop(p.x, p.y - 24, combo > 2 ? `KOMBO x${combo}` : '+1', combo > 2 ? C.amber : C.brass2, combo > 2 ? 24 : 20);
        if (combo > 2) ctx.sfx('ok');
        game.progress = clamp(broken / need, 0, 1);
        if (broken >= need) finish(game, ctx, true, clamp(0.55 + 0.45 * (1 - t / DUR) - mistakes * 0.08, 0.3, 1), 'Pas temizlendi');
      }
    }

    function update(dt) {
      if (game.done) { F.update(dt); return; }
      t += dt; fl = Math.max(0, fl - dt * 2); swing = Math.max(0, swing - dt * 6); comboT -= dt;
      spawnT -= dt;
      const target = 3 + Math.round(D * 2);
      if (spawnT <= 0 && rustCount() < Math.min(target, need - broken)) { spawn(false); spawnT = lerp(0.7, 0.35, D); }
      if (D > 0.25 && Math.random() < dt * (0.15 + D * 0.35) && spots.filter((s) => s.paint).length < 2) spawn(true);
      for (let i = spots.length - 1; i >= 0; i--) {
        const s = spots[i]; s.grow += dt * 3; s.wob = Math.max(0, s.wob - dt * 5);
        if (s.paint) { s.life -= dt; if (s.life <= 0) spots.splice(i, 1); }
      }
      F.update(dt);
    }

    function drawSpot(g, s) {
      const p = pos(s); const w = 1 + Math.sin(s.wob * 20) * 0.12 * s.wob;
      g.save(); g.translate(p.x, p.y); g.scale(w, 2 - w);
      if (s.paint) {
        const gr = g.createRadialGradient(-p.r * 0.3, -p.r * 0.3, 2, 0, 0, p.r * 1.3);
        gr.addColorStop(0, '#f4fff4'); gr.addColorStop(1, '#7fae8c');
        g.fillStyle = gr; g.beginPath();
        for (let a = 0; a < 6.3; a += 0.5) { const rr2 = p.r * (1.1 + 0.15 * Math.sin(a * 3 + s.seed)); g.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
        g.closePath(); g.fill();
        circle(g, -p.r * 0.35, -p.r * 0.35, p.r * 0.2, 'rgba(255,255,255,.8)');
        g.restore();
        text(g, 'YAŞ', p.x, p.y + 2, { size: 12, color: '#235a35', shadow: false });
        return;
      }
      const k = s.hp / s.max;
      g.fillStyle = 'rgba(70,25,8,.55)'; g.beginPath();
      for (let a = 0; a < 6.3; a += 0.4) { const rr2 = p.r * (1.25 + 0.2 * Math.sin(a * 5 + s.seed)); g.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
      g.closePath(); g.fill();
      const gr = g.createRadialGradient(-p.r * 0.35, -p.r * 0.4, 2, 0, 0, p.r);
      gr.addColorStop(0, '#e08a4c'); gr.addColorStop(0.6, C.rust); gr.addColorStop(1, C.rustD);
      g.fillStyle = gr; g.beginPath();
      for (let a = 0; a < 6.3; a += 0.45) { const rr2 = p.r * (0.95 + 0.12 * Math.sin(a * 4 + s.seed * 2)); g.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
      g.closePath(); g.fill();
      if (k < 1) { g.strokeStyle = 'rgba(30,10,0,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-p.r * 0.6, -p.r * 0.2); g.lineTo(0, 0); g.lineTo(p.r * 0.5, -p.r * 0.5); g.moveTo(0, 0); g.lineTo(p.r * 0.2, p.r * 0.6); g.stroke(); }
      circle(g, -p.r * 0.3, -p.r * 0.35, p.r * 0.18, 'rgba(255,210,160,.45)');
      g.restore();
      if (s.max > 1) for (let i = 0; i < s.max; i++) circle(g, p.x - (s.max - 1) * 6 + i * 12, p.y + p.r + 10, 3.5, i < s.hp ? C.brass2 : 'rgba(0,0,0,.4)');
    }

    function drawHammer(g) {
      const x = hx < 0 ? W - 60 : hx, y = hy < 0 ? H - 50 : hy;
      const ang = -0.9 + swing * 0.9 - (hx < 0 ? 0 : 0.2) * (1 - swing);
      g.save(); g.translate(x + 26, y + 22); g.rotate(ang);
      shadowEllipse(g, 10, 14, 30, 8, 0.25);
      const hg = g.createLinearGradient(0, -4, 0, 4); hg.addColorStop(0, C.wood2); hg.addColorStop(1, C.wood);
      g.fillStyle = hg; rr(g, -4, -4, 70, 9, 4); g.fill();
      g.fillStyle = '#2a2a2a'; rr(g, 46, -5, 22, 11, 3); g.fill();
      const mg = g.createLinearGradient(-18, -14, -18, 14); mg.addColorStop(0, '#b9c4cf'); mg.addColorStop(1, '#4f5b67');
      g.fillStyle = mg; g.beginPath(); g.moveTo(-24, -16); g.lineTo(6, -12); g.lineTo(6, 12); g.lineTo(-24, 16); g.lineTo(-32, 0); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1; g.stroke();
      g.restore();
    }

    function draw(g, w, h) {
      W = w; H = h;
      steelBg(g, W, H, { colors: ['#2f4560', '#22344b', '#141f30'] });
      const p = plate();
      panel(g, p.x, p.y, p.w, p.h, { r: 10, top: '#56708d', bot: '#3a4f68', stroke: 'rgba(0,0,0,.4)' });
      g.save(); rr(g, p.x, p.y, p.w, p.h, 10); g.clip();
      g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1;
      for (let i = 0; i < 40; i++) { const y = p.y + ((i * 37) % p.h); g.beginPath(); g.moveTo(p.x, y); g.lineTo(p.x + p.w, y + 6); g.stroke(); }
      g.fillStyle = 'rgba(120,50,20,.18)';
      for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(p.x + ((i * 97) % p.w), p.y + p.h - 4, 8, 30 + (i % 3) * 14, 0, 0, 7); g.fill(); }
      g.restore();
      for (const s of spots) drawSpot(g, s);
      F.draw(g);
      drawHammer(g);
      pill(g, 12, 8, `Pas ${broken}/${need}`);
      if (mistakes) pill(g, W - 12, 8, `Hata ${mistakes}`, { align: 'right', color: '#ffb3a8' });
      if (t < 2.5) text(g, 'Dokun → vur!', W / 2, H - 22, { size: 18, color: C.brass2 });
      vignette(g, W, H, 0.4);
      flash(g, W, H, flCol, fl * 0.35);
    }

    function onPointer(type, x, y) { if (type === 'down') hit(x, y); else if (type === 'move') { hx = x; hy = y; } }
    function onKey(code, down) {
      if (!down || code !== 'Space' || !spots.length) return;
      const s = spots.find((q) => !q.paint); if (s) { const p = pos(s); hit(p.x, p.y); }
    }
    return game;
  },
};
