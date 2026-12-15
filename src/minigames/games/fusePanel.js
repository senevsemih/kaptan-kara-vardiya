// Fuse panel (Akdeniz karartma, part 2): after the blackout some circuits stay dead.
// Each fuse holder has a neon indicator: dark = blown. Tap a blown fuse to pull it, then pick the
// spare with the SAME rating from the tray. Too high = fire risk, too low = blows again.
// params: blown (count, default 3..6 by diff)
import { C, clamp, TAU, rr, vgrad, panel, text, button, fx, vignette, finish, banner, hint, hit } from './_evkit.js';

const CIRCUITS = [
  ['SEYİR FENERİ', 6], ['GYRO', 10], ['RADAR 1', 16], ['VHF', 6], ['ECDIS', 10], ['DÜMEN POMPASI', 25],
  ['YANGIN ALARMI', 6], ['AIS', 6], ['RADAR 2', 16], ['GMDSS', 10], ['KÖPRÜÜSTÜ IŞIK', 16], ['YAĞLAMA POMPASI', 25],
];
const RATINGS = [6, 10, 16, 25];

export default {
  id: 'fusePanel',
  title: 'Sigorta panosu',
  help: 'Işığı sönük sigortaya dokun, çek. Sonra aynı amperli yedeği seç.',
  duration: 34,
  cat: 'engine',
  create(ctx) {
    const P = ctx.params || {};
    const d = ctx.diff || 0;
    const nBlown = clamp(P.blown || Math.round(3 + d * 3), 1, CIRCUITS.length);
    let W = ctx.W || 360, H = ctx.H || 520;
    let t = 0, sel = -1, fixed = 0, errs = 0, wasted = 0, endT = 0, ended = false, flash = 0;
    const F = fx();
    const fuses = CIRCUITS.map(([name, amp]) => ({ name, amp, state: 'ok', wob: 0, glow: 0 }));
    const idx = fuses.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, nBlown);
    for (const i of idx) fuses[i].state = 'blown';

    function L() {
      const land = W > H * 1.3;
      const cols = land ? 6 : 3, rows = Math.ceil(fuses.length / cols);
      const trayH = land ? 0 : 76, trayW = land ? 110 : 0;
      const top = 52, left = 12, aw = W - 24 - trayW, ah = H - top - 12 - trayH;
      const cw = aw / cols, ch = ah / rows;
      const cell = (i) => ({ x: left + (i % cols) * cw + 4, y: top + Math.floor(i / cols) * ch + 4, w: cw - 8, h: ch - 8 });
      const tray = (k) => land
        ? { x: W - trayW - 2, y: top + k * ((H - top - 12) / 4) + 3, w: trayW - 10, h: (H - top - 12) / 4 - 6 }
        : { x: 12 + k * ((W - 24) / 4) + 3, y: H - trayH + 6, w: (W - 24) / 4 - 6, h: trayH - 16 };
      return { land, cell, tray };
    }

    const game = {
      progress: 0, done: false, result: null,
      update(dt) {
        t += dt; F.update(dt); flash = Math.max(0, flash - dt * 3);
        for (const f of fuses) { f.wob = Math.max(0, f.wob - dt); f.glow = Math.max(0, f.glow - dt); }
        game.progress = clamp(fixed / nBlown, 0, 1);
        if (ended) { endT += dt; if (endT > 0.9) finish(game, ctx, true, clamp(1 - errs * 0.12 - wasted * 0.04, 0.3, 1), 'Bütün devreler canlı'); }
      },
      draw(g, w, h) {
        W = w; H = h; const l = L();
        g.fillStyle = vgrad(g, 0, 0, W, H, '#3b4652', '#1a2129'); g.fillRect(0, 0, W, H);
        // cabinet frame
        rr(g, 6, 44, W - 12, H - 50, 10); g.strokeStyle = '#6d7b88'; g.lineWidth = 3; g.stroke();
        for (let i = 0; i < fuses.length; i++) {
          const f = fuses[i], b = l.cell(i);
          const cx = b.x + b.w / 2;
          g.save();
          if (f.wob > 0) { g.translate(cx, b.y + b.h / 2); g.rotate(Math.sin(f.wob * 50) * 0.04); g.translate(-cx, -b.y - b.h / 2); }
          rr(g, b.x, b.y, b.w, b.h, 6); g.fillStyle = sel === i ? '#2f3d4b' : '#252d36'; g.fill();
          g.strokeStyle = sel === i ? C.brassL : 'rgba(255,255,255,0.1)'; g.lineWidth = sel === i ? 3 : 1; g.stroke();
          // label plate
          rr(g, b.x + 4, b.y + 4, b.w - 8, 16, 3); g.fillStyle = '#e8e0c8'; g.fill();
          g.font = `800 ${b.w < 90 ? 9 : 10}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#222';
          g.fillText(f.name, cx, b.y + 12);
          // holder body
          const hy = b.y + 26, hh = Math.max(20, b.h - 48), hw = Math.min(34, b.w * 0.4);
          rr(g, cx - hw / 2, hy, hw, hh, 5); g.fillStyle = vgrad(g, cx - hw / 2, hy, 1, hh, '#1b1b1b', '#3a3a3a'); g.fill();
          if (f.state !== 'pulled') {
            rr(g, cx - hw / 2 + 4, hy + 4, hw - 8, hh - 8, 4);
            g.fillStyle = vgrad(g, cx, hy, 1, hh, '#efe7d6', '#bdb4a2'); g.fill();
            g.fillStyle = '#333'; g.font = '800 11px system-ui'; g.fillText(f.amp + 'A', cx, hy + hh / 2);
            if (f.state === 'blown' && d < 0.4) { g.fillStyle = 'rgba(40,30,20,0.55)'; g.beginPath(); g.ellipse(cx, hy + hh / 2 + 6, hw * 0.25, 5, 0, 0, TAU); g.fill(); }
          } else {
            g.fillStyle = '#c9a256'; g.fillRect(cx - 3, hy + 3, 6, 6); g.fillRect(cx - 3, hy + hh - 9, 6, 6);
            text(g, f.amp + 'A?', cx, hy + hh / 2, 13, C.brassL, 'center', 800);
          }
          // neon indicator
          const live = f.state === 'ok' || f.state === 'fixed';
          const ly = b.y + b.h - 11;
          g.beginPath(); g.arc(cx, ly, 5, 0, TAU); g.fillStyle = live ? '#ff9d3a' : '#2a1d14'; g.fill();
          if (live) { g.fillStyle = `rgba(255,157,58,${0.25 + 0.1 * Math.sin(t * 5 + i)})`; g.beginPath(); g.arc(cx, ly, 11, 0, TAU); g.fill(); }
          if (f.glow > 0) { g.strokeStyle = `rgba(79,208,122,${f.glow})`; g.lineWidth = 4; rr(g, b.x - 2, b.y - 2, b.w + 4, b.h + 4, 8); g.stroke(); }
          g.restore();
        }
        // spare tray
        RATINGS.forEach((a, k) => {
          const b = l.tray(k);
          button(g, b, a + ' A', sel >= 0 ? 1 : -1, 18, ['#9fd0ff', '#f6e27a', '#ffb07a', '#ff8c8c'][k]);
        });
        hint(g, W, sel >= 0 ? `${fuses[sel].name}: ${fuses[sel].amp}A yedek seç` : `Sönük ışıkları bul · ${fixed}/${nBlown}`, 22, sel >= 0 ? C.brassL : C.white);
        if (flash > 0) { g.fillStyle = `rgba(255,120,40,${flash * 0.3})`; g.fillRect(0, 0, W, H); }
        F.draw(g);
        if (ctx.night || ctx.weather === 'storm') vignette(g, W, H, 0.5);
        if (ended) banner(g, W, H, 'DEVRELER CANLI!', C.green);
      },
      onPointer(type, x, y) {
        if (type !== 'down' || ended || game.done) return;
        const l = L();
        for (let k = 0; k < RATINGS.length; k++) {
          if (!hit(l.tray(k), x, y, 3)) continue;
          if (sel < 0) { ctx.sfx('click'); F.pop(x, y - 30, 'önce sigortayı çek', C.dim, 13); return; }
          const f = fuses[sel], b = l.cell(sel), a = RATINGS[k];
          if (a === f.amp) {
            f.state = 'fixed'; f.glow = 1; fixed++; sel = -1; ctx.sfx('ok'); ctx.haptic(30);
            F.burst(b.x + b.w / 2, b.y + b.h / 2, 20, '#ffb15a', 150, 0.6, 100, 3);
            F.pop(b.x + b.w / 2, b.y + 10, 'CANLI!', C.green, 16);
            if (fixed >= nBlown) { ended = true; ctx.sfx('win'); }
          } else if (a < f.amp) {
            errs++; flash = 1; ctx.sfx('spark'); ctx.shake(5); ctx.haptic(100); f.wob = 0.4;
            F.burst(b.x + b.w / 2, b.y + b.h / 2, 26, '#ffe07a', 240, 0.45, 300, 2);
            F.pop(b.x + b.w / 2, b.y + 10, 'YİNE ATTI!', C.red, 15);
          } else {
            errs++; ctx.sfx('alarm'); ctx.shake(3); f.wob = 0.4;
            F.pop(b.x + b.w / 2, b.y + 10, 'YANGIN RİSKİ!', C.red, 15);
            if (errs === 2) ctx.say('Büyük sigorta takan adam kablo yakar, bilirim ben.');
          }
          return;
        }
        for (let i = 0; i < fuses.length; i++) {
          const b = l.cell(i);
          if (!hit(b, x, y)) continue;
          const f = fuses[i];
          f.wob = 0.3;
          if (f.state === 'blown') { f.state = 'pulled'; sel = i; ctx.sfx('metal'); ctx.haptic(20); F.burst(b.x + b.w / 2, b.y + b.h / 2, 8, '#555', 60, 0.6, -20, 4); }
          else if (f.state === 'pulled') { sel = i; ctx.sfx('tap'); }
          else { wasted++; ctx.sfx('click'); F.pop(b.x + b.w / 2, b.y + 10, 'sağlam', C.dim, 13); }
          return;
        }
      },
      timeout() { finish(game, ctx, false, (fixed / nBlown) * 0.6, `${nBlown - fixed} devre ölü kaldı`); },
    };
    return game;
  },
};
