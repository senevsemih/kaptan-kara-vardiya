// pumpOut — Biscay storm: green seas flood the forepeak and holds. Line up suction valves and run the
// bilge/ballast pump; close a valve once its compartment is dry or the pump loses suction and trips.
// params: { tanks?: 3|4, inflow?: number (base level/s), length?: seconds of survival (default 28) }
import { C, clamp, TAU, hit, rr, vgrad, backdrop, panel, text, button, gauge, fx, weather, finish, banner, hint } from './_evkit.js';

const NAMES = ['BAŞ PİK', 'AMBAR 1', 'AMBAR 2', 'MAKİNE'];

export default {
  id: 'pumpOut',
  title: 'Sintine tahliye',
  help: 'Dolan bölmenin vanasını aç, pompayı çalıştır; kuruyunca vanayı kapat.',
  duration: 30,
  cat: 'storm',
  create(ctx) {
    const P = ctx.params || {};
    const d = ctx.diff || 0;
    const storm = ctx.weather === 'storm' ? 1.2 : 1;
    const n = clamp(P.tanks || (d > 0.5 ? 4 : 3), 2, 4);
    const base = (typeof P.inflow === 'number' ? P.inflow : (0.022 + 0.026 * d) * (P.inflow === 'waves' ? 1.15 : 1)) * storm;
    const cap = n * base * 1.6 + 0.09;
    const LEN = P.length || 28;
    const floodLimit = 7 + (1 - d) * 8;
    let W = ctx.W || 360, H = ctx.H || 520;
    const tanks = [];
    for (let i = 0; i < n; i++) tanks.push({ lvl: 0.15 + Math.random() * 0.3, open: false, surge: 0, flash: 0 });
    let pumpOn = false, heat = 0, trip = 0, trips = 0, t = 0, flood = 0, lvlSum = 0, end = 0, nextSea = 2.5, roll = 0;
    let said = false;
    const F = fx(), wx = weather(ctx);
    let L = null;
    function layout() {
      const land = W > H * 1.3;
      const hullX = W * 0.05, hullW = W * 0.9;
      const hullY = land ? H * 0.17 : H * 0.15, hullH = land ? H * 0.42 : H * 0.36;
      const cw = hullW / n;
      const comps = tanks.map((_, i) => ({ x: hullX + cw * i + 4, y: hullY + 18, w: cw - 8, h: hullH - 26 }));
      const vr = Math.max(24, Math.min(34, cw * 0.28));
      const valves = comps.map((c) => ({ x: c.x + c.w / 2 - vr, y: hullY + hullH + 14, w: vr * 2, h: vr * 2, r: vr }));
      const by = hullY + hullH + 14 + vr * 2 + 12;
      const pump = land ? { x: W * 0.36, y: by, w: W * 0.28, h: Math.max(46, H - by - 10) } : { x: W * 0.08, y: by, w: W * 0.5, h: Math.min(70, H - by - 12) };
      const gR = land ? Math.min(40, (H - by) * 0.42) : Math.min(42, (H - by) * 0.4);
      const gaugeP = land ? { x: W * 0.78, y: by + (H - by) / 2 } : { x: W * 0.78, y: by + pump.h / 2 };
      return { land, hullX, hullY, hullW, hullH, comps, valves, pump, gR: Math.max(20, gR), gaugeP };
    }
    function toggleValve(i) {
      if (game.done || end) return;
      tanks[i].open = !tanks[i].open;
      ctx.sfx('metal'); ctx.haptic(15);
      const v = L && L.valves[i];
      if (v) F.burst(v.x + v.r, v.y + v.r, 8, C.brassL, 90, 0.4, 0, 2);
    }
    function togglePump() {
      if (game.done || end) return;
      if (trip > 0) { ctx.sfx('bad'); return; }
      pumpOn = !pumpOn; ctx.sfx(pumpOn ? 'ratchet' : 'click'); ctx.haptic(25);
    }
    function score() {
      const avg = t > 0 ? lvlSum / t : 0.5;
      return clamp(1 - avg * 0.7 - (flood / floodLimit) * 0.4 - trips * 0.08, 0, 1);
    }
    function wrap(ok) {
      end = 0.9;
      game._ok = ok;
      if (ok) ctx.sfx('ok');
    }
    const game = {
      progress: 0, done: false, result: null,
      update(dt) {
        wx.update(dt); F.update(dt);
        if (end) { end -= dt; if (end <= 0) finish(game, ctx, game._ok, game._ok ? score() : score() * 0.5, game._ok ? 'Bölmeler kuru.' : 'Su bastı.'); return; }
        t += dt; roll += dt;
        game.progress = clamp(t / LEN, 0, 1);
        nextSea -= dt;
        if (nextSea <= 0) {
          nextSea = (3.2 - d * 1.2) * (0.7 + Math.random() * 0.6) / storm;
          const k = Math.floor(Math.random() * n);
          tanks[k].surge = 1.4; tanks[k].flash = 1;
          ctx.sfx('splash'); ctx.shake(4 + d * 4); ctx.haptic(40);
          if (L) { const c = L.comps[k]; F.burst(c.x + c.w / 2, L.hullY + 4, 22, C.foam, 160, 0.8, 300, 3); }
        }
        let suck = 0, airy = 0;
        for (const tk of tanks) if (tk.open) { suck++; if (tk.lvl < 0.03) airy++; }
        const pumping = pumpOn && trip <= 0;
        for (const tk of tanks) {
          tk.flash = Math.max(0, tk.flash - dt * 2);
          let inn = base * (0.7 + 0.3 * Math.sin(roll * 1.3 + tanks.indexOf(tk)));
          if (tk.surge > 0) { tk.surge -= dt; inn += 0.12 + d * 0.06; }
          let out = pumping && tk.open && suck ? cap / suck : 0;
          tk.lvl = clamp(tk.lvl + (inn - out) * dt, 0, 1);
          if (tk.lvl >= 1) flood += dt;
          lvlSum += tk.lvl * dt / n;
        }
        if (trip > 0) { trip -= dt; heat = Math.max(0, heat - dt * 0.4); }
        else if (pumping && (suck === 0 || airy > 0)) {
          heat += dt * (0.45 + 0.25 * d);
          if (heat >= 1) {
            trip = 2.5; trips++; pumpOn = false; heat = 0.8;
            ctx.sfx('alarm'); ctx.shake(6); ctx.haptic(120);
            if (L) F.pop(L.pump.x + L.pump.w / 2, L.pump.y, 'POMPA ATTI!', C.red, 20);
            if (!said) { said = true; ctx.say('Pompa hava yaptı, kuru çalıştırdık lan!'); }
          }
        } else heat = Math.max(0, heat - dt * 0.3);
        if (flood > floodLimit) return wrap(false);
        if (t >= LEN) wrap(true);
      },
      draw(g, w, h) {
        W = w; H = h; L = layout();
        backdrop(g, W, H, ctx, ctx.night ? '#040a14' : '#1b2b3c', '#081420');
        const lean = Math.sin(roll * 0.9) * (0.04 + d * 0.03) * storm;
        // hull cross-section (side profile)
        g.save();
        g.translate(W / 2, L.hullY + L.hullH / 2); g.rotate(lean); g.translate(-W / 2, -(L.hullY + L.hullH / 2));
        g.beginPath();
        g.moveTo(L.hullX, L.hullY); g.lineTo(L.hullX + L.hullW, L.hullY);
        g.lineTo(L.hullX + L.hullW - 6, L.hullY + L.hullH); g.lineTo(L.hullX + 30, L.hullY + L.hullH);
        g.quadraticCurveTo(L.hullX - 6, L.hullY + L.hullH * 0.5, L.hullX, L.hullY); g.closePath();
        g.fillStyle = vgrad(g, 0, L.hullY, 1, L.hullH, '#3a4d63', '#1d2a38'); g.fill();
        g.strokeStyle = C.rust; g.lineWidth = 3; g.stroke();
        tanks.forEach((tk, i) => {
          const c = L.comps[i];
          rr(g, c.x, c.y, c.w, c.h, 6); g.fillStyle = '#0d1824'; g.fill();
          const wy = c.y + c.h * (1 - tk.lvl);
          g.save(); rr(g, c.x, c.y, c.w, c.h, 6); g.clip();
          const danger = tk.lvl > 0.8;
          g.fillStyle = vgrad(g, 0, wy, 1, c.h, danger ? '#3a7fa8' : '#2f6f9a', '#0c2a44');
          g.beginPath(); g.moveTo(c.x, c.y + c.h);
          for (let x = 0; x <= c.w; x += 6) g.lineTo(c.x + x, wy + Math.sin(x * 0.15 + roll * 4 + i) * 3 + lean * (x - c.w / 2) * -0.6);
          g.lineTo(c.x + c.w, c.y + c.h); g.closePath(); g.fill();
          if (tk.flash > 0) { g.fillStyle = `rgba(230,240,255,${tk.flash * 0.35})`; g.fillRect(c.x, c.y, c.w, c.h); }
          if (tk.open && pumpOn && trip <= 0 && tk.lvl > 0.03) {
            for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(200,230,255,0.5)'; g.beginPath(); g.arc(c.x + c.w / 2 + Math.sin(roll * 7 + k) * 8, c.y + c.h - ((roll * 60 + k * 15) % (c.h * tk.lvl + 1)), 2, 0, TAU); g.fill(); }
          }
          g.restore();
          rr(g, c.x, c.y, c.w, c.h, 6); g.strokeStyle = danger ? C.red : C.steel; g.lineWidth = danger ? 3 : 2; g.stroke();
          text(g, NAMES[(n === 3 ? [0, 1, 2] : [0, 1, 2, 3])[i]], c.x + c.w / 2, c.y + 12, Math.min(13, c.w / 6), C.dim);
          text(g, Math.round(tk.lvl * 100) + '%', c.x + c.w / 2, c.y + c.h / 2, Math.min(22, c.w / 3.5), danger ? C.red : C.white, 'center', 800);
        });
        g.restore();
        // suction lines to the pump
        g.strokeStyle = '#5a4a32'; g.lineWidth = 5;
        const py = L.pump.y - 6;
        g.beginPath(); g.moveTo(L.valves[0].x + L.valves[0].r, py); g.lineTo(L.valves[n - 1].x + L.valves[n - 1].r, py); g.stroke();
        L.valves.forEach((v, i) => {
          const tk = tanks[i], cx = v.x + v.r, cy = v.y + v.r;
          g.strokeStyle = tk.open ? C.cyan : '#5a4a32'; g.lineWidth = 5;
          g.beginPath(); g.moveTo(cx, L.hullY + L.hullH - 4); g.lineTo(cx, cy - v.r); g.moveTo(cx, cy + v.r); g.lineTo(cx, py); g.stroke();
          g.save(); g.translate(cx, cy); g.rotate(tk.open ? Math.PI / 4 : 0);
          g.shadowColor = tk.open ? C.cyan : 'rgba(0,0,0,0.5)'; g.shadowBlur = tk.open ? 14 : 6;
          g.beginPath(); g.arc(0, 0, v.r * 0.9, 0, TAU); g.strokeStyle = tk.open ? C.green : C.red; g.lineWidth = 6; g.stroke();
          g.shadowBlur = 0;
          g.strokeStyle = C.brass; g.lineWidth = 3;
          for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * v.r * 0.85, Math.sin(a) * v.r * 0.85); g.stroke(); }
          g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fillStyle = C.brassL; g.fill();
          g.restore();
          text(g, tk.open ? 'AÇIK' : 'KAPALI', cx, v.y - 2 + v.r * 2 + 10, 11, tk.open ? C.green : C.dim, 'center', 700);
          if (tk.open && tk.lvl < 0.03 && pumpOn) text(g, 'HAVA!', cx, cy, 13, C.amber, 'center', 900);
        });
        const pl = trip > 0 ? 'POMPA ATIK ' + trip.toFixed(1) : pumpOn ? 'POMPA ÇALIŞIYOR' : 'POMPAYI ÇALIŞTIR';
        button(g, L.pump, pl, trip > 0 ? -1 : pumpOn ? 1 : 0, L.pump.w < 170 ? 13 : 15, pumpOn ? '#9be3b0' : null);
        gauge(g, L.gaugeP.x, L.gaugeP.y, L.gR, heat, 'ISI', [[0, 0.6, C.green], [0.6, 0.85, C.amber], [0.85, 1, C.red]]);
        hint(g, W, flood > 0 ? 'Su taşıyor! ' + Math.max(0, floodLimit - flood).toFixed(1) + ' sn' : 'Yeşil deniz geliyor — vanaları idare et', 14, flood > 0 ? C.red : C.brassL);
        F.draw(g); wx.draw(g, W, H);
        if (end || game.done) banner(g, W, H, game._ok ? 'KURU KALDIK!' : 'BÖLME DOLDU', game._ok ? C.green : C.red);
      },
      onPointer(type, x, y) {
        if (type !== 'down' || !L) return;
        for (let i = 0; i < n; i++) if (hit(L.valves[i], x, y, 6)) return toggleValve(i);
        for (let i = 0; i < n; i++) if (hit(L.comps[i], x, y)) return toggleValve(i);
        if (hit(L.pump, x, y, 4)) togglePump();
      },
      onKey(code, down) {
        if (!down) return;
        const m = /^Digit([1-4])$/.exec(code);
        if (m && +m[1] <= n) toggleValve(+m[1] - 1);
        if (code === 'Space' || code === 'Enter') togglePump();
      },
      timeout() { if (!game.done) finish(game, ctx, flood <= floodLimit, score(), 'Vardiya bitti.'); },
    };
    return game;
  },
};
