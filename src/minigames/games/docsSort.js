// Evrak ayıkla: swipe each document to DOSYA (valid) or İADE (missing signature, bad stamp, wrong ship).
import { C, clamp, lerp, rr, panel, text, circle, woodBg, vignette, fx, flash, finish, wrapCtx, pill, shadowEllipse } from './_kit.js';

const DUR = 30;
const TITLES = ['MANİFESTO', 'KONŞİMENTO', 'MÜRETTEBAT LİSTESİ', 'YAĞ KAYIT DEFTERİ', 'ATIK MAKBUZU', 'SERTİFİKA', 'BALAST RAPORU', 'KUMANYA LİSTESİ'];
const WRONG = ['M/V ÇİLEK', 'M/V ÇİVİ', 'M/V CİLE', 'M/V ÇİLLİ'];

export default {
  id: 'docsSort',
  title: 'Evrak ayıkla',
  help: 'Evrakı sola DOSYA (imzalı + yeşil mühür) ya da sağa İADE sürükle. (klavye: ◄ ►)',
  duration: DUR,
  cat: 'paper',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const need = P.count || Math.round(7 + D * 3);
    const maxWrong = 4;
    let W = ctx.W, H = ctx.H, t = 0, fl = 0, flCol = '#fff';
    const F = fx();
    let right = 0, wrong = 0, card = null, flying = [], drag = null, hint = 0, trayPulse = [0, 0];
    const game = { progress: 0, done: false, result: null, update, draw, onPointer, onKey, onButton,
      buttons: [{ name: 'L', label: '◄ DOSYA', key: 'ArrowLeft' }, { name: 'R', label: 'İADE ►', key: 'ArrowRight' }] };

    function makeCard() {
      const valid = Math.random() < 0.5;
      const c = { title: ctx.pick(TITLES), ship: 'M/V ÇİLE', sign: true, stamp: 'ok', valid, reason: '', ox: 0, oy: 0, rot: ctx.rand(-0.05, 0.05), in: 0, seed: Math.random() * 10, no: 1000 + ((Math.random() * 8999) | 0) };
      if (!valid) {
        const opts = ['sign', 'stamp'];
        if (D > 0.35) opts.push('ship');
        const r = ctx.pick(opts);
        if (r === 'sign') { c.sign = false; c.reason = 'İmza yok'; }
        else if (r === 'stamp') { c.stamp = 'bad'; c.reason = 'Mühür geçersiz'; }
        else { c.ship = ctx.pick(WRONG); c.reason = 'Gemi adı yanlış'; }
      }
      return c;
    }
    card = makeCard();

    function L() {
      const cw = clamp(Math.min(W * 0.5, H * 0.55), 150, 240), ch = cw * 1.3;
      const tw = clamp(W * 0.2, 70, 150);
      return { cw, ch, cx: W / 2, cy: H * 0.52, tw };
    }

    function send(dir) {
      if (!card || game.done || card.in < 1) return;
      const l = L();
      const toFile = dir < 0;
      const correct = toFile === card.valid;
      flying.push({ c: card, x: l.cx + card.ox, y: l.cy + card.oy, tx: dir < 0 ? l.tw / 2 : W - l.tw / 2, ty: l.cy + l.ch * 0.25, t: 0, rot: card.rot, dir });
      trayPulse[dir < 0 ? 0 : 1] = 1;
      if (correct) {
        right++; ctx.sfx('paper'); ctx.haptic(15);
        F.pop(dir < 0 ? l.tw / 2 : W - l.tw / 2, l.cy - 40, '✓', C.green, 30);
      } else {
        wrong++; ctx.sfx('bad'); ctx.haptic(90); ctx.shake(7); fl = 0.5; flCol = C.red;
        F.pop(W / 2, l.cy - l.ch / 2 - 10, card.valid ? 'Evrak sağlamdı!' : card.reason + '!', '#ffb3a8', 20);
        if (Math.random() < 0.4) ctx.say('Kaptan bunu görse "Efendi kaptan" diye başlar yine...');
      }
      game.progress = clamp(right / need, 0, 1);
      card = null; drag = null;
      if (wrong >= maxWrong) { card = null; finish(game, ctx, false, clamp(right / need * 0.5, 0, 1), 'Çok fazla yanlış evrak'); return; }
      if (right >= need) finish(game, ctx, true, clamp(1 - wrong * 0.12 - 0.15 * (t / DUR), 0.3, 1), 'Evraklar ayıklandı');
      else card = makeCard();
    }

    function update(dt) {
      t += dt; fl = Math.max(0, fl - dt * 2); hint += dt;
      trayPulse = trayPulse.map((v) => Math.max(0, v - dt * 3));
      F.update(dt);
      for (const f of flying) f.t += dt * 3.2;
      flying = flying.filter((f) => f.t < 1);
      if (card) {
        card.in = Math.min(1, card.in + dt * 4);
        if (!drag) { card.ox *= Math.max(0, 1 - dt * 12); card.oy *= Math.max(0, 1 - dt * 12); }
      }
    }

    function drawCard(g, c, x, y, rot, sc) {
      const l = L(), w = l.cw * sc, h = l.ch * sc;
      g.save(); g.translate(x, y); g.rotate(rot); g.scale(sc, sc);
      const cw = l.cw, ch = l.ch;
      g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 14; g.shadowOffsetY = 6;
      const gr = g.createLinearGradient(0, -ch / 2, 0, ch / 2); gr.addColorStop(0, '#faf3e1'); gr.addColorStop(1, '#e2d4b2');
      g.fillStyle = gr; rr(g, -cw / 2, -ch / 2, cw, ch, 5); g.fill(); g.restore();
      g.fillStyle = C.navy2; rr(g, -cw / 2, -ch / 2, cw, 30, 5); g.fill(); g.fillRect(-cw / 2, -ch / 2 + 20, cw, 10);
      text(g, c.title, 0, -ch / 2 + 15, { size: Math.max(10, cw * 0.065), color: C.brass2, shadow: false, weight: 800 });
      text(g, 'Gemi:', -cw / 2 + 12, -ch / 2 + 46, { size: 11, color: '#5c513e', align: 'left', shadow: false });
      text(g, c.ship, -cw / 2 + 50, -ch / 2 + 46, { size: Math.max(12, cw * 0.075), color: C.ink, align: 'left', shadow: false, weight: 800 });
      text(g, `No: ${c.no}`, cw / 2 - 12, -ch / 2 + 46, { size: 10, color: '#5c513e', align: 'right', shadow: false });
      g.strokeStyle = 'rgba(60,50,35,.3)'; g.lineWidth = 1;
      for (let i = 0; i < 5; i++) { const yy = -ch / 2 + 66 + i * 12; g.beginPath(); g.moveTo(-cw / 2 + 12, yy); g.lineTo(cw / 2 - 12 - ((i * 29 + c.seed * 7) % 36), yy); g.stroke(); }
      // signature
      const sy = ch / 2 - 36;
      g.strokeStyle = '#6a5d45'; g.beginPath(); g.moveTo(-cw / 2 + 12, sy + 10); g.lineTo(-cw * 0.02, sy + 10); g.stroke();
      text(g, 'İmza', -cw / 2 + 12, sy + 20, { size: 9, color: '#6a5d45', align: 'left', shadow: false });
      if (c.sign) {
        g.strokeStyle = '#1f3c8a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-cw / 2 + 16, sy + 6);
        for (let i = 0; i < 7; i++) g.quadraticCurveTo(-cw / 2 + 20 + i * 9, sy - 12 + (i % 2) * 18, -cw / 2 + 24 + i * 9, sy + 4);
        g.stroke();
      }
      // stamp
      g.save(); g.translate(cw * 0.25, sy - 2); g.rotate(-0.25 + (c.seed % 0.4));
      const col = c.stamp === 'ok' ? 'rgba(40,140,70,.85)' : 'rgba(200,35,30,.85)';
      circle(g, 0, 0, 24, null, col, 3); circle(g, 0, 0, 18, null, col, 1.2);
      text(g, c.stamp === 'ok' ? 'ONAY' : 'SÜRESİ', 0, c.stamp === 'ok' ? 1 : -4, { size: 10, color: col, shadow: false, weight: 900 });
      if (c.stamp !== 'ok') text(g, 'DOLMUŞ', 0, 7, { size: 8, color: col, shadow: false, weight: 900 });
      g.restore();
      g.restore();
      return { w, h };
    }

    function drawTray(g, x, y, w, h, label, col, pulse) {
      shadowEllipse(g, x + w / 2, y + h, w * 0.5, 8, 0.4);
      panel(g, x, y, w, h, { r: 10, top: col, bot: '#141c26', stroke: pulse > 0 ? C.brass2 : 'rgba(255,255,255,.25)', lw: 2 + pulse * 3 });
      g.fillStyle = 'rgba(240,230,200,.8)'; for (let i = 0; i < 3; i++) { rr(g, x + 8 + i * 2, y + h * 0.45 - i * 5, w - 16 - i * 4, 10, 2); g.fill(); }
      text(g, label, x + w / 2, y + 20, { size: Math.min(18, w * 0.18), color: C.white, weight: 900 });
    }

    function draw(g, w, h) {
      W = w; H = h;
      woodBg(g, W, H, { colors: ['#4c3322', '#3a2618', '#24170e'] });
      const l = L();
      const th = l.ch * 0.6;
      drawTray(g, 6, l.cy - th / 2 + 20, l.tw - 12, th, 'DOSYA', '#2f6b45', trayPulse[0]);
      drawTray(g, W - l.tw + 6, l.cy - th / 2 + 20, l.tw - 12, th, 'İADE', '#7a2c22', trayPulse[1]);
      for (const f of flying) {
        const k = f.t, x = lerp(f.x, f.tx, k), y = lerp(f.y, f.ty, k) - Math.sin(k * Math.PI) * 40;
        drawCard(g, f.c, x, y, f.rot + f.dir * k * 1.2, lerp(1, 0.3, k));
      }
      if (card) {
        const ox = card.ox, s = 0.6 + 0.4 * card.in;
        const tilt = card.rot + ox / W * 0.6;
        if (Math.abs(ox) > W * 0.1) {
          const left = ox < 0; g.save(); g.globalAlpha = clamp((Math.abs(ox) - W * 0.1) / (W * 0.1), 0, 0.8);
          text(g, left ? '◄ DOSYA' : 'İADE ►', W / 2, l.cy - l.ch / 2 - 18, { size: 22, color: left ? C.green : C.red, weight: 900 });
          g.restore();
        }
        drawCard(g, card, l.cx + ox, l.cy + card.oy, tilt, s);
      }
      F.draw(g);
      pill(g, 12, 8, `Doğru ${right}/${need}`);
      if (wrong) pill(g, W - 12, 8, `Hata ${wrong}/${maxWrong}`, { align: 'right', color: '#ffb3a8' });
      if (t < 3) text(g, 'İmza + yeşil mühür + M/V ÇİLE = DOSYA', W / 2, H - 16, { size: 14, color: C.brass2 });
      vignette(g, W, H, 0.45);
      flash(g, W, H, flCol, fl * 0.35);
    }

    function onPointer(type, x, y) {
      if (!card || game.done) return;
      const l = L();
      if (type === 'down') {
        if (Math.abs(x - l.cx - card.ox) < l.cw * 0.7 && Math.abs(y - l.cy) < l.ch * 0.7) { drag = { x0: x - card.ox, y0: y - card.oy }; ctx.sfx('tap'); }
        else if (x < l.tw) send(-1); else if (x > W - l.tw) send(1);
      } else if (type === 'move' && drag) { card.ox = x - drag.x0; card.oy = (y - drag.y0) * 0.4; }
      else if (type === 'up' && drag) {
        drag = null;
        if (card.ox < -W * 0.16) send(-1); else if (card.ox > W * 0.16) send(1);
      }
    }
    function onButton(name, down) { if (down) send(name === 'L' ? -1 : 1); }
    // Arrow keys reach us through onButton (host maps button keys); only handle extras here.
    function onKey(code, down) { if (!down) return; if (code === 'KeyA') send(-1); else if (code === 'KeyD') send(1); }
    return game;
  },
};
