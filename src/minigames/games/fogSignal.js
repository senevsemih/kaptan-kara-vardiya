// fogSignal — Channel fog, COLREG Rule 35: power-driven vessel making way sounds ONE PROLONGED blast
// (4–6 s) at intervals of not more than 2 minutes. Time is compressed (shown on the bridge clock).
// Hold the whistle for the right length before the interval runs out, and tap sound sources /
// shapes that loom in the fog to mark them for the radar plot.
// params: { interval?: real seconds per 2-min interval (default 10→8), contacts?: number of contacts }
import { C, clamp, TAU, hit, rr, vgrad, backdrop, panel, text, button, fx, finish, banner, hint, vignette, dist } from './_evkit.js';

const TS = 2; // displayed blast seconds per real second

export default {
  id: 'fogSignal',
  title: 'Sis işareti',
  help: 'DÜDÜĞE 4–6 sn bas (uzun düdük), 2 dk dolmadan tekrarla; sisteki sesleri ve gölgeleri işaretle. (klavye: Boşluk)',
  duration: 34,
  cat: 'fog',
  create(ctx) {
    const P = ctx.params || {};
    const d = ctx.diff || 0;
    const interval = P.interval || (10 - d * 2);
    const nContacts = P.contacts || Math.round(6 + d * 4);
    const LEN = 32;
    let W = ctx.W || 360, H = ctx.H || 520;
    const F = fx();
    let t = 0, end = 0, since = 0, horn = false, hornId = null, held = 0, good = 0, bad = 0, strikes = 0, marked = 0, missed = 0;
    let lastMsg = '', msgT = 0, spawnT = 1.6, spawned = 0, saidLate = false;
    const contacts = [];
    const KINDS = [
      { k: 'ship', lbl: 'GEMİ' }, { k: 'horn', lbl: 'DÜDÜK' }, { k: 'bell', lbl: 'ÇAN' }, { k: 'echo', lbl: 'YANKI' },
    ];
    function lay() {
      const land = W > H * 1.3;
      const hornB = land ? { x: W - 150, y: H - 92, w: 136, h: 80 } : { x: W / 2 - 80, y: H - 96, w: 160, h: 84 };
      const fogBottom = land ? H - 20 : H - 120;
      return { land, hornB, top: 50, fogBottom, clock: land ? { x: 54, y: H - 52, r: 38 } : { x: 52, y: H - 54, r: 38 } };
    }
    function msg(s) { lastMsg = s; msgT = 1.6; }
    function startHorn(id) {
      if (horn || game.done || end) return;
      horn = true; hornId = id; held = 0; ctx.sfx('horn'); ctx.haptic(30);
    }
    function stopHorn() {
      if (!horn) return;
      horn = false; hornId = null;
      const s = held * TS;
      const l = lay();
      if (s >= 4 && s <= 6.5) {
        good++; since = 0; ctx.sfx('ok'); F.pop(l.hornB.x + l.hornB.w / 2, l.hornB.y - 10, 'UZUN DÜDÜK ✓', C.green, 18);
        // the blast echoes off a nearby hull now and then
        if (Math.random() < 0.6 && spawned < nContacts + 3) spawn('echo');
      } else if (s < 4) {
        bad++; ctx.sfx('bad'); ctx.haptic(40); msg(s < 1.5 ? 'Kısa düdük = "sancağa dönüyorum"!' : 'Çok kısa! 4–6 sn olmalı');
      } else { bad++; since = 0; ctx.sfx('bad'); msg('Çok uzun, millet şaşırır!'); }
    }
    function spawn(kind) {
      const l = lay();
      const k = kind ? KINDS.find((q) => q.k === kind) : KINDS[Math.floor(Math.random() * 3)];
      contacts.push({ ...k, x: W * (0.12 + Math.random() * 0.76), y: l.top + 40 + Math.random() * (l.fogBottom - l.top - 90), life: 0, max: 3.6 - d * 1.1, ring: 0 });
      spawned++;
      if (k.k === 'horn' || k.k === 'echo') ctx.sfx('horn'); else if (k.k === 'bell') ctx.sfx('beep');
    }
    function score() {
      const blastsNeed = Math.max(1, Math.floor(LEN / interval));
      const sig = clamp(good / blastsNeed, 0, 1) - bad * 0.06 - strikes * 0.2;
      const look = spawned ? marked / spawned : 1;
      return clamp(sig * 0.55 + look * 0.45, 0, 1);
    }
    function wrap() { end = 1; game._ok = strikes < 3 && score() >= 0.35; ctx.sfx(game._ok ? 'ok' : 'bad'); }
    const game = {
      progress: 0, done: false, result: null,
      update(dt) {
        F.update(dt);
        if (end) { end -= dt; if (end <= 0) finish(game, ctx, game._ok, score(), game._ok ? 'Sis düdüğü kurallara uygun.' : 'Sisi kaçırdık.'); return; }
        t += dt; msgT -= dt;
        game.progress = clamp(t / LEN, 0, 1);
        if (horn) { held += dt; if (held * TS > 9) stopHorn(); }
        else since += dt;
        if (since > interval) {
          strikes++; since = 0; ctx.sfx('alarm'); ctx.shake(5); ctx.haptic(100); msg('2 dakika geçti! İşaret vermedin!');
          if (!saidLate) { saidLate = true; ctx.say('Düdük lan düdük! Sisteyiz, görünmüyoruz!'); }
          if (strikes >= 3) return wrap();
        }
        spawnT -= dt;
        if (spawnT <= 0 && spawned < nContacts) { spawnT = LEN / (nContacts + 1) * (0.6 + Math.random() * 0.6); spawn(); }
        for (let i = contacts.length - 1; i >= 0; i--) {
          const c = contacts[i];
          c.life += dt; c.ring += dt;
          if (c.life > c.max) { contacts.splice(i, 1); missed++; F.pop(c.x, c.y, 'kaçtı', C.dim, 14); }
        }
        if (t >= LEN) wrap();
      },
      draw(g, w, h) {
        W = w; H = h;
        const l = lay();
        backdrop(g, W, H, ctx, ctx.night ? '#1a2028' : '#8995a0', ctx.night ? '#0a0f14' : '#4b5864');
        // sea under fog
        g.fillStyle = vgrad(g, 0, H * 0.45, 1, H * 0.55, ctx.night ? '#121a22' : '#55646f', ctx.night ? '#05080c' : '#2a3540');
        g.fillRect(0, H * 0.45, W, H * 0.55);
        // contacts (behind fog)
        for (const c of contacts) {
          const a = Math.sin(clamp(c.life / c.max, 0, 1) * Math.PI);
          g.save(); g.globalAlpha = 0.25 + a * 0.55;
          if (c.k === 'ship') {
            g.fillStyle = '#2a323a';
            g.beginPath(); g.moveTo(c.x - 46, c.y); g.lineTo(c.x + 50, c.y); g.lineTo(c.x + 38, c.y + 14); g.lineTo(c.x - 40, c.y + 14); g.closePath(); g.fill();
            g.fillRect(c.x + 8, c.y - 22, 22, 22); g.fillRect(c.x - 6, c.y - 30, 4, 30);
            g.fillStyle = Math.sin(t * 6) > 0 ? '#fff6c0' : '#c9c090'; g.beginPath(); g.arc(c.x - 4, c.y - 32, 3, 0, TAU); g.fill();
          } else if (c.k === 'bell') {
            g.fillStyle = '#3a2a1e'; g.beginPath(); g.moveTo(c.x - 12, c.y + 16); g.lineTo(c.x, c.y - 26); g.lineTo(c.x + 12, c.y + 16); g.closePath(); g.fill();
            g.fillStyle = C.red; g.fillRect(c.x - 10, c.y + 2, 20, 6);
          }
          g.restore();
          if (c.k !== 'ship') {
            for (let k = 0; k < 3; k++) {
              const rr2 = ((c.ring * 50 + k * 22) % 66) + 6;
              g.strokeStyle = `rgba(255,236,190,${(1 - rr2 / 72) * 0.7})`; g.lineWidth = 2;
              g.beginPath(); g.arc(c.x, c.y, rr2, 0, TAU); g.stroke();
            }
          }
        }
        // fog layers
        for (let i = 0; i < 5; i++) {
          const y = l.top + (l.fogBottom - l.top) * (i / 4) + Math.sin(t * 0.3 + i * 2) * 14;
          const gr = g.createLinearGradient(0, y - 70, 0, y + 70);
          const fa = (0.22 + d * 0.12) * (ctx.night ? 0.6 : 1);
          gr.addColorStop(0, 'rgba(200,208,214,0)'); gr.addColorStop(0.5, `rgba(200,208,214,${fa})`); gr.addColorStop(1, 'rgba(200,208,214,0)');
          g.fillStyle = gr; g.fillRect(-20, y - 70, W + 40, 140);
        }
        // own bow at bottom (portrait) / left (landscape) with mast light
        const bowY = l.land ? H : H - 116;
        g.fillStyle = vgrad(g, 0, bowY - 60, 1, 60, '#5e2a16', '#2a0f06');
        g.beginPath(); g.moveTo(W * 0.5 - 70, bowY); g.lineTo(W * 0.5, bowY - 56); g.lineTo(W * 0.5 + 70, bowY); g.closePath(); g.fill();
        g.strokeStyle = C.brass; g.lineWidth = 2; g.stroke();
        if (ctx.night) { g.fillStyle = '#fff8d0'; g.shadowColor = '#fff'; g.shadowBlur = 16; g.beginPath(); g.arc(W / 2, bowY - 60, 3, 0, TAU); g.fill(); g.shadowBlur = 0; }
        if (!l.land) { g.fillStyle = vgrad(g, 0, H - 120, 1, 120, '#1a2a3e', '#0b1a2e'); g.fillRect(0, H - 116, W, 116); g.fillStyle = C.brass; g.fillRect(0, H - 116, W, 3); }
        // 2-minute clock
        const ck = l.clock, frac = clamp(since / interval, 0, 1);
        g.beginPath(); g.arc(ck.x, ck.y, ck.r + 4, 0, TAU); g.fillStyle = vgrad(g, 0, ck.y - ck.r, 1, ck.r * 2, C.brassL, C.brassD); g.fill();
        g.beginPath(); g.arc(ck.x, ck.y, ck.r, 0, TAU); g.fillStyle = '#f3ecdb'; g.fill();
        g.beginPath(); g.moveTo(ck.x, ck.y); g.arc(ck.x, ck.y, ck.r - 4, -Math.PI / 2, -Math.PI / 2 + frac * TAU); g.closePath();
        g.fillStyle = frac > 0.8 ? 'rgba(232,73,58,0.75)' : frac > 0.6 ? 'rgba(242,177,52,0.7)' : 'rgba(79,208,122,0.6)'; g.fill();
        const secs = Math.round(frac * 120);
        text(g, Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0'), ck.x, ck.y, 15, '#222', 'center', 800);
        text(g, '/ 2:00', ck.x, ck.y + ck.r + 12, 11, C.dim);
        // blast meter
        const hb = l.hornB;
        const bx = l.land ? hb.x - 164 : 16, bw = l.land ? 150 : W - 32, by2 = l.land ? hb.y + 30 : hb.y - 30;
        rr(g, bx, by2, bw, 14, 7); g.fillStyle = '#0b1424'; g.fill();
        const s0 = 4 / 9, s1 = 6.5 / 9;
        g.fillStyle = 'rgba(79,208,122,0.45)'; g.fillRect(bx + bw * s0, by2, bw * (s1 - s0), 14);
        const hv = clamp(held * TS / 9, 0, 1);
        if (horn) { rr(g, bx, by2, Math.max(8, bw * hv), 14, 7); g.fillStyle = hv < s0 ? C.amber : hv <= s1 ? C.green : C.red; g.fill(); }
        text(g, horn ? (held * TS).toFixed(1) + ' sn' : 'uzun düdük 4–6 sn', bx + bw / 2, by2 - 10, 12, C.white, 'center', 700);
        button(g, hb, horn ? 'ÖÖÖÖÖT...' : 'DÜDÜK', horn ? 1 : 0, 20);
        if (horn) {
          for (let k = 0; k < 3; k++) {
            const r = ((t * 120 + k * 40) % 120) + 10;
            g.strokeStyle = `rgba(244,213,141,${1 - r / 130})`; g.lineWidth = 3;
            g.beginPath(); g.arc(W / 2, bowY - 56, r, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
          }
        }
        text(g, `✓ ${marked}  ✗ ${missed}`, W - 14, 52, 14, C.brassL, 'right', 800);
        if (strikes) text(g, '⚠'.repeat(strikes), 14, 52, 16, C.red, 'left', 800);
        hint(g, W, msgT > 0 ? lastMsg : 'Sese/gölgeye dokun · düdüğü unutma', 18, msgT > 0 ? C.amber : C.brassL);
        F.draw(g);
        vignette(g, W, H, ctx.night ? 0.6 : 0.35);
        if (end || game.done) banner(g, W, H, game._ok ? 'SİSİ ATLATTIK' : 'ÇATIŞMA RİSKİ!', game._ok ? C.green : C.red);
      },
      onPointer(type, x, y, id) {
        if (game.done || end) return;
        const l = lay();
        if (type === 'down') {
          if (hit(l.hornB, x, y, 6)) return startHorn(id);
          let best = null, bd = 56;
          for (const c of contacts) { const dd = dist(x, y, c.x, c.y); if (dd < bd) { bd = dd; best = c; } }
          if (best) {
            contacts.splice(contacts.indexOf(best), 1); marked++;
            ctx.sfx('beep'); ctx.haptic(15); F.burst(best.x, best.y, 14, C.brassL, 100, 0.5, 0, 2); F.pop(best.x, best.y - 20, best.lbl, C.green, 18);
          } else { ctx.sfx('tap'); }
        } else if (type === 'up' && horn && id === hornId) stopHorn();
      },
      onKey(code, down) {
        if (code !== 'Space') return;
        if (down) startHorn('key'); else if (hornId === 'key') stopHorn();
      },
      timeout() { if (!game.done) finish(game, ctx, strikes < 3 && score() >= 0.35, score(), 'Vardiya bitti.'); },
    };
    return game;
  },
};
