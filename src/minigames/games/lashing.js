// lashing — Biscay storm: tighten the loose deck-cargo lashings (hold on a turnbuckle to ratchet it tight).
// Green seas sweep the deck: be holding a lashing when the wave hits or you get washed back.
// Loose lashings let the cargo work; if the shift meter fills, the stack shifts (fail).
// params: { lashings?: n (default 6..8), waves?: seconds between seas }
import { C, clamp, TAU, hit, rr, vgrad, backdrop, panel, text, fx, weather, seaBand, finish, banner, hint } from './_evkit.js';

export default {
  id: 'lashing',
  title: 'Bağlama sık',
  help: 'Gevşek gergiye basılı tut, sık. DALGA gelince bir gergiye tutun!',
  duration: 36,
  cat: 'storm',
  create(ctx) {
    const p = ctx.params || {}, d = ctx.diff || 0;
    let W = ctx.W || 360, H = ctx.H || 520;
    const storm = ctx.weather === 'storm' || ctx.weather === 'rain';
    const N = clamp(p.lashings || 6 + Math.round(d * 2), 4, 10);
    const fxs = fx(), wx = weather(ctx);
    const L = [];
    for (let i = 0; i < N; i++) L.push({ ten: i % 2 === 0 || Math.random() < 0.5 ? ctx.rand(0, 0.35) : 1, shake: 0 });
    if (L.every((l) => l.ten >= 1)) L[0].ten = 0.1;
    const gap = p.waves || (6.5 - d * 2 - (storm ? 1 : 0));
    let t = 0, roll = 0, holdId = null, holdIdx = -1, waveT = gap * 0.7, wave = -1, washed = 0, stun = 0;
    let shift = 0, washes = 0, endT = -1, won = false, lostT = -1, slackT = 4;
    const rate = 1 / (1.3 + d * 0.7);

    function layout() {
      const deckY = H * (W > H * 1.3 ? 0.8 : 0.74);
      const m = 18, sp = (W - m * 2) / N;
      const r = clamp(sp * 0.42, 22, 30);
      const tb = L.map((_, i) => ({ cx: m + sp * (i + 0.5), cy: deckY - r - 4, r }));
      const stackTop = deckY - Math.min(H * 0.48, (W > H * 1.3 ? H * 0.55 : H * 0.42));
      return { deckY, tb, stackTop, m };
    }
    const loose = () => L.filter((l) => l.ten < 1).length;

    const game = {
      progress: 0, done: false, result: null,
      update(dt) {
        t += dt; fxs.update(dt); wx.update(dt);
        roll = Math.sin(t * (storm ? 1.3 : 1.0)) * (0.035 + d * 0.03) + shift * 0.05;
        stun = Math.max(0, stun - dt);
        for (const l of L) l.shake = Math.max(0, l.shake - dt * 3);
        if (game.done) return;
        if (endT > 0) {
          endT -= dt;
          if (endT <= 0) {
            if (won) finish(game, ctx, true, clamp(1 - washes * 0.12 - shift * 0.4 - Math.max(0, t - 20) / 80, 0.3, 1), washes ? washes + ' kez ıslandın' : 'kuru kaldın');
            else finish(game, ctx, false, clamp(L.filter((l) => l.ten >= 1).length / N * 0.5, 0, 0.5), 'yük kaydı');
          }
          return;
        }
        // tightening
        if (holdIdx >= 0 && stun <= 0) {
          const l = L[holdIdx];
          if (l.ten < 1) {
            const before = Math.floor(l.ten * 6);
            l.ten = Math.min(1, l.ten + dt * rate);
            if (Math.floor(l.ten * 6) > before) { ctx.sfx('ratchet'); ctx.haptic(10); }
            if (l.ten >= 1) {
              const P = layout().tb[holdIdx];
              ctx.sfx('ok'); fxs.burst(P.cx, P.cy, 16, C.brassL, 110, 0.6, 150, 3); fxs.pop(P.cx, P.cy - 40, 'SIKI!', C.green, 18);
            }
          }
        }
        // storm works lashings loose again
        slackT -= dt;
        if (slackT <= 0) {
          slackT = ctx.rand(8, 12) - d * 2;
          const tight = L.filter((l) => l.ten >= 1);
          if (tight.length > 1 && d > 0.4) { const l = ctx.pick(tight); l.ten = 0.55; l.shake = 1; ctx.sfx('metal'); }
        }
        // waves
        waveT -= dt;
        if (waveT <= 0 && wave < 0) { wave = 0; ctx.sfx('whoosh'); }
        if (wave >= 0) {
          const prev = wave; wave += dt / 1.6;
          if (prev < 0.5 && wave >= 0.5) {
            ctx.sfx('splash'); ctx.shake(7);
            const Lo = layout();
            fxs.burst(W * 0.5, Lo.deckY - 30, 50, '#dff2ff', 260, 1.1, 300, 4);
            if (holdIdx < 0) {
              washes++; stun = 1.4; washed = 1; ctx.haptic(180);
              ctx.say(ctx.pick(['Ulan Biskay, ulan!', 'Islandım lan, iliğime kadar!', 'Bu deniz beni öldürecek!']));
              // the sea knocks a lashing slack
              const tight = L.filter((l) => l.ten >= 1);
              if (tight.length) { const l = ctx.pick(tight); l.ten = 0.6; l.shake = 1; }
            } else { ctx.haptic(40); fxs.pop(W / 2, Lo.deckY - 120, 'TUTUNDUN', C.cyan, 18); }
          }
          if (wave >= 1) { wave = -1; waveT = gap + ctx.rand(-1, 1.5); }
        }
        washed = Math.max(0, washed - dt);
        // cargo working on loose lashings
        const lo = loose();
        shift = clamp(shift + (lo > N * 0.34 ? (lo / N) * dt * (0.02 + d * 0.035) : -dt * 0.02), 0, 1);
        if (shift >= 1) { endT = 1.2; ctx.shake(14); ctx.sfx('metal'); ctx.say('Yük kaydı! Bittik!'); return; }
        game.progress = clamp((N - lo) / N, 0, 1);
        if (lo === 0) { won = true; endT = 1; ctx.say('Hepsi sıkı. Şimdi içeri, kuru bir çorap…'); }
      },
      draw(g, w, h) {
        W = w; H = h;
        const Lo = layout();
        backdrop(g, W, H, ctx, ctx.night ? '#050a12' : '#2a3542', ctx.night ? '#0a121c' : '#121a24');
        g.save();
        g.translate(W / 2, Lo.deckY); g.rotate(roll); g.translate(-W / 2, -Lo.deckY);
        seaBand(g, W, H, Lo.deckY - H * 0.55 - Math.sin(t * 0.8) * 20, t * 1.5, ctx.night, 14, ctx.night ? '#0e2438' : '#2c5674');
        // deck
        g.fillStyle = vgrad(g, 0, Lo.deckY, W, H - Lo.deckY, '#5b4f45', '#2a221d');
        g.fillRect(-40, Lo.deckY, W + 80, H);
        g.fillStyle = 'rgba(181,83,42,0.4)'; g.fillRect(-40, Lo.deckY, W + 80, 5);
        // container stack
        const st = Lo.stackTop, rows = 2, rh = (Lo.deckY - Lo.tb[0].r * 2 - 14 - st) / rows;
        const cols = ['#b5532a', '#2c6a8f', '#3c7a4a', '#a8862e', '#7a3242'];
        const sx = Lo.m, sw = W - Lo.m * 2, cw = sw / Math.ceil(N / 2);
        for (let r = 0; r < rows; r++) for (let c = 0; c < Math.ceil(N / 2); c++) {
          const off = shift * (r + 1) * 6 * Math.sin(t * 3 + c);
          const x = sx + c * cw + 2 + off, y = st + r * rh + 2;
          g.fillStyle = vgrad(g, x, y, cw, rh, cols[(r * 3 + c) % cols.length], '#1a1410');
          rr(g, x, y, cw - 4, rh - 4, 3); g.fill();
          g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1;
          for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(x + (cw - 4) * k / 6, y + 3); g.lineTo(x + (cw - 4) * k / 6, y + rh - 7); g.stroke(); }
        }
        // lashing rods + turnbuckles
        Lo.tb.forEach((b, i) => {
          const l = L[i], tight = l.ten >= 1;
          const topX = b.cx + (i % 2 ? -1 : 1) * cw * 0.35, topY = st + rh * (1 + (i % 2)) - 6;
          const sag = (1 - l.ten) * 22 + Math.sin(t * 7 + i) * (1 - l.ten) * 4;
          g.strokeStyle = tight ? '#c9ced6' : '#8a8f96'; g.lineWidth = 3.5;
          g.beginPath(); g.moveTo(topX, topY); g.quadraticCurveTo((topX + b.cx) / 2 + sag, (topY + b.cy) / 2 + sag, b.cx, b.cy - b.r * 0.6); g.stroke();
          const jx = l.shake * Math.sin(t * 60) * 3;
          g.save(); g.translate(b.cx + jx, b.cy);
          if (i === holdIdx) { g.shadowColor = C.cyan; g.shadowBlur = 18; }
          rr(g, -b.r * 0.45, -b.r * 0.9, b.r * 0.9, b.r * 1.8, b.r * 0.4);
          g.fillStyle = vgrad(g, 0, -b.r, 1, b.r * 2, tight ? '#e8e3d0' : '#e0874a', tight ? '#8f8a78' : '#8a3a18'); g.fill();
          g.restore();
          // tension ring
          g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 5;
          g.beginPath(); g.arc(b.cx, b.cy, b.r + 4, 0, TAU); g.stroke();
          g.strokeStyle = tight ? C.green : l.ten > 0.6 ? C.amber : C.red; g.lineWidth = 4;
          g.beginPath(); g.arc(b.cx, b.cy, b.r + 4, -Math.PI / 2, -Math.PI / 2 + TAU * l.ten); g.stroke();
          if (!tight) text(g, '!', b.cx, b.cy - b.r - 18 - Math.abs(Math.sin(t * 5)) * 4, 18, C.red, 'center', 900);
        });
        g.restore();
        // wave wall
        if (wave >= 0) {
          const x = -W * 0.4 + wave * W * 1.8, wh = H * 0.45;
          const gr = g.createLinearGradient(x - W * 0.4, 0, x, 0);
          gr.addColorStop(0, 'rgba(220,240,255,0)'); gr.addColorStop(0.8, 'rgba(200,230,250,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0.85)');
          g.fillStyle = gr; g.beginPath(); g.moveTo(x - W * 0.4, Lo.deckY + 20);
          g.quadraticCurveTo(x - W * 0.1, Lo.deckY - wh, x, Lo.deckY - wh * 0.6); g.lineTo(x + 10, Lo.deckY + 20); g.closePath(); g.fill();
        }
        if (waveT < 1.3 && wave < 0) { g.save(); g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 18); hint(g, W, '⚠ DALGA GELİYOR — TUTUN!', 50, '#ff7a5a'); g.restore(); }
        fxs.draw(g);
        wx.draw(g, W, H);
        if (washed > 0) { g.fillStyle = `rgba(180,220,255,${washed * 0.5})`; g.fillRect(0, 0, W, H); }
        // shift meter
        const mw = Math.min(200, W * 0.45);
        panel(g, W - mw - 10, H - 34, mw, 24, 12, 'rgba(5,13,25,0.8)', null);
        rr(g, W - mw - 4, H - 28, (mw - 12) * shift, 12, 6); g.fillStyle = shift > 0.6 ? C.red : C.amber; g.fill();
        text(g, 'YÜK KAYMA', W - mw - 16, H - 22, 12, C.dim, 'right', 700);
        hint(g, W, `Gevşek: ${loose()} / ${N}`, 20);
        if (endT > 0) banner(g, W, H, won ? 'HEPSİ SIKI!' : 'YÜK KAYDI!', won ? C.green : C.red);
      },
      onPointer(type, x, y, id) {
        if (game.done) return;
        const Lo = layout();
        if (type === 'down') {
          Lo.tb.forEach((b, i) => { if (holdIdx < 0 && hit({ x: b.cx - b.r, y: b.cy - b.r, w: b.r * 2, h: b.r * 2 }, x, y, 10)) { holdIdx = i; holdId = id; ctx.sfx('metal'); ctx.haptic(15); } });
        } else if (type === 'up' && id === holdId) { holdIdx = -1; holdId = null; }
        else if (type === 'move' && id === holdId && holdIdx >= 0) {
          const b = Lo.tb[holdIdx];
          if (Math.hypot(x - b.cx, y - b.cy) > b.r * 2.4) { holdIdx = -1; holdId = null; }
        }
      },
      timeout() { finish(game, ctx, false, clamp((N - loose()) / N * 0.7, 0, 0.7), 'bağlamalar bitmedi'); },
    };
    return game;
  },
};
