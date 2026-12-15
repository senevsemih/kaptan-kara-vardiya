// Pilot ladder (Çanakkale): pilot steps from the boat at the crest of the swell, then climbs
// the rungs while the ship rolls. Tap anywhere (or Space) = step / climb one rung.
// params: rungs (default 8..12 by diff), swell (amplitude factor, default 1)
import { C, clamp, TAU, rr, vgrad, backdrop, panel, text, fx, weather, seaBand, finish, banner, hint } from './_evkit.js';

export default {
  id: 'pilotLadder',
  title: 'Kılavuz merdiveni',
  help: 'Bot dalga tepesindeyken dokun: kılavuz merdivene geçsin. Gemi yatmışken tırmanma!',
  duration: 34,
  cat: 'wave',
  create(ctx) {
    const P = ctx.params || {};
    const d = ctx.diff || 0;
    const storm = ctx.weather === 'storm' || ctx.weather === 'rain';
    const N = P.rungs || Math.round(8 + d * 4);
    const swAmp = (P.swell || 1) * (storm ? 1.3 : 1);
    const wS = 1.25 + d * 0.6;             // swell angular speed
    const wR = 0.9 + d * 0.5;              // roll angular speed
    let W = ctx.W || 360, H = ctx.H || 520;
    let t = ctx.rand(0, 3), phase = 'board', rung = 0, climbAnim = 0, slips = 0, soaks = 0, boardQ = 1;
    let stun = 0, endT = 0, lastSoakWave = -1, flash = 0, flashCol = C.red, said = false;
    const F = fx(), WX = weather(ctx);
    const swell = () => Math.sin(t * wS);                 // +1 = boat on crest
    const roll = () => Math.sin(t * wR + 1.3) * (0.7 + d * 0.35); // > 0.5 = ladder swings off the hull
    const danger = () => roll() > 0.5;

    function L() {
      const land = W > H * 1.3;
      const deckY = H * 0.12, seaY = H * (land ? 0.7 : 0.74);
      const hullX = W * (land ? 0.62 : 0.6);
      const amp = H * 0.07 * swAmp;
      const ladderTop = deckY + 8, ladderBot = seaY - amp * 0.4;
      const step = (ladderBot - ladderTop) / (N + 1);
      return { land, deckY, seaY, hullX, amp, ladderTop, ladderBot, step };
    }
    const waterAt = (l) => l.seaY - swell() * l.amp;
    const sway = (l, y) => roll() * 14 * ((y - l.ladderTop) / (l.ladderBot - l.ladderTop));
    function pilotY(l) {
      if (phase === 'board') return waterAt(l) - 18;
      const r = rung - (climbAnim > 0 ? climbAnim / 0.22 : 0);
      return l.ladderBot - r * l.step - 4;
    }

    const game = {
      progress: 0, done: false, result: null,
      update(dt) {
        t += dt; climbAnim = Math.max(0, climbAnim - dt); stun = Math.max(0, stun - dt); flash = Math.max(0, flash - dt * 2.5);
        F.update(dt); WX.update(dt);
        game.progress = clamp((phase === 'board' ? 0 : 0.1 + 0.9 * rung / N), 0, 1);
        if (phase === 'climb') {
          const l = L();
          const feet = pilotY(l) + 22;
          const wave = Math.floor((t * wS + Math.PI / 2) / TAU);
          if (feet > waterAt(l) + 4 && lastSoakWave !== wave && rung < 4) {
            lastSoakWave = wave; soaks++; ctx.sfx('splash'); ctx.shake(5); ctx.haptic(80);
            F.burst(l.hullX - 14, waterAt(l), 26, '#cfe8ff', 170, 0.8, 380, 3);
            F.pop(l.hullX - 70, feet - 20, 'ISLANDI!', C.cyan);
            flash = 1; flashCol = C.cyan;
            if (!said) { said = true; ctx.say('Hızlı çık be adam, dalga geliyor!'); }
          }
        }
        if (phase === 'end') {
          endT += dt;
          if (endT > 0.9) {
            const ok = slips + soaks <= Math.round(3 - d * 1.5);
            finish(game, ctx, ok, clamp(1 - slips * 0.1 - soaks * 0.12 - (1 - boardQ) * 0.3, ok ? 0.2 : 0, ok ? 1 : 0.45), ok ? 'Kılavuz güvertede' : 'Kılavuz çıktı ama küplere bindi');
          }
        }
      },
      draw(g, w, h) {
        W = w; H = h; const l = L();
        backdrop(g, W, H, ctx);
        // distant Gallipoli hills
        g.fillStyle = ctx.night ? '#08131f' : '#3d5560';
        g.beginPath(); g.moveTo(0, l.seaY - 30);
        for (let x = 0; x <= W; x += 20) g.lineTo(x, l.seaY - 30 - Math.sin(x * 0.012) * 18 - Math.sin(x * 0.031) * 8);
        g.lineTo(W, l.seaY); g.lineTo(0, l.seaY); g.fill();
        seaBand(g, W, H, waterAt(l) + 6, t, ctx.night, 5);
        // pilot boat (stays below in climb phase)
        const by = waterAt(l);
        const bx = l.hullX - 18;
        g.save(); g.translate(bx, by); g.rotate(Math.cos(t * wS) * 0.05);
        g.fillStyle = vgrad(g, -150, -14, 1, 34, '#ff8a2a', '#b2430d');
        g.beginPath(); g.moveTo(-160, -14); g.lineTo(0, -14); g.lineTo(-8, 16); g.lineTo(-140, 16); g.closePath(); g.fill();
        g.fillStyle = '#f4efe4'; g.fillRect(-120, -40, 62, 26);
        g.fillStyle = '#1d3550'; g.fillRect(-114, -35, 14, 10); g.fillRect(-94, -35, 14, 10); g.fillRect(-74, -35, 12, 10);
        g.font = '800 11px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('PILOT', -78, 4);
        g.restore();
        // hull
        g.fillStyle = vgrad(g, l.hullX, 0, W - l.hullX, H, '#1b2f4d', '#0a1424');
        g.fillRect(l.hullX, l.deckY, W - l.hullX, H);
        g.fillStyle = C.rustD;
        for (let i = 0; i < 6; i++) { const x = l.hullX + 18 + i * 37 % (W - l.hullX - 10); g.globalAlpha = 0.45; g.fillRect(x, l.deckY + 14, 4, 40 + (i * 23) % 70); }
        g.globalAlpha = 1;
        g.fillStyle = C.rust; g.fillRect(l.hullX, l.seaY - 4, W - l.hullX, H);   // boot topping
        g.fillStyle = C.white; g.fillRect(l.hullX, l.deckY - 4, W - l.hullX, 6); // rail
        for (let x = l.hullX + 6; x < W; x += 22) g.fillRect(x, l.deckY - 26, 3, 24);
        g.fillRect(l.hullX, l.deckY - 28, W - l.hullX, 3);
        // man ropes + ladder
        g.strokeStyle = '#d9c38f'; g.lineWidth = 3;
        for (const off of [-12, 12]) {
          g.beginPath(); g.moveTo(l.hullX - 10 + off, l.ladderTop);
          g.quadraticCurveTo(l.hullX - 10 + off + sway(l, (l.ladderTop + l.ladderBot) / 2) * 0.6, (l.ladderTop + l.ladderBot) / 2, l.hullX - 10 + off + sway(l, l.ladderBot), l.ladderBot);
          g.stroke();
        }
        for (let i = 0; i <= N; i++) {
          const y = l.ladderBot - i * l.step, sx = sway(l, y);
          g.fillStyle = i === 4 ? '#e2b964' : '#a8783e';
          rr(g, l.hullX - 26 + sx, y - 3, 32, 6, 2); g.fill();
          if (i === 4 || i === 9) { g.fillStyle = '#6e4a20'; g.fillRect(l.hullX - 46 + sx, y - 2, 72, 4); } // spreader
        }
        // pilot figure
        const py = pilotY(l), px = phase === 'board' ? bx - 40 : l.hullX - 10 + sway(l, py);
        g.save(); g.translate(px, py);
        if (stun > 0) g.rotate(Math.sin(t * 40) * 0.15);
        g.fillStyle = '#1d2b3b'; g.fillRect(-7, 4, 5, 18); g.fillRect(2, 4, 5, 18);
        g.fillStyle = '#ff7a1a'; rr(g, -9, -14, 18, 20, 4); g.fill();
        g.fillStyle = '#ffe14d'; g.fillRect(-9, -6, 18, 3);
        g.fillStyle = '#e8c29a'; g.beginPath(); g.arc(0, -20, 6, 0, TAU); g.fill();
        g.fillStyle = '#f4f4f4'; g.beginPath(); g.arc(0, -22, 7, Math.PI, 0); g.fill();
        g.strokeStyle = '#e8c29a'; g.lineWidth = 3; g.lineCap = 'round';
        const reach = climbAnim > 0 ? -1 : 0;
        g.beginPath(); g.moveTo(-8, -12); g.lineTo(-12, -30 + reach * 6); g.moveTo(8, -12); g.lineTo(11, -26 - reach * 4); g.stroke();
        g.restore();
        // hero at the rail waiting
        const hx = l.hullX + 26;
        g.fillStyle = '#e8c29a'; g.beginPath(); g.arc(hx, l.deckY - 44, 7, 0, TAU); g.fill();
        g.fillStyle = '#20324d'; rr(g, hx - 8, l.deckY - 37, 16, 20, 4); g.fill();
        g.fillStyle = C.brass; g.fillRect(hx - 8, l.deckY - 36, 16, 3);
        // instruments: swell meter + inclinometer
        const mx = 14, my = l.deckY + 40, mh = Math.min(150, H * 0.32);
        panel(g, mx, my, 40, mh + 34, 10);
        g.fillStyle = 'rgba(79,208,122,0.35)'; g.fillRect(mx + 8, my + 10, 24, mh * 0.13);
        const sv = (1 - (swell() + 1) / 2);
        g.fillStyle = swell() > 0.75 ? C.green : C.cyan; rr(g, mx + 6, my + 8 + sv * (mh - 8), 28, 8, 3); g.fill();
        text(g, 'SU', mx + 20, my + mh + 22, 12, C.brassL);
        const ix = W - 52, iy = l.deckY + 70, ir = 34;
        panel(g, ix - ir - 6, iy - ir - 6, ir * 2 + 12, ir + 30, 10);
        g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 2;
        g.beginPath(); g.arc(ix, iy - 6, ir - 4, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
        g.strokeStyle = 'rgba(232,73,58,0.8)'; g.lineWidth = 5;
        g.beginPath(); g.arc(ix, iy - 6, ir - 4, Math.PI * 1.5 + 0.275, Math.PI * 1.85); g.stroke();
        const ra = Math.PI * 1.5 + roll() * 0.55;
        g.strokeStyle = danger() ? C.red : C.brassL; g.lineWidth = 3;
        g.beginPath(); g.moveTo(ix, iy - 6); g.lineTo(ix + Math.cos(ra) * (ir - 6), iy - 6 + Math.sin(ra) * (ir - 6)); g.stroke();
        text(g, 'YALPA', ix, iy + 14, 11, C.brassL);
        // hints
        if (phase === 'board') hint(g, W, swell() > 0.75 ? 'ŞİMDİ! Dokun, adım at' : 'Bot dalga tepesine çıkınca dokun', 18, swell() > 0.75 ? C.green : C.brassL);
        else if (phase === 'climb') hint(g, W, danger() ? 'GEMİ YATIYOR — TUTUN!' : `Tırman! ${rung}/${N} basamak`, 18, danger() ? C.red : C.brassL);
        F.draw(g); WX.draw(g, W, H);
        if (flash > 0) { g.fillStyle = flashCol; g.globalAlpha = flash * 0.18; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
        if (phase === 'end') banner(g, W, H, slips + soaks <= Math.round(3 - d * 1.5) ? 'KILAVUZ GÜVERTEDE!' : 'KILAVUZ ÇOK KIZGIN!', slips + soaks <= Math.round(3 - d * 1.5) ? C.brassL : C.red);
      },
      onPointer(type) { if (type === 'down') act(); },
      onKey(code, down) { if (down && (code === 'Space' || code === 'Enter' || code === 'ArrowUp')) act(); },
      timeout() { finish(game, ctx, false, phase === 'board' ? 0 : 0.6 * rung / N, 'Kılavuz merdivende kaldı'); },
    };

    function act() {
      if (game.done || phase === 'end' || stun > 0) return;
      const l = L();
      if (phase === 'board') {
        const s = swell();
        if (s > 0.75) { boardQ = 1; F.pop(l.hullX - 60, waterAt(l) - 50, 'TAM ZAMANI!', C.green); ctx.sfx('ok'); }
        else if (s > 0.35) { boardQ = 0.6; F.pop(l.hullX - 60, waterAt(l) - 50, 'idare eder', C.amber); ctx.sfx('tap'); }
        else {
          slips++; stun = 0.8; ctx.sfx('bad'); ctx.shake(6); ctx.haptic(120); flash = 1; flashCol = C.red;
          F.pop(l.hullX - 60, waterAt(l) - 50, 'KAYDI!', C.red);
          ctx.say('Dalga tepedeyken bas be kılavuz!');
          return;
        }
        phase = 'climb'; rung = 1; climbAnim = 0.22; lastSoakWave = Math.floor((t * wS + Math.PI / 2) / TAU);
        return;
      }
      if (climbAnim > 0.08) return;
      if (danger()) {
        slips++; stun = 0.7; rung = Math.max(1, rung - (d > 0.5 ? 2 : 1)); ctx.sfx('bad'); ctx.shake(7); ctx.haptic(140);
        flash = 1; flashCol = C.red;
        F.pop(l.hullX - 60, pilotY(l) - 20, 'KAYDI! -1', C.red);
        F.burst(l.hullX - 10, pilotY(l), 10, '#d9c38f', 90, 0.5, 200, 2);
        return;
      }
      rung++; climbAnim = 0.22; ctx.sfx('rope'); ctx.haptic(15);
      F.burst(l.hullX - 10, pilotY(l) + 14, 4, C.brassL, 50, 0.4, 100, 2);
      if (rung >= N) { phase = 'end'; ctx.sfx('ok'); F.burst(l.hullX + 10, l.deckY, 40, C.brassL, 200, 1, 150, 3); }
    }
    return game;
  },
};
