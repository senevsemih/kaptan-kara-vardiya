// lifebuoyThrow — Umut is in the water. Drag back from the lifebuoy (slingshot), release to throw;
// the wind (flag + arrow) drifts the ring in flight. Land it within reach, then haul him in with taps.
// params: { throws?: number (default 5→3 by diff), wind?: px/s at 360px width (signed), haul?: taps needed }
import { C, clamp, TAU, rr, vgrad, backdrop, text, fx, weather, seaBand, finish, banner, hint, dist } from './_evkit.js';

export default {
  id: 'lifebuoyThrow',
  title: 'Can simidi at',
  help: 'Ekranda parmağını geri çek (sapan gibi), nişan al, bırak. Rüzgârı hesaba kat; tutunca hızlı dokunup çek.',
  duration: 35,
  cat: 'drill',
  create(ctx) {
    const P = ctx.params || {};
    const d = ctx.diff || 0;
    const storm = ctx.weather === 'storm' ? 1.4 : 1;
    let W = ctx.W || 360, H = ctx.H || 520;
    const F = fx(), wx = weather(ctx);
    const maxThrows = P.throws || Math.round(5 - d * 2);
    let throws = maxThrows;
    const windBase = typeof P.wind === 'number' ? P.wind : (Math.random() < 0.5 ? -1 : 1) * (18 + d * 45) * storm;
    let wind = windBase;
    const needHaul = P.haul || Math.round(7 + d * 5);
    // Umut position in unit coords (u across, v depth: 0 = far, 1 = near ship)
    const um = { u: 0.3 + Math.random() * 0.4, v: 0.35, vu: (Math.random() < 0.5 ? -1 : 1) * 0.03 };
    let t = 0, end = 0, ok = false, stage = 0, drag = null, buoy = null, haul = 0, haulPulse = 0, said = false;
    function L() {
      const top = H * (W > H * 1.3 ? 0.12 : 0.16), deck = H - Math.max(70, H * 0.17);
      const by = deck + Math.min(36, (H - deck) * 0.5);
      return { top, deck, bx: W / 2, by, k: (by - top) / (Math.min(W, H) * 0.3), maxPull: Math.min(W, H) * 0.36 };
    }
    function pull() {
      const l = L();
      let dx = drag.x - drag.sx, dy = drag.y - drag.sy;
      const m = Math.hypot(dx, dy);
      if (m > l.maxPull) { dx *= l.maxPull / m; dy *= l.maxPull / m; }
      return { dx, dy, vx: -dx * l.k, vy: -dy * l.k, l };
    }
    function umXY() {
      const l = L();
      return { x: W * (0.1 + um.u * 0.8), y: l.top + (l.deck - l.top) * um.v, s: 0.6 + um.v * 0.7 };
    }
    function score() { return clamp(1 - (maxThrows - throws - 1) * 0.15 - Math.max(0, t - 20) * 0.01, 0.2, 1); }
    function wrap(good) { ok = good; end = 1; ctx.sfx(good ? 'ok' : 'bad'); }
    const game = {
      progress: 0, done: false, result: null,
      update(dt) {
        wx.update(dt); F.update(dt);
        if (end) { end -= dt; if (end <= 0) finish(game, ctx, ok, ok ? score() : 0.2, ok ? 'Umut simide tutundu.' : 'Simitler bitti.'); return; }
        t += dt;
        wind = windBase * (1 + 0.25 * Math.sin(t * 0.7));
        if (stage === 0) {
          um.u = clamp(um.u + (um.vu + Math.sin(t * 0.5) * 0.02 + wind / W * 0.15) * dt, 0.05, 0.95);
          if (um.u <= 0.05 || um.u >= 0.95) um.vu = -um.vu;
          um.v = clamp(um.v - dt * 0.006 * (0.5 + d), 0.12, 0.8);
        }
        if (buoy) {
          buoy.k += dt / buoy.T;
          if (buoy.k < 1) {
            buoy.x = buoy.x0 + (buoy.x1 - buoy.x0) * buoy.k + wind * buoy.T * buoy.k * buoy.k;
            buoy.y = buoy.y0 + (buoy.y1 - buoy.y0) * buoy.k;
            buoy.z = Math.sin(buoy.k * Math.PI) * 70;
          } else if (!buoy.landed) {
            buoy.landed = true; buoy.z = 0;
            ctx.sfx('splash'); F.burst(buoy.x, buoy.y, 18, C.foam, 120, 0.7, 260, 3);
            const p = umXY();
            const reach = 34 * p.s + 10 * (1 - d);
            if (dist(buoy.x, buoy.y, p.x, p.y) < reach) {
              stage = 1; ctx.sfx('rope'); ctx.haptic(40);
              F.pop(p.x, p.y - 34, 'TUTTU!', C.green, 26);
              buoy.x = p.x; buoy.y = p.y;
            } else {
              throws--;
              ctx.sfx('bad'); ctx.haptic(20);
              F.pop(buoy.x, buoy.y - 24, Math.round(dist(buoy.x, buoy.y, p.x, p.y)) + ' px kaçtı', C.amber, 16);
              if (!said) { said = true; ctx.say('Rüzgâr, kahrolası rüzgâr! Bir daha!'); }
              buoy.retrieve = 0.9;
            }
          } else if (buoy.retrieve != null) {
            buoy.retrieve -= dt;
            if (buoy.retrieve <= 0) { buoy = null; if (throws <= 0) wrap(false); }
          }
        }
        if (stage === 1) {
          haulPulse = Math.max(0, haulPulse - dt * 3);
          um.v = clamp(um.v + dt * 0.01, 0, 1);
          if (haul >= needHaul) wrap(true);
        }
        game.progress = clamp(stage === 0 ? (maxThrows - throws) / maxThrows * 0.3 : 0.5 + haul / needHaul * 0.5, 0, 1);
      },
      draw(g, w, h) {
        W = w; H = h;
        const l = L();
        backdrop(g, W, H, ctx, ctx.night ? '#040a16' : ctx.weather === 'fog' ? '#8592a0' : '#7fa9cc', ctx.night ? '#0a1830' : '#3c6a90');
        seaBand(g, W, H, l.top, t, ctx.night, 3 + storm * 2);
        // wind flag on a mast at the side
        const fx0 = W - 34, fy0 = l.top - 8;
        g.strokeStyle = '#ccc'; g.lineWidth = 3; g.beginPath(); g.moveTo(fx0, fy0 + 40); g.lineTo(fx0, fy0 - 30); g.stroke();
        const dir = Math.sign(wind) || 1, len = 18 + Math.abs(wind) * 0.35;
        g.fillStyle = C.red; g.beginPath(); g.moveTo(fx0, fy0 - 30);
        for (let i = 0; i <= 6; i++) g.lineTo(fx0 + dir * len * i / 6, fy0 - 30 + Math.sin(t * 9 + i) * 3 * (i / 6));
        g.lineTo(fx0 + dir * len, fy0 - 16); g.lineTo(fx0, fy0 - 16); g.closePath(); g.fill();
        text(g, 'RÜZGÂR ' + (dir > 0 ? '→' : '←') + ' ' + Math.round(Math.abs(wind) / 9) + ' kn', W - 12, fy0 + 52, 13, C.white, 'right', 800);
        // Umut
        const p = umXY();
        const b = Math.sin(t * 2.4) * 3;
        g.save();
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(p.x, p.y + 8 * p.s, 22 * p.s, 5 * p.s, 0, 0, TAU); g.fill();
        g.shadowColor = '#ff9a3a'; g.shadowBlur = 12;
        g.fillStyle = '#ff7a1a'; rr(g, p.x - 11 * p.s, p.y - 8 * p.s + b, 22 * p.s, 14 * p.s, 5 * p.s); g.fill();
        g.shadowBlur = 0;
        g.fillStyle = '#e0b48a'; g.beginPath(); g.arc(p.x, p.y - 14 * p.s + b, 6 * p.s, 0, TAU); g.fill();
        g.fillStyle = '#3a2a1a'; g.beginPath(); g.arc(p.x, p.y - 16 * p.s + b, 6 * p.s, Math.PI, TAU); g.fill();
        g.strokeStyle = '#ff7a1a'; g.lineWidth = 4 * p.s; g.lineCap = 'round';
        const wave = stage === 0 ? Math.sin(t * 9) * 6 : 0;
        g.beginPath(); g.moveTo(p.x - 8 * p.s, p.y - 4 * p.s + b); g.lineTo(p.x - 16 * p.s + wave, p.y - 24 * p.s + b); g.stroke();
        g.restore();
        if (stage === 0 && !buoy) text(g, 'İMDAAAT!', p.x, p.y - 40 * p.s, 14, C.white, 'center', 800);
        // rope from deck to buoy
        const pl = drag ? pull() : null;
        const rx = buoy ? buoy.x : pl ? l.bx + pl.dx * 0.25 : l.bx, ry = buoy ? buoy.y - buoy.z : pl ? l.by + pl.dy * 0.25 : l.by;
        g.strokeStyle = '#d8c8a0'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(l.bx - 30, l.deck + 4); g.quadraticCurveTo((l.bx + rx) / 2, Math.max(ry, l.deck) + 30 - haulPulse * 20, rx, ry); g.stroke();
        // deck / bulwark foreground
        g.fillStyle = vgrad(g, 0, l.deck, 1, H - l.deck, '#8a3a1e', '#3e170a'); g.fillRect(0, l.deck, W, H - l.deck);
        g.fillStyle = C.brass; g.fillRect(0, l.deck, W, 4);
        g.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = 12; x < W; x += 40) g.fillRect(x, l.deck + 8, 3, H - l.deck);
        // aim preview (no wind) when dragging
        if (pl && stage === 0) {
          const vx = pl.vx, vy = pl.vy;
          g.strokeStyle = 'rgba(244,213,141,0.35)'; g.lineWidth = 2; g.setLineDash([6, 6]);
          g.beginPath(); g.moveTo(drag.sx, drag.sy); g.lineTo(drag.sx + pl.dx, drag.sy + pl.dy); g.stroke(); g.setLineDash([]);
          g.fillStyle = 'rgba(244,213,141,0.8)';
          for (let i = 1; i <= 10; i++) { const k = i / 10; g.beginPath(); g.arc(l.bx + vx * k, l.by + vy * k - Math.sin(k * Math.PI) * 70, 3 - k, 0, TAU); g.fill(); }
          g.strokeStyle = 'rgba(244,213,141,0.5)'; g.beginPath(); g.arc(l.bx + vx, l.by + vy, 14, 0, TAU); g.stroke();
        }
        // buoy
        const bx = rx, by = ry;
        const bs = buoy ? clamp(0.55 + (buoy.y - l.top) / (l.deck - l.top) * 0.5 + buoy.z / 140, 0.5, 1.2) : 1;
        if (!buoy || buoy.retrieve == null || buoy.retrieve > 0) drawRing(g, bx, by, 18 * bs, buoy && buoy.landed ? 0 : t * (buoy ? 8 : 0));
        if (stage === 0) {
          text(g, 'SİMİT: ' + '●'.repeat(Math.max(0, throws)) + '○'.repeat(Math.max(0, maxThrows - throws)), 12, H - 14, 14, C.brassL, 'left', 800);
          hint(g, W, drag ? 'Bırak!' : 'Parmağını aşağı çek, nişan al, bırak', 18);
        } else {
          hint(g, W, 'ÇEK! Hızlı dokun: ' + haul + '/' + needHaul, 18, C.green);
        }
        F.draw(g); wx.draw(g, W, H);
        if (end || game.done) banner(g, W, H, ok ? 'UMUT KURTULDU!' : 'OLMADI...', ok ? C.green : C.red);
      },
      onPointer(type, x, y) {
        if (game.done || end) return;
        const l = L();
        if (stage === 1) {
          if (type === 'down') { haul++; haulPulse = 1; ctx.sfx('rope'); ctx.haptic(15); F.pop(x, y, '+1', C.green, 18); }
          return;
        }
        if (buoy) return;
        if (type === 'down') { drag = { sx: x, sy: y, x, y }; ctx.sfx('tap'); }
        else if (type === 'move' && drag) { drag.x = x; drag.y = y; }
        else if (type === 'up' && drag) {
          drag.x = x; drag.y = y;
          const { vx, vy } = pull();
          drag = null;
          if (Math.hypot(vx, vy) < 40 || vy > -20) return;
          const T = 0.9;
          buoy = { x0: l.bx, y0: l.by, x1: l.bx + vx, y1: l.by + vy, x: l.bx, y: l.by, z: 0, k: 0, T, landed: false };
          ctx.sfx('whoosh'); ctx.haptic(20);
        }
      },
      onKey() {},
      timeout() { if (!game.done) finish(game, ctx, false, stage === 1 ? 0.5 : 0.15, 'Süre bitti.'); },
    };
    function drawRing(g, x, y, r, rot) {
      g.save(); g.translate(x, y); g.rotate(rot);
      g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 8;
      g.beginPath(); g.arc(0, 0, r, 0, TAU); g.arc(0, 0, r * 0.55, 0, TAU, true); g.fillStyle = '#f4f0e8'; g.fill('evenodd');
      g.shadowBlur = 0;
      g.fillStyle = C.red;
      for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, r, i * Math.PI / 2, i * Math.PI / 2 + 0.6); g.arc(0, 0, r * 0.55, i * Math.PI / 2 + 0.6, i * Math.PI / 2, true); g.closePath(); g.fill(); }
      g.restore();
    }
    return game;
  },
};
