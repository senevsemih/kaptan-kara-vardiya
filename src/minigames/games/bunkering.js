// Rotterdam bunkering from a barge: route the fuel flow into the ship's tanks by opening/closing
// tank valves, bring every tank into the target band (~85–95%), then close the manifold.
// Any tank over 100% = oil spill = fail (alarm sounds from 95%).
// params: { tanks?: 3|4, target?: 0.9, band?: 0.06, rate?: number (base fill rate, tank-fractions/s) }
import { C, clamp, TAU, hit, rr, vgrad, backdrop, panel, text, button, fx, weather, finish, banner, hint } from './_evkit.js';

export default {
  id: 'bunkering',
  title: 'Yakıt ikmali (bunker)',
  help: 'Vanalara dokun, akışı yönlendir; tankları yeşil banda getir, taşırma! Sonra manifoldu kapat.',
  duration: 40,
  cat: 'engine',
  create(ctx) {
    const P = ctx.params || {};
    const d = ctx.diff || 0;
    const n = P.tanks || (d < 0.35 ? 3 : 4);
    const target = P.target || 0.9, band = P.band || (0.07 - d * 0.02);
    const names = ['1 İS', '1 SC', '2 İS', '2 SC'];
    const tanks = [];
    for (let i = 0; i < n; i++) tanks.push({ name: names[i], lvl: ctx.rand(0.08, 0.35), cap: ctx.rand(0.75, 1.25), open: i === 0, warn: 0, flash: 0 });
    const spillAt = d < 0.3 ? 1.03 : 1.0;
    let W = ctx.W || 360, H = ctx.H || 520;
    let t = 0, rate = 0, end = 0, endMsg = '', endOk = false, alarmT = 0, said = false;
    const F = fx(), WX = weather(ctx);
    const L = {};
    function layout() {
      const land = W > H * 1.3;
      const top = 70, bottom = H - 70;
      L.tanks = [];
      if (land || n <= 3) {
        const cols = n, gap = 14, w = Math.min(130, (W - 40 - gap * (cols - 1)) / cols);
        const x0 = (W - (w * cols + gap * (cols - 1))) / 2;
        const h = bottom - top - 64;
        for (let i = 0; i < n; i++) L.tanks.push({ x: x0 + i * (w + gap), y: top + 6, w, h, v: { x: x0 + i * (w + gap) + w / 2 - 30, y: top + h + 12, w: 60, h: 46 } });
      } else {
        const gap = 14, w = Math.min(150, (W - 40 - gap) / 2), h = (bottom - top - 2 * 58 - gap) / 2;
        const x0 = (W - (w * 2 + gap)) / 2;
        for (let i = 0; i < n; i++) {
          const c = i % 2, r = (i / 2) | 0;
          const y = top + r * (h + 58 + gap);
          L.tanks.push({ x: x0 + c * (w + gap), y, w, h, v: { x: x0 + c * (w + gap) + w / 2 - 30, y: y + h + 8, w: 60, h: 46 } });
        }
      }
      L.mani = { x: W / 2 - 110, y: H - 58, w: 220, h: 48 };
    }
    layout();
    const inBand = (tk) => Math.abs(tk.lvl - target) <= band;
    function score() {
      let s = 0;
      for (const tk of tanks) s += clamp(1 - Math.abs(tk.lvl - target) / 0.5, 0, 1) ** 2;
      return s / n;
    }
    function close(ok, msg) { if (end) return; end = 0.9; endOk = ok; endMsg = msg; }
    const game = {
      progress: 0, done: false, result: null,
      update(dt) {
        WX.update(dt); F.update(dt);
        if (game.done) return;
        if (end) { end -= dt; if (end <= 0) finish(game, ctx, endOk, endOk ? 0.4 + 0.6 * score() : score() * 0.3, endMsg); return; }
        t += dt;
        rate = (P.rate || 0.05 + d * 0.05) * (1 + Math.min(t, 20) / 12);
        const open = tanks.filter(k => k.open);
        let alarm = false;
        for (const tk of tanks) {
          tk.flash = Math.max(0, tk.flash - dt * 3);
          if (tk.open) tk.lvl += rate / open.length / tk.cap * dt;
          if (tk.lvl > 0.95) alarm = true;
          if (tk.lvl > spillAt) {
            const r = L.tanks[tanks.indexOf(tk)];
            F.burst(r.x + r.w / 2, r.y, 40, '#2a2a18', 160, 1.2, 300, 5);
            ctx.shake(12); ctx.sfx('alarm');
            close(false, 'Denize yakıt taştı! Rotterdam liman polisi geliyor.');
            return;
          }
        }
        if (alarm) { alarmT -= dt; if (alarmT <= 0) { ctx.sfx('alarm'); ctx.haptic(40); alarmT = 0.8; if (!said) { said = true; ctx.say('Taşıyor lan! Vanayı kapat!'); } } }
        game.progress = clamp(tanks.reduce((a, k) => a + Math.min(k.lvl, target) / target, 0) / n, 0, 1);
      },
      draw(g, w, h) {
        W = w; H = h; layout();
        backdrop(g, W, H, ctx, ctx.night ? '#06101e' : '#203a52', ctx.night ? '#02060c' : '#0e1c2c');
        // header pipe from barge
        const py = 54;
        g.fillStyle = vgrad(g, 0, py - 7, 1, 14, '#9aa6b2', '#3c4a58'); g.fillRect(0, py - 7, W, 14);
        g.fillStyle = C.rust; g.fillRect(0, py - 18, 28, 36);
        text(g, 'MAVNA', 14, py + 26, 11, C.dim);
        const open = tanks.filter(k => k.open).length;
        hint(g, W, open ? `Akış ${(rate * 600).toFixed(0)} m³/h  •  açık vana: ${open}` : 'Pompa basınçta — bir vana aç!', 18, open ? C.brassL : C.amber);
        for (let i = 0; i < n; i++) {
          const tk = tanks[i], r = L.tanks[i];
          // drop pipe
          g.fillStyle = '#56636f'; g.fillRect(r.x + r.w / 2 - 4, py, 8, r.y - py + 4);
          if (tk.open && !end) {
            g.fillStyle = 'rgba(40,30,10,0.9)';
            for (let k = 0; k < 4; k++) g.fillRect(r.x + r.w / 2 - 2, py + ((t * 120 + k * 9) % (r.y - py)), 4, 5);
          }
          panel(g, r.x, r.y, r.w, r.h, 10, 'rgba(18,30,46,0.95)', tk.lvl > 0.95 ? C.red : C.steel);
          const fh = (r.h - 8) * clamp(tk.lvl, 0, 1.05);
          g.save(); rr(g, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 8); g.clip();
          g.fillStyle = vgrad(g, 0, r.y + r.h - fh, 1, fh, '#3d3520', '#120e06');
          g.fillRect(r.x + 4, r.y + r.h - 4 - fh, r.w - 8, fh);
          g.fillStyle = 'rgba(255,220,140,0.25)';
          g.fillRect(r.x + 4, r.y + r.h - 4 - fh, r.w - 8, 2);
          g.restore();
          // target band
          const by = (v) => r.y + r.h - 4 - (r.h - 8) * v;
          g.fillStyle = 'rgba(79,208,122,0.22)'; g.fillRect(r.x + 2, by(target + band), r.w - 4, by(target - band) - by(target + band));
          g.strokeStyle = C.green; g.lineWidth = 1.5; g.setLineDash([5, 4]);
          g.beginPath(); g.moveTo(r.x + 2, by(target)); g.lineTo(r.x + r.w - 2, by(target)); g.stroke(); g.setLineDash([]);
          g.strokeStyle = C.red; g.beginPath(); g.moveTo(r.x + 2, by(0.95)); g.lineTo(r.x + r.w - 2, by(0.95)); g.stroke();
          // ticks
          g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1;
          for (let k = 1; k < 10; k++) { g.beginPath(); g.moveTo(r.x + 4, by(k / 10)); g.lineTo(r.x + 12, by(k / 10)); g.stroke(); }
          text(g, tk.name, r.x + r.w / 2, r.y + 16, 13, C.dim);
          text(g, `%${Math.round(tk.lvl * 100)}`, r.x + r.w / 2, r.y + 36, 18, tk.lvl > 0.95 ? C.red : inBand(tk) ? C.green : C.white, 'center', 800);
          if (tk.lvl > 0.95 && (t * 4 | 0) % 2) { g.strokeStyle = C.red; g.lineWidth = 3; rr(g, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12); g.stroke(); }
          // valve wheel
          const v = r.v, cx = v.x + v.w / 2, cy = v.y + v.h / 2;
          g.save(); g.translate(cx, cy); g.rotate(tk.open ? 0.8 : 0);
          g.shadowColor = tk.open ? C.green : 'rgba(0,0,0,0.5)'; g.shadowBlur = tk.open ? 14 : 6;
          g.strokeStyle = tk.open ? C.green : C.red; g.lineWidth = 5;
          g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.stroke();
          g.lineWidth = 3;
          for (let k = 0; k < 3; k++) { const a = k * TAU / 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 18, Math.sin(a) * 18); g.stroke(); }
          g.restore();
          text(g, tk.open ? 'AÇIK' : 'KAPALI', cx + 34, cy, 11, tk.open ? C.green : C.red, 'left', 700);
          if (tk.flash) { g.fillStyle = `rgba(255,240,200,${tk.flash * 0.3})`; g.beginPath(); g.arc(cx, cy, 26, 0, TAU); g.fill(); }
        }
        const allOk = tanks.every(inBand);
        button(g, L.mani, 'MANİFOLDU KAPAT', allOk ? 1 : 0, 15, allOk ? '#9be0a8' : null);
        F.draw(g);
        WX.draw(g, W, H);
        if (end) banner(g, W, H, endOk ? 'İKMAL TAMAM' : endMsg.startsWith('Denize') ? 'YAKIT TAŞTI!' : 'EKSİK DOLUM', endOk ? C.green : C.red);
      },
      onPointer(type, x, y) {
        if (type !== 'down' || end || game.done) return;
        for (let i = 0; i < n; i++) {
          if (hit(L.tanks[i].v, x, y, 8) || hit(L.tanks[i], x, y)) {
            const tk = tanks[i]; tk.open = !tk.open; tk.flash = 1;
            ctx.sfx('ratchet'); ctx.haptic(15);
            F.pop(L.tanks[i].v.x + 30, L.tanks[i].v.y - 4, tk.open ? 'AÇ' : 'KAPA', tk.open ? C.green : C.red, 14);
            return;
          }
        }
        if (hit(L.mani, x, y)) {
          for (const tk of tanks) tk.open = false;
          ctx.sfx('metal');
          const ok = tanks.every(inBand);
          if (ok) { F.burst(W / 2, H - 40, 30, C.brassL, 150); close(true, 'Bunker tamam, makbuz imzalandı.'); }
          else if (tanks.every(k => k.lvl >= target - band * 2.5)) close(true, 'Biraz eksik ama idare eder.');
          else { ctx.sfx('bad'); F.pop(W / 2, H - 70, 'Tanklar dolmadı!', C.red, 16); ctx.shake(3); }
        }
      },
      timeout() {
        const ok = tanks.every(inBand);
        finish(game, ctx, ok, score() * (ok ? 1 : 0.6), ok ? 'Son anda tamam.' : 'İkmal yarım kaldı.');
      },
    };
    return game;
  },
};
