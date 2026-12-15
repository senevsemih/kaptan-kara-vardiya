// Gangway watch (Cenova): rig the gangway (safety net, lifebuoy with line, night light), then keep the
// gangway foot on the quay as the ship rises/sinks with cargo ops while people (finally Umut with his
// enormous suitcase) walk up. Hold ▲/▼ (or drag the gangway) to tend the winch.
// params: walkers (people before Umut, default 2..3), rig (bool, default true)
import { C, clamp, TAU, rr, vgrad, backdrop, panel, text, button, fx, weather, seaBand, finish, banner, hint, hit } from './_evkit.js';

export default {
  id: 'gangway',
  title: 'Iskele nöbeti',
  help: 'Önce ağ ve can simidine dokun. Sonra ▲▼ ile iskele ayağını rıhtımda tut.',
  duration: 38,
  cat: 'lines',
  create(ctx) {
    const P = ctx.params || {};
    const d = ctx.diff || 0;
    const nWalk = (P.walkers != null ? P.walkers : 2 + Math.round(d)) + 1; // last = Umut
    let W = ctx.W || 360, H = ctx.H || 520;
    let t = 0, phase = P.rig === false ? 'watch' : 'rig', ang = 0.42, vAng = 0, drift = 0, jolt = 0, joltV = 0;
    let goodT = 0, watchT = 0, trips = 0, endT = 0, warnT = 0, nextJolt = 3, drag = null, hold = 0;
    const rig = [{ k: 'net', l: 'Emniyet ağı', on: false }, { k: 'buoy', l: 'Can simidi', on: false }];
    if (ctx.night) rig.push({ k: 'light', l: 'Projektör', on: false });
    const walkers = []; let spawned = 0, spawnT = 1.2;
    const F = fx(), WX = weather(ctx);

    function L() {
      const land = W > H * 1.3;
      const quayX = W * (land ? 0.38 : 0.34), quayY = H * (land ? 0.66 : 0.68);
      const hullX = W * (land ? 0.64 : 0.62);
      const deckY0 = H * (land ? 0.3 : 0.36);
      const deckY = deckY0 + drift + jolt;
      const len = Math.hypot(hullX - quayX + W * 0.04, quayY - deckY0) * 1.02;
      const px = hullX + 4, py = deckY + 4;
      const fx_ = px - Math.cos(ang) * len, fy = py + Math.sin(ang) * len;
      const tol = H * (0.03 - d * 0.008);
      const bw = Math.max(56, Math.min(80, W * 0.18)), bh = 52;
      const bUp = { x: W - bw - 10, y: H - bh * 2 - 18, w: bw, h: bh }, bDn = { x: W - bw - 10, y: H - bh - 10, w: bw, h: bh };
      return { land, quayX, quayY, hullX, deckY, len, px, py, fx: fx_, fy, tol, bUp, bDn };
    }
    const err = (l) => l.fy - l.quayY;                      // + = foot below quay edge (digging), - = hanging
    const good = (l) => Math.abs(err(l)) < l.tol && l.fx < l.quayX - 4;
    const rigBox = (i) => { const bw = Math.min(150, (W - 30) / rig.length); return { x: 10 + i * (bw + 6), y: H - 64, w: bw, h: 54 }; };

    const game = {
      progress: 0, done: false, result: null,
      buttons: [{ name: 'U', label: '▲ VİRA', key: 'ArrowUp' }, { name: 'D', label: '▼ LASKA', key: 'ArrowDown' }],
      update(dt) {
        t += dt; F.update(dt); WX.update(dt);
        const l = L();
        // ship moves: slow drift (cargo loading sinks her), random crane jolts, small surge
        if (phase !== 'rig') {
          drift += dt * H * (0.012 + d * 0.01) * Math.sin(t * 0.21 + 1);
          drift = clamp(drift, -H * 0.1, H * 0.1);
          nextJolt -= dt;
          if (nextJolt <= 0) { nextJolt = ctx.rand(2.2, 4.5) - d * 1.2; joltV += ctx.rand(-1, 1) * H * (0.1 + d * 0.12); ctx.sfx('metal'); }
        }
        joltV += (-jolt * 10 - joltV * 3) * dt; jolt += joltV * dt;
        if (phase === 'rig') ang = clamp(Math.asin(clamp((l.quayY - l.py) / l.len, -1, 1)) - 0.12, 0.05, 1.1);
        // winch
        if (hold) vAng = clamp(vAng - hold * dt * 1.6, -0.55, 0.55); else vAng *= Math.pow(0.02, dt);
        ang = clamp(ang + vAng * dt, 0.05, 1.1);
        if (phase === 'watch') {
          watchT += dt; const gd = good(l); if (gd) goodT += dt;
          warnT = gd ? 0 : warnT + dt;
          spawnT -= dt;
          if (spawnT <= 0 && spawned < nWalk) { walkers.push({ p: 0, umut: spawned === nWalk - 1, wob: 0, tripped: false }); spawned++; spawnT = 3.2 - d * 0.8; }
          for (const wk of walkers) {
            if (wk.p >= 1) continue;
            const onFoot = wk.p < 0.12;
            if (onFoot && !gd && Math.abs(err(l)) > l.tol * 2.2 && !wk.tripped) {
              wk.tripped = true; trips++; wk.wob = 1; ctx.sfx('bad'); ctx.shake(6); ctx.haptic(120);
              F.pop(l.fx, l.fy - 40, wk.umut ? 'UMUT TÖKEZLEDİ!' : 'TÖKEZLEDİ!', C.red, 16);
              if (wk.umut) ctx.say('Daha gemiye binmeden düşecek bu çocuk…');
            }
            const slow = gd ? 1 : 0.45;
            wk.p = Math.min(1, wk.p + dt * slow / (wk.umut ? 4.2 : 3.2));
            wk.wob = Math.max(0, wk.wob - dt * 1.5);
            if (wk.p >= 1) { ctx.sfx(wk.umut ? 'ok' : 'tap'); F.burst(l.px, l.py - 10, wk.umut ? 30 : 8, C.brassL, 140, 0.8, 160, 3); if (wk.umut) phase = 'end'; }
          }
          const doneW = walkers.filter((w) => w.p >= 1).length;
          game.progress = clamp(0.15 + 0.85 * doneW / nWalk, 0, 1);
        }
        if (phase === 'end') { endT += dt; if (endT > 1) settle(true); }
      },
      draw(g, w, h) {
        W = w; H = h; const l = L();
        backdrop(g, W, H, ctx, ctx.night ? '#050b16' : '#e9a76a', ctx.night ? '#13233a' : '#5a7a9c');
        // Genoa skyline: lanterna + hills
        g.fillStyle = ctx.night ? '#0b1626' : '#6f6a80';
        g.beginPath(); g.moveTo(0, l.quayY - 40);
        for (let x = 0; x <= W; x += 16) g.lineTo(x, l.quayY - 60 - Math.abs(Math.sin(x * 0.02)) * 40 - (x % 48 < 16 ? 14 : 0));
        g.lineTo(W, l.quayY); g.lineTo(0, l.quayY); g.fill();
        const lx = W * 0.12; g.fillStyle = ctx.night ? '#1f2e44' : '#d8d0c0'; g.fillRect(lx - 6, l.quayY - 130, 12, 90);
        g.fillStyle = ctx.night ? '#fff3b0' : '#c44'; g.fillRect(lx - 8, l.quayY - 140, 16, 12);
        if (ctx.night) { g.fillStyle = 'rgba(255,240,170,0.15)'; g.beginPath(); g.moveTo(lx, l.quayY - 134); g.lineTo(lx + 220 * Math.cos(t), l.quayY - 160); g.lineTo(lx + 220 * Math.cos(t), l.quayY - 110); g.fill(); }
        seaBand(g, W, H, l.quayY + 30, t, ctx.night, 3);
        // quay
        g.fillStyle = vgrad(g, 0, l.quayY, 1, H - l.quayY, '#9a948a', '#4d4943'); g.fillRect(0, l.quayY, l.quayX, H - l.quayY);
        g.fillStyle = '#f2c230'; g.fillRect(0, l.quayY, l.quayX, 4);
        g.fillStyle = '#2b2b2b'; rr(g, l.quayX - 40, l.quayY - 14, 18, 14, 4); g.fill();
        // tolerance band on quay edge
        g.fillStyle = good(l) ? 'rgba(79,208,122,0.35)' : 'rgba(242,177,52,0.3)';
        g.fillRect(l.quayX - 70, l.quayY - l.tol, 66, l.tol * 2);
        // hull
        g.fillStyle = vgrad(g, l.hullX, l.deckY, 1, H, '#203a5c', '#0a1424'); g.fillRect(l.hullX, l.deckY, W - l.hullX, H);
        g.fillStyle = C.rust; g.fillRect(l.hullX, l.deckY + H * 0.36, W - l.hullX, H);
        g.fillStyle = '#fff'; g.font = '800 14px system-ui'; g.textAlign = 'left'; g.fillText('M/V ÇİLE', l.hullX + 10, l.deckY + 30);
        g.fillStyle = C.white; g.fillRect(l.hullX, l.deckY - 22, W - l.hullX, 3);
        for (let x = l.hullX + 8; x < W; x += 20) g.fillRect(x, l.deckY - 22, 3, 22);
        // safety net under gangway
        if (rig[0].on) {
          g.strokeStyle = 'rgba(230,230,210,0.45)'; g.lineWidth = 1;
          for (let k = 0; k <= 10; k++) { const a = k / 10; const x = l.px + (l.fx - l.px) * a, y = l.py + (l.fy - l.py) * a; g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x + 6, y + 34); g.stroke(); }
          g.beginPath(); g.moveTo(l.px + 6, l.py + 34); g.lineTo(l.fx + 6, l.fy + 34); g.stroke();
        }
        // gangway
        g.save(); g.lineCap = 'round';
        g.strokeStyle = '#6b7d8f'; g.lineWidth = 10; g.beginPath(); g.moveTo(l.px, l.py); g.lineTo(l.fx, l.fy); g.stroke();
        g.strokeStyle = '#b8c6d2'; g.lineWidth = 2;
        for (let k = 1; k < 12; k++) { const a = k / 12; const x = l.px + (l.fx - l.px) * a, y = l.py + (l.fy - l.py) * a; g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x, y - 24); g.stroke(); }
        g.beginPath(); g.moveTo(l.px, l.py - 24); g.lineTo(l.fx, l.fy - 24); g.stroke();
        // winch wire
        g.strokeStyle = '#333'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(l.hullX + 30, l.deckY - 60); g.lineTo((l.px + l.fx) / 2, (l.py + l.fy) / 2 - 24); g.stroke();
        g.fillStyle = '#5b6f84'; g.fillRect(l.hullX + 24, l.deckY - 66, 8, 66);
        g.restore();
        g.fillStyle = good(l) ? C.green : C.red; g.beginPath(); g.arc(l.fx, l.fy, 7, 0, TAU); g.fill();
        g.shadowBlur = 0;
        if (rig[1].on) { g.lineWidth = 5; for (let k = 0; k < 8; k++) { g.strokeStyle = k % 2 ? '#fff' : '#ff6a1a'; g.beginPath(); g.arc(l.hullX + 50, l.deckY - 34, 10, k * TAU / 8, (k + 1) * TAU / 8); g.stroke(); } }
        if (rig[2] && rig[2].on) { g.fillStyle = 'rgba(255,245,180,0.14)'; g.beginPath(); g.moveTo(l.hullX + 60, l.deckY - 70); g.lineTo(l.fx - 40, l.quayY + 10); g.lineTo(l.fx + 50, l.quayY + 10); g.fill(); }
        // walkers
        for (const wk of walkers) {
          if (wk.p >= 1 && !wk.umut) continue;
          const a = wk.p; const x = l.fx + (l.px - l.fx) * a, y = l.fy + (l.py - l.fy) * a - 4;
          g.save(); g.translate(x, y); g.rotate(Math.sin(t * 30) * wk.wob * 0.4);
          g.fillStyle = wk.umut ? '#f4efe4' : '#2e5e8c'; rr(g, -6, -24, 12, 16, 3); g.fill();
          g.fillStyle = '#1d2b3b'; g.fillRect(-5, -8, 4, 8); g.fillRect(1, -8, 4, 8);
          g.fillStyle = '#e8c29a'; g.beginPath(); g.arc(0, -29, 5, 0, TAU); g.fill();
          if (wk.umut) { g.fillStyle = '#7a3e9a'; rr(g, -22, -20, 14, 18, 3); g.fill(); g.fillStyle = C.brass; g.fillRect(-17, -23, 4, 3); g.fillStyle = '#222'; g.fillRect(-6, -33, 12, 3); }
          else { g.fillStyle = '#f2c230'; g.beginPath(); g.arc(0, -31, 5.5, Math.PI, 0); g.fill(); }
          g.restore();
          if (wk.umut && wk.p < 1) text(g, 'Umut', x, y - 46, 12, C.brassL);
        }
        WX.draw(g, W, H);
        // HUD
        if (phase === 'rig') {
          hint(g, W, 'İskeleyi hazırla: hepsine dokun', 18);
          rig.forEach((r, i) => {
            const b = rigBox(i);
            button(g, b, (r.on ? '✓ ' : '') + r.l, r.on ? -1 : 1, W < 400 ? 13 : 15);
          });
        } else if (phase === 'watch') {
          const e = err(l);
          hint(g, W, good(l) ? 'İyi! Ayak rıhtımda' : e > 0 ? 'Ayak gömülüyor — ▲ VİRA' : 'Ayak havada — ▼ LASKA', 18, good(l) ? C.green : C.amber);
          button(g, l.bUp, '▲', hold > 0 ? 1 : 0, 22); button(g, l.bDn, '▼', hold < 0 ? 1 : 0, 22);
          const ql = Math.round(100 * goodT / Math.max(1, watchT));
          panel(g, 10, 40, 92, 30, 8); text(g, `Emniyet %${ql}`, 56, 55, 13, ql > 70 ? C.green : C.amber);
        }
        F.draw(g);
        if (phase === 'end') banner(g, W, H, 'UMUT GEMİDE!');
      },
      onPointer(type, x, y, id) {
        if (game.done) return;
        const l = L();
        if (phase === 'rig' && type === 'down') {
          rig.forEach((r, i) => {
            if (!r.on && hit(rigBox(i), x, y, 4)) {
              r.on = true; ctx.sfx('rope'); ctx.haptic(20); const b = rigBox(i);
              F.burst(b.x + b.w / 2, b.y, 14, C.brassL, 120, 0.6, 150, 3);
              if (rig.every((q) => q.on)) { phase = 'watch'; ctx.sfx('ok'); F.pop(W / 2, H * 0.4, 'HAZIR!', C.green, 24); }
            }
          });
          return;
        }
        if (phase !== 'watch') return;
        if (type === 'down') {
          if (hit(l.bUp, x, y, 6)) { hold = 1; drag = { id, btn: true }; ctx.sfx('ratchet'); return; }
          if (hit(l.bDn, x, y, 6)) { hold = -1; drag = { id, btn: true }; ctx.sfx('ratchet'); return; }
          drag = { id, btn: false };
        }
        if (drag && drag.id === id && !drag.btn && (type === 'move' || type === 'down')) {
          // drag the gangway foot: aim angle toward pointer
          const a = Math.atan2(y - l.py, l.px - x);
          ang = clamp(ang + clamp(a - ang, -0.05, 0.05), 0.05, 1.1);
        }
        if (type === 'up' && drag && drag.id === id) { if (drag.btn) hold = 0; drag = null; }
      },
      onButton(name, down) {
        if (phase !== 'watch') return;
        hold = down ? (name === 'U' ? 1 : -1) : 0;
        if (down) ctx.sfx('ratchet');
      },
      onKey(code, down) {
        if (code === 'ArrowUp') game.onButton('U', down);
        if (code === 'ArrowDown') game.onButton('D', down);
      },
      timeout() { settle(false); },
    };
    function settle(arrived) {
      const q = goodT / Math.max(1, watchT);
      const score = clamp((arrived ? 0.35 : 0.1) + q * 0.65 - trips * 0.12, 0, 1);
      finish(game, ctx, arrived && trips < 3, score, arrived ? 'Umut gemiye çıktı' : 'İskele başı karıştı');
    }
    return game;
  },
};
