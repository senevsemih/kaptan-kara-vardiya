// mooring — Rotterdam berth. Phase 1: throw the heaving line from each fairlead to its bollard on the quay
// (drag from the fairlead toward the bollard, release). Phase 2: the tug lets go; keep every mooring line's
// winch tension in the green as the ship surges (drag a winch drum up = heave, down = pay out,
// or select a drum and use the buttons). Slack lets her drift off; over-tight lines part.
// params: { lines?: 3|4, hold?: seconds of holding phase (default 12), wind?: off-quay force }
import { C, clamp, TAU, hit, rr, vgrad, backdrop, panel, text, fx, weather, finish, banner, hint, dist } from './_evkit.js';

const NAMES = ['BAŞ HALATI', 'BAŞ SPRİNG', 'KIÇ SPRİNG', 'KIÇ HALATI'];
const SMAX = 14; // stretch (px) = tension 1.0

export default {
  id: 'mooring',
  title: 'Palamar bağla',
  help: 'Kurtağzından babaya doğru sürükle, bırak. Sonra vinç tamburunu yukarı/aşağı sürükleyip gerilimi yeşilde tut.',
  duration: 40,
  cat: 'lines',
  create(ctx) {
    const P = ctx.params || {};
    const d = ctx.diff || 0;
    const storm = ctx.weather === 'storm' ? 1.3 : ctx.weather === 'rain' ? 1.1 : 1;
    const HOLD = P.hold || 12;
    const fw = (P.wind || (12 + d * 10)) * storm;
    let W = ctx.W || 360, H = ctx.H || 520;
    const F = fx(), wx = weather(ctx);
    const fairU = [0.1, 0.36, 0.64, 0.9], bollU = [-0.02, 0.6, 0.4, 1.02];
    const lines = fairU.map((u, i) => ({ i, fast: false, len: 0, T: 0, over: 0, green: 0, total: 0, snap: 0 }));
    let ox = 0, oy = 0, vx = 0, vy = 0, t = 0, ht = 0, stage = 0, end = 0, ok = false, sel = 0, parts = 0;
    let throwing = null, flying = null, drag = null, hold = 0, pulse = 0, nextPulse = 4;
    function lay() {
      const land = W > H * 1.3;
      const qy = land ? H * 0.2 : H * 0.18;
      const sx = W * 0.06, sw = W * 0.88, sy = qy + 30, sh = land ? H * 0.32 : H * 0.24;
      const fair = fairU.map((u) => ({ x: sx + sw * u + ox, y: sy + 8 + oy }));
      const boll = bollU.map((u) => ({ x: clamp(sx + sw * u, 16, W - 16), y: qy - 16 }));
      const dr = Math.max(24, Math.min(32, sw / 14));
      const drums = fair.map((f, i) => ({ x: sx + sw * fairU[i] - dr, y: sy + sh + 16, w: dr * 2, h: Math.max(64, H - (sy + sh + 16) - 40) }));
      return { land, qy, sx, sw, sy, sh, fair, boll, drums, dr };
    }
    function score() {
      let gsum = 0, tsum = 0;
      for (const l of lines) { gsum += l.green; tsum += l.total; }
      const g = tsum ? gsum / tsum : 0;
      return clamp(0.25 + g * 0.75 - parts * 0.12 - Math.max(0, t - 22) * 0.01, 0, 1);
    }
    function wrap(good) { ok = good; end = 1; ctx.sfx(good ? 'ok' : 'bad'); }
    function adjust(i, dl) {
      const l = lines[i];
      if (!l.fast) return;
      l.len = clamp(l.len + dl, 8, 400);
      if (Math.random() < 0.15) ctx.sfx('ratchet');
    }
    const game = {
      progress: 0, done: false, result: null,
      buttons: [{ name: 'H', label: '▲ VİRA', key: 'ArrowUp' }, { name: 'S', label: 'SEL', key: 'KeyS' }, { name: 'P', label: '▼ LASKA', key: 'ArrowDown' }],
      update(dt) {
        wx.update(dt); F.update(dt);
        if (end) { end -= dt; if (end <= 0) finish(game, ctx, ok, ok ? score() : 0.2, ok ? 'Gemi rıhtımda emniyette.' : 'Gemi açıldı.'); return; }
        t += dt;
        const L = lay();
        if (hold) adjust(sel, -hold * 14 * dt);
        // throwing animation
        if (flying) {
          flying.k += dt / 0.6;
          if (flying.k >= 1) {
            const li = lines[flying.i], b = L.boll[flying.i];
            if (dist(flying.x1, flying.y1, b.x, b.y) < 50 + (1 - d) * 14) {
              li.fast = true; li.len = dist(L.fair[flying.i].x, L.fair[flying.i].y, b.x, b.y) + 6;
              ctx.sfx('rope'); ctx.haptic(30); F.pop(b.x, b.y + 30, 'VOLTA!', C.green, 18); F.burst(b.x, b.y, 12, C.brassL, 90, 0.5, 100, 2);
            } else { ctx.sfx('splash'); F.pop(flying.x1, flying.y1, 'denize!', C.amber, 16); F.burst(flying.x1, flying.y1, 10, C.foam, 90, 0.5, 200, 2); }
            flying = null;
          }
        }
        // ship dynamics
        let fx_ = 0, fy_ = 0;
        if (stage === 0) { fx_ = -ox * 4; fy_ = -oy * 4; fy_ += Math.sin(t * 1.3) * 3; }
        else {
          fy_ += fw;
          fx_ += Math.sin(t * 0.8) * (6 + d * 6) * storm;
          nextPulse -= dt;
          if (nextPulse <= 0) { nextPulse = 4 + Math.random() * 3 - d; pulse = 1; ctx.sfx('whoosh'); ctx.shake(3); F.pop(W / 2, L.sy + L.sh + 6, 'Geçen gemi dalgası!', C.amber, 15); }
          if (pulse > 0) { fx_ += (Math.random() < 0.5 ? 1 : 1) * 30 * pulse * storm; fy_ += 18 * pulse; pulse -= dt * 0.8; }
        }
        lines.forEach((l, i) => {
          l.snap = Math.max(0, l.snap - dt);
          if (!l.fast) { l.T = 0; return; }
          const f = L.fair[i], b = L.boll[i];
          const dd = dist(f.x, f.y, b.x, b.y), s = dd - l.len;
          l.T = clamp(s / SMAX, 0, 1.3);
          if (s > 0 && stage === 1) { const k = 2 * s / dd; fx_ += (b.x - f.x) * k; fy_ += (b.y - f.y) * k; }
          if (stage === 1) {
            l.total += dt;
            if (l.T >= 0.2 && l.T <= 0.72 && oy < 36) l.green += dt;
            if (l.T > 1) {
              l.over += dt;
              if (l.over > 0.8 - d * 0.2) {
                l.fast = false; l.over = 0; l.snap = 1; parts++;
                ctx.sfx('spark'); ctx.shake(10); ctx.haptic(150); F.burst(f.x, f.y, 26, C.red, 220, 0.6, 200, 3);
                F.pop(f.x, f.y - 24, 'KOPTU!', C.red, 22);
                if (parts === 1) ctx.say('Halat koptu! Herkes yere yatsın, lanet olsun!');
              }
            } else l.over = Math.max(0, l.over - dt);
          }
        });
        vx += (fx_ - vx * 1.6) * dt; vy += (fy_ - vy * 1.6) * dt;
        ox = clamp(ox + vx * dt, -60, 60); oy = clamp(oy + vy * dt, -10, 70);
        const nFast = lines.filter((l) => l.fast).length;
        if (stage === 0 && nFast === lines.length) { stage = 1; ctx.sfx('horn'); F.pop(W / 2, H / 2, 'Römorkör ayrıldı!', C.brassL, 20); }
        if (stage === 1) {
          ht += dt;
          if (ht >= HOLD) wrap(score() > 0.5 + d * 0.1);
        }
        game.progress = clamp(stage === 0 ? nFast / lines.length * 0.4 : 0.4 + ht / HOLD * 0.6, 0, 1);
      },
      draw(g, w, h) {
        W = w; H = h;
        const L = lay();
        backdrop(g, W, H, ctx, ctx.night ? '#050b16' : '#5e7f9c', ctx.night ? '#020509' : '#24384c');
        // water
        g.fillStyle = vgrad(g, 0, L.qy, 1, H - L.qy, ctx.night ? '#0b1c2c' : '#2b5878', ctx.night ? '#02080f' : '#0f2a40'); g.fillRect(0, L.qy, W, H - L.qy);
        g.strokeStyle = 'rgba(220,235,250,0.12)'; g.lineWidth = 1.5;
        for (let i = 0; i < 14; i++) { const y = L.qy + 20 + ((i * 37 + t * 12) % (H - L.qy)); g.beginPath(); g.moveTo((i * 71) % W, y); g.lineTo((i * 71) % W + 30, y); g.stroke(); }
        // quay
        g.fillStyle = vgrad(g, 0, 0, 1, L.qy, '#6d6f72', '#45474a'); g.fillRect(0, 0, W, L.qy);
        g.fillStyle = '#2b2d30'; g.fillRect(0, L.qy - 6, W, 6);
        g.fillStyle = '#1a1a1a'; for (let x = 8; x < W; x += 54) { rr(g, x, L.qy - 2, 30, 10, 3); g.fill(); }
        g.fillStyle = 'rgba(242,177,52,0.8)'; for (let x = 0; x < W; x += 26) g.fillRect(x, L.qy * 0.35, 13, 3);
        L.boll.forEach((b, i) => {
          g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 6;
          g.fillStyle = vgrad(g, 0, b.y - 12, 1, 24, '#5a5e64', '#1d1f22');
          g.beginPath(); g.arc(b.x, b.y, 11, 0, TAU); g.fill(); g.restore();
          g.fillStyle = '#7a7e84'; g.beginPath(); g.arc(b.x - 2, b.y - 2, 6, 0, TAU); g.fill();
          if (!lines[i].fast && stage === 0) { g.strokeStyle = `rgba(244,213,141,${0.4 + 0.4 * Math.sin(t * 5)})`; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, 22, 0, TAU); g.stroke(); }
        });
        // ship hull (top-down, starboard side to the quay)
        g.save(); g.translate(ox, oy);
        g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 14;
        g.beginPath(); g.moveTo(L.sx, L.sy); g.lineTo(L.sx + L.sw * 0.9, L.sy); g.quadraticCurveTo(L.sx + L.sw + 14, L.sy + L.sh / 2, L.sx + L.sw * 0.9, L.sy + L.sh);
        g.lineTo(L.sx, L.sy + L.sh); g.closePath();
        g.fillStyle = vgrad(g, 0, L.sy, 1, L.sh, '#8a3a1e', '#4e1d0c'); g.fill(); g.shadowBlur = 0;
        g.fillStyle = '#5a5248'; rr(g, L.sx + L.sw * 0.25, L.sy + 10, L.sw * 0.5, L.sh - 20, 4); g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.3)'; for (let k = 1; k < 4; k++) { const x = L.sx + L.sw * (0.25 + k * 0.125); g.beginPath(); g.moveTo(x, L.sy + 10); g.lineTo(x, L.sy + L.sh - 10); g.stroke(); }
        g.fillStyle = '#e8e2d2'; rr(g, L.sx + 6, L.sy + L.sh * 0.2, L.sw * 0.12, L.sh * 0.6, 4); g.fill();
        g.restore();
        // lines
        lines.forEach((l, i) => {
          const f = L.fair[i], b = L.boll[i];
          if (l.fast) {
            const sag = Math.max(0, (l.len - dist(f.x, f.y, b.x, b.y))) * 0.8;
            const col = l.T > 1 ? C.red : l.T > 0.72 ? C.amber : l.T >= 0.2 ? C.green : '#c9b98a';
            g.strokeStyle = col; g.lineWidth = 3 + (l.T > 1 ? Math.sin(t * 40) : 0);
            g.beginPath(); g.moveTo(f.x, f.y); g.quadraticCurveTo((f.x + b.x) / 2, (f.y + b.y) / 2 + sag, b.x, b.y); g.stroke();
          } else if (l.snap > 0) {
            g.strokeStyle = `rgba(232,73,58,${l.snap})`; g.lineWidth = 3;
            g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x + Math.sin(t * 30) * 30 * l.snap, f.y - 40 * l.snap); g.stroke();
          }
          g.fillStyle = sel === i && stage === 1 ? C.brassL : '#c8a050'; g.beginPath(); g.arc(f.x, f.y, 6, 0, TAU); g.fill();
        });
        if (drag) {
          const f = L.fair[drag.i];
          g.strokeStyle = 'rgba(244,213,141,0.6)'; g.setLineDash([5, 6]); g.lineWidth = 2;
          g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x + (drag.x - f.x) * 1.8, f.y + (drag.y - f.y) * 1.8); g.stroke(); g.setLineDash([]);
        }
        if (flying) {
          const k = flying.k, x = flying.x0 + (flying.x1 - flying.x0) * k, y = flying.y0 + (flying.y1 - flying.y0) * k - Math.sin(k * Math.PI) * 40;
          g.strokeStyle = '#e8d8b0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(flying.x0, flying.y0); g.quadraticCurveTo((flying.x0 + x) / 2, (flying.y0 + y) / 2 + 20, x, y); g.stroke();
          g.fillStyle = '#d8b878'; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill();
        }
        // winch drums + tension bars
        L.drums.forEach((dr, i) => {
          const l = lines[i], cx = dr.x + dr.w / 2;
          const active = sel === i && stage === 1;
          panel(g, dr.x - 4, dr.y, dr.w + 8, dr.h, 10, active ? 'rgba(40,60,90,0.95)' : 'rgba(11,26,46,0.85)', active ? C.brassL : C.steel);
          const bh = dr.h - 46, bx = cx - 6, by = dr.y + 10;
          rr(g, bx, by, 12, bh, 6); g.fillStyle = '#081220'; g.fill();
          g.fillStyle = 'rgba(79,208,122,0.35)'; g.fillRect(bx, by + bh * (1 - 0.72 / 1.3), 12, bh * (0.52 / 1.3));
          g.fillStyle = 'rgba(232,73,58,0.35)'; g.fillRect(bx, by, 12, bh * (0.3 / 1.3));
          if (l.fast) { const ty = by + bh * (1 - l.T / 1.3); g.fillStyle = l.T > 1 ? C.red : l.T > 0.72 ? C.amber : l.T >= 0.2 ? C.green : C.white; g.fillRect(bx - 5, ty - 2, 22, 4); }
          g.save(); g.translate(cx, dr.y + dr.h - 20); g.rotate(l.len * 0.1);
          g.strokeStyle = C.brass; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.stroke();
          for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(k * 2.1) * 12, Math.sin(k * 2.1) * 12); g.stroke(); }
          g.restore();
          if (W > 420 || !L.land) text(g, l.fast ? NAMES[i].split(' ')[0] : '—', cx, dr.y + dr.h + 10, 10, C.dim);
        });
        hint(g, W, stage === 0 ? 'Kurtağzından babaya sürükle, bırak' : (oy >= 36 ? 'Gemi açılıyor — halatları VİRA et!' : 'Gerilimi yeşilde tut: ' + Math.max(0, HOLD - ht).toFixed(0) + ' sn'), 16 + L.qy * 0.5, oy >= 36 ? C.amber : C.brassL);
        F.draw(g); wx.draw(g, W, H);
        if (end || game.done) banner(g, W, H, ok ? 'BAĞLANDIK!' : 'GEMİ AÇILDI', ok ? C.green : C.red);
      },
      onPointer(type, x, y, id) {
        if (game.done || end) return;
        const L = lay();
        if (type === 'down') {
          for (let i = 0; i < lines.length; i++) if (hit(L.drums[i], x, y, 4)) { sel = i; drag = null; game._wd = { i, y, id }; ctx.sfx('click'); return; }
          if (!flying) {
            let best = -1, bd = 46;
            for (let i = 0; i < lines.length; i++) { if (lines[i].fast) continue; const dd = dist(x, y, L.fair[i].x, L.fair[i].y); if (dd < bd) { bd = dd; best = i; } }
            if (best >= 0) { drag = { i: best, x, y, id }; ctx.sfx('tap'); }
          }
        } else if (type === 'move') {
          if (game._wd && game._wd.id === id) { adjust(game._wd.i, (y - game._wd.y) * 0.25); game._wd.y = y; }
          else if (drag && drag.id === id) { drag.x = x; drag.y = y; }
        } else if (type === 'up') {
          if (game._wd && game._wd.id === id) game._wd = null;
          if (drag && drag.id === id) {
            drag.x = x; drag.y = y;
            const f = L.fair[drag.i];
            const dx = (drag.x - f.x) * 1.8, dy = (drag.y - f.y) * 1.8;
            if (Math.hypot(dx, dy) > 30) { flying = { i: drag.i, x0: f.x, y0: f.y, x1: f.x + dx, y1: f.y + dy, k: 0 }; ctx.sfx('whoosh'); }
            drag = null;
          }
        }
      },
      onButton(name, down) {
        if (name === 'S') { if (down) { sel = (sel + 1) % lines.length; ctx.sfx('click'); } return; }
        hold = down ? (name === 'H' ? 1 : -1) : 0;
      },
      onKey() {},
      timeout() { if (!game.done) finish(game, ctx, stage === 1 && score() > 0.5 + d * 0.1, score() * (stage === 1 ? 1 : 0.5), 'Süre bitti.'); },
    };
    return game;
  },
};
