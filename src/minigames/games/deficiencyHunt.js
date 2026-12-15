// PSC deficiency hunt (Pire): the Port State Control inspector walks a route across the deck.
// Fix every deficiency (expired extinguisher, wedged fire door, rust, oily rags, dead lifebuoy light,
// missing hose nozzle) before his inspection circle reaches it. Tapping fine items wastes a moment.
// params: defects (count, default 4..7 by diff), allow (deficiencies tolerated, default 2 → 1 at high diff)
import { C, clamp, TAU, rr, vgrad, panel, text, fx, vignette, finish, banner, hint, dist } from './_evkit.js';

const KINDS = {
  ext:   { name: 'Yangın tüpü', bad: 'Süresi geçmiş', taps: 1 },
  door:  { name: 'Yangın kapısı', bad: 'Takozla açık', taps: 1 },
  rust:  { name: 'Pas', bad: 'Paslı korkuluk', taps: 3 },
  rags:  { name: 'Bez', bad: 'Yağlı bez', taps: 1 },
  buoy:  { name: 'Can simidi', bad: 'Işığı ölü', taps: 2 },
  hose:  { name: 'Yangın hortumu', bad: 'Lansı yok', taps: 2 },
};
// Route through accommodation → main deck → forecastle, normalised.
const ROUTE = [[0.08, 0.9], [0.08, 0.62], [0.36, 0.62], [0.36, 0.3], [0.62, 0.3], [0.62, 0.62], [0.92, 0.62], [0.92, 0.12]];

export default {
  id: 'deficiencyHunt',
  title: 'PSC denetimi',
  help: 'Müfettiş gelmeden eksiklere dokun ve düzelt. Sağlam şeylerle vakit kaybetme!',
  duration: 36,
  cat: 'paper',
  create(ctx) {
    const P = ctx.params || {};
    const d = ctx.diff || 0;
    const nBad = P.defects || Math.round(4 + d * 3);
    const allow = P.allow != null ? P.allow : (d > 0.6 ? 1 : 2);
    let W = ctx.W || 360, H = ctx.H || 520;
    let t = 0, walk = 0, wait = 1.6, found = 0, fixed = 0, wasted = 0, endT = 0, ended = false;
    const F = fx();
    // route length
    const segs = []; let total = 0;
    for (let i = 1; i < ROUTE.length; i++) { const l = Math.hypot(ROUTE[i][0] - ROUTE[i - 1][0], ROUTE[i][1] - ROUTE[i - 1][1]); segs.push(l); total += l; }
    const speed = total / (27 - d * 5);       // whole route in ~22–27 s after the wait
    const at = (s) => {
      let r = s;
      for (let i = 0; i < segs.length; i++) {
        if (r <= segs[i]) { const k = r / segs[i]; return [ROUTE[i][0] + (ROUTE[i + 1][0] - ROUTE[i][0]) * k, ROUTE[i][1] + (ROUTE[i + 1][1] - ROUTE[i][1]) * k]; }
        r -= segs[i];
      }
      return ROUTE[ROUTE.length - 1];
    };
    // items placed beside the route at spread-out distances
    const items = [];
    const nItems = Math.max(nBad + 3, 9);
    const kinds = Object.keys(KINDS);
    for (let i = 0; i < nItems; i++) {
      const s = total * (0.1 + 0.85 * (i + ctx.rand(0.1, 0.9)) / nItems);
      const [x, y] = at(s);
      const side = i % 2 ? 1 : -1;
      const horiz = Math.abs(at(s + 0.01)[1] - y) < 0.002;
      items.push({ s, x: x + (horiz ? 0 : side * 0.085), y: y + (horiz ? side * 0.09 : 0), kind: kinds[i % kinds.length], bad: false, taps: 0, state: 'ok', wob: 0 });
    }
    const order = items.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, Math.min(nBad, items.length));
    for (const i of order) items[i].bad = true;
    const badTotal = order.length;

    const sc = () => Math.min(W, H) / 360;
    const pos = (o) => ({ x: 14 + o.x * (W - 28), y: 52 + o.y * (H - 70) });
    const reach = () => 40 * sc() + 10;

    function drawItem(g, it) {
      const p = pos(it), s = sc() * 1.1;
      const isBad = it.bad && it.state === 'ok';
      g.save(); g.translate(p.x, p.y); g.scale(s, s);
      if (it.wob > 0) g.rotate(Math.sin(it.wob * 40) * 0.12);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(0, 16, 16, 5, 0, 0, TAU); g.fill();
      if (it.kind === 'ext') {
        g.fillStyle = vgrad(g, -7, -16, 1, 32, '#ff5a46', '#9b1d12'); rr(g, -7, -14, 14, 30, 5); g.fill();
        g.fillStyle = '#222'; g.fillRect(-3, -20, 6, 6); g.fillRect(3, -19, 8, 3);
        g.fillStyle = isBad ? '#c9b48a' : '#8fe0a8'; g.fillRect(-6, -2, 12, 8);
        g.fillStyle = isBad ? '#7a2c1c' : '#1b5e33'; g.font = '800 6px system-ui'; g.textAlign = 'center'; g.fillText(isBad ? '2019' : '2027', 0, 4);
      } else if (it.kind === 'door') {
        g.fillStyle = '#6a7c8e'; g.fillRect(-14, -22, 28, 38);
        g.fillStyle = '#95a7b8'; g.fillRect(-11, -19, 22, 32);
        g.fillStyle = '#c0392b'; g.font = '800 6px system-ui'; g.textAlign = 'center'; g.fillText('A-60', 0, -10);
        if (isBad) { g.fillStyle = '#8a5a2b'; g.beginPath(); g.moveTo(10, 16); g.lineTo(22, 16); g.lineTo(10, 8); g.fill(); g.strokeStyle = '#f2b134'; g.lineWidth = 2; g.strokeRect(-14, -22, 28, 38); }
        else { g.fillStyle = '#ddd'; g.fillRect(8, -2, 3, 6); }
      } else if (it.kind === 'rust') {
        g.fillStyle = '#cfd6de'; g.fillRect(-18, -8, 36, 4); g.fillRect(-18, 4, 36, 4);
        g.fillRect(-16, -12, 3, 26); g.fillRect(13, -12, 3, 26);
        if (isBad) { g.fillStyle = C.rust; for (let k = 0; k < 4 - it.taps; k++) { g.beginPath(); g.arc(-10 + k * 7, -5 + (k % 2) * 10, 5, 0, TAU); g.fill(); } }
      } else if (it.kind === 'rags') {
        g.fillStyle = '#4a5560'; rr(g, -11, -4, 22, 20, 3); g.fill();
        g.fillStyle = '#ffd34d'; g.font = '800 7px system-ui'; g.textAlign = 'center'; g.fillText('ÇÖP', 0, 9);
        if (isBad) { g.fillStyle = '#2b2116'; g.beginPath(); g.ellipse(16, 10, 11, 6, 0.3, 0, TAU); g.fill(); g.fillStyle = 'rgba(120,90,200,0.5)'; g.beginPath(); g.ellipse(18, 12, 6, 3, 0, 0, TAU); g.fill(); }
      } else if (it.kind === 'buoy') {
        g.lineWidth = 6;
        for (let k = 0; k < 8; k++) { g.strokeStyle = k % 2 ? '#fff' : '#ff6a1a'; g.beginPath(); g.arc(0, 0, 11, k * TAU / 8, (k + 1) * TAU / 8); g.stroke(); }
        g.fillStyle = isBad ? '#444' : '#fff59a'; g.beginPath(); g.arc(14, -12, 4, 0, TAU); g.fill();
        if (!isBad) { g.fillStyle = 'rgba(255,245,154,0.3)'; g.beginPath(); g.arc(14, -12, 9 + Math.sin(t * 6) * 2, 0, TAU); g.fill(); }
      } else {
        g.fillStyle = '#b71f16'; rr(g, -14, -14, 28, 28, 4); g.fill();
        g.strokeStyle = '#e8e0c8'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 8, 0, TAU); g.stroke();
        if (!isBad) { g.fillStyle = C.brass; g.fillRect(4, 4, 12, 4); }
      }
      if (it.state === 'fixed') { g.strokeStyle = C.green; g.lineWidth = 3; g.beginPath(); g.moveTo(-8, -26); g.lineTo(-2, -20); g.lineTo(10, -32); g.stroke(); }
      if (it.state === 'found') { g.strokeStyle = C.red; g.lineWidth = 3; g.beginPath(); g.moveTo(-9, -33); g.lineTo(9, -19); g.moveTo(9, -33); g.lineTo(-9, -19); g.stroke(); }
      g.restore();
      // subtle tell at low difficulty
      if (isBad && d < 0.5) { g.strokeStyle = `rgba(242,177,52,${0.25 + Math.sin(t * 4) * 0.15})`; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 24 * sc(), 0, TAU); g.stroke(); }
    }

    const game = {
      progress: 0, done: false, result: null,
      update(dt) {
        t += dt; F.update(dt);
        for (const it of items) it.wob = Math.max(0, it.wob - dt);
        if (ended) { endT += dt; if (endT > 1) finalize(); return; }
        if (wait > 0) wait -= dt; else walk = Math.min(total, walk + speed * dt);
        const [ix, iy] = at(walk); const ip = pos({ x: ix, y: iy });
        for (const it of items) {
          if (it.bad && it.state === 'ok') {
            const p = pos(it);
            if (dist(p.x, p.y, ip.x, ip.y) < reach()) {
              it.state = 'found'; found++; ctx.sfx('paper'); ctx.shake(4); ctx.haptic(90);
              F.pop(p.x, p.y - 30, KINDS[it.kind].bad + '!', C.red, 15);
              if (found === 1) ctx.say('Yazdı herif! Yazdı defterine!');
            }
          }
        }
        game.progress = clamp(walk / total, 0, 1);
        if (walk >= total || fixed + found >= badTotal) ended = true;
        if (found > allow + 1) ended = true;
      },
      draw(g, w, h) {
        W = w; H = h;
        g.fillStyle = vgrad(g, 0, 0, W, H, ctx.night ? '#1d2a35' : '#5c6f7d', ctx.night ? '#0e161f' : '#3a4a57'); g.fillRect(0, 0, W, H);
        // deck plates
        g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1;
        for (let x = 0; x < W; x += 46) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
        for (let y = 0; y < H; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
        // walkway stripes (route)
        g.strokeStyle = 'rgba(79,208,122,0.22)'; g.lineWidth = 26 * sc(); g.lineJoin = 'round'; g.lineCap = 'round';
        g.beginPath(); ROUTE.forEach((r, i) => { const p = pos({ x: r[0], y: r[1] }); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }); g.stroke();
        g.setLineDash([8, 8]); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.stroke(); g.setLineDash([]);
        for (const it of items) drawItem(g, it);
        // inspector
        const [ix, iy] = at(walk); const ip = pos({ x: ix, y: iy });
        g.fillStyle = 'rgba(232,73,58,0.12)'; g.beginPath(); g.arc(ip.x, ip.y, reach(), 0, TAU); g.fill();
        g.strokeStyle = 'rgba(232,73,58,0.55)'; g.setLineDash([5, 5]); g.lineWidth = 2; g.stroke(); g.setLineDash([]);
        const bob = Math.sin(t * 9) * (wait > 0 ? 0 : 2);
        g.save(); g.translate(ip.x, ip.y + bob);
        g.fillStyle = '#2d3a48'; rr(g, -9, -8, 18, 22, 5); g.fill();
        g.fillStyle = '#f2f2f2'; g.fillRect(-2, -8, 4, 12);
        g.fillStyle = '#e0b48c'; g.beginPath(); g.arc(0, -15, 7, 0, TAU); g.fill();
        g.fillStyle = '#222'; g.fillRect(-6, -17, 12, 3);
        g.fillStyle = '#c8a878'; g.fillRect(8, -4, 10, 13); g.fillStyle = '#fff'; g.fillRect(9, -2, 8, 9);
        g.restore();
        text(g, 'PSC', ip.x, ip.y + 26, 11, C.red, 'center', 800);
        // HUD
        const hw = Math.min(W - 16, 300);
        panel(g, (W - hw) / 2, 6, hw, 34, 10);
        text(g, `Düzeltilen ${fixed}/${badTotal}`, W / 2 - hw * 0.25, 23, 14, C.green);
        text(g, `Eksiklik ${found}/${allow}`, W / 2 + hw * 0.25, 23, 14, found > allow ? C.red : C.amber);
        if (wait > 0) hint(g, W, 'Müfettiş gemiye çıkıyor…', 56, C.brassL);
        F.draw(g);
        if (ctx.night) vignette(g, W, H, 0.45);
        if (ended) banner(g, W, H, found <= allow ? 'TEMİZ RAPOR!' : 'GEMİ TUTULDU!', found <= allow ? C.green : C.red);
      },
      onPointer(type, x, y) {
        if (type !== 'down' || ended || game.done) return;
        let best = null, bd = 34 * sc() + 8;
        for (const it of items) { const p = pos(it); const dd = dist(x, y, p.x, p.y); if (dd < bd) { bd = dd; best = it; } }
        if (!best) return;
        const p = pos(best);
        best.wob = 0.25;
        if (best.bad && best.state === 'ok') {
          best.taps++;
          ctx.sfx(best.kind === 'rust' ? 'metal' : 'tap'); ctx.haptic(20);
          F.burst(p.x, p.y, 8, best.kind === 'rust' ? C.rust : C.brassL, 90, 0.5, 200, 2.5);
          if (best.taps >= KINDS[best.kind].taps) {
            best.state = 'fixed'; fixed++; ctx.sfx('ok');
            F.pop(p.x, p.y - 30, 'DÜZELDİ', C.green, 16);
            F.burst(p.x, p.y, 18, C.green, 140, 0.7, 80, 3);
          }
        } else if (best.state === 'ok' && !best.bad) {
          wasted++; ctx.sfx('click'); F.pop(p.x, p.y - 28, 'sağlam', C.dim, 13);
          walk = Math.min(total, walk + speed * 0.5);   // inspector gets ahead while you fiddle
        }
      },
      timeout() { ended = true; finalize(); },
    };
    function finalize() {
      const ok = found <= allow;
      const score = clamp(fixed / Math.max(1, badTotal) - wasted * 0.03, 0, 1);
      finish(game, ctx, ok, ok ? Math.max(0.35, score) : score * 0.5, ok ? 'Temiz geçti' : `${found} eksiklik yazıldı`);
    }
    return game;
  },
};
