// Antwerp finale: the last shift on M/V ÇİLE. A frantic run of quick prompts from every job of the
// voyage (valve, stamp, horn, rust, helm, heaving line, tea, mop), 2–4 s each. Misses cost score only.
// params: { count?: number of prompts, time?: seconds per prompt }
import { C, clamp, TAU, hit, rr, vgrad, backdrop, panel, text, fx, weather, finish, banner } from './_evkit.js';

const KINDS = ['valve', 'stamp', 'horn', 'rust', 'helm', 'line', 'tea', 'mop'];
const TITLES = {
  valve: 'Vanayı çevir! (dokun dokun)', stamp: 'Damgala! (yeşilde dokun)', horn: 'Uzun düdük! (bas, 1,5 sn tut)',
  rust: 'Pasları vur!', helm: 'İğneyi yeşilde tut!', line: 'Halatı fırlat! (yukarı kaydır)', tea: 'Kaptana çay! (bas, çizgide bırak)', mop: 'Paspasla! (sağa sola kaydır)',
};

export default {
  id: 'finalShift',
  title: 'Son vardiya',
  help: 'Gelen işi hemen yap: dokun, tut, kaydır. Son kez, Dördüncü.',
  duration: 40,
  cat: 'done',
  create(ctx) {
    const P = ctx.params || {};
    const d = ctx.diff || 0;
    const K = P.count || 8 + Math.round(d * 2);
    const per = P.time || (3.8 - d * 1.0);
    let W = ctx.W || 360, H = ctx.H || 520;
    const order = [];
    for (let i = 0; i < K; i++) { let k; do { k = KINDS[(ctx.rand(0, KINDS.length) | 0) % KINDS.length]; } while (order.length && order[order.length - 1] === k); order.push(k); }
    let idx = -1, left = 0, gap = 0.8, wins = 0, t = 0, end = 0, st = null, flash = 0, flashOk = true, down = null;
    const F = fx(), WX = weather(ctx);
    const A = { x: 12, y: 96, w: 336, h: 380 };
    function layout() { A.x = 12; A.y = 96; A.w = W - 24; A.h = H - A.y - 16; }
    layout();
    const cx = () => A.x + A.w / 2, cy = () => A.y + A.h / 2;
    function start() {
      idx++; left = per; const k = order[idx];
      st = { k, n: 0, v: 0, hold: 0, holding: false, spots: [], needle: 0, drift: ctx.rand(0, 1) < 0.5 ? -1 : 1, good: 0, lastX: null, dir: 0 };
      if (k === 'rust') for (let i = 0; i < 3 + (d > 0.5 ? 1 : 0); i++) st.spots.push({ x: ctx.rand(0.15, 0.85), y: ctx.rand(0.2, 0.8), hit: false });
      if (k === 'stamp') st.v = 0;
      ctx.sfx('beep');
    }
    function resolve(ok) {
      if (!st) return;
      if (ok) { wins++; ctx.sfx('ok'); ctx.haptic(25); F.burst(cx(), cy(), 24, C.brassL, 160); F.pop(cx(), cy() - 40, ctx.pick(['TAMAM!', 'HOP!', 'İŞTE!']), C.green, 26); }
      else { ctx.sfx('bad'); ctx.haptic(90); ctx.shake(5); F.pop(cx(), cy() - 40, 'KAÇTI', C.red, 24); }
      flash = 0.4; flashOk = ok; st = null; gap = 0.45;
      game.progress = (idx + 1) / K;
      if (idx + 1 >= K) {
        end = 2.2;
        ctx.say(wins >= K * 0.6 ? 'Son vardiya… bitti işte. Bu paslı tekneyi özleyeceğim, inanır mısın?' : 'Bitti. Yamuk yumuk ama bitti. Elveda ÇİLE.');
      }
    }
    const game = {
      progress: 0, done: false, result: null,
      update(dt) {
        WX.update(dt); F.update(dt); t += dt; flash = Math.max(0, flash - dt);
        if (game.done) return;
        if (end) { end -= dt; if (end <= 0) finish(game, ctx, wins >= Math.ceil(K * 0.5), wins / K, 'Son vardiya bitti.'); return; }
        if (!st) { gap -= dt; if (gap <= 0) start(); return; }
        left -= dt;
        if (st.k === 'stamp') st.v = (st.v + dt * (0.55 + d * 0.35)) % 1;
        if (st.k === 'horn' && st.holding) { st.hold += dt; if (st.hold > 2.6) resolve(false); }
        if (st && st.k === 'tea' && st.holding) { st.v += dt * (0.5 + d * 0.2); if (st.v > 1.05) { F.burst(cx(), cy(), 12, '#c96', 120); resolve(false); } }
        if (st && st.k === 'helm') {
          st.needle += st.drift * dt * (0.6 + d * 0.5) + Math.sin(t * 3) * dt * 0.3;
          st.needle = clamp(st.needle, -1, 1);
          if (Math.abs(st.needle) < 0.25) { st.good += dt; if (st.good >= 1.4) resolve(true); }
          if (st && Math.abs(st.needle) >= 1) st.drift *= -1;
        }
        if (st && left <= 0) resolve(st.k === 'helm' && st.good > 0.9);
      },
      draw(g, w, h) {
        W = w; H = h; layout();
        backdrop(g, W, H, ctx, ctx.night ? '#0a0a1e' : '#3a2f4a', ctx.night ? '#02040a' : '#14101e');
        // Antwerp skyline: cranes + cathedral spire
        g.fillStyle = 'rgba(0,0,0,0.45)';
        g.beginPath(); g.moveTo(W * 0.7, H * 0.32); g.lineTo(W * 0.72, H * 0.12); g.lineTo(W * 0.74, H * 0.32); g.fill();
        for (let i = 0; i < 4; i++) { const x = W * (0.08 + i * 0.2); g.fillRect(x, H * 0.18, 5, H * 0.2); g.fillRect(x - 20, H * 0.18, 60, 5); }
        g.fillRect(0, H * 0.36, W, 3);
        const k = st ? st.k : null;
        // header
        panel(g, 10, 10, W - 20, 74, 12, 'rgba(5,13,25,0.85)', C.brass);
        text(g, end ? 'SON VARDİYA BİTTİ' : k ? TITLES[k] : idx < 0 ? 'Hazır ol…' : 'Sıradaki…', W / 2, 34, W < 420 ? 16 : 20, end ? C.brassL : C.white, 'center', 800);
        text(g, `${Math.min(idx + 1, K)}/${K}   ✓ ${wins}`, W / 2, 62, 13, C.dim);
        if (st) { const f = clamp(left / per, 0, 1); g.fillStyle = f > 0.35 ? C.brass : C.red; g.fillRect(20, 76, (W - 40) * f, 4); }
        if (flash) { g.fillStyle = flashOk ? `rgba(79,208,122,${flash * 0.4})` : `rgba(232,73,58,${flash * 0.4})`; g.fillRect(0, 0, W, H); }
        const X = cx(), Y = cy(), R = Math.min(A.w, A.h) * 0.3;
        if (k === 'valve') {
          g.save(); g.translate(X, Y); g.rotate(st.n * 0.9);
          g.shadowColor = C.brassL; g.shadowBlur = 14; g.strokeStyle = C.red; g.lineWidth = 10;
          g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); g.lineWidth = 6;
          for (let i = 0; i < 5; i++) { const a = i * TAU / 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); g.stroke(); }
          g.restore(); text(g, `${st.n}/5`, X, Y + R + 26, 18, C.brassL);
        } else if (k === 'stamp') {
          const pw = Math.min(150, A.w * 0.4), px = A.x + (A.w - pw) * (0.5 + 0.5 * Math.sin(st.v * TAU));
          g.fillStyle = 'rgba(79,208,122,0.25)'; g.fillRect(X - pw * 0.35, Y - 70, pw * 0.7, 140);
          g.fillStyle = vgrad(g, 0, Y - 60, 1, 120, '#f8f3e6', '#d9cfb8'); g.fillRect(px, Y - 60, pw, 120);
          g.fillStyle = '#999'; for (let i = 0; i < 6; i++) g.fillRect(px + 12, Y - 44 + i * 16, pw - 24, 3);
          panel(g, X - 30, Y - 120, 60, 40, 6, C.brassD, C.brass);
        } else if (k === 'horn') {
          g.fillStyle = vgrad(g, X - 50, 0, 100, 1, C.brassL, C.brassD);
          g.beginPath(); g.moveTo(X - 60, Y - 14); g.lineTo(X + 30, Y - 40); g.lineTo(X + 30, Y + 40); g.lineTo(X - 60, Y + 14); g.closePath(); g.fill();
          const f = clamp(st.hold / 2.2, 0, 1);
          g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 12; g.beginPath(); g.arc(X, Y + R + 10, 30, -Math.PI / 2, Math.PI * 1.5); g.stroke();
          g.strokeStyle = st.hold >= 1.2 ? C.green : C.amber; g.beginPath(); g.arc(X, Y + R + 10, 30, -Math.PI / 2, -Math.PI / 2 + TAU * f); g.stroke();
          if (st.holding) for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(244,213,141,${0.5 - i * 0.15})`; g.lineWidth = 3; g.beginPath(); g.arc(X + 30, Y, 30 + i * 20 + (t * 60 % 20), -0.6, 0.6); g.stroke(); }
        } else if (k === 'rust') {
          g.fillStyle = vgrad(g, 0, A.y, 1, A.h, '#5a6a7a', '#2c3846'); rr(g, A.x, A.y, A.w, A.h, 10); g.fill();
          for (const s of st.spots) if (!s.hit) { const sx = A.x + s.x * A.w, sy = A.y + s.y * A.h; g.fillStyle = C.rust; g.beginPath(); g.arc(sx, sy, 28, 0, TAU); g.fill(); g.fillStyle = C.rustD; g.beginPath(); g.arc(sx + 6, sy - 4, 12, 0, TAU); g.fill(); }
        } else if (k === 'helm') {
          const bw = A.w * 0.8; g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(X - bw / 2, Y - 14, bw, 28);
          g.fillStyle = 'rgba(79,208,122,0.45)'; g.fillRect(X - bw * 0.125, Y - 14, bw * 0.25, 28);
          g.fillStyle = C.red; g.fillRect(X + st.needle * bw / 2 - 3, Y - 30, 6, 60);
          text(g, `${Math.round(clamp(st.good / 1.4, 0, 1) * 100)}%`, X, Y + 56, 18, C.brassL);
          text(g, '◄ sürükle ►', X, Y + 90, 14, C.dim);
        } else if (k === 'line') {
          g.strokeStyle = '#d8c48a'; g.lineWidth = 6; g.beginPath(); g.arc(X, Y + R, 24, 0, TAU); g.arc(X, Y + R, 14, 0, TAU); g.stroke();
          g.fillStyle = C.brassL; for (let i = 0; i < 3; i++) { const yy = Y - i * 34 - (t * 40 % 34); g.beginPath(); g.moveTo(X, yy - 16); g.lineTo(X + 16, yy); g.lineTo(X - 16, yy); g.closePath(); g.fill(); }
        } else if (k === 'tea') {
          const gw = 70, gh = 110, gx = X - gw / 2, gy = Y - gh / 2 + 20;
          g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 3; g.strokeRect(gx, gy, gw, gh);
          g.fillStyle = vgrad(g, 0, gy, 1, gh, '#d0502a', '#7a2a10'); const f = clamp(st.v, 0, 1); g.fillRect(gx + 2, gy + gh - (gh - 4) * f - 2, gw - 4, (gh - 4) * f);
          g.strokeStyle = C.green; g.lineWidth = 2; g.beginPath(); g.moveTo(gx - 10, gy + gh * 0.15); g.lineTo(gx + gw + 10, gy + gh * 0.15); g.moveTo(gx - 10, gy + gh * 0.28); g.lineTo(gx + gw + 10, gy + gh * 0.28); g.stroke();
        } else if (k === 'mop') {
          g.fillStyle = 'rgba(120,90,60,0.4)'; rr(g, A.x + 10, Y - 40, A.w - 20, 80, 10); g.fill();
          g.fillStyle = 'rgba(232,241,247,0.5)'; g.fillRect(A.x + 10, Y - 40, (A.w - 20) * st.n / 6, 80);
          text(g, `${st.n}/6`, X, Y + 70, 18, C.brassL);
        }
        F.draw(g); WX.draw(g, W, H);
        if (end && end < 1.6) banner(g, W, H, 'Son vardiya bitti', C.brassL);
      },
      onPointer(type, x, y) {
        if (!st || game.done || end) { return; }
        const k = st.k;
        if (type === 'down') down = { x, y };
        if (k === 'valve' && type === 'down') { st.n++; ctx.sfx('ratchet'); ctx.haptic(10); if (st.n >= 5) resolve(true); }
        else if (k === 'stamp' && type === 'down') { const ph = 0.5 + 0.5 * Math.sin(st.v * TAU); ctx.sfx('paper'); resolve(Math.abs(ph - 0.5) < 0.17); }
        else if (k === 'horn') { if (type === 'down') { st.holding = true; ctx.sfx('horn'); } else if (type === 'up' && st.holding) resolve(st.hold >= 1.2); }
        else if (k === 'rust' && type === 'down') {
          for (const s of st.spots) if (!s.hit && Math.hypot(A.x + s.x * A.w - x, A.y + s.y * A.h - y) < 40) { s.hit = true; ctx.sfx('hit'); F.burst(x, y, 10, C.rust, 140); break; }
          if (st.spots.every(s => s.hit)) resolve(true);
        } else if (k === 'helm' && (type === 'move' || type === 'down')) {
          if (st.lastX != null && type === 'move') st.needle = clamp(st.needle + (x - st.lastX) / (A.w * 0.4), -1, 1);
          st.lastX = x;
        } else if (k === 'line' && type === 'up' && down) { if (down.y - y > 60) { ctx.sfx('whoosh'); resolve(true); } }
        else if (k === 'tea') { if (type === 'down') { st.holding = true; ctx.sfx('pour'); } else if (type === 'up' && st.holding) { st.holding = false; resolve(st.v >= 0.72 && st.v <= 0.85); } }
        else if (k === 'mop' && type === 'move') {
          if (st.lastX != null) { const dx = x - st.lastX; const dir = Math.sign(dx); if (Math.abs(dx) > 2 && dir !== st.dir) { st.dir = dir; st.n++; ctx.sfx('splash'); if (st.n >= 6) { resolve(true); return; } } }
          st.lastX = x;
        }
        if (st && type === 'up') st.lastX = null;
      },
      onKey(code, isDown) {
        if (code !== 'Space' && code !== 'Enter') return;
        game.onPointer(isDown ? 'down' : 'up', cx(), cy(), 0);
      },
      timeout() { finish(game, ctx, wins >= Math.ceil(K * 0.5), wins / K, 'Son vardiya bitti.'); },
    };
    return game;
  },
};
