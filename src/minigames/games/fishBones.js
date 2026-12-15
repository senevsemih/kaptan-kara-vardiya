// Kılçık ayıkla: grab each pin bone with the tweezers and pull it out along its direction.
import { C, clamp, lerp, rr, panel, text, circle, steelBg, vignette, fx, flash, finish, wrapCtx, pill, shadowEllipse, easeOut } from './_kit.js';

const DUR = 25;

export default {
  id: 'fishBones',
  title: 'Kılçık ayıkla',
  help: 'Kılçığı tut, çıktığı yöne doğru çekip kopar.',
  duration: DUR,
  cat: 'fish',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const need = clamp(P.count || Math.round(7 + D * 5), 3, 14);
    const pullNeed = lerp(36, 54, D);
    let W = ctx.W, H = ctx.H, t = 0;
    const F = fx();
    let pulled = 0, grab = null, tx = -1, ty = -1, fl = 0, bowlBump = 0, hint = 0;
    const flying = [];
    const bones = Array.from({ length: need }, (_, i) => ({
      u: lerp(0.14, 0.86, (i + 0.5) / need) + ctx.rand(-0.02, 0.02), v: ctx.rand(-0.3, 0.15),
      a: -Math.PI / 2 + ctx.rand(-0.6, 0.6), len: ctx.rand(lerp(16, 9, D), lerp(24, 16, D)), out: 0, wob: 0, gone: false, curve: ctx.rand(-0.3, 0.3),
    }));
    const game = { progress: 0, done: false, result: null, update, draw, onPointer };

    function lay() {
      const bw = Math.min(W * 0.92, (H - 60) * 1.5), bh = Math.min(bw * 0.62, H - 70);
      const bx = (W - bw) / 2, by = 40 + (H - 40 - bh) / 2 - (H > W ? H * 0.06 : 0);
      const fw = bw * 0.82, fh = Math.min(fw * 0.3, bh * 0.55);
      const bowl = H > W ? { x: W * 0.25, y: H - 48, r: 38 } : { x: W - 54, y: H - 50, r: 40 };
      return { bx, by, bw, bh, fx: bx + bw / 2, fy: by + bh / 2, fw, fh, bowl };
    }
    function root(b, L) { return [L.fx - L.fw / 2 + b.u * L.fw, L.fy + b.v * L.fh / 2]; }
    function tip(b, L) { const r = root(b, L), l = b.len + b.out; return [r[0] + Math.cos(b.a) * l, r[1] + Math.sin(b.a) * l]; }

    function update(dt) {
      t += dt; fl = Math.max(0, fl - dt * 2); bowlBump = Math.max(0, bowlBump - dt * 3); hint += dt;
      for (const b of bones) { if (b !== grab?.b) { b.out = lerp(b.out, 0, Math.min(1, dt * 14)); } b.wob = Math.max(0, b.wob - dt * 3); }
      for (let i = flying.length - 1; i >= 0; i--) {
        const f = flying[i]; f.t += dt * 1.8;
        if (f.t >= 1) { flying.splice(i, 1); bowlBump = 1; ctx.sfx('click'); }
      }
      F.update(dt);
    }

    function pop(b) {
      const L = lay(), r = root(b, L), tp = tip(b, L);
      b.gone = true; grab = null; pulled++;
      flying.push({ x: tp[0], y: tp[1], a: b.a, len: b.len + 14, t: 0, spin: ctx.rand(4, 9) });
      ctx.sfx('ok'); ctx.haptic(25); ctx.shake(2);
      F.burst(r[0], r[1], 10, { cols: ['#f6c6a8', '#ffe2cf', 'rgba(255,255,255,.8)'], speed: 160, r: 2.5, g: 400 });
      F.ring(r[0], r[1], '#fff', 12);
      F.pop(tp[0], tp[1] - 18, pulled === need ? 'TEMİZ!' : '+1', C.brass2, 20);
      game.progress = pulled / need;
      if (pulled >= need) finish(game, ctx, true, clamp(0.6 + 0.4 * (1 - t / DUR), 0.3, 1), 'Fileto kılçıksız');
    }

    function onPointer(type, x, y, id) {
      tx = x; ty = y;
      if (game.done) return;
      const L = lay();
      if (type === 'down') {
        let best = null, bd = 1e9;
        for (const b of bones) {
          if (b.gone) continue;
          const r = root(b, L), tp = tip(b, L);
          const d = Math.min(Math.hypot(tp[0] - x, tp[1] - y), Math.hypot((r[0] + tp[0]) / 2 - x, (r[1] + tp[1]) / 2 - y));
          if (d < 34 && d < bd) { bd = d; best = b; }
        }
        if (best) { grab = { b: best, x0: x, y0: y, id: id ?? 0, step: 0 }; ctx.sfx('tap'); ctx.haptic(8); }
        else { hint = 0; ctx.sfx('tap'); }
      } else if (type === 'move' && grab && (id ?? 0) === grab.id) {
        const b = grab.b;
        const proj = (x - grab.x0) * Math.cos(b.a) + (y - grab.y0) * Math.sin(b.a);
        b.out = clamp(proj * 0.55, 0, pullNeed);
        const st = Math.floor(proj / 14);
        if (st > grab.step) { grab.step = st; ctx.sfx('tick'); ctx.haptic(5); b.wob = 0.4; }
        if (proj >= pullNeed) pop(b);
      } else if (type === 'up' && grab && (id ?? 0) === grab.id) {
        if (grab.b.out > 4) { grab.b.wob = 1; ctx.sfx('rope'); }
        grab = null;
      }
    }

    function drawBone(g, x, y, a, len, curve, alpha = 1) {
      g.save(); g.globalAlpha = alpha; g.lineCap = 'round';
      const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len, mx = (x + ex) / 2 + Math.cos(a + Math.PI / 2) * len * curve * 0.3, my = (y + ey) / 2 + Math.sin(a + Math.PI / 2) * len * curve * 0.3;
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 2, y + 2); g.quadraticCurveTo(mx + 2, my + 2, ex + 2, ey + 2); g.stroke();
      g.strokeStyle = '#fbf8ef'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
      circle(g, ex, ey, 2, '#fff');
      g.restore();
    }

    function draw(g, w, h) {
      W = w; H = h;
      steelBg(g, W, H, { colors: ['#58616b', '#3c444d', '#272d34'], plate: 90 });
      const L = lay();
      // board
      g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
      const bg = g.createLinearGradient(L.bx, L.by, L.bx, L.by + L.bh); bg.addColorStop(0, '#c99a62'); bg.addColorStop(1, '#94683a');
      g.fillStyle = bg; rr(g, L.bx, L.by, L.bw, L.bh, 18); g.fill(); g.restore();
      g.strokeStyle = 'rgba(90,55,25,.25)'; g.lineWidth = 1;
      for (let i = 1; i < 12; i++) { const y = L.by + i * L.bh / 12; g.beginPath(); g.moveTo(L.bx + 10, y); g.bezierCurveTo(L.bx + L.bw * 0.3, y + 4, L.bx + L.bw * 0.7, y - 4, L.bx + L.bw - 10, y); g.stroke(); }
      circle(g, L.bx + L.bw - 22, L.by + 22, 8, '#6d4a28', 'rgba(0,0,0,.3)', 2);
      // knife + lemon
      g.save(); g.translate(L.bx + L.bw * 0.18, L.by + L.bh * 0.9); g.rotate(-0.12);
      const kg = g.createLinearGradient(0, -8, 0, 8); kg.addColorStop(0, '#eef2f5'); kg.addColorStop(1, '#8b97a3');
      g.fillStyle = kg; g.beginPath(); g.moveTo(0, -7); g.lineTo(L.bw * 0.28, -2); g.lineTo(L.bw * 0.28, 4); g.lineTo(0, 6); g.fill();
      g.fillStyle = '#2b1d12'; rr(g, -L.bw * 0.12, -6, L.bw * 0.12, 12, 4); g.fill(); g.restore();
      const lx = L.bx + L.bw * 0.88, ly = L.by + L.bh * 0.82;
      circle(g, lx, ly, 18, '#f3d23a', '#c9a516', 3); circle(g, lx, ly, 13, '#fbf0a0');
      for (let i = 0; i < 8; i++) { g.strokeStyle = 'rgba(220,190,40,.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + Math.cos(i * 0.785) * 12, ly + Math.sin(i * 0.785) * 12); g.stroke(); }
      // fillet
      shadowEllipse(g, L.fx + 4, L.fy + 8, L.fw * 0.5, L.fh * 0.55, 0.3);
      const fg = g.createLinearGradient(0, L.fy - L.fh / 2, 0, L.fy + L.fh / 2);
      fg.addColorStop(0, '#ffb89a'); fg.addColorStop(0.5, '#f7a07e'); fg.addColorStop(1, '#e98a68');
      g.fillStyle = fg; g.beginPath();
      g.moveTo(L.fx - L.fw / 2, L.fy);
      g.bezierCurveTo(L.fx - L.fw * 0.4, L.fy - L.fh * 0.6, L.fx + L.fw * 0.3, L.fy - L.fh * 0.6, L.fx + L.fw * 0.42, L.fy - L.fh * 0.1);
      g.lineTo(L.fx + L.fw / 2, L.fy - L.fh * 0.35); g.lineTo(L.fx + L.fw / 2, L.fy + L.fh * 0.35); g.lineTo(L.fx + L.fw * 0.42, L.fy + L.fh * 0.1);
      g.bezierCurveTo(L.fx + L.fw * 0.3, L.fy + L.fh * 0.6, L.fx - L.fw * 0.4, L.fy + L.fh * 0.6, L.fx - L.fw / 2, L.fy);
      g.fill();
      g.strokeStyle = 'rgba(255,240,225,.7)'; g.lineWidth = 2;
      for (let i = 0; i < 9; i++) { const x = L.fx - L.fw * 0.38 + i * L.fw * 0.09; g.beginPath(); g.moveTo(x, L.fy - L.fh * 0.4); g.quadraticCurveTo(x + L.fw * 0.04, L.fy, x, L.fy + L.fh * 0.4); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(L.fx - L.fw * 0.1, L.fy - L.fh * 0.25, L.fw * 0.3, L.fh * 0.08, 0, 0, 7); g.fill();
      // bones
      for (const b of bones) {
        if (b.gone) continue;
        const r = root(b, L), wob = Math.sin(t * 40) * b.wob * 0.15;
        circle(g, r[0], r[1], 3 + b.out * 0.06, 'rgba(160,60,40,.5)');
        drawBone(g, r[0], r[1], b.a + wob, b.len + b.out, b.curve);
        if (!grab && hint < 1.2 && b === bones.find((q) => !q.gone)) { const tp = tip(b, L); circle(g, tp[0], tp[1], 14 + Math.sin(t * 6) * 3, null, 'rgba(240,211,138,.8)', 2); }
      }
      // bowl
      const bw = L.bowl, bb = 1 + Math.sin(bowlBump * 9) * 0.08 * bowlBump;
      g.save(); g.translate(bw.x, bw.y); g.scale(bb, 2 - bb);
      shadowEllipse(g, 3, 10, bw.r, bw.r * 0.35, 0.4);
      const og = g.createLinearGradient(0, -bw.r * 0.3, 0, bw.r * 0.6); og.addColorStop(0, '#e9eef2'); og.addColorStop(1, '#8592a0');
      g.fillStyle = og; g.beginPath(); g.ellipse(0, 0, bw.r, bw.r * 0.32, 0, 0, Math.PI); g.lineTo(-bw.r * 0.6, bw.r * 0.55); g.lineTo(bw.r * 0.6, bw.r * 0.55); g.closePath(); g.fill();
      g.fillStyle = '#3f4a56'; g.beginPath(); g.ellipse(0, 0, bw.r, bw.r * 0.32, 0, 0, 7); g.fill();
      for (let i = 0; i < Math.min(pulled, 14); i++) drawBone(g, -bw.r * 0.6 + (i * 13) % (bw.r * 1.1), -4 + (i % 3) * 3, -0.3 + (i % 4) * 0.4, 14, 0.2);
      g.restore();
      text(g, `${pulled}/${need}`, bw.x, bw.y + bw.r * 0.75, { size: 14, color: C.cream });
      for (const f of flying) {
        const k = easeOut(f.t), x = lerp(f.x, bw.x, k), y = lerp(f.y, bw.y, k) - Math.sin(k * Math.PI) * 80;
        drawBone(g, x, y, f.a + f.t * f.spin, f.len, 0.2);
      }
      F.draw(g);
      // tweezers
      if (tx >= 0) {
        const closed = !!grab, gx = closed ? tip(grab.b, L)[0] : tx, gy = closed ? tip(grab.b, L)[1] : ty;
        g.save(); g.translate(gx, gy); g.rotate(0.7);
        g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 5; g.beginPath(); g.moveTo(6, 8); g.lineTo(10, 70); g.stroke();
        const sp = closed ? 1 : 7;
        g.strokeStyle = '#d5dde4'; g.lineWidth = 4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(-sp, 0); g.lineTo(-4, 64); g.moveTo(sp, 0); g.lineTo(4, 64); g.stroke();
        g.strokeStyle = '#7f8b97'; g.lineWidth = 6; g.beginPath(); g.moveTo(-4, 64); g.lineTo(4, 64); g.stroke();
        g.restore();
      }
      pill(g, 10, 6, `Kılçık ${pulled}/${need}`);
      if (t < 2.5) text(g, 'Tut ve dışarı çek', W / 2, 52, { size: 17, color: C.brass2 });
      vignette(g, W, H, 0.4);
      flash(g, W, H, C.red, fl * 0.3);
    }

    return game;
  },
};
