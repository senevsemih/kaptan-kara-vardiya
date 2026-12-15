// Paspas: drag the mop over deck stains until the deck shines; gulls drop fresh ones.
import { C, clamp, lerp, rr, text, circle, vgrad, vignette, fx, flash, finish, wrapCtx, pill, shadowEllipse } from './_kit.js';

const DUR = 25;

export default {
  id: 'mop',
  title: 'Paspas',
  help: 'Paspası lekelerin üstünde sürükle, güverteyi parlat. (klavye: oklar)',
  duration: DUR,
  cat: 'clean',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const n = P.stains || Math.round(7 + D * 6);
    const tough = 1 + D * 0.8;
    let W = ctx.W, H = ctx.H, t = 0, fl = 0;
    const F = fx();
    const stains = [];
    let total = 0;
    let mx = W * 0.5, my = H * 0.6, tx = mx, ty = my, vx = 0, vy = 0, ang = 0, wob = 0;
    const keys = { L: 0, R: 0, U: 0, Dn: 0 };
    let gull = null, gullT = ctx.rand(4, 7), scrubT = 0;
    const game = { progress: 0, done: false, result: null, update, draw, onPointer, onKey };

    const sc = () => clamp(Math.min(W, H) / 400, 0.75, 1.4);
    function addStain(nx, ny, r) {
      const s = { nx, ny, r: r || ctx.rand(26, 44), a: 1, seed: Math.random() * 10, kind: Math.random() < 0.3 ? 'oil' : 'mud', pop: 0 };
      stains.push(s); total += 1; return s;
    }
    for (let i = 0; i < n; i++) addStain(ctx.rand(0.1, 0.9), ctx.rand(0.18, 0.88));

    const dirt = () => stains.reduce((a, s) => a + s.a, 0);
    const cleaned = () => 1 - dirt() / Math.max(1, total);

    function update(dt) {
      t += dt; fl = Math.max(0, fl - dt * 2);
      F.update(dt);
      if (game.done) return;
      const kx = keys.R - keys.L, ky = keys.Dn - keys.U;
      if (kx || ky) { tx = clamp(tx + kx * 420 * dt, 20, W - 20); ty = clamp(ty + ky * 420 * dt, 40, H - 20); }
      const px = mx, py = my;
      mx += (tx - mx) * Math.min(1, dt * 11); my += (ty - my) * Math.min(1, dt * 11);
      vx = (mx - px) / dt; vy = (my - py) / dt;
      const sp = Math.hypot(vx, vy);
      ang += (clamp(vx * 0.0015, -0.5, 0.5) - ang) * Math.min(1, dt * 8);
      wob = Math.sin(t * 25) * Math.min(1, sp / 600) * 0.12;
      const moved = sp * dt, k = sc(), hw = 58 * k;
      let scrubbing = false;
      for (const s of stains) {
        if (s.a <= 0) continue;
        const sx = s.nx * W, sy = s.ny * H;
        if (Math.abs(sx - mx) < hw + s.r * k * 0.7 && Math.abs(sy - my) < 22 * k + s.r * k * 0.7) {
          const before = s.a;
          s.a = Math.max(0, s.a - moved * 0.0032 / tough);
          if (before > 0 && moved > 1) scrubbing = true;
          if (before > 0 && s.a <= 0) {
            F.ring(sx, sy, '#cfefff', s.r * k); F.pop(sx, sy - 20, 'PIRIL!', C.foam, 18); ctx.sfx('ok'); ctx.haptic(15);
            for (let i = 0; i < 6; i++) F.add({ x: sx + ctx.rand(-20, 20), y: sy + ctx.rand(-10, 10), vy: -30, g: -20, life: 1, kind: 'bubble', col: 'rgba(255,255,255,.8)', r: ctx.rand(3, 7) });
          }
        }
      }
      if (scrubbing && Math.random() < dt * 30) F.add({ x: mx + ctx.rand(-hw, hw), y: my + ctx.rand(-6, 14), vx: ctx.rand(-30, 30), vy: ctx.rand(-50, -10), g: -10, life: 0.9, kind: 'bubble', col: 'rgba(230,248,255,.85)', r: ctx.rand(2, 6) });
      scrubT -= dt; if (scrubbing && scrubT <= 0) { ctx.sfx('splash'); scrubT = 0.45; }

      if (D > 0.4) {
        gullT -= dt;
        if (!gull && gullT <= 0) {
          const dir = Math.random() < 0.5 ? 1 : -1;
          gull = { x: dir > 0 ? -0.1 : 1.1, dir, drop: ctx.rand(0.25, 0.75), dy: ctx.rand(0.25, 0.8), warn: 0, dropped: false };
          gullT = lerp(8, 4.5, D);
        }
        if (gull) {
          gull.x += gull.dir * dt * 0.22;
          if (!gull.dropped && Math.abs(gull.x - gull.drop) < 0.2) gull.warn = Math.min(1, gull.warn + dt * 1.2);
          if (!gull.dropped && (gull.dir > 0 ? gull.x >= gull.drop : gull.x <= gull.drop)) {
            gull.dropped = true; const s = addStain(gull.drop, gull.dy, ctx.rand(22, 30)); s.kind = 'gull'; s.pop = 1;
            ctx.sfx('splash'); ctx.shake(3); F.burst(gull.drop * W, gull.dy * H, 10, { cols: ['#f4f1e6', '#d8d4c2'], speed: 140, r: 3 });
            if (Math.random() < 0.5) ctx.say('Martı da bana mı sıçıyor ya!');
          }
          if (gull.x < -0.2 || gull.x > 1.2) gull = null;
        }
      }
      for (const s of stains) s.pop = Math.max(0, s.pop - dt * 3);
      const c = cleaned();
      game.progress = clamp(c / 0.9, 0, 1);
      if (c >= 0.9) finish(game, ctx, true, clamp(0.6 + 0.4 * (1 - t / DUR), 0.4, 1), 'Güverte pırıl pırıl');
    }

    function drawStain(g, s) {
      if (s.a <= 0.01) return;
      const k = sc(), x = s.nx * W, y = s.ny * H, r = s.r * k * (1 + s.pop * 0.4);
      g.save(); g.globalAlpha = clamp(s.a, 0, 1) * 0.9; g.translate(x, y);
      const col = s.kind === 'oil' ? ['#1a1714', '#3a3128'] : s.kind === 'gull' ? ['#f0ede0', '#bdb9a6'] : ['#4a3420', '#6b4e30'];
      const gr = g.createRadialGradient(-r * 0.2, -r * 0.2, 2, 0, 0, r * 1.2);
      gr.addColorStop(0, col[1]); gr.addColorStop(1, col[0]);
      g.fillStyle = gr; g.beginPath();
      for (let a = 0; a < 6.3; a += 0.35) { const q = r * (1 + 0.22 * Math.sin(a * 3 + s.seed) + 0.1 * Math.sin(a * 7 + s.seed * 2)); g.lineTo(Math.cos(a) * q * 1.4, Math.sin(a) * q * 0.75); }
      g.closePath(); g.fill();
      for (let i = 0; i < 3; i++) circle(g, Math.cos(s.seed + i * 2) * r * 1.7, Math.sin(s.seed + i * 2) * r * 0.9, r * 0.14, col[0]);
      if (s.kind === 'oil') { g.globalAlpha *= 0.5; g.strokeStyle = 'rgba(120,90,200,.6)'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, r * 0.7, r * 0.3, 0.2, 0, 6.3); g.stroke(); }
      g.restore();
    }

    function drawMop(g) {
      const k = sc();
      g.save(); g.translate(mx, my); g.rotate(ang + wob);
      shadowEllipse(g, 6, 18 * k, 62 * k, 12 * k, 0.3);
      // handle
      g.save(); g.rotate(-0.35); const hg = g.createLinearGradient(-5, 0, 5, 0); hg.addColorStop(0, C.wood2); hg.addColorStop(1, C.wood);
      g.fillStyle = hg; rr(g, -5 * k, -170 * k, 10 * k, 170 * k, 4); g.fill(); g.restore();
      // head block
      const bg = g.createLinearGradient(0, -12 * k, 0, 4 * k); bg.addColorStop(0, '#d14b33'); bg.addColorStop(1, '#7d2216');
      g.fillStyle = bg; rr(g, -58 * k, -12 * k, 116 * k, 14 * k, 4); g.fill();
      // strings
      for (let i = -54; i <= 54; i += 6) {
        const sw = Math.sin(t * 18 + i) * Math.min(6, Math.abs(vx) / 80);
        g.strokeStyle = i % 12 ? '#e8e2cc' : '#c9c1a4'; g.lineWidth = 4 * k; g.lineCap = 'round';
        g.beginPath(); g.moveTo(i * k, 0); g.quadraticCurveTo(i * k + sw, 12 * k, i * k + sw * 1.5 - vx * 0.01, 22 * k); g.stroke();
      }
      g.restore();
    }

    function draw(g, w, h) {
      W = w; H = h;
      vgrad(g, 0, 0, W, H, ['#5b6b62', '#46564e', '#323f39']);
      g.save(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2;
      const pl = 64 * sc();
      for (let y = 0; y < H; y += pl * 0.5) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.05)';
      for (let y = 0; y < H; y += pl * 0.5) for (let x = ((y / pl) % 1 ? 0 : 30); x < W; x += 60) g.fillRect(x, y + 4, 26, 3);
      g.restore();
      const c = cleaned();
      g.save(); g.globalAlpha = c * 0.25; vgrad(g, 0, 0, W, H, ['rgba(220,240,255,.5)', 'rgba(220,240,255,0)']); g.restore();
      for (const s of stains) drawStain(g, s);
      if (gull && !gull.dropped) {
        const sx = gull.drop * W, sy = gull.dy * H;
        g.save(); g.globalAlpha = gull.warn * (0.5 + 0.3 * Math.sin(t * 20));
        g.strokeStyle = C.amber; g.lineWidth = 3; g.setLineDash([6, 6]); g.beginPath(); g.ellipse(sx, sy, 30, 14, 0, 0, 6.3); g.stroke(); g.restore();
      }
      F.draw(g);
      drawMop(g);
      if (gull) {
        const gx = gull.x * W, gy = H * 0.12 + Math.sin(t * 3) * 6, f = Math.sin(t * 14) * 0.6;
        g.save(); g.translate(gx, gy); g.scale(gull.dir, 1);
        g.strokeStyle = '#f4f2ea'; g.lineWidth = 4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(-22, -10 * f); g.quadraticCurveTo(-10, -6, 0, 0); g.quadraticCurveTo(10, -6, 22, -10 * f); g.stroke();
        circle(g, 3, 1, 5, '#fff'); g.fillStyle = C.amber; g.fillRect(7, 0, 6, 2);
        g.restore();
      }
      pill(g, 12, 8, `Temiz %${Math.round(c * 100)}`);
      if (t < 2.5) text(g, 'Sürükle → sil!', W / 2, H - 22, { size: 18, color: C.brass2 });
      vignette(g, W, H, 0.45);
      flash(g, W, H, '#fff', fl * 0.3);
    }

    function onPointer(type, x, y) { if (type === 'down' || type === 'move') { tx = x; ty = y; } }
    function onKey(code, down) {
      const v = down ? 1 : 0;
      if (code === 'ArrowLeft' || code === 'KeyA') keys.L = v;
      else if (code === 'ArrowRight' || code === 'KeyD') keys.R = v;
      else if (code === 'ArrowUp' || code === 'KeyW') keys.U = v;
      else if (code === 'ArrowDown' || code === 'KeyS') keys.Dn = v;
    }
    return game;
  },
};
