// Halat düğümü: drag the rope end along the dotted path to tie real seaman's knots.
import { C, clamp, lerp, rr, panel, text, circle, steelBg, vignette, fx, flash, finish, wrapCtx, pill, easeOutBack, shadowEllipse } from './_kit.js';

const DUR = 30;

function spline(pts, per = 18) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

const KNOTS = [
  { name: 'Volta (koçboynuzu)', prop: 'cleat', pts: spline([[0.5, 1.02], [0.46, 0.74], [0.72, 0.63], [0.9, 0.5], [0.74, 0.37], [0.5, 0.5], [0.26, 0.63], [0.1, 0.5], [0.26, 0.37], [0.5, 0.5], [0.72, 0.62], [0.88, 0.56]]) },
  { name: 'İzbarço', prop: 'line', pts: spline([[0.22, 1.0], [0.4, 0.7], [0.47, 0.52], [0.64, 0.32], [0.5, 0.13], [0.34, 0.27], [0.47, 0.47], [0.58, 0.66], [0.78, 0.94]]) },
  { name: 'Kazık bağı', prop: 'bollard', pts: (() => { const a = [[0.06, 0.92], [0.2, 0.75]]; for (let i = 0; i <= 16; i++) { const u = i / 16, th = Math.PI + u * Math.PI * 4; a.push([0.5 + 0.32 * Math.cos(th), 0.7 - 0.32 * u + 0.1 * Math.sin(th)]); } a.push([0.92, 0.3]); return spline(a, 6); })() },
];

export default {
  id: 'knots',
  title: 'Halat düğümü',
  help: 'Halatın ucunu tut, noktalı yoldan çekerek düğümü at.',
  duration: DUR,
  cat: 'lines',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const count = clamp(P.count || (D < 0.4 ? 2 : 3), 1, 3);
    const order = KNOTS.slice().sort(() => Math.random() - 0.5).slice(0, count);
    let W = ctx.W, H = ctx.H, t = 0;
    const F = fx();
    let ki = 0, hi = 0, lastCp = 0, drag = null, slips = 0, fl = 0, cinch = 0, nextT = 0, hintT = 0;
    const game = { progress: 0, done: false, result: null, update, draw, onPointer };
    const knot = () => order[Math.min(ki, order.length - 1)];
    const cpEvery = () => Math.floor(knot().pts.length / 5);

    function box() { const top = 40, s = Math.min(W * 0.86, H - top - 16); return { x: (W - s) / 2, y: top + (H - top - 16 - s) / 2, s }; }
    const toPx = (p, b) => [b.x + p[0] * b.s, b.y + p[1] * b.s];
    const tol = () => lerp(40, 24, D) * clamp(box().s / 330, 0.85, 1.3);

    function headPx() { const b = box(), pts = knot().pts, i = Math.floor(hi), f = hi - i, a = pts[i], c = pts[Math.min(pts.length - 1, i + 1)]; return toPx([lerp(a[0], c[0], f), lerp(a[1], c[1], f)], b); }

    function slip() {
      slips++; drag = null; const h = headPx(); hi = lastCp; fl = 0.4;
      ctx.sfx('rope'); ctx.haptic(60); ctx.shake(4);
      F.pop(h[0], h[1] - 20, 'KAYDI!', C.red, 20);
      if (slips === 3) ctx.say('Bu halat da benim gibi, hiçbir yere bağlanmak istemiyor.');
    }

    function move(x, y) {
      const b = box(), pts = knot().pts;
      let best = -1, bd = 1e9;
      for (let i = Math.max(0, Math.floor(hi) - 6); i < Math.min(pts.length, Math.floor(hi) + 22); i++) {
        const q = toPx(pts[i], b); const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; best = i; }
      }
      if (bd > tol()) { slip(); return; }
      // advance to the closest point ahead if the finger is nearer to it than to the current head
      const hp = headPx(); const dHead = Math.hypot(hp[0] - x, hp[1] - y);
      let ahead = -1, da = 1e9;
      for (let i = Math.floor(hi) + 1; i < Math.min(pts.length, Math.floor(hi) + 22); i++) {
        const q = toPx(pts[i], b); const d = Math.hypot(q[0] - x, q[1] - y); if (d < da) { da = d; ahead = i; }
      }
      const tq = toPx(pts[Math.min(pts.length - 1, Math.floor(hi) + 3)], b);
      const fwd = (x - hp[0]) * (tq[0] - hp[0]) + (y - hp[1]) * (tq[1] - hp[1]);
      if (ahead > best && da < tol() && (fwd > 0 || da <= dHead)) best = ahead;
      if (best > hi) {
        const step = cpEvery();
        const prevCp = Math.floor(hi / step);
        hi = best;
        if (Math.floor(hi / step) > prevCp && hi < pts.length - 1) { lastCp = Math.floor(hi / step) * step; ctx.sfx('tick'); ctx.haptic(8); const q = toPx(pts[lastCp], b); F.ring(q[0], q[1], C.brass2, 14); }
        if (hi >= pts.length - 1) complete();
      }
      game.progress = clamp((ki + hi / (pts.length - 1)) / count, 0, 1);
    }

    function complete() {
      drag = null; cinch = 1; ctx.sfx('ratchet'); ctx.sfx('ok'); ctx.haptic(40); ctx.shake(3);
      const b = box();
      F.burst(b.x + b.s / 2, b.y + b.s / 2, 26, { cols: [C.brass2, C.cream, '#fff'], speed: 260, r: 3 });
      F.pop(b.x + b.s / 2, b.y + b.s * 0.2, `${knot().name} tamam!`, C.brass2, 22);
      ki++; game.progress = ki / count;
      if (ki >= count) finish(game, ctx, true, clamp(1 - slips * 0.07 - t / DUR * 0.3, 0.3, 1), 'Düğümler sağlam');
      else nextT = 0.9;
    }

    function update(dt) {
      t += dt; fl = Math.max(0, fl - dt * 2); cinch = Math.max(0, cinch - dt * 1.4); hintT += dt;
      if (nextT > 0) { nextT -= dt; if (nextT <= 0) { hi = 0; lastCp = 0; } }
      F.update(dt);
    }

    function drawProp(g, b, kind) {
      const cx = b.x + b.s / 2, cy = b.y + b.s / 2;
      if (kind === 'cleat') {
        shadowEllipse(g, cx + 4, cy + 8, b.s * 0.42, b.s * 0.1);
        const gr = g.createLinearGradient(0, cy - 20, 0, cy + 20); gr.addColorStop(0, '#8a96a3'); gr.addColorStop(1, '#3b4652');
        g.fillStyle = gr; rr(g, b.x + b.s * 0.1, cy - b.s * 0.04, b.s * 0.8, b.s * 0.08, b.s * 0.04); g.fill();
        rr(g, cx - b.s * 0.08, cy - b.s * 0.08, b.s * 0.16, b.s * 0.16, 6); g.fill();
        circle(g, cx, cy, 4, '#20262e');
      } else if (kind === 'bollard') {
        shadowEllipse(g, cx + 6, cy + 10, b.s * 0.22, b.s * 0.22);
        const gr = g.createRadialGradient(cx - b.s * 0.07, cy - b.s * 0.07, 3, cx, cy, b.s * 0.2); gr.addColorStop(0, '#5a6573'); gr.addColorStop(1, '#1b222b');
        circle(g, cx, cy, b.s * 0.19, gr, '#0e1218', 3);
        circle(g, cx, cy, b.s * 0.14, null, 'rgba(255,255,255,.12)', 2);
        text(g, 'BABA', cx, cy, { size: 11, color: 'rgba(255,255,255,.35)', shadow: false });
      } else {
        drawRope(g, [[cx, b.y - 30], [cx, b.y + b.s * 0.45]], 10, '#c8a874', 0);
      }
    }

    function drawRope(g, pts, wdt, col, off) {
      if (pts.length < 2) return;
      const path = () => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); };
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
      g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 6; g.shadowOffsetY = 4;
      g.strokeStyle = '#3d2c17'; g.lineWidth = wdt + 4; path(); g.stroke();
      g.shadowColor = 'transparent';
      g.strokeStyle = col; g.lineWidth = wdt; path(); g.stroke();
      g.strokeStyle = 'rgba(80,55,25,.7)'; g.lineWidth = wdt * 0.35; g.setLineDash([wdt * 0.5, wdt * 0.7]); g.lineDashOffset = off; path(); g.stroke();
      g.strokeStyle = 'rgba(255,240,200,.45)'; g.lineWidth = wdt * 0.2; g.lineDashOffset = off + wdt * 0.6; path(); g.stroke();
      g.restore();
    }

    function draw(g, w, h) {
      W = w; H = h;
      steelBg(g, W, H, { colors: ['#4a3a2a', '#3a2c1f', '#24190f'], plate: 140 });
      const b = box(), k = knot();
      const sq = cinch > 0 ? 1 - Math.sin(cinch * Math.PI) * 0.08 : 1;
      panel(g, b.x - 8, b.y - 8, b.s + 16, b.s + 16, { r: 16, top: 'rgba(60,85,115,.55)', bot: 'rgba(20,35,55,.55)', stroke: 'rgba(240,211,138,.25)' });
      g.save(); g.translate(b.x + b.s / 2, b.y + b.s / 2); g.scale(sq * (cinch > 0 ? 1.04 : 1), sq); g.translate(-b.x - b.s / 2, -b.y - b.s / 2);
      drawProp(g, b, k.prop);
      const pts = k.pts.map((p) => toPx(p, b));
      const done = nextT > 0 || game.done;
      if (!done) {
        g.save(); g.setLineDash([3, 9]); g.lineCap = 'round'; g.strokeStyle = 'rgba(240,230,200,.55)'; g.lineWidth = 4;
        g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.restore();
        const step = cpEvery();
        for (let i = step; i < pts.length - 1; i += step) if (i > hi) circle(g, pts[i][0], pts[i][1], 6, 'rgba(201,161,74,.5)', C.brass2, 2);
        const e = pts[pts.length - 1]; circle(g, e[0], e[1], 10 + Math.sin(t * 6) * 2, null, C.green, 3);
      }
      const upto = done ? pts : pts.slice(0, Math.floor(hi) + 1).concat([headPx()]);
      drawRope(g, [[pts[0][0], b.y + b.s + 40]].concat(upto), 11, '#d8b77d', -hi * 2);
      if (!done) {
        const hp = headPx();
        circle(g, hp[0], hp[1], 9, '#2c4c7a', '#16243a', 2);
        if (!drag) circle(g, hp[0], hp[1], 20 + Math.sin(hintT * 5) * 5, null, 'rgba(240,211,138,.8)', 2.5);
      }
      g.restore();
      F.draw(g);
      pill(g, 10, 6, `${k.name}  ${Math.min(ki + 1, count)}/${count}`);
      if (slips) pill(g, W - 10, 6, `Kaydı ${slips}`, { align: 'right', color: '#ffb3a8' });
      if (t < 3 && !drag) text(g, 'Ucu tut ve yolu izle', W / 2, H - 18, { size: 17, color: C.brass2 });
      vignette(g, W, H, 0.4);
      flash(g, W, H, C.red, fl * 0.3);
    }

    function onPointer(type, x, y, id) {
      if (game.done || nextT > 0) return;
      if (type === 'down') {
        const hp = headPx();
        if (Math.hypot(hp[0] - x, hp[1] - y) < 46) { drag = id ?? 0; ctx.sfx('tap'); ctx.haptic(10); }
        else hintT = 0;
      } else if (type === 'move' && drag !== null && (id ?? 0) === drag) move(x, y);
      else if (type === 'up' && (id ?? 0) === drag) drag = null;
    }
    return game;
  },
};
