// Blackout restart (Akdeniz): dark engine room, flashlight cone follows your finger.
// Real recovery order: 1 emergency generator → 2 main switchboard breakers open/reset → 3 aux diesel
// start (hold to crank) → 4 close generator ACB when the frequency needle is in the green →
// 5 preferential trip reset. Wrong order = sparks + alarm + time. The ship is drifting meanwhile.
// params: card (show the order card, default true when diff < 0.7)
import { C, clamp, TAU, rr, vgrad, panel, text, gauge, fx, finish, banner, hint, hit } from './_evkit.js';

const STEPS = [
  { k: 'emg', label: 'ACİL JEN.', card: 'Acil jeneratör' },
  { k: 'msb', label: 'ANA PANO', card: 'Ana pano şalterleri' },
  { k: 'dg', label: 'D/G START', card: 'Yardımcı makine (bas, tut)' },
  { k: 'acb', label: 'ACB KAPAT', card: 'Jeneratör ACB (yeşilde)' },
  { k: 'pref', label: 'TERCİHLİ RESET', card: 'Tercihli trip reset' },
];

export default {
  id: 'blackoutRestart',
  title: 'Karartma: makineyi kaldır',
  help: 'Parmağınla feneri gezdir. Sırayla: acil jeneratör, pano, D/G (basılı tut), ACB, reset.',
  duration: 40,
  cat: 'engine',
  create(ctx) {
    const P = ctx.params || {};
    const d = ctx.diff || 0;
    const showCard = P.card != null ? P.card : d < 0.7;
    let W = ctx.W || 360, H = ctx.H || 520;
    let t = 0, step = 0, errs = 0, lx = W / 2, ly = H / 2, crank = 0, cranking = false, freq = 0, drift = 0, endT = 0;
    let flash = 0, alarm = 0, ended = false, lastHz = 0;
    const F = fx();
    // shuffled positions so the layout is not always the same
    const slots = [[0.18, 0.3], [0.5, 0.26], [0.82, 0.34], [0.26, 0.7], [0.74, 0.72]].sort(() => Math.random() - 0.5);
    const dust = []; for (let i = 0; i < 30; i++) dust.push({ x: Math.random(), y: Math.random(), s: Math.random() });

    function box(i) {
      const land = W > H * 1.3;
      const bw = land ? 120 : Math.min(108, W * 0.3), bh = land ? 78 : 86;
      const [sx, sy] = slots[i];
      const top = 60, bot = H - (showCard && !land ? 70 : 14);
      const uw = land && showCard ? W - 216 : W;
      return { x: sx * uw - bw / 2, y: top + sy * (bot - top) - bh / 2, w: bw, h: bh };
    }
    const lit = () => step >= 1 ? (step >= 4 ? 0.35 : 0.72) : 0.94;   // darkness level

    const game = {
      progress: 0, done: false, result: null,
      update(dt) {
        t += dt; F.update(dt); flash = Math.max(0, flash - dt * 3); alarm = Math.max(0, alarm - dt);
        drift += dt; for (const p of dust) { p.y -= dt * 0.02 * (0.5 + p.s); if (p.y < 0) p.y = 1; }
        if (step === 2 && cranking) {
          crank += dt / (1.1 + d * 0.5);
          if (Math.random() < dt * 10) { const b = box(2); F.burst(b.x + b.w / 2, b.y, 2, '#888', 40, 0.8, -30, 4); }
          if (crank >= 1) { step = 3; cranking = false; ctx.sfx('ok'); ctx.shake(3); F.pop(W / 2, H * 0.45, 'D/G ÇALIŞTI!', C.green, 20); freq = 0; }
        }
        if (step === 3) {
          // generator runs up; governor hunts around 60 Hz
          freq = Math.min(1, freq + dt * 0.35);
          const hz = 60 * freq + Math.sin(t * (2.2 + d * 2)) * (4 + d * 4) * freq;
          lastHz = hz;
        }
        game.progress = clamp(step / STEPS.length, 0, 1);
        if (ended) { endT += dt; if (endT > 1) finish(game, ctx, true, clamp(1 - errs * 0.1 - Math.max(0, drift - 22) * 0.02, 0.25, 1), 'Işıklar geri geldi'); }
      },
      draw(g, w, h) {
        W = w; H = h;
        g.fillStyle = vgrad(g, 0, 0, W, H, '#2a3440', '#11171e'); g.fillRect(0, 0, W, H);
        // pipes and gratings
        g.strokeStyle = '#5a4a32'; g.lineWidth = 10;
        g.beginPath(); g.moveTo(0, H * 0.14); g.lineTo(W, H * 0.14); g.moveTo(W * 0.08, 0); g.lineTo(W * 0.08, H); g.stroke();
        g.strokeStyle = '#3b5068'; g.lineWidth = 7;
        g.beginPath(); g.moveTo(0, H * 0.52); g.lineTo(W, H * 0.5); g.moveTo(W * 0.93, 0); g.lineTo(W * 0.93, H); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 1;
        for (let x = 0; x < W; x += 10) { g.beginPath(); g.moveTo(x, H * 0.9); g.lineTo(x + 6, H); g.stroke(); }
        // control boxes
        for (let i = 0; i < STEPS.length; i++) {
          const b = box(i), s = STEPS[i], doneS = i < step;
          g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 10;
          rr(g, b.x, b.y, b.w, b.h, 8); g.fillStyle = vgrad(g, b.x, b.y, 1, b.h, '#8d9aa6', '#4d5763'); g.fill(); g.restore();
          rr(g, b.x + 5, b.y + 5, b.w - 10, 20, 4); g.fillStyle = '#e8e0c8'; g.fill();
          g.font = `800 ${b.w < 110 ? 11 : 12}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#222';
          g.fillText(s.label, b.x + b.w / 2, b.y + 15);
          const cx = b.x + b.w / 2, cy = b.y + b.h * 0.64;
          if (s.k === 'acb' && step === 3) {
            gauge(g, cx - b.w * 0.22, cy, Math.min(20, b.h * 0.26), clamp(lastHz / 80, 0, 1), 'Hz', [[0.7, 0.8, C.green]]);
          }
          const r = Math.min(16, b.h * 0.2), bx = s.k === 'acb' && step === 3 ? cx + b.w * 0.22 : cx;
          g.beginPath(); g.arc(bx, cy, r + 3, 0, TAU); g.fillStyle = '#222'; g.fill();
          g.beginPath(); g.arc(bx, cy, r, 0, TAU);
          g.fillStyle = doneS ? C.green : s.k === 'emg' || s.k === 'pref' ? C.red : C.amber; g.fill();
          if (s.k === 'dg' && step === 2 && crank > 0) { g.strokeStyle = C.brassL; g.lineWidth = 4; g.beginPath(); g.arc(bx, cy, r + 7, -Math.PI / 2, -Math.PI / 2 + TAU * crank); g.stroke(); }
          // pilot lamp
          g.beginPath(); g.arc(b.x + b.w - 12, b.y + b.h - 12, 4, 0, TAU);
          g.fillStyle = doneS ? '#7dff9d' : '#332'; g.fill();
          if (doneS) { g.fillStyle = 'rgba(125,255,157,0.25)'; g.beginPath(); g.arc(b.x + b.w - 12, b.y + b.h - 12, 10, 0, TAU); g.fill(); }
        }
        // darkness with flashlight cone
        const dk = lit();
        const R = Math.min(W, H) * (0.24 - d * 0.04);
        const rg = g.createRadialGradient(lx, ly, R * 0.25, lx, ly, R);
        rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, `rgba(0,0,0,${dk})`);
        g.fillStyle = rg; g.fillRect(0, 0, W, H);
        const wg = g.createRadialGradient(lx, ly, 0, lx, ly, R * 0.6);
        wg.addColorStop(0, 'rgba(255,240,190,0.16)'); wg.addColorStop(1, 'rgba(255,240,190,0)');
        g.fillStyle = wg; g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(255,240,200,0.5)';
        for (const p of dust) { const x = p.x * W, y = p.y * H; if (Math.hypot(x - lx, y - ly) < R * 0.8) g.fillRect(x, y, 1.5, 1.5); }
        // emergency lighting tint after step 1 / alarm flash
        if (step >= 1 && step < 4) { g.fillStyle = `rgba(255,60,40,${0.05 + Math.sin(t * 3) * 0.03})`; g.fillRect(0, 0, W, H); }
        if (flash > 0) { g.fillStyle = `rgba(255,80,40,${flash * 0.3})`; g.fillRect(0, 0, W, H); }
        F.draw(g);
        // HUD: drift + order card
        const land = W > H * 1.3;
        panel(g, 8, 8, Math.min(W - 16, 230), 34, 10, 'rgba(5,13,25,0.85)', C.red);
        text(g, `⚠ Gemi sürükleniyor ${Math.floor(drift)} sn`, 20, 25, 14, alarm > 0 ? C.red : C.amber, 'left');
        if (showCard && !ended) {
          const cw = land ? 200 : W - 16, ch = land ? 120 : 54;
          const cx = land ? W - cw - 8 : 8, cy = land ? H - ch - 8 : H - ch - 8;
          panel(g, cx, cy, cw, ch, 8, 'rgba(232,224,200,0.92)', C.brassD);
          for (let i = 0; i < STEPS.length; i++) {
            const col = i < step ? '#2a7a40' : i === step ? '#b22' : '#555';
            const lbl = `${i + 1}. ${STEPS[i].card}`;
            if (land) text(g, lbl, cx + 10, cy + 14 + i * 22, 12, col, 'left', i === step ? 800 : 600);
            else if (i === step) text(g, `Sıradaki → ${lbl}`, cx + cw / 2, cy + ch / 2, 14, col, 'center', 800);
          }
        } else if (!ended) hint(g, W, `Adım ${step + 1}/${STEPS.length}`, 58);
        if (ended) banner(g, W, H, 'IŞIKLAR GELDİ!', C.green);
      },
      onPointer(type, x, y) {
        if (type === 'down' || type === 'move') { lx = x; ly = y; }
        if (game.done || ended) return;
        if (type === 'up') { if (cranking) { cranking = false; if (crank < 1) { ctx.sfx('bad'); F.pop(W / 2, H * 0.45, 'Bırakma! Tut', C.amber, 16); crank = Math.max(0, crank - 0.3); } } return; }
        if (type !== 'down') return;
        for (let i = 0; i < STEPS.length; i++) {
          const b = box(i);
          if (!hit(b, x, y, 4)) continue;
          if (i !== step) return wrong(b, i < step ? 'zaten açık' : 'SIRA YANLIŞ!');
          const s = STEPS[i];
          if (s.k === 'dg') { cranking = true; ctx.sfx('ratchet'); ctx.haptic(30); return; }
          if (s.k === 'acb') {
            if (Math.abs(lastHz - 60) > 3.5 + (1 - d) * 2) { wrong(b, Math.round(lastHz) + ' Hz — TRIP!'); return; }
          }
          step++; ctx.sfx(s.k === 'emg' ? 'alarm' : 'click'); ctx.haptic(40); ctx.shake(2);
          F.burst(b.x + b.w / 2, b.y + b.h / 2, 18, C.green, 140, 0.6, 100, 3);
          F.pop(b.x + b.w / 2, b.y - 8, '✓', C.green, 24);
          if (s.k === 'emg') ctx.say('Acil ışıklar yandı. Şimdi sıra bende, hadi bakalım.');
          if (step >= STEPS.length) { ended = true; ctx.sfx('horn'); }
          return;
        }
      },
      timeout() { finish(game, ctx, false, step / STEPS.length * 0.6, 'Gemi karanlıkta kaldı'); },
    };
    function wrong(b, msg) {
      errs++; flash = 1; alarm = 1; ctx.sfx('spark'); ctx.shake(6); ctx.haptic(140);
      F.burst(b.x + b.w / 2, b.y + b.h / 2, 24, '#ffd27a', 220, 0.5, 300, 2);
      F.pop(b.x + b.w / 2, b.y - 10, msg, C.red, 15);
      if (errs === 2) ctx.say('Sırayla be! Sırayla! Kitapta yazıyor!');
    }
    return game;
  },
};
