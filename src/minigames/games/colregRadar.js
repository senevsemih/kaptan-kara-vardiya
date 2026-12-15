// colregRadar — ARPA radar watch: alter course (to STARBOARD, per COLREG 14/15/19) so every target's CPA
// stays above the limit. Port turns while a target is forward of the beam are penalised.
// params: { cpa?: nm limit (default 1.0, fog 1.5), targets?: 2..4, fog?: bool (restricted visibility, Rule 19), speed?: kn }
import { C, clamp, TAU, angDiff, rr, vgrad, backdrop, panel, text, fx, weather, finish, banner, hint } from './_evkit.js';

const D2R = Math.PI / 180;

export default {
  id: 'colregRadar',
  title: 'Radar: çatışmayı önle',
  help: 'Sağa (sancak) dön, tüm hedeflerin CPA değeri sınırın üstünde kalsın. Sürükle ya da ◄ ►.',
  duration: 40,
  cat: 'helm',
  create(ctx) {
    const p = ctx.params || {}, d = ctx.diff || 0;
    let W = ctx.W || 360, H = ctx.H || 520;
    const fog = p.fog || ctx.weather === 'fog';
    const limit = p.cpa || (fog ? 1.5 : 1.0);
    const v0 = (p.speed || 12) / 60; // nm per sim-minute
    const RANGE = 8, TS = 1.15;        // scope range nm, sim minutes per real second
    const fxs = fx(), wx = weather(ctx);
    const own = { x: 0, y: 0, crs: 0, rot: 0 };
    let rud = 0, dragX = null, keyL = false, keyR = false, btnL = false, btnR = false;
    const k = 1 - d * 0.25;
    const T = [];
    function addTarget(name, tc, hdg, kn, offX) {
      const vt = { x: Math.sin(hdg * D2R) * kn / 60, y: Math.cos(hdg * D2R) * kn / 60 };
      const at = { x: offX, y: v0 * tc };
      T.push({ name, x: at.x - vt.x * tc, y: at.y - vt.y * tc, vx: vt.x, vy: vt.y, trail: [], minR: 99, glow: 0, cpa: 0, tcpa: 0 });
    }
    addTarget('A', 15 * k, 180 + ctx.rand(-4, 4), ctx.rand(11, 14), -0.3);            // head-on, slightly to port
    addTarget('B', 22 * k, 250 + ctx.rand(-15, 10), ctx.rand(12, 16), ctx.rand(-0.15, 0.15)); // crossing from starboard
    const nT = clamp(p.targets || (d > 0.4 ? 3 : 2) + (d > 0.85 ? 1 : 0), 2, 4);
    if (nT >= 3) addTarget('C', 26 * k, 75 + ctx.rand(-10, 10), ctx.rand(9, 12), -1.6);      // crossing from port, passes ahead-left
    if (nT >= 4) addTarget('D', 30 * k, 175, ctx.rand(16, 20), 2.2);                          // fast one well to starboard
    let t = 0, sweep = 0, portPen = 0, portWarn = 0, minR = 99, endT = -1, ok = false, hornT = 4, say1 = false;

    const rel = (tg) => ({ x: tg.x - own.x, y: tg.y - own.y });
    function cpaOf(tg) {
      const r = rel(tg), ov = { x: Math.sin(own.crs * D2R) * v0, y: Math.cos(own.crs * D2R) * v0 };
      const vx = tg.vx - ov.x, vy = tg.vy - ov.y, vv = vx * vx + vy * vy;
      const tcpa = vv > 1e-9 ? -(r.x * vx + r.y * vy) / vv : 0;
      const cx = r.x + vx * Math.max(0, tcpa), cy = r.y + vy * Math.max(0, tcpa);
      return { cpa: Math.hypot(cx, cy), tcpa };
    }
    function layout() {
      const land = W > H * 1.3;
      const R = land ? Math.min(H * 0.44, W * 0.3) : Math.min(W * 0.44, H * 0.34);
      const cx = land ? R + 24 : W / 2, cy = land ? H / 2 + 10 : R + 44;
      const info = land ? { x: cx + R + 24, y: 44, w: W - (cx + R + 24) - 12, h: H - 56 } : { x: 10, y: cy + R + 14, w: W - 20, h: H - (cy + R + 14) - 8 };
      return { land, R, cx, cy, info };
    }

    const game = {
      progress: 0, done: false, result: null,
      buttons: [{ name: 'L', label: '◄ İskele', key: 'ArrowLeft' }, { name: 'R', label: 'Sancak ►', key: 'ArrowRight' }],
      update(dt) {
        t += dt; sweep = (sweep + dt * 2.2) % TAU;
        fxs.update(dt); wx.update(dt);
        if (game.done) return;
        const input = (btnR || keyR ? 1 : 0) - (btnL || keyL ? 1 : 0);
        if (dragX === null) rud += (input - rud) * Math.min(1, dt * 4);
        own.rot += (rud * 7 - own.rot) * Math.min(1, dt * 1.6);
        own.crs += own.rot * dt;
        const sdt = dt * TS;
        own.x += Math.sin(own.crs * D2R) * v0 * sdt; own.y += Math.cos(own.crs * D2R) * v0 * sdt;
        let anyAhead = false, allClear = true;
        for (const tg of T) {
          tg.x += tg.vx * sdt; tg.y += tg.vy * sdt;
          const r = rel(tg), range = Math.hypot(r.x, r.y);
          tg.minR = Math.min(tg.minR, range);
          minR = Math.min(minR, range);
          const c = cpaOf(tg); tg.cpa = c.cpa; tg.tcpa = c.tcpa;
          const brg = Math.atan2(r.x, r.y) / D2R;
          if (Math.abs(angDiff(own.crs * D2R, brg * D2R)) < 100 * D2R && tg.tcpa > 0 && range < RANGE) anyAhead = true;
          if (tg.tcpa > 0 && range < RANGE + 1) allClear = false;
          if (range < 0.2) {
            ctx.shake(14); ctx.sfx('hit'); fxs.burst(W / 2, H / 2, 50, '#ff6040', 200, 1, 100, 4);
            ctx.say('Siktir! Bindiriyoruz!!');
            return finish(game, ctx, false, 0.05, 'çatışma');
          }
          if (Math.random() < dt * 0.4) tg.trail.push({ x: tg.x, y: tg.y }), tg.trail.length > 10 && tg.trail.shift();
        }
        const dev = angDiff(0, own.crs * D2R) / D2R;
        if (anyAhead && dev < -6) {
          portPen += dt * 0.03; portWarn = 1;
          if (Math.random() < dt * 1.2) { ctx.sfx('bad'); ctx.haptic(30); }
        } else portWarn = Math.max(0, portWarn - dt * 2);
        if (fog) { hornT -= dt; if (hornT <= 0) { hornT = 6; ctx.sfx('horn'); } }
        const danger = T.some((tg) => tg.tcpa > 0 && tg.cpa < limit);
        if (!danger && !say1 && t > 4) { say1 = true; ctx.say('Tamam, geçiyorlar… nefes al Dördüncü.'); }
        const passed = T.filter((tg) => tg.tcpa <= 0).length;
        game.progress = clamp(passed / T.length * 0.8 + (danger ? 0 : 0.2), 0, 1);
        if (allClear && endT < 0) {
          ok = minR >= limit * 0.8 && portPen < 0.2;
          endT = 1;
          ctx.sfx(ok ? 'ok' : 'bad');
        }
        if (endT > 0) {
          endT -= dt;
          if (endT <= 0) finish(game, ctx, ok, clamp(0.25 + 0.75 * clamp(minR / limit, 0, 1) - portPen, 0.05, 1), 'en yakın ' + minR.toFixed(2) + ' nm');
        }
      },
      draw(g, w, h) {
        W = w; H = h;
        const L = layout(), R = L.R, sc = R / RANGE, cx = L.cx, cy = L.cy;
        backdrop(g, W, H, ctx, '#081220', '#03070d');
        // bezel
        g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 16;
        g.beginPath(); g.arc(cx, cy, R + 12, 0, TAU); g.fillStyle = vgrad(g, cx, cy - R, 1, R * 2, '#4a5260', '#1a1e26'); g.fill(); g.restore();
        const rg = g.createRadialGradient(cx, cy, 4, cx, cy, R);
        rg.addColorStop(0, '#0d3020'); rg.addColorStop(1, '#03140c');
        g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fillStyle = rg; g.fill();
        g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip();
        // sea clutter (worse in fog / storm)
        const clutter = (fog ? 40 : 18) + (ctx.weather === 'storm' ? 40 : 0);
        g.fillStyle = 'rgba(110,255,150,0.12)';
        for (let i = 0; i < clutter; i++) { const a = Math.random() * TAU, rr0 = Math.random() * R * 0.3; g.fillRect(cx + Math.cos(a) * rr0, cy + Math.sin(a) * rr0, 2, 2); }
        g.strokeStyle = 'rgba(110,255,150,0.25)'; g.lineWidth = 1;
        for (let i = 1; i <= 4; i++) { g.beginPath(); g.arc(cx, cy, R * i / 4, 0, TAU); g.stroke(); }
        // CPA limit ring
        g.setLineDash([5, 5]); g.strokeStyle = 'rgba(255,180,60,0.6)';
        g.beginPath(); g.arc(cx, cy, limit * sc, 0, TAU); g.stroke(); g.setLineDash([]);
        // sweep
        const sg = g.createLinearGradient(cx, cy, cx + Math.cos(sweep) * R, cy + Math.sin(sweep) * R);
        sg.addColorStop(0, 'rgba(110,255,150,0.05)'); sg.addColorStop(1, 'rgba(110,255,150,0.35)');
        g.fillStyle = sg; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, sweep - 0.35, sweep); g.closePath(); g.fill();
        // own heading line + vector
        const hx = Math.sin(own.crs * D2R), hy = -Math.cos(own.crs * D2R);
        g.strokeStyle = '#d8ffe0'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + hx * R, cy + hy * R); g.stroke();
        g.fillStyle = '#d8ffe0'; g.beginPath(); g.arc(cx, cy, 4, 0, TAU); g.fill();
        // targets
        for (const tg of T) {
          const r = rel(tg), x = cx + r.x * sc, y = cy - r.y * sc;
          for (const tr of tg.trail) { g.fillStyle = 'rgba(110,255,150,0.2)'; g.fillRect(cx + (tr.x - own.x) * sc - 1, cy - (tr.y - own.y) * sc - 1, 2, 2); }
          const bad = tg.tcpa > 0 && tg.cpa < limit;
          const sa = Math.atan2(y - cy, x - cx); const lit = clamp(1 - Math.abs(angDiff(sa, sweep)) * 1.5, 0.35, 1);
          g.fillStyle = bad ? `rgba(255,110,80,${lit})` : `rgba(140,255,170,${lit})`;
          g.beginPath(); g.ellipse(x, y, 5, 3.5, sa, 0, TAU); g.fill();
          // relative vector (6 min)
          const ov = { x: Math.sin(own.crs * D2R) * v0, y: Math.cos(own.crs * D2R) * v0 };
          g.strokeStyle = bad ? '#ff7a5a' : '#8fffb0'; g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + (tg.vx - ov.x) * 6 * sc, y - (tg.vy - ov.y) * 6 * sc); g.stroke();
          if (bad) { g.strokeStyle = 'rgba(255,110,80,0.8)'; g.strokeRect(x - 9, y - 9, 18, 18); }
          text(g, tg.name, x + 12, y - 10, 12, bad ? '#ff9d80' : '#bfffd0', 'left', 800);
        }
        g.restore();
        // bezel ticks + heading readout
        g.strokeStyle = 'rgba(220,230,240,0.6)'; g.lineWidth = 1;
        for (let i = 0; i < 36; i++) { const a = i * 10 * D2R - Math.PI / 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R + 2), cy + Math.sin(a) * (R + 2)); g.lineTo(cx + Math.cos(a) * (R + (i % 9 ? 6 : 11)), cy + Math.sin(a) * (R + (i % 9 ? 6 : 11))); g.stroke(); }
        const hdg = ((Math.round(own.crs) % 360) + 360) % 360;
        // info panel
        const I = L.info;
        panel(g, I.x, I.y, I.w, I.h, 10, 'rgba(6,16,12,0.9)', '#3b7a52');
        const fs = W < 420 ? 13 : 15;
        text(g, `PRUVA ${String(hdg).padStart(3, '0')}°   SINIR ${limit.toFixed(1)} nm`, I.x + 10, I.y + 16, fs, '#bfffd0', 'left', 800);
        const rowH = Math.min(26, (I.h - 60) / T.length);
        T.forEach((tg, i) => {
          const y = I.y + 38 + i * rowH, bad = tg.tcpa > 0 && tg.cpa < limit;
          const tc = tg.tcpa > 0 ? tg.tcpa.toFixed(1) + ' dk' : 'geçti';
          text(g, `${tg.name}  CPA ${tg.cpa.toFixed(2)}  TCPA ${tc}`, I.x + 10, y, fs, bad ? '#ff8a70' : '#8fffb0', 'left', 700);
        });
        // rudder bar
        const by = I.y + I.h - 16, bw = I.w - 40;
        rr(g, I.x + 20, by - 6, bw, 12, 6); g.fillStyle = '#122'; g.fill();
        g.fillStyle = rud >= 0 ? C.green : C.red;
        g.fillRect(I.x + 20 + bw / 2, by - 4, rud * bw / 2, 8);
        text(g, 'DÜMEN', I.x + 20 + bw / 2, by - 14, 11, C.dim);
        fxs.draw(g);
        wx.draw(g, W, H);
        if (portWarn > 0) { g.save(); g.globalAlpha = portWarn; hint(g, W, 'COLREG: İSKELEYE DÖNME!', 20, '#ff6b5b'); g.restore(); }
        else hint(g, W, fog ? 'SİS · Kural 19 · SANCAĞA DÖN' : 'Kural 14/15 · SANCAĞA DÖN', 20);
        if (endT > 0) banner(g, W, H, ok ? 'GÜVENLE GEÇİLDİ' : 'ÇOK YAKIN!', ok ? '#8fffb0' : '#ff8a70');
      },
      onPointer(type, x) {
        if (type === 'down') dragX = x;
        else if (type === 'move' && dragX !== null) { rud = clamp(rud + (x - dragX) / 90, -1, 1); dragX = x; }
        else if (type === 'up') dragX = null;
      },
      onButton(name, down) { if (name === 'L') btnL = down; if (name === 'R') btnR = down; if (down) ctx.sfx('click'); },
      onKey(code, down) { if (code === 'ArrowLeft' || code === 'KeyA') keyL = down; if (code === 'ArrowRight' || code === 'KeyD') keyR = down; },
      timeout() {
        const okk = minR >= limit * 0.8 && portPen < 0.2 && !T.some((tg) => tg.tcpa > 0 && tg.cpa < limit);
        finish(game, ctx, okk, clamp(0.25 + 0.75 * clamp(minR / limit, 0, 1) - portPen, 0.05, 1), 'en yakın ' + minR.toFixed(2) + ' nm');
      },
    };
    return game;
  },
};
