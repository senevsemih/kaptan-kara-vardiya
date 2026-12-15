// co2Valves — fixed CO2 release into a heating hold, in the correct order:
// 1) close that hold's ventilation flaps/fans, 2) muster & count all crew, 3) open the release cabinet (alarm),
// 4) open the right hold's distribution valve, 5) hold the main release lever.
// params: { hold?: 1..4 (default random 2..4), crew?: n (default 6) }
import { C, clamp, TAU, hit, rr, vgrad, backdrop, panel, text, button, fx, weather, finish, banner, hint } from './_evkit.js';

const NAMES = ['KPT', '1.Z', 'BŞM', 'AŞÇ', 'LOS', 'UMT', '2.M', 'YAĞ'];

export default {
  id: 'co2Valves',
  title: 'CO₂ boşaltma',
  help: 'Sırayla: havalandırmayı kapat, tayfayı say, dolabı aç, doğru ambar vanası, ana kolu basılı tut.',
  duration: 38,
  cat: 'drill',
  create(ctx) {
    const p = ctx.params || {}, d = ctx.diff || 0;
    let W = ctx.W || 360, H = ctx.H || 520;
    const target = p.hold || ctx.pick([2, 3, 4]);
    const nCrew = clamp(p.crew || 6, 3, 8);
    const fxs = fx(), wx = weather(ctx);
    const vents = [0, 1, 2, 3].map(() => ({ open: true, anim: 1 }));
    const crew = [];
    for (let i = 0; i < nCrew; i++) {
      const away = i >= Math.ceil(nCrew / 2);
      crew.push({ name: NAMES[i % NAMES.length], st: away ? 'away' : 'here', eta: away ? ctx.rand(2, 5 + d * 5) : 0, pop: 0 });
    }
    let cabinet = false, valve = 0, lever = 0, leverHeld = false, leverId = null, released = false;
    let mistakes = 0, t = 0, endT = -1, alarmT = 0, err = '', errT = 0, valveAnim = [0, 0, 0, 0, 0];

    const ventOk = () => !vents[target - 1].open;
    const crewOk = () => crew.every((c) => c.st === 'counted');
    const stepNo = () => (!ventOk() || !crewOk() ? (ventOk() ? 1 : 0) : !cabinet ? 2 : valve !== target ? 3 : released ? 5 : 4);

    function layout() {
      const land = W > H * 1.3, top = 44, gap = 8;
      let Z;
      if (land) {
        const cw = (W - gap * 3) / 2, rh = (H - top - gap * 3) / 2;
        Z = [[gap, top + gap], [gap, top + gap * 2 + rh], [gap * 2 + cw, top + gap], [gap * 2 + cw, top + gap * 2 + rh]].map(([x, y]) => ({ x, y, w: cw, h: rh }));
      } else {
        const hs = [0.2, 0.22, 0.34, 0.24], tot = H - top - gap * 5;
        let y = top + gap;
        Z = hs.map((k) => { const z = { x: gap, y, w: W - gap * 2, h: tot * k }; y += tot * k + gap; return z; });
      }
      const A = Z[0], B = Z[1], Cc = Z[2], D = Z[3];
      const vw = Math.min(70, (A.w - 20) / 4 - 6);
      const ventB = vents.map((_, i) => ({ x: A.x + 10 + i * (A.w - 20) / 4 + ((A.w - 20) / 4 - vw) / 2, y: A.y + 24, w: vw, h: Math.max(44, A.h - 32) }));
      const cs = Math.min(48, (B.w - 20) / nCrew - 4);
      const crewB = crew.map((_, i) => ({ x: B.x + 10 + i * (B.w - 20) / nCrew + ((B.w - 20) / nCrew - cs) / 2, y: B.y + 24 + (B.h - 24 - cs) / 2, w: cs, h: Math.max(44, cs) }));
      const cab = { x: Cc.x + 10, y: Cc.y + 26, w: Math.min(110, Cc.w * 0.3), h: Math.max(44, Cc.h - 36) };
      const vx0 = cab.x + cab.w + 10, vwid = (Cc.x + Cc.w - 10 - vx0) / 4;
      const vr = clamp(Math.min(vwid, Cc.h - 40) * 0.42, 22, 36);
      const valveB = [1, 2, 3, 4].map((n, i) => ({ n, cx: vx0 + vwid * (i + 0.5), cy: Cc.y + 26 + (Cc.h - 36) / 2, r: vr }));
      const lev = { x: D.x + D.w * 0.15, y: D.y + 26, w: D.w * 0.7, h: Math.max(44, D.h - 34) };
      return { Z, ventB, crewB, cab, valveB, lev };
    }
    function mistake(msg) {
      mistakes++; err = msg; errT = 1.6;
      ctx.sfx('bad'); ctx.haptic(120); ctx.shake(5);
      if (mistakes === 2) ctx.say('Sırayla be adam, sırayla! Kitapta yazıyor!');
    }

    const game = {
      progress: 0, done: false, result: null,
      update(dt) {
        t += dt; errT = Math.max(0, errT - dt);
        fxs.update(dt); wx.update(dt);
        for (const v of vents) v.anim += ((v.open ? 1 : 0) - v.anim) * Math.min(1, dt * 10);
        for (let i = 0; i < 5; i++) valveAnim[i] += ((valve === i ? 1 : 0) - valveAnim[i]) * Math.min(1, dt * 6);
        for (const c of crew) {
          c.pop = Math.max(0, c.pop - dt * 3);
          if (c.st === 'away') { c.eta -= dt; if (c.eta <= 0) { c.st = 'here'; c.pop = 1; ctx.sfx('tap'); } }
        }
        if (cabinet && !released) { alarmT -= dt; if (alarmT <= 0) { alarmT = 1.1; ctx.sfx('alarm'); } }
        if (leverHeld && !released) {
          lever = Math.min(1, lever + dt / 1.1);
          if (Math.random() < dt * 8) ctx.sfx('ratchet');
          if (lever >= 1) {
            released = true; endT = 1.1; ctx.sfx('whoosh'); ctx.shake(6); ctx.haptic(100);
            const L = layout();
            for (const v of L.valveB) if (v.n === target) fxs.burst(v.cx, v.cy, 60, '#e8f4ff', 220, 1.3, -40, 6);
          }
        } else if (!released) lever = Math.max(0, lever - dt * 2);
        game.progress = clamp((stepNo() + (stepNo() === 4 ? lever : 0)) / 5, 0, 1);
        if (endT > 0) {
          endT -= dt;
          if (endT <= 0) finish(game, ctx, true, clamp(1 - mistakes * 0.14 - Math.max(0, t - 18) / 70, 0.3, 1), mistakes ? mistakes + ' hata' : 'kitabına uygun');
        }
      },
      draw(g, w, h) {
        W = w; H = h;
        const L = layout(), step = stepNo();
        backdrop(g, W, H, ctx, '#2a1416', '#0e0a10');
        // red rotating alarm light glow once cabinet open
        if (cabinet && !released) {
          const a = t * 6, rg = g.createRadialGradient(W / 2 + Math.cos(a) * W * 0.4, 30, 5, W / 2, 30, W * 0.7);
          rg.addColorStop(0, 'rgba(255,40,30,0.35)'); rg.addColorStop(1, 'rgba(255,40,30,0)');
          g.fillStyle = rg; g.fillRect(0, 0, W, H);
        }
        const titles = ['1 · HAVALANDIRMA', '2 · İÇTİMA SAYIMI', '3 · CO₂ DOLABI · VANA', '4 · ANA BOŞALTMA KOLU'];
        const zoneStep = [0, 1, 2, 4];
        L.Z.forEach((z, i) => {
          const doneZ = (i === 0 && ventOk()) || (i === 1 && crewOk()) || (i === 2 && valve === target && cabinet) || (i === 3 && released);
          const active = i === 2 ? step === 2 || step === 3 : zoneStep[i] === step;
          panel(g, z.x, z.y, z.w, z.h, 10, 'rgba(14,20,34,0.9)', doneZ ? C.green : active ? C.brassL : 'rgba(217,173,85,0.35)');
          text(g, titles[i] + (doneZ ? ' ✓' : ''), z.x + 10, z.y + 13, 13, doneZ ? C.green : active ? C.brassL : C.dim, 'left', 800);
        });
        // vents
        L.ventB.forEach((b, i) => {
          const v = vents[i], tg = i === target - 1;
          rr(g, b.x, b.y, b.w, b.h, 8); g.fillStyle = vgrad(g, b.x, b.y, b.w, b.h, '#3d4a5c', '#232b38'); g.fill();
          g.strokeStyle = tg ? C.amber : '#556'; g.lineWidth = tg ? 2 : 1; g.stroke();
          const cx = b.x + b.w / 2, cy = b.y + b.h * 0.42, r = Math.min(b.w, b.h) * 0.28;
          g.save(); g.translate(cx, cy); g.rotate(v.anim * t * 12);
          g.fillStyle = v.open ? '#9fb3c8' : '#5a6370';
          for (let k = 0; k < 3; k++) { g.rotate(TAU / 3); g.beginPath(); g.ellipse(r * 0.5, 0, r * 0.5, r * 0.2, 0, 0, TAU); g.fill(); }
          g.restore();
          text(g, `A${i + 1} ${v.open ? 'AÇIK' : 'KAPALI'}`, cx, b.y + b.h - 10, 11, v.open ? C.green : C.red, 'center', 800);
        });
        // crew tokens
        L.crewB.forEach((b, i) => {
          const c = crew[i], cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = b.w * 0.46 * (1 + c.pop * 0.25);
          g.save(); g.globalAlpha = c.st === 'away' ? 0.3 : 1;
          g.beginPath(); g.arc(cx, cy, r, 0, TAU);
          g.fillStyle = c.st === 'counted' ? '#2f7d4a' : '#e07b22'; g.fill();
          g.lineWidth = 2; g.strokeStyle = c.st === 'here' ? C.brassL : 'rgba(0,0,0,0.4)'; g.stroke();
          text(g, c.st === 'counted' ? '✓' : c.name, cx, cy + 1, c.st === 'counted' ? 18 : 11, '#fff', 'center', 800);
          g.restore();
          if (c.st === 'away') text(g, '…', cx, cy + r + 2, 12, C.dim);
        });
        // cabinet
        const cb = L.cab;
        button(g, cb, cabinet ? 'AÇIK' : 'DOLAP', cabinet ? 1 : step === 2 ? 1 : 0, 14, cabinet ? '#e35d4f' : undefined);
        text(g, cabinet ? 'ALARM' : 'kırık cam', cb.x + cb.w / 2, cb.y + cb.h - 12, 10, cabinet ? '#fff' : '#3a2a10');
        // distribution valves (hand wheels)
        for (const v of L.valveB) {
          const on = valveAnim[v.n];
          g.save(); g.translate(v.cx, v.cy); g.rotate(on * Math.PI * 1.5);
          g.shadowColor = v.n === valve ? C.cyan : 'rgba(0,0,0,0.5)'; g.shadowBlur = v.n === valve ? 16 : 6;
          g.strokeStyle = v.n === valve ? (v.n === target ? '#ff5a4a' : '#8a8a8a') : '#b03a2e'; g.lineWidth = 5;
          g.beginPath(); g.arc(0, 0, v.r, 0, TAU); g.stroke();
          g.lineWidth = 3;
          for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(k * TAU / 4) * v.r, Math.sin(k * TAU / 4) * v.r); g.stroke(); }
          g.restore();
          g.beginPath(); g.arc(v.cx, v.cy, v.r * 0.25, 0, TAU); g.fillStyle = C.brass; g.fill();
          text(g, 'A' + v.n, v.cx, v.cy + v.r + 9, 12, v.n === target ? C.amber : C.white, 'center', 800);
        }
        // main lever
        const lv = L.lev;
        rr(g, lv.x, lv.y, lv.w, lv.h, 10); g.fillStyle = '#1c1f26'; g.fill();
        rr(g, lv.x, lv.y, lv.w * lever, lv.h, 10); g.fillStyle = vgrad(g, lv.x, lv.y, 1, lv.h, '#ff8a6a', '#b0281c'); g.fill();
        g.strokeStyle = step === 4 ? C.brassL : '#555'; g.lineWidth = 2; rr(g, lv.x, lv.y, lv.w, lv.h, 10); g.stroke();
        text(g, released ? 'CO₂ VERİLDİ' : 'BASILI TUT · ÇEK', lv.x + lv.w / 2, lv.y + lv.h / 2, 15, '#fff', 'center', 800);
        fxs.draw(g);
        wx.draw(g, W, H);
        hint(g, W, `AMBAR ${target} KIZIŞIYOR · hata: ${mistakes}`, 20, '#ff9d6a');
        if (errT > 0) { g.save(); g.globalAlpha = clamp(errT, 0, 1); hint(g, W, err, H - 22, '#ff6b5b'); g.restore(); }
        if (released && endT > 0) banner(g, W, H, 'CO₂ AMBAR ' + target + "'E VERİLDİ", C.cyan);
      },
      onPointer(type, x, y, id) {
        if (game.done || released) return;
        const L = layout();
        if (type === 'up') { if (id === leverId) leverHeld = false; return; }
        if (type === 'move') { if (leverHeld && id === leverId && !hit(L.lev, x, y, 30)) leverHeld = false; return; }
        for (let i = 0; i < 4; i++) if (hit(L.ventB[i], x, y)) {
          if (cabinet && i === target - 1 && !vents[i].open) return mistake('Dolap açıkken havalandırma açılmaz!');
          vents[i].open = !vents[i].open; ctx.sfx('click'); ctx.haptic(15);
          if (i !== target - 1 && !vents[i].open) fxs.pop(L.ventB[i].x + L.ventB[i].w / 2, L.ventB[i].y, 'yanlış ambar', C.dim, 13);
          return;
        }
        for (let i = 0; i < crew.length; i++) if (hit(L.crewB[i], x, y)) {
          const c = crew[i];
          if (c.st === 'here') { c.st = 'counted'; c.pop = 1; ctx.sfx('tick'); fxs.pop(L.crewB[i].x + L.crewB[i].w / 2, L.crewB[i].y, crew.filter((k) => k.st === 'counted').length + '/' + nCrew, C.green, 16); }
          return;
        }
        if (hit(L.cab, x, y)) {
          if (cabinet) return;
          if (!ventOk()) return mistake('Önce ambar ' + target + ' havalandırması!');
          if (!crewOk()) return mistake('Tayfa eksik! Adam içeride olabilir!');
          cabinet = true; alarmT = 0; ctx.sfx('metal'); ctx.haptic(40);
          return;
        }
        for (const v of L.valveB) if ((x - v.cx) ** 2 + (y - v.cy) ** 2 <= (v.r + 12) ** 2) {
          if (!cabinet) return mistake('Önce dolabı aç, alarm çalsın!');
          if (v.n !== target) { valve = 0; ctx.say('Ambar ' + v.n + ' mi? Yanan ' + target + ', uyan!'); return mistake('Yanlış ambar vanası!'); }
          valve = v.n; ctx.sfx('metal'); ctx.haptic(30);
          return;
        }
        if (hit(L.lev, x, y)) {
          if (stepNo() < 4) return mistake(valve !== target && cabinet ? 'Önce doğru ambar vanası!' : 'Sırayı atladın!');
          if (!leverHeld) ctx.sfx('ratchet');
          leverHeld = true; leverId = id;
        }
      },
      timeout() { finish(game, ctx, false, clamp(stepNo() / 5 * 0.6, 0, 0.6), 'CO₂ verilemedi'); },
    };
    return game;
  },
};
