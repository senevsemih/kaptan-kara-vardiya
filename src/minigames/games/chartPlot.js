// Harita noktaları: tap the waypoints of the passage plan in order on a paper chart.
import { C, clamp, lerp, rr, panel, text, circle, vignette, fx, flash, finish, wrapCtx, pill, easeOut } from './_kit.js';

const DUR = 28;

export default {
  id: 'chartPlot',
  title: 'Rota çiz',
  help: 'Rota noktalarına 1’den başlayarak sırayla dokun.',
  duration: DUR,
  cat: 'helm',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const N = clamp(P.count || Math.round(5 + D * 3), 3, 10);
    const hideNums = P.hide ?? D > 0.5;
    const hintNext = D < 0.8;
    let W = ctx.W, H = ctx.H, t = 0;
    const F = fx();
    let next = 0, mistakes = 0, fl = 0, blink = 0, legT = 1;
    const game = { progress: 0, done: false, result: null, update, draw, onPointer };

    const area = () => { const m = Math.min(W, H) * 0.05; return { x: m, y: m + 30, w: W - m * 2, h: H - m * 2 - 30 }; };
    // waypoints (normalized), min spacing checked against both orientations
    const pts = [];
    for (let k = 0; pts.length < N && k < 4000; k++) {
      const nx = ctx.rand(0.1, 0.9), ny = ctx.rand(0.12, 0.88);
      const okSp = pts.every((p) => Math.hypot((p.nx - nx) * 330, (p.ny - ny) * 450) > 70 && Math.hypot((p.nx - nx) * 770, (p.ny - ny) * 300) > 70);
      if (okSp || k > 3500) pts.push({ nx, ny, hit: 0 });
    }
    // decorative coast, rocks, soundings
    const coast = Array.from({ length: 3 }, (_, i) => ({ nx: [0, 1, 0.5][i], ny: [0, 1, 1.05][i], r: ctx.rand(0.18, 0.28), seed: Math.random() * 9 }));
    const rocks = Array.from({ length: 5 }, () => ({ nx: ctx.rand(0.05, 0.95), ny: ctx.rand(0.05, 0.95) }))
      .filter((r) => pts.every((p) => Math.hypot(p.nx - r.nx, p.ny - r.ny) > 0.08));
    const depths = Array.from({ length: 22 }, () => ({ nx: Math.random(), ny: Math.random(), v: String(Math.round(ctx.rand(8, 90))) }));

    const pxy = (p) => { const a = area(); return { x: a.x + p.nx * a.w, y: a.y + p.ny * a.h }; };

    function tap(x, y) {
      if (game.done) return;
      let best = -1, bd = 1e9;
      pts.forEach((p, i) => { const q = pxy(p); const d = Math.hypot(q.x - x, q.y - y); if (d < 36 && d < bd) { bd = d; best = i; } });
      if (best < 0) { ctx.sfx('tap'); return; }
      if (best < next) return;
      const q = pxy(pts[best]);
      if (best === next) {
        pts[best].hit = 1; next++; legT = 0;
        ctx.sfx(next === 1 ? 'click' : 'paper'); ctx.haptic(12);
        F.ring(q.x, q.y, C.navy3, 22);
        F.burst(q.x, q.y, 6, { cols: ['#3a3a3a', '#6b6255'], speed: 70, r: 1.6, g: 0 });
        F.pop(q.x, q.y - 26, `${next}`, C.navy2, 20);
        game.progress = next / N;
        if (next >= N) finish(game, ctx, true, clamp(0.6 + 0.4 * (1 - t / DUR) - mistakes * 0.1, 0.3, 1), 'Rota hazır');
      } else {
        mistakes++; fl = 0.5; blink = 0.9;
        ctx.sfx('bad'); ctx.haptic(70); ctx.shake(5);
        F.pop(q.x, q.y - 24, 'YANLIŞ!', C.red, 18);
        if (mistakes === 2) ctx.say('Kaptan görse "efendi kaptan rotayı Hollanda’ya çizmiş" der...');
      }
    }

    function update(dt) {
      t += dt; fl = Math.max(0, fl - dt * 2); blink = Math.max(0, blink - dt); legT = Math.min(1, legT + dt * 3);
      F.update(dt);
    }

    function drawDividers(g, a, b, k) {
      const x2 = lerp(a.x, b.x, k), y2 = lerp(a.y, b.y, k);
      const mx = (a.x + x2) / 2, my = (a.y + y2) / 2, len = Math.hypot(x2 - a.x, y2 - a.y);
      const nx = -(y2 - a.y) / (len || 1), ny = (x2 - a.x) / (len || 1);
      const hx = mx + nx * Math.max(30, len * 0.45), hy = my + ny * Math.max(30, len * 0.45);
      g.save(); g.lineCap = 'round'; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 6; g.shadowOffsetY = 3;
      g.strokeStyle = '#8d97a3'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(hx, hy); g.lineTo(x2, y2); g.stroke();
      g.restore();
      circle(g, hx, hy, 7, C.brass, C.brassD, 2);
    }

    function draw(g, w, h) {
      W = w; H = h;
      g.fillStyle = C.navy1; g.fillRect(0, 0, W, H);
      const a = area();
      panel(g, a.x, a.y, a.w, a.h, { r: 6, top: '#f1e8cf', bot: '#e0d2ae', stroke: 'rgba(90,70,40,.5)' });
      g.save(); rr(g, a.x, a.y, a.w, a.h, 6); g.clip();
      // shallow water tint and coast
      for (const c of coast) {
        const cx = a.x + c.nx * a.w, cy = a.y + c.ny * a.h, R = c.r * Math.min(a.w, a.h) * 1.4;
        g.fillStyle = 'rgba(120,170,200,.35)'; g.beginPath(); g.arc(cx, cy, R * 1.35, 0, 7); g.fill();
        g.fillStyle = '#d9c48f'; g.strokeStyle = '#7c6a43'; g.lineWidth = 1.5; g.beginPath();
        for (let i = 0; i <= 24; i++) { const an = i / 24 * Math.PI * 2; const rad = R * (0.85 + 0.15 * Math.sin(an * 5 + c.seed)); g.lineTo(cx + Math.cos(an) * rad, cy + Math.sin(an) * rad); }
        g.closePath(); g.fill(); g.stroke();
      }
      g.strokeStyle = 'rgba(60,90,120,.18)'; g.lineWidth = 1;
      for (let x = a.x; x < a.x + a.w; x += 40) { g.beginPath(); g.moveTo(x, a.y); g.lineTo(x, a.y + a.h); g.stroke(); }
      for (let y = a.y; y < a.y + a.h; y += 40) { g.beginPath(); g.moveTo(a.x, y); g.lineTo(a.x + a.w, y); g.stroke(); }
      for (const d of depths) text(g, d.v, a.x + d.nx * a.w, a.y + d.ny * a.h, { size: 9, weight: 500, color: 'rgba(40,60,90,.45)', shadow: false });
      for (const r of rocks) { const x = a.x + r.nx * a.w, y = a.y + r.ny * a.h; text(g, '✛', x, y, { size: 14, color: 'rgba(60,40,20,.7)', shadow: false }); circle(g, x, y, 11, null, 'rgba(160,40,40,.35)', 1); }
      // compass rose
      const cr = Math.min(a.w, a.h) * 0.13, cx = a.x + a.w - cr - 10, cy = a.y + cr + 10;
      circle(g, cx, cy, cr, 'rgba(255,255,255,.25)', 'rgba(120,40,40,.6)', 1.5);
      circle(g, cx, cy, cr * 0.75, null, 'rgba(120,40,40,.4)', 1);
      g.fillStyle = 'rgba(150,40,40,.7)';
      for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2 - Math.PI / 2; g.beginPath(); g.moveTo(cx + Math.cos(an) * cr, cy + Math.sin(an) * cr); g.lineTo(cx + Math.cos(an + 0.4) * cr * 0.2, cy + Math.sin(an + 0.4) * cr * 0.2); g.lineTo(cx + Math.cos(an - 0.4) * cr * 0.2, cy + Math.sin(an - 0.4) * cr * 0.2); g.fill(); }
      text(g, 'N', cx, cy - cr - 8, { size: 11, color: '#7a2a2a', shadow: false });
      g.restore();
      // route legs
      g.save(); g.strokeStyle = '#2b2b2f'; g.lineWidth = 2.5; g.lineCap = 'round'; g.setLineDash([]);
      for (let i = 1; i < next; i++) {
        const p0 = pxy(pts[i - 1]), p1 = pxy(pts[i]); const k = i === next - 1 ? easeOut(legT) : 1;
        g.beginPath(); g.moveTo(p0.x, p0.y); g.lineTo(lerp(p0.x, p1.x, k), lerp(p0.y, p1.y, k)); g.stroke();
      }
      g.restore();
      if (next > 1 && legT < 1) drawDividers(g, pxy(pts[next - 2]), pxy(pts[next - 1]), easeOut(legT));
      // waypoints
      const hidden = hideNums && t > 2.5;
      pts.forEach((p, i) => {
        const q = pxy(p); const isNext = i === next;
        const pulse = isNext && (blink > 0 || !hidden) ? 1 + Math.sin(t * 8) * 0.08 : 1;
        if (p.hit) {
          circle(g, q.x, q.y, 13, 'rgba(30,58,99,.9)', C.brass2, 2);
          text(g, String(i + 1), q.x, q.y + 1, { size: 13, color: C.white, shadow: false });
          return;
        }
        circle(g, q.x, q.y, 20 * pulse, 'rgba(255,255,255,.55)', 'rgba(120,30,30,.8)', 2);
        circle(g, q.x, q.y, 3, '#7a1f1f');
        const show = !hidden || (isNext && (hintNext || blink > 0));
        if (show) {
          g.save(); if (hidden) g.globalAlpha = blink > 0 ? 1 : 0.4;
          text(g, String(i + 1), q.x, q.y - 1, { size: 18, color: '#7a1f1f', shadow: false });
          g.restore();
        } else text(g, '?', q.x, q.y - 1, { size: 15, color: 'rgba(120,30,30,.5)', shadow: false });
      });
      F.draw(g);
      pill(g, 12, 6, `Nokta ${next}/${N}`);
      if (mistakes) pill(g, W - 12, 6, `Hata ${mistakes}`, { align: 'right', color: '#ffb3a8' });
      if (hideNums && t < 2.5) text(g, `Ezberle! ${Math.ceil(2.5 - t)}`, W / 2, H - 20, { size: 20, color: C.amber, stroke: 'rgba(0,0,0,.5)' });
      vignette(g, W, H, 0.35);
      flash(g, W, H, C.red, fl * 0.3);
    }

    function onPointer(type, x, y) { if (type === 'down') tap(x, y); }
    return game;
  },
};
