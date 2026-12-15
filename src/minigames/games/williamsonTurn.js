// williamsonTurn — Man overboard (Umut). Phase 1: Williamson turn — rudder hard over to the side he fell,
// at 60° off the original heading put counter-rudder, come round onto the reciprocal (±10°) and steady.
// Phase 2: spot Umut's orange lifejacket among the swells and tap him.
// params: { side?: 'starboard'|'port' (default 'starboard'), tol?: degrees for reciprocal (default 10) }
import { C, clamp, lerp, TAU, rr, vgrad, backdrop, panel, text, gauge, fx, weather, seaBand, finish, banner, hint, dist } from './_evkit.js';

const D2R = Math.PI / 180;

export default {
  id: 'williamsonTurn',
  title: 'Williamson dönüşü',
  help: 'Dümeni düştüğü tarafa bas, 60°\'de ters dümen, karşı rotada ortala; sonra Umut\'u bul ve dokun.',
  duration: 42,
  cat: 'helm',
  create(ctx) {
    const P = ctx.params || {};
    const d = ctx.diff || 0;
    const side = P.side === 'port' ? -1 : 1;
    const tol = P.tol || (12 - d * 4);
    const sideTR = side > 0 ? 'SANCAK' : 'İSKELE';
    const otherTR = side > 0 ? 'İSKELE' : 'SANCAK';
    let W = ctx.W || 360, H = ctx.H || 520;
    const F = fx(), wx = weather(ctx);
    // ship state (world units)
    let x = 0, y = 0, hdg = 0, rot = 0, rud = 0, dev = 0, camX = 0, camY = 0;
    const speed = 30, maxRot = 24;
    let stage = 0, counterAt = 0, steady = 0, t = 0, end = 0, ok = false, misses = 0, wrongWarn = 0;
    const wake = [];
    let hold = 0; // -1 port, +1 stbd from pointer
    const keys = { L: 0, R: 0 };
    // phase 2: person in the water
    const fog = ctx.weather === 'fog' ? 0.5 : 1;
    const per = { u: 0.25 + Math.random() * 0.5, v: 0.45 + Math.random() * 0.35, ph: Math.random() * 6, found: 0 };
    const decoys = [];
    for (let i = 0; i < 3 + Math.round(d * 4); i++) decoys.push({ u: Math.random(), v: 0.3 + Math.random() * 0.65, ph: Math.random() * 6 });
    let p2t = 0;
    function say(s) { ctx.say(s); }
    function input() { return keys.R - keys.L || hold; }
    function score() {
      const cerr = Math.abs(counterAt - 60);
      return clamp(1 - cerr / 120 - misses * 0.06 - Math.max(0, t - 30) * 0.015, 0.2, 1);
    }
    function wrap(good) { ok = good; end = 1.0; ctx.sfx(good ? 'ok' : 'bad'); }
    function personXY() {
      const top = H * 0.36;
      return { x: W * (0.08 + per.u * 0.84) + Math.sin(p2t * 0.5 + per.ph) * 8, y: top + (H - top) * per.v * 0.85 };
    }
    function bob(ph) { return Math.sin(p2t * (1.6 + d) + ph); }
    const game = {
      progress: 0, done: false, result: null,
      buttons: [{ name: 'L', label: '◄ İSKELE', key: 'ArrowLeft' }, { name: 'M', label: 'ORTA', key: 'ArrowDown' }, { name: 'R', label: 'SANCAK ►', key: 'ArrowRight' }],
      update(dt) {
        wx.update(dt); F.update(dt);
        if (end) { end -= dt; if (end <= 0) finish(game, ctx, ok, ok ? score() : 0.25, ok ? 'Umut kurtarıldı.' : 'Bulamadık.'); return; }
        t += dt;
        if (stage < 3) {
          const inp = input();
          if (inp) rud = clamp(rud + inp * 50 * dt, -35, 35);
          const target = (rud / 35) * maxRot * (1 + (ctx.weather === 'storm' ? 0.1 * Math.sin(t * 1.3) : 0));
          rot += (target - rot) * dt * (0.9 - d * 0.25);
          hdg += rot * dt; dev += side * rot * dt;
          x += Math.sin(hdg * D2R) * speed * dt; y -= Math.cos(hdg * D2R) * speed * dt;
          camX = lerp(camX, x * 0.6, dt * 1.5); camY = lerp(camY, y * 0.6, dt * 1.5);
          if ((wake.length === 0 || t - wake[wake.length - 1].t > 0.12)) { wake.push({ x, y, t }); if (wake.length > 220) wake.shift(); }
          if (stage === 0) {
            if (side * rud >= 30) { stage = 1; ctx.sfx('ratchet'); }
            else if (side * rud < -20 && wrongWarn <= 0) { wrongWarn = 4; ctx.sfx('bad'); say('Yanlış taraf, salak! ' + sideTR + '!'); }
          } else if (stage === 1) {
            if (dev >= 52 && side * rud <= -20) { stage = 2; counterAt = dev; ctx.sfx('ok'); ctx.haptic(30); F.pop(W / 2, H * 0.3, Math.round(dev) + '°', Math.abs(dev - 60) < 10 ? C.green : C.amber, 26); }
            else if (side * rud <= -20 && dev < 52) { /* too early: ignore, keep stage */ }
          } else if (stage === 2) {
            const err = Math.abs(dev + 180);
            if (err < tol && Math.abs(rud) < 12 && Math.abs(rot) < 10) { steady += dt; if (steady > 0.5) { stage = 3; ctx.sfx('win'); ctx.haptic(60); say('Karşı rotadayız. Gözcüler, bakın!'); } }
            else steady = 0;
          }
          wrongWarn -= dt;
          game.progress = clamp(stage === 0 ? 0.05 : stage === 1 ? 0.1 + clamp(dev / 60, 0, 1) * 0.2 : 0.3 + clamp((60 - dev) / 240, 0, 1) * 0.4, 0, 0.7);
        } else {
          p2t += dt;
          per.v = clamp(per.v - dt * 0.004, 0.2, 1);
          game.progress = 0.75;
        }
      },
      draw(g, w, h) {
        W = w; H = h;
        if (stage < 3) drawTurn(g); else drawSpot(g);
        F.draw(g); wx.draw(g, W, H);
        if (end || game.done) banner(g, W, H, ok ? 'UMUT GÜVERTEDE!' : 'KAYBETTİK', ok ? C.green : C.red);
      },
      onPointer(type, px, py, id) {
        if (game.done || end) return;
        if (stage < 3) {
          if (type === 'down' || (type === 'move' && hold)) hold = px < W / 2 ? -1 : 1;
          if (type === 'up') hold = 0;
          return;
        }
        if (type !== 'down') return;
        const p = personXY();
        if (dist(px, py, p.x, p.y) < 42) {
          ctx.sfx('splash'); F.burst(p.x, p.y, 30, C.amber, 160, 0.9, 120, 3); F.pop(p.x, p.y - 30, 'UMUT!', C.amber, 26);
          wrap(true);
        } else { misses++; ctx.sfx('bad'); ctx.haptic(20); F.pop(px, py, 'köpük', C.dim, 16); }
      },
      onButton(name, down) {
        if (name === 'M') { if (down && stage < 3) { rud = 0; ctx.sfx('click'); } return; }
        keys[name] = down ? 1 : 0;
      },
      onKey() {},
      timeout() { if (!game.done) finish(game, ctx, false, stage >= 3 ? 0.4 : stage * 0.1, 'Süre bitti.'); },
    };
    function drawTurn(g) {
      backdrop(g, W, H, ctx, ctx.night ? '#02101e' : '#1e5a84', ctx.night ? '#010812' : '#123d5e');
      const s = Math.min(W, H) / 360 * 0.85;
      const ox = W / 2 - camX * s, oy = H * 0.55 - camY * s;
      // wave texture
      g.strokeStyle = ctx.night ? 'rgba(120,170,220,0.12)' : 'rgba(230,240,255,0.16)'; g.lineWidth = 1.5;
      const step = 46;
      for (let gx = -step; gx < W + step; gx += step) for (let gy = -step; gy < H + step; gy += step) {
        const wxp = gx + ((ox % step) + step) % step, wyp = gy + ((oy % step) + step) % step + Math.sin(t + gx) * 3;
        g.beginPath(); g.moveTo(wxp - 9, wyp); g.quadraticCurveTo(wxp, wyp - 5, wxp + 9, wyp); g.stroke();
      }
      // MOB marker at origin
      const mx = ox, my = oy;
      g.save(); g.shadowColor = C.amber; g.shadowBlur = 14;
      g.beginPath(); g.arc(mx, my, 6 + Math.sin(t * 5) * 2, 0, TAU); g.fillStyle = C.amber; g.fill(); g.restore();
      text(g, 'MOB', mx, my - 16, 12, C.amber, 'center', 800);
      // wake
      g.lineCap = 'round';
      for (let i = 1; i < wake.length; i++) {
        const a = wake[i - 1], b = wake[i];
        g.strokeStyle = `rgba(235,245,255,${0.08 + 0.5 * i / wake.length})`; g.lineWidth = 2 + 6 * i / wake.length;
        g.beginPath(); g.moveTo(ox + a.x * s, oy + a.y * s); g.lineTo(ox + b.x * s, oy + b.y * s); g.stroke();
      }
      // ship
      g.save(); g.translate(ox + x * s, oy + y * s); g.rotate(hdg * D2R);
      const L = 34 * s, B = 9 * s;
      g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 8;
      g.beginPath(); g.moveTo(0, -L); g.quadraticCurveTo(B, -L * 0.5, B, 0); g.lineTo(B, L * 0.8); g.lineTo(-B, L * 0.8); g.lineTo(-B, 0); g.quadraticCurveTo(-B, -L * 0.5, 0, -L); g.closePath();
      g.fillStyle = vgrad(g, 0, -L, 1, L * 2, '#8b3a20', '#4a1d0f'); g.fill(); g.shadowBlur = 0;
      g.strokeStyle = C.brass; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#e8e2d2'; g.fillRect(-B * 0.7, L * 0.35, B * 1.4, L * 0.3);
      if (ctx.night) { g.fillStyle = C.green; g.fillRect(B - 2, -2, 3, 4); g.fillStyle = C.red; g.fillRect(-B - 1, -2, 3, 4); }
      g.restore();
      // instrument panel
      const land = W > H * 1.3;
      const pw = land ? 200 : Math.min(W - 16, 340), ph = land ? H - 70 : 96;
      const px = land ? W - pw - 8 : (W - pw) / 2, py = land ? 50 : H - ph - 8;
      panel(g, px, py, pw, ph, 12);
      const r = Math.min(34, ph * 0.36, pw * 0.2);
      const gx1 = land ? px + pw * 0.5 : px + pw * 0.2, gy1 = land ? py + ph * 0.28 : py + ph / 2;
      gauge(g, gx1, gy1, r, (rud + 35) / 70, 'DÜMEN', [[0, 0.08, C.red], [0.42, 0.58, C.green], [0.92, 1, C.green]]);
      const hd = ((hdg % 360) + 360) % 360;
      const tx = land ? px + pw / 2 : px + pw * 0.62, ty = land ? py + ph * 0.62 : py + ph * 0.32;
      text(g, 'ROTA ' + String(Math.round(hd)).padStart(3, '0') + '°', tx, ty, 18, C.white, 'center', 800);
      const dc = stage === 1 && dev > 50 && dev < 70 ? C.green : C.brassL;
      text(g, 'SAPMA ' + Math.round(dev) + '°', tx, ty + 24, 16, dc, 'center', 700);
      if (land) text(g, 'HEDEF ' + String(Math.round(((180) % 360))).padStart(3, '0') + '°', tx, ty + 48, 14, C.dim);
      let hs = stage === 0 ? `1) Dümen alabanda ${sideTR}!` : stage === 1 ? (side * rud < 0 && dev < 52 ? `Erken! Dümen yine ${sideTR}, 60°'yi bekle` : dev < 50 ? `Dönüyor... 60°'yi bekle (${Math.round(dev)}°)` : `2) TERS DÜMEN: ${otherTR} alabanda!`) : (Math.abs(dev + 180) < 45 ? '3) Dümeni ORTALA, 180°\'de sabitle' : `Karşı rotaya dön (180°)`);
      hint(g, W, hs, 18, stage === 1 && dev >= 50 ? C.amber : C.brassL);
    }
    function drawSpot(g) {
      backdrop(g, W, H, ctx, ctx.night ? '#050b18' : ctx.weather === 'fog' ? '#7b8794' : '#6f9cc0', ctx.night ? '#0b1a30' : '#2d5a80');
      const top = H * 0.36;
      seaBand(g, W, H, top, p2t, ctx.night, 4);
      const all = decoys.map((q) => ({ q, isP: false })).concat([{ q: per, isP: true }]).sort((a, b) => a.q.v - b.q.v);
      for (const { q, isP } of all) {
        const p = isP ? personXY() : { x: W * (0.05 + q.u * 0.9), y: top + (H - top) * q.v * 0.85 };
        const sc = 0.5 + q.v * 0.9;
        const b = bob(q.ph);
        const vis = clamp((b + 0.4 - d * 0.3) * 1.5, 0.12, 1) * fog;
        g.save(); g.globalAlpha = vis;
        if (isP) {
          g.fillStyle = '#ff7a1a'; g.shadowColor = '#ff9a3a'; g.shadowBlur = 10;
          rr(g, p.x - 9 * sc, p.y - 6 * sc + b * 3, 18 * sc, 12 * sc, 4 * sc); g.fill(); g.shadowBlur = 0;
          g.fillStyle = '#e0b48a'; g.beginPath(); g.arc(p.x, p.y - 11 * sc + b * 3, 5 * sc, 0, TAU); g.fill();
          g.strokeStyle = '#ff7a1a'; g.lineWidth = 3 * sc; g.beginPath(); g.moveTo(p.x + 7 * sc, p.y - 4 * sc + b * 3); g.lineTo(p.x + 13 * sc, p.y - 18 * sc + Math.sin(p2t * 8) * 4); g.stroke();
          if (ctx.night && Math.sin(p2t * 6) > 0.3) { g.globalAlpha = 1; g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 16; g.beginPath(); g.arc(p.x - 4 * sc, p.y - 6 * sc + b * 3, 2.5, 0, TAU); g.fill(); }
        } else {
          g.fillStyle = 'rgba(240,248,255,0.85)';
          g.beginPath(); g.ellipse(p.x, p.y + b * 3, 12 * sc, 4 * sc, 0, 0, TAU); g.fill();
        }
        g.restore();
        // wave crest hiding below
        g.fillStyle = ctx.night ? 'rgba(8,24,42,0.9)' : 'rgba(29,78,116,0.9)';
        g.beginPath(); g.ellipse(p.x, p.y + 8 * sc - b * 4, 22 * sc, 6 * sc, 0, 0, TAU); g.fill();
      }
      // bridge wing rail foreground
      g.fillStyle = vgrad(g, 0, H - 26, 1, 26, '#6e5a3a', '#3a2c18'); g.fillRect(0, H - 22, W, 22);
      g.fillStyle = C.brass; g.fillRect(0, H - 24, W, 3);
      hint(g, W, 'Turuncu can yeleğini bul — dokun!', 18, C.amber);
    }
    return game;
  },
};
