// tempProbe — cargo heating: lower a thermometer down the hold's sounding pipes and find the hot spot.
// params: { hold?: 1..4 (label only), cols?: n, rows?: n, hot?: °C peak (default 68) }
import { C, clamp, TAU, hit, rr, vgrad, backdrop, panel, text, fx, weather, vignette, finish, banner, hint } from './_evkit.js';

export default {
  id: 'tempProbe',
  title: 'Ambar sıcaklığı',
  help: 'İskandil borularına dokun, termometreyi sarkıt; en sıcak noktayı bul.',
  duration: 32,
  cat: 'engine',
  create(ctx) {
    const p = ctx.params || {}, d = ctx.diff || 0;
    let W = ctx.W || 360, H = ctx.H || 520;
    const big = d > 0.5;
    const holdNo = p.hold || 3;
    const peak = p.hot || 68;
    const fxs = fx(), wx = weather(ctx);
    let cols = 0, rows = 0, cells = [], hotIdx = 0, hx = 0, hy = 0;
    let t = 0, probing = -1, probeT = 0, last = null, probes = 0, endT = -1, won = false, flash = 0;
    const probeTime = 0.85 + d * 0.35;
    const noise = 1.5 + d * 4;

    function build() {
      const land = W > H * 1.3;
      const c0 = p.cols || (land ? 5 : 3) + (big ? 1 : 0);
      const r0 = p.rows || (land ? 3 : 4) + (big ? 1 : 0);
      if (c0 === cols && r0 === rows && cells.length) return;
      cols = c0; rows = r0; cells = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push({ c, r, temp: null, shown: 0 });
      hotIdx = Math.floor(ctx.rand(0, cells.length - 0.001));
      // hot spot sits near (but not exactly on) the hottest pipe
      hx = cells[hotIdx].c + ctx.rand(-0.2, 0.2); hy = cells[hotIdx].r + ctx.rand(-0.2, 0.2);
    }
    function layout() {
      const top = 52, bottomH = 78;
      const area = { x: 14, y: top, w: W - 28, h: H - top - bottomH - 10 };
      const cw = area.w / cols, ch = area.h / rows;
      const rad = clamp(Math.min(cw, ch) * 0.3, 22, 34);
      return { area, cw, ch, rad, strip: { x: 10, y: H - bottomH, w: W - 20, h: bottomH - 8 } };
    }
    function cellPos(L, cell) { return { x: L.area.x + L.cw * (cell.c + 0.5), y: L.area.y + L.ch * (cell.r + 0.5) }; }
    function tempAt(cell) {
      const dd = (cell.c - hx) ** 2 + (cell.r - hy) ** 2;
      const rise = Math.min(t, 30) * 0.15; // the heating keeps creeping up
      const v = 21 + (peak - 21 + rise) * Math.exp(-dd / 2.2) + ctx.rand(-noise, noise) * (dd > 0.3 ? 1 : 0.3);
      return Math.round(v * 10) / 10;
    }
    build();
    const heatCol = (v) => {
      const k = clamp((v - 20) / (peak - 20), 0, 1);
      return `hsl(${Math.round(200 - k * 200)},80%,${50 + k * 8}%)`;
    };

    const game = {
      progress: 0, done: false, result: null,
      update(dt) {
        t += dt; flash = Math.max(0, flash - dt * 2);
        fxs.update(dt); wx.update(dt);
        for (const c of cells) if (c.temp !== null) c.shown = Math.min(1, c.shown + dt * 3);
        if (probing >= 0) {
          probeT += dt;
          if (probeT >= probeTime) {
            const cell = cells[probing];
            cell.temp = tempAt(cell); last = cell;
            const L = layout(), cp = cellPos(L, cell);
            const hot = probing === hotIdx;
            fxs.pop(cp.x, cp.y - L.rad - 10, cell.temp.toFixed(1) + '°', heatCol(cell.temp), 20);
            ctx.sfx(cell.temp > 45 ? 'alarm' : 'beep');
            if (hot) {
              won = true; endT = 1.0; flash = 1;
              fxs.burst(cp.x, cp.y, 40, '#ff7a3a', 160, 1, -60, 4);
              ctx.shake(4); ctx.haptic(80);
              ctx.say(probes <= 3 ? 'Buldum! Ambar ' + holdNo + ' kaynıyor, kıçımızın altı fırın.' : 'Sonunda be! Burası yanıyor.');
            } else if (cell.temp > 40) ctx.haptic(25);
            probing = -1;
          }
        }
        const best = cells.reduce((m, c) => (c.temp !== null && c.temp > m ? c.temp : m), 21);
        game.progress = won ? 1 : clamp((best - 21) / (peak - 21) * 0.9, 0, 0.95);
        if (endT > 0) {
          endT -= dt;
          if (endT <= 0) finish(game, ctx, true, clamp(1.08 - (probes - 1) * 0.07 - t / 120, 0.35, 1), probes + ' ölçüm');
        }
      },
      draw(g, w, h) {
        W = w; H = h; build();
        const L = layout();
        backdrop(g, W, H, ctx, ctx.night ? '#0b0f16' : '#3b4048', ctx.night ? '#05070b' : '#22262c');
        // hatch cover plating with weld seams and rust
        const a = L.area;
        g.save();
        g.fillStyle = vgrad(g, a.x, a.y, a.w, a.h, '#4d5865', '#363e48');
        rr(g, a.x - 6, a.y - 6, a.w + 12, a.h + 12, 10); g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2;
        for (let i = 1; i < 4; i++) { const x = a.x + a.w * i / 4; g.beginPath(); g.moveTo(x, a.y - 6); g.lineTo(x, a.y + a.h + 6); g.stroke(); }
        g.fillStyle = 'rgba(181,83,42,0.25)';
        for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(a.x + ((i * 97) % a.w), a.y + ((i * 61) % a.h), 6 + (i % 4) * 5, 0, TAU); g.fill(); }
        g.restore();
        // faint heat shimmer / smoke above hot spot (stronger on easy)
        const hp = { x: a.x + L.cw * (hx + 0.5), y: a.y + L.ch * (hy + 0.5) };
        const sm = (1 - d) * 0.22 + 0.04;
        for (let i = 0; i < 3; i++) {
          const yy = hp.y - ((t * 25 + i * 30) % 90);
          g.fillStyle = `rgba(200,200,200,${sm * (1 - ((t * 25 + i * 30) % 90) / 90)})`;
          g.beginPath(); g.arc(hp.x + Math.sin(t * 2 + i) * 8, yy, 10 + i * 3, 0, TAU); g.fill();
        }
        // pipes
        cells.forEach((cell, i) => {
          const cp = cellPos(L, cell), r = L.rad;
          g.save();
          if (cell.temp !== null) {
            const rg = g.createRadialGradient(cp.x, cp.y, 2, cp.x, cp.y, r * 2.1);
            rg.addColorStop(0, heatCol(cell.temp)); rg.addColorStop(1, 'rgba(0,0,0,0)');
            g.globalAlpha = 0.55 * cell.shown; g.fillStyle = rg;
            g.beginPath(); g.arc(cp.x, cp.y, r * 2.1, 0, TAU); g.fill(); g.globalAlpha = 1;
          }
          g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 8; g.shadowOffsetY = 3;
          g.beginPath(); g.arc(cp.x, cp.y, r, 0, TAU);
          g.fillStyle = vgrad(g, cp.x, cp.y - r, 1, r * 2, C.brassL, C.brassD); g.fill();
          g.restore();
          g.beginPath(); g.arc(cp.x, cp.y, r * 0.62, 0, TAU); g.fillStyle = '#1a1208'; g.fill();
          g.strokeStyle = 'rgba(255,240,200,0.5)'; g.lineWidth = 1;
          for (let k = 0; k < 6; k++) { const an = k * TAU / 6; g.beginPath(); g.moveTo(cp.x + Math.cos(an) * r * 0.66, cp.y + Math.sin(an) * r * 0.66); g.lineTo(cp.x + Math.cos(an) * r * 0.92, cp.y + Math.sin(an) * r * 0.92); g.stroke(); }
          if (cell.temp !== null) text(g, Math.round(cell.temp) + '°', cp.x, cp.y + 1, 14, heatCol(cell.temp), 'center', 800);
          if (i === probing) {
            const k = probeT / probeTime;
            g.strokeStyle = C.cyan; g.lineWidth = 3;
            g.beginPath(); g.arc(cp.x, cp.y, r + 5, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.stroke();
            // dangling thermometer cable
            g.strokeStyle = '#ddd'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cp.x, cp.y - r - 30); g.lineTo(cp.x, cp.y - r * (1 - k)); g.stroke();
          }
        });
        // bottom readout strip with thermometer
        const s = L.strip;
        panel(g, s.x, s.y, s.w, s.h, 12);
        const tx = s.x + 18, ty = s.y + 12, th = s.h - 24;
        rr(g, tx, ty, 14, th, 7); g.fillStyle = '#ddd'; g.fill();
        const lv = last ? clamp((last.temp - 15) / (peak - 10), 0, 1) : 0;
        rr(g, tx + 3, ty + th - (th - 6) * lv - 3, 8, (th - 6) * lv, 4); g.fillStyle = last ? heatCol(last.temp) : C.dim; g.fill();
        const small = W < 420;
        text(g, last ? `SON ÖLÇÜM: ${last.temp.toFixed(1)}°C` : 'Bir boruya dokun', tx + 30, s.y + s.h * 0.34, small ? 15 : 18, last ? heatCol(last.temp) : C.white, 'left', 800);
        text(g, `Ambar ${holdNo} · ölçüm ${probes} · normal ≈ 21°C`, tx + 30, s.y + s.h * 0.72, small ? 12 : 14, C.dim, 'left', 600);
        fxs.draw(g);
        wx.draw(g, W, H);
        if (ctx.night) {
          // headlamp pool following last probed pipe
          vignette(g, W, H, 0.35);
        }
        hint(g, W, `AMBAR ${holdNo}: SICAK NOKTAYI BUL`, 20, '#ffb38a');
        if (flash > 0) { g.fillStyle = `rgba(255,120,60,${flash * 0.25})`; g.fillRect(0, 0, W, H); }
        if (won && endT > 0) banner(g, W, H, 'SICAK NOKTA BULUNDU!', '#ff9d6a');
      },
      onPointer(type, x, y) {
        if (type !== 'down' || game.done || won || probing >= 0) return;
        const L = layout();
        cells.forEach((cell, i) => {
          const cp = cellPos(L, cell);
          if (probing < 0 && hit({ x: cp.x - L.rad, y: cp.y - L.rad, w: L.rad * 2, h: L.rad * 2 }, x, y, 8)) {
            probing = i; probeT = 0; probes++;
            ctx.sfx('metal'); ctx.haptic(15);
          }
        });
      },
      timeout() {
        const best = cells.reduce((m, c) => (c.temp !== null && c.temp > m ? c.temp : m), 21);
        finish(game, ctx, false, clamp((best - 21) / (peak - 21) * 0.6, 0, 0.6), 'sıcak nokta bulunamadı');
      },
    };
    return game;
  },
};
